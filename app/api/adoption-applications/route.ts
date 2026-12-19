import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/admin-guard";
import { dbQuery } from "@/lib/db";
import { archiveApplications, changeStage, ensureAdoptionTable, markContacted } from "@/lib/adoption-store";

const id = z
  .union([z.number().int().positive().safe(), z.string().regex(/^[1-9]\d{0,17}$/)])
  .transform(String);
const stage = z.enum(["new", "reviewed", "accepted", "declined"]);
const update = z.union([
  z.object({ action: z.literal("archive"), ids: z.array(id).min(1).max(50) }),
  z.object({ action: z.literal("restore"), id }),
  z.object({ action: z.literal("contact"), id }),
  z.object({ action: z.literal("status").optional(), id, status: stage }),
]);

export async function GET(req: Request) {
  if (!(await requireAdmin())) return fail("Unauthorized", 401);
  const params = new URL(req.url).searchParams;
  try {
    await ensureAdoptionTable();
    if (params.has("id")) {
      const parsed = id.safeParse(params.get("id"));
      if (!parsed.success) return fail("Invalid application ID");
      const [data] = await dbQuery`
        SELECT id::text, full_name, email, phone, locale, payload, status, created_at,
          archived_at, status_since, contacted_at, reminder_due_at
        FROM adoption_applications WHERE id = ${parsed.data}`;
      return data ? ok({ data }) : fail("Application not found", 404);
    }
    const archived = params.get("view") === "archived";
    const status = stage.safeParse(params.get("status")).data ?? "";
    const query = params.get("q")?.trim() || "";
    const cat = params.get("cat")?.trim() || "";
    const offset = Number(params.get("offset") || 0);
    if (!Number.isSafeInteger(offset) || offset < 0) return fail("Invalid offset");
    const rows = await dbQuery`
      SELECT id::text, full_name, payload->>'whichCats' AS cat, status,
        created_at, status_since, contacted_at, reminder_due_at
      FROM adoption_applications
      WHERE (archived_at IS NOT NULL) = ${archived}
        AND (${status}::text = '' OR status = ${status})
        AND strpos(lower(coalesce(payload->>'whichCats','')), lower(${cat})) > 0
        AND strpos(lower(concat_ws(' ',full_name,email,payload->>'whichCats')), lower(${query})) > 0
      ORDER BY created_at DESC, adoption_applications.id DESC
      LIMIT 51 OFFSET ${offset}`;
    return ok({ data: rows.slice(0, 50), more: rows.length > 50 });
  } catch {
    return fail("Unable to load applications", 500);
  }
}

export async function PATCH(req: Request) {
  if (!(await requireAdmin())) return fail("Unauthorized", 401);
  const parsed = update.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Invalid application update");
  const input = parsed.data;
  try {
    await ensureAdoptionTable();
    let data;
    switch (input.action) {
      case "archive":
        data = await archiveApplications(input.ids, true);
        break;
      case "restore":
        data = await archiveApplications([input.id], false);
        break;
      case "contact":
        data = await markContacted(input.id);
        break;
      default:
        data = await changeStage(input.id, input.status);
    }
    return data.length ? ok({ data }) : fail("Application changed. Reopen it to refresh.", 409);
  } catch {
    return fail("Unable to update applications", 500);
  }
}
