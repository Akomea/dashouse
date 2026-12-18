import { NextRequest } from "next/server";
import { deliverDue } from "@/lib/voucher-delivery";
import { ensureVoucherTable } from "@/lib/voucher-store";
import { fail, ok } from "@/lib/api";
export const dynamic = "force-dynamic";
export const maxDuration = 60;
export async function GET(req: NextRequest) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== "Bearer " + process.env.CRON_SECRET)
    return fail("Unauthorized", 401);
  await ensureVoucherTable();
  return ok({
    processed: await deliverDue(process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || req.nextUrl.origin),
  });
}
