import { linkOutcome } from "@/lib/analytics/server";
import { localized } from "@/lib/i18n/routes";
import { NextRequest } from "next/server";
import type Stripe from "stripe";
import { fail, ok } from "@/lib/api";
import { CartError, quoteSchema } from "@/lib/shop";
import { cancelPendingOrder, createPendingOrder, quoteCart, setOrderSession } from "@/lib/shop-store";
import { getStripe, isStripeTaxEnabled } from "@/lib/stripe";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const parsed = quoteSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Invalid cart", 400, { code: "INVALID" });
  const input = parsed.data;

  let quote;
  try {
    quote = await quoteCart(input);
  } catch (error) {
    if (error instanceof CartError) return fail(error.message, 400, { code: error.code });
    console.error("checkout quote:", error);
    return fail("Could not calculate shipping", 502, { code: "SHIPPING_FAILED" });
  }

  const order = await createPendingOrder(input, quote);
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || req.nextUrl.origin;
  const { shipping } = quote;

  try {
    const session = await getStripe().checkout.sessions.create({
      mode: "payment",
      currency: "eur",
      locale: input.locale,
      client_reference_id: String(order.id),
      metadata: { order_id: String(order.id) },
      payment_intent_data: { metadata: { order_id: String(order.id) } },
      line_items: quote.lines.map((line) => ({
        quantity: line.quantity,
        price_data: {
          currency: "eur",
          unit_amount: line.unitCents,
          tax_behavior: "inclusive",
          product_data: { name: line.name, ...(line.imageUrl ? { images: [line.imageUrl] } : {}) },
        },
      })),
      shipping_address_collection: {
        allowed_countries: [input.country as Stripe.Checkout.SessionCreateParams.ShippingAddressCollection.AllowedCountry],
      },
      shipping_options: [
        {
          shipping_rate_data: {
            type: "fixed_amount",
            display_name: shipping.name,
            fixed_amount: { amount: shipping.cents, currency: "eur" },
            tax_behavior: "inclusive",
            ...(shipping.minDays && shipping.maxDays
              ? {
                  delivery_estimate: {
                    minimum: { unit: "business_day", value: shipping.minDays },
                    maximum: { unit: "business_day", value: shipping.maxDays },
                  },
                }
              : {}),
          },
        },
      ],
      phone_number_collection: { enabled: true },
      automatic_tax: { enabled: isStripeTaxEnabled() },
      success_url: `${origin}${localized("/gift-shop/success", input.locale === "en" ? "en" : "de")}?order=${order.id}`,
      cancel_url: `${origin}${localized("/gift-shop/cart", input.locale === "en" ? "en" : "de")}`,
    });
    await setOrderSession(order.id, session.id);
    await linkOutcome("shop", order.id);
    return ok({ url: session.url });
  } catch (error) {
    console.error("stripe checkout:", error);
    await cancelPendingOrder(order.id, (error as Error).message);
    return fail("Checkout is unavailable right now", 502, { code: "CHECKOUT_FAILED" });
  }
}
