import { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api";
import { getStripe } from "@/lib/stripe";
import { fulfillVoucherSession, getVoucherBySession } from "@/lib/voucher-store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  const sessionId = req.nextUrl.searchParams.get("session_id")?.trim() ?? "";
  if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return fail("Invalid session", 400);

  try {
    let voucher = await getVoucherBySession(sessionId);
    if (!voucher) return fail("Voucher not found", 404);

    // The webhook can arrive after the redirect; confirm payment with Stripe directly so the buyer sees the code right away.
    if (voucher.status === "pending") {
      const session = await getStripe().checkout.sessions.retrieve(sessionId);
      if (session.payment_status === "paid" && session.metadata?.voucher_id === String(voucher.id)) {
        const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || req.nextUrl.origin;
        voucher = (await fulfillVoucherSession(session, origin)) ?? (await getVoucherBySession(sessionId)) ?? voucher;
      }
    }

    if (voucher.status === "pending") return ok({ data: { status: "pending" } });
    return ok({
      data: {
        status: voucher.status,
        code: voucher.code,
        amount_cents: voucher.amount_cents,
        recipient_name: voucher.recipient_name,
        message: voucher.message,
        buyer_name: voucher.buyer_name,
        created_at: voucher.created_at,
      },
    });
  } catch (error) {
    console.error("voucher session:", error);
    return fail("Could not load voucher", 500);
  }
}
