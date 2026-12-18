import { dbQuery } from "@/lib/db";
import { fail, ok } from "@/lib/api";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== "Bearer " + process.env.CRON_SECRET)
    return fail("Unauthorized", 401);
  try {
    await dbQuery`SELECT analytics_refresh()`;
    return ok({});
  } catch {
    console.error("Analytics maintenance failed. Retry and check reporting coverage.");
    return fail("Maintenance failed", 503);
  }
}
