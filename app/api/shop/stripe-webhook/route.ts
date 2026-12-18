import { track } from "@vercel/analytics/server";
import { NextRequest } from "next/server";
import type Stripe from "stripe";
import { fail, ok } from "@/lib/api";
import { toPrintfulRecipient } from "@/lib/shop";
import { cancelPendingOrder, markOrderPaid, sendOrderEmails, submitOrderToPrintful } from "@/lib/shop-store";
import { getStripe } from "@/lib/stripe";
import { cancelPendingVoucher, fulfillVoucherSession } from "@/lib/voucher-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function fulfill(session: Stripe.Checkout.Session, req: NextRequest) {
  if (session.metadata?.voucher_id) {
    const paid = await fulfillVoucherSession(session, process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || req.nextUrl.origin);
    if(paid?.campaign_placement && process.env.NEXT_PUBLIC_VOUCHER_EVENTS==="true"){
      void track("voucher_paid",{source:paid.campaign_placement+":"+paid.campaign_variant},{headers:{}}).catch(()=>{});
    }
    return;
  }
  const orderId = Number(session.metadata?.order_id);
  if (!orderId) return;
  const customer = session.customer_details;
  const shipping = session.collected_information?.shipping_details;
  const recipient = toPrintfulRecipient({
    name: shipping?.name ?? customer?.name,
    email: customer?.email,
    phone: customer?.phone,
    address: shipping?.address ?? customer?.address,
  });
  const order = await markOrderPaid(orderId, {
    sessionId: session.id,
    email: customer?.email ?? "",
    name: recipient.name,
    phone: customer?.phone ?? "",
    recipient,
    totalCents: session.amount_total,
  });
  if (!order) return;
  const submitted = await submitOrderToPrintful(order);
  await sendOrderEmails(submitted);
}

export async function POST(req: NextRequest) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const signature = req.headers.get("stripe-signature");
  if (!secret || !signature) return fail("Webhook not configured", 400);

  let event: Stripe.Event;
  try {
    event = getStripe().webhooks.constructEvent(await req.text(), signature, secret);
  } catch (error) {
    return fail(`Invalid signature: ${(error as Error).message}`, 400);
  }

  try {
    switch (event.type) {
      case "checkout.session.completed":
        if (event.data.object.payment_status !== "unpaid") await fulfill(event.data.object, req);
        break;
      case "checkout.session.async_payment_succeeded":
        await fulfill(event.data.object, req);
        break;
      case "checkout.session.async_payment_failed":
      case "checkout.session.expired": {
        const voucherId = Number(event.data.object.metadata?.voucher_id);
        if (voucherId) await cancelPendingVoucher(voucherId);
        const orderId = Number(event.data.object.metadata?.order_id);
        if (orderId) await cancelPendingOrder(orderId, event.type);
        break;
      }
    }
    return ok({ received: true });
  } catch (error) {
    console.error("stripe webhook:", error);
    return fail("Webhook handling failed", 500);
  }
}
