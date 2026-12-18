import { budgetHeaders } from "@/lib/analytics/budget";
import { acceptWrite, session } from "@/lib/analytics/server";
import { z } from "zod";
import { recordInteraction } from "@/lib/campaign-store";
import { campaignSources } from "@/lib/vouchers";
import { fail, ok } from "@/lib/api";
const schema = z
  .object({ source: z.enum(campaignSources), event: z.enum(["view", "open", "dismiss", "click"]) })
  .strict();
export async function POST(req: Request) {
  if (!acceptWrite(req) || !(await session()).allowed) return fail("Disabled", 403);
  if (
    req.headers.get("sec-fetch-site") === "cross-site" ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return fail("Invalid request", 400);
  const data = schema.safeParse(await req.json().catch(() => null));
  if (!data.success) return fail("Invalid event", 400);
  const { source, event } = data.data;
  if (source.startsWith("home_section") && (event === "open" || event === "dismiss"))
    return fail("Invalid event", 400);
  await recordInteraction(source, event);
  return ok({}, { headers: budgetHeaders() });
}
