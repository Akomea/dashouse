import { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api";
import { getStripe } from "@/lib/stripe";
import { canSaveVoucher, voucherPass, walletSigner } from "@/lib/voucher-wallet";
import { publicVoucher, type Voucher } from "@/lib/vouchers";
import { getGift, fulfillVoucherSession, getVoucherBySession } from "@/lib/voucher-store";

export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  function respond(voucher: Voucher, recipient: boolean, paidSource?: string) {
    const signer = canSaveVoucher(voucher, recipient) && walletSigner();
    const headers = { "Cache-Control": "private, no-store" };
    if (req.nextUrl.searchParams.get("format") === "pkpass") {
      if (!signer) return fail("Pass unavailable", 404);
      return new Response(new Uint8Array(voucherPass(voucher, signer)), {
        headers: {
          ...headers,
          "Content-Type": "application/vnd.apple.pkpass",
          "Content-Disposition": 'attachment; filename="Das-House.pkpass"',
        },
      });
    }
    return ok({ data: { ...publicVoucher(voucher, recipient), wallet: !!signer }, paidSource }, { headers });
  }

  const token = req.nextUrl.searchParams.get("gift");
  if (token) {
    if (!/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/i.test(token)) return fail("Invalid link", 400);
    const gift = await getGift(token);
    return gift ? respond(gift, true) : fail("Not found", 404);
  }
  const sessionId = req.nextUrl.searchParams.get("session_id")?.trim() ?? "";
  if (!/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return fail("Invalid session", 400);

  try {
    let paidSource:string|undefined;
    let voucher = await getVoucherBySession(sessionId);
    if (!voucher) return fail("Voucher not found", 404);

    // The webhook can arrive after the redirect; confirm payment with Stripe directly so the buyer sees the code right away.
    if (voucher.status === "pending" && req.nextUrl.searchParams.get("format") !== "pkpass") {
      const session = await getStripe().checkout.sessions.retrieve(sessionId);
      if (session.payment_status === "paid" && session.metadata?.voucher_id === String(voucher.id)) {
        const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || req.nextUrl.origin;
        const paid=await fulfillVoucherSession(session, origin);
        if(paid?.campaign_placement)paidSource=paid.campaign_placement+":"+paid.campaign_variant;
        voucher = paid ?? (await getVoucherBySession(sessionId)) ?? voucher;
      }
    }

    return respond(voucher, false, paidSource);
  } catch (error) {
    console.error("voucher session:", error);
    return fail("Could not load voucher", 500);
  }
}
