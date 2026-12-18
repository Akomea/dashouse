import { requireAdmin } from "@/lib/admin-guard";
import { campaignReport } from "@/lib/campaign-store";
import { fail, ok } from "@/lib/api";
import { sendAt } from "@/lib/vouchers";
export const dynamic = "force-dynamic";
export async function GET(request: Request) {
  if (!(await requireAdmin())) return fail("Unauthorized", 401);
  const params = new URL(request.url).searchParams;
  const from = params.get("from") || "",
    to = params.get("to") || "";
  if (!sendAt(from) || !sendAt(to) || from > to || from < "2000-01-01") return fail("Invalid dates", 400);
  return ok({ data: await campaignReport(from, to) }, { headers: { "Cache-Control": "private, no-store" } });
}
