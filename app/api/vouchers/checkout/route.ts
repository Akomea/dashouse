import { linkOutcome, session as analyticsSession } from "@/lib/analytics/server";
import { localized } from "@/lib/i18n/routes";
import { directGiftDeliveryEnabled } from "@/lib/mail";
import { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api";
import { getStripe } from "@/lib/stripe";
import { cancelPendingVoucher, createPendingVoucher, setVoucherSession } from "@/lib/voucher-store";
import { voucherCheckoutSchema } from "@/lib/vouchers";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const parsed = voucherCheckoutSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Invalid voucher", 400, { code: "INVALID" });
  const input = parsed.data;

  if (input.delivery !== "self" && !directGiftDeliveryEnabled())
    return fail("Gift delivery unavailable", 503);
  if (input.campaign && !(await analyticsSession()).value) input.campaign = undefined;
  const voucher = await createPendingVoucher({ ...input, campaign: undefined });
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || req.nextUrl.origin;
  const de = input.locale !== "en";

  try {
    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      currency: "eur",
      locale: input.locale,
      client_reference_id: `voucher-${voucher.id}`,
      metadata: { voucher_id: String(voucher.id), newsletter: input.newsletter ? "1" : "0" },
      payment_intent_data: { metadata: { voucher_id: String(voucher.id) } },
      line_items: [
        {
          quantity: 1,
          price_data: {
            currency: "eur",
            unit_amount: voucher.amount_cents,
            tax_behavior: "inclusive",
            product_data: {
              name: de ? `Das House Gutschein €${input.amount}` : `Das House gift voucher €${input.amount}`,
              ...(input.recipientName ? { description: `${de ? "Für" : "For"} ${input.recipientName}` } : {}),
            },
          },
        },
      ],
      success_url: `${origin}${localized("/gutschein/success", input.locale === "en" ? "en" : "de")}?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}${localized("/gutschein", input.locale === "en" ? "en" : "de")}${input.campaign?"?campaign="+encodeURIComponent(input.campaign):""}`,
    });
    await setVoucherSession(voucher.id, session.id);
    await linkOutcome("voucher", voucher.id, undefined, input.campaign);
    return ok({ url: session.url });
  } catch (error) {
    console.error("voucher checkout:", error);
    await cancelPendingVoucher(voucher.id);
    return fail("Checkout is unavailable right now", 502, { code: "CHECKOUT_FAILED" });
  }
}
