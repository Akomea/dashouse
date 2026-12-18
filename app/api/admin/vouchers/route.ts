import { resend } from "@/lib/voucher-delivery";
import { NextRequest } from "next/server";
import { z } from "zod";
import { fail, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/admin-guard";
import { cancelVoucher, listVouchers, redeemVoucher, sendVoucherRedeemedEmail } from "@/lib/voucher-store";
import { normalizeVoucherCode } from "@/lib/vouchers";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  if (!(await requireAdmin())) return fail("Unauthorized", 401);
  try {
    const raw = req.nextUrl.searchParams.get("q") ?? "";
    const search = /^dh/i.test(raw.trim()) ? normalizeVoucherCode(raw) : raw;
    return ok({ data: await listVouchers(search) });
  } catch (error) {
    return fail(`Failed to load vouchers: ${(error as Error).message}`, 500);
  }
}

const patchSchema = z.object({
  id: z.number().int().positive(),
  action: z.enum(["redeem", "cancel", "gift", "confirmation"]),
  note: z.string().trim().max(500).optional().default(""),
});

export async function PATCH(req: NextRequest) {
  if (!(await requireAdmin())) return fail("Unauthorized", 401);
  const parsed = patchSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("id and action are required");
  const { id, action, note } = parsed.data;
  try {
    if (action === "gift" || action === "confirmation") {
      const sent = await resend(id, action, process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || req.nextUrl.origin);
      return sent ? ok({}) : fail("Not eligible to resend", 409);
    }
    const voucher = action === "redeem" ? await redeemVoucher(id, note) : await cancelVoucher(id, note);
    if (!voucher)
      return fail("This voucher is not active (already redeemed or cancelled).", 409, { code: "NOT_ACTIVE" });
    if (action === "redeem") await sendVoucherRedeemedEmail(voucher);
    return ok({ data: voucher });
  } catch (error) {
    return fail(`Failed to update voucher: ${(error as Error).message}`, 500);
  }
}
