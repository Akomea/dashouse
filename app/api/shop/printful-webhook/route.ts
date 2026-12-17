import { timingSafeEqual } from "node:crypto";
import { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api";
import { getOrder, markOrderShipped, sendShippedEmail } from "@/lib/shop-store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type PrintfulShipment = {
  id?: number | string;
  carrier?: string;
  service?: string;
  tracking_number?: string | number;
  tracking_url?: string;
};

type PrintfulWebhookEvent = {
  type?: string;
  data?: { shipment?: PrintfulShipment; order?: { id?: number; external_id?: string } };
};

function validToken(token: string | null) {
  const secret = process.env.PRINTFUL_WEBHOOK_SECRET?.trim();
  if (!secret || !token) return false;
  const a = Buffer.from(token);
  const b = Buffer.from(secret);
  return a.length === b.length && timingSafeEqual(a, b);
}

export async function POST(req: NextRequest) {
  // Printful v1 webhooks are unsigned, so the URL carries a shared secret.
  if (!validToken(req.nextUrl.searchParams.get("token"))) return fail("Unauthorized", 401);

  const event = (await req.json().catch(() => null)) as PrintfulWebhookEvent | null;
  if (event?.type !== "package_shipped") return ok({ received: true });

  const orderId = Number(/^dh-(\d+)$/.exec(event.data?.order?.external_id ?? "")?.[1]);
  const s = event.data?.shipment;
  if (!orderId || !s) return ok({ received: true, ignored: "unknown order" });

  try {
    const shipment = {
      id: String(s.id ?? s.tracking_number ?? "1"),
      carrier: [s.carrier, s.service].filter(Boolean).join(" · "),
      trackingNumber: String(s.tracking_number ?? ""),
      trackingUrl: /^https?:\/\//.test(s.tracking_url ?? "") ? s.tracking_url! : "",
    };
    const order = (await markOrderShipped(orderId, shipment)) ?? (await getOrder(orderId));
    if (order?.status === "shipped") await sendShippedEmail(order, shipment);
    return ok({ received: true });
  } catch (error) {
    console.error("printful webhook:", error);
    return fail("Webhook handling failed", 500);
  }
}
