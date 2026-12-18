import { dbQuery } from "@/lib/db";
import { orderEmail, orderShippedEmail } from "@/lib/email-templates";
import { isMailConfigured, sendMail } from "@/lib/mail";
import { createOrder, getShippingRates, getSyncProduct, listSyncProducts, type PrintfulSyncVariant } from "@/lib/printful";
import {
  CartError,
  centsToAmount,
  formatEuro,
  priceCart,
  toCents,
  toPrintfulRecipient,
  type PricedLine,
  type PrintfulRecipient,
  type QuoteInput,
  type ShopVariantRow,
} from "@/lib/shop";

export type ShopOrder = {
  id: number;
  stripe_session_id: string | null;
  status: string;
  email: string;
  name: string;
  phone: string;
  country: string;
  shipping_address: PrintfulRecipient | null;
  items: PricedLine[];
  subtotal_cents: number;
  shipping_cents: number;
  total_cents: number;
  currency: string;
  shipping_rate_id: string;
  printful_order_id: number | null;
  error: string | null;
  locale: string;
  tracking_number: string | null;
  tracking_url: string | null;
  shipped_at: string | null;
  created_at: string;
  updated_at: string;
};

export type ShipmentInfo = { id: string; carrier: string; trackingNumber: string; trackingUrl: string };

let ensured: Promise<void> | null = null;

export function ensureShopTables() {
  ensured ??= (async () => {
    await dbQuery`ALTER TABLE gift_shop_items ADD COLUMN IF NOT EXISTS source VARCHAR(16) DEFAULT 'manual'`;
    await dbQuery`ALTER TABLE gift_shop_items ADD COLUMN IF NOT EXISTS printful_product_id BIGINT UNIQUE`;
    await dbQuery`ALTER TABLE gift_shop_items ADD COLUMN IF NOT EXISTS price_from_cents INTEGER`;
    await dbQuery`
      CREATE TABLE IF NOT EXISTS shop_variants (
        id BIGSERIAL PRIMARY KEY,
        item_id BIGINT NOT NULL REFERENCES gift_shop_items(id) ON DELETE CASCADE,
        printful_sync_variant_id BIGINT UNIQUE NOT NULL,
        printful_variant_id BIGINT,
        name VARCHAR(255) NOT NULL,
        size VARCHAR(64),
        color VARCHAR(64),
        retail_price_cents INTEGER NOT NULL,
        currency VARCHAR(3) DEFAULT 'EUR',
        image_url TEXT DEFAULT '',
        available BOOLEAN DEFAULT true,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )`;
    await dbQuery`
      CREATE TABLE IF NOT EXISTS shop_orders (
        id BIGSERIAL PRIMARY KEY,
        stripe_session_id VARCHAR(255) UNIQUE,
        status VARCHAR(16) NOT NULL DEFAULT 'pending',
        email VARCHAR(255) DEFAULT '',
        name VARCHAR(255) DEFAULT '',
        phone VARCHAR(64) DEFAULT '',
        country VARCHAR(2) NOT NULL,
        shipping_address JSONB,
        items JSONB NOT NULL,
        subtotal_cents INTEGER NOT NULL,
        shipping_cents INTEGER NOT NULL,
        total_cents INTEGER NOT NULL,
        currency VARCHAR(3) DEFAULT 'EUR',
        shipping_rate_id VARCHAR(64) NOT NULL,
        printful_order_id BIGINT,
        error TEXT,
        locale VARCHAR(8) DEFAULT 'de',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )`;
    await dbQuery`ALTER TABLE shop_orders ADD COLUMN IF NOT EXISTS checkout_started_at timestamptz, ADD COLUMN IF NOT EXISTS paid_at timestamptz`;
    await dbQuery`ALTER TABLE shop_orders ADD COLUMN IF NOT EXISTS tracking_number TEXT`;
    await dbQuery`ALTER TABLE shop_orders ADD COLUMN IF NOT EXISTS tracking_url TEXT`;
    await dbQuery`ALTER TABLE shop_orders ADD COLUMN IF NOT EXISTS shipped_at TIMESTAMP WITH TIME ZONE`;
  })().catch((error) => {
    ensured = null;
    throw error;
  });
  return ensured;
}

const UNAVAILABLE_STATUSES = new Set(["discontinued", "out_of_stock", "temporary_out_of_stock"]);

function variantImage(v: PrintfulSyncVariant) {
  return v.files?.find((f) => f.type === "preview")?.preview_url || v.product?.image || "";
}

export async function syncFromPrintful() {
  await ensureShopTables();
  const products = (await listSyncProducts()).filter((p) => !p.is_ignored);
  const seenProductIds: number[] = [];
  let variantCount = 0;

  for (const summary of products) {
    const { sync_product: product, sync_variants } = await getSyncProduct(summary.id);
    const variants = sync_variants.filter((v) => !v.is_ignored);
    const available = variants.filter((v) => !UNAVAILABLE_STATUSES.has(v.availability_status ?? ""));
    const prices = available.map((v) => toCents(v.retail_price)).filter((c) => c > 0);
    const priceFrom = prices.length ? Math.min(...prices) : null;
    const image = product.thumbnail_url || (variants[0] ? variantImage(variants[0]) : "");

    const [item] = (await dbQuery`
      INSERT INTO gift_shop_items (name, description, image_url, original_name, active, sort_order, source, printful_product_id, price_from_cents)
      VALUES (${product.name}, '', ${image}, ${product.name}, true, 0, 'printful', ${product.id}, ${priceFrom})
      ON CONFLICT (printful_product_id) DO UPDATE SET
        name = EXCLUDED.name,
        image_url = EXCLUDED.image_url,
        original_name = EXCLUDED.original_name,
        price_from_cents = EXCLUDED.price_from_cents,
        source = 'printful',
        updated_at = NOW()
      RETURNING id`) as { id: number }[];

    const syncIds: number[] = [];
    for (const v of variants) {
      syncIds.push(v.id);
      const isAvailable = !UNAVAILABLE_STATUSES.has(v.availability_status ?? "") && toCents(v.retail_price) > 0;
      await dbQuery`
        INSERT INTO shop_variants
          (item_id, printful_sync_variant_id, printful_variant_id, name, size, color, retail_price_cents, currency, image_url, available)
        VALUES
          (${item.id}, ${v.id}, ${v.variant_id}, ${v.name}, ${v.size ?? null}, ${v.color ?? null}, ${toCents(v.retail_price)},
           ${(v.currency || "EUR").toUpperCase()}, ${variantImage(v)}, ${isAvailable})
        ON CONFLICT (printful_sync_variant_id) DO UPDATE SET
          item_id = EXCLUDED.item_id,
          printful_variant_id = EXCLUDED.printful_variant_id,
          name = EXCLUDED.name,
          size = EXCLUDED.size,
          color = EXCLUDED.color,
          retail_price_cents = EXCLUDED.retail_price_cents,
          currency = EXCLUDED.currency,
          image_url = EXCLUDED.image_url,
          available = EXCLUDED.available,
          updated_at = NOW()`;
    }
    variantCount += variants.length;
    await dbQuery`UPDATE shop_variants SET available = false, updated_at = NOW()
                  WHERE item_id = ${item.id} AND NOT (printful_sync_variant_id = ANY(${syncIds}::bigint[]))`;
    seenProductIds.push(product.id);
  }

  const deactivated = (await dbQuery`
    UPDATE gift_shop_items SET active = false, updated_at = NOW()
    WHERE source = 'printful' AND active = true AND NOT (printful_product_id = ANY(${seenProductIds}::bigint[]))
    RETURNING id`) as unknown[];

  return { products: seenProductIds.length, variants: variantCount, deactivated: deactivated.length };
}

async function getVariants(ids: number[]) {
  return (await dbQuery`
    SELECT v.id, v.item_id, g.name AS item_name, g.active AS item_active, v.printful_sync_variant_id, v.printful_variant_id,
           v.name, v.retail_price_cents, v.currency, v.image_url, v.available
    FROM shop_variants v
    JOIN gift_shop_items g ON g.id = v.item_id
    WHERE v.id = ANY(${ids}::bigint[])`) as ShopVariantRow[];
}

/** Prices the cart from the DB and fetches a live Printful shipping rate for the destination. */
export async function quoteCart(input: QuoteInput) {
  await ensureShopTables();
  const { lines, subtotalCents } = priceCart(input.items, await getVariants(input.items.map((i) => i.variantId)));
  if (lines.some((l) => l.catalogVariantId === null)) throw new CartError("Variant missing Printful catalog id", "UNAVAILABLE");
  const rates = await getShippingRates(
    input.country,
    lines.map((l) => ({ variant_id: String(l.catalogVariantId), quantity: l.quantity }))
  );
  const rate = rates.find((r) => r.id === "STANDARD") ?? [...rates].sort((a, b) => toCents(a.rate) - toCents(b.rate))[0];
  if (!rate) throw new CartError("No shipping available for this country", "UNAVAILABLE");
  const shippingCents = toCents(rate.rate);
  return {
    lines,
    subtotalCents,
    shipping: {
      id: rate.id,
      name: rate.name,
      cents: shippingCents,
      minDays: rate.minDeliveryDays ?? null,
      maxDays: rate.maxDeliveryDays ?? null,
    },
    totalCents: subtotalCents + shippingCents,
  };
}

export type CartQuote = Awaited<ReturnType<typeof quoteCart>>;

export async function createPendingOrder(input: QuoteInput, quote: CartQuote) {
  const [order] = (await dbQuery`
    INSERT INTO shop_orders (status, country, items, subtotal_cents, shipping_cents, total_cents, currency, shipping_rate_id, locale)
    VALUES ('pending', ${input.country}, ${JSON.stringify(quote.lines)}::jsonb, ${quote.subtotalCents}, ${quote.shipping.cents},
            ${quote.totalCents}, 'EUR', ${quote.shipping.id}, ${input.locale})
    RETURNING *`) as ShopOrder[];
  return order;
}

export async function setOrderSession(id: number, sessionId: string) {
  await dbQuery`UPDATE shop_orders SET checkout_started_at=coalesce(checkout_started_at,now()), stripe_session_id = ${sessionId}, updated_at = NOW() WHERE id = ${id}`;
}

export async function cancelPendingOrder(id: number, reason: string) {
  await dbQuery`UPDATE shop_orders SET status = 'canceled', error = ${reason}, updated_at = NOW()
                WHERE id = ${id} AND status = 'pending'`;
}

/** Atomically moves a pending order to paid. Returns null if it was already processed (idempotent webhooks). */
export async function markOrderPaid(
  id: number,
  details: { sessionId: string; email: string; name: string; phone: string; recipient: PrintfulRecipient; totalCents: number | null }
) {
  await ensureShopTables();
  const [order] = (await dbQuery`
    UPDATE shop_orders SET
      status = 'paid', paid_at=coalesce(paid_at,now()),
      stripe_session_id = ${details.sessionId},
      email = ${details.email},
      name = ${details.name},
      phone = ${details.phone},
      shipping_address = ${JSON.stringify(details.recipient)}::jsonb,
      total_cents = COALESCE(${details.totalCents}, total_cents),
      updated_at = NOW()
    WHERE id = ${id} AND status = 'pending' AND stripe_session_id = ${details.sessionId}
      AND total_cents = ${details.totalCents} AND upper(currency)='EUR'
    RETURNING *`) as ShopOrder[];
  if (!order) {
    const pending=await dbQuery`SELECT 1 FROM shop_orders WHERE id=${id} AND status='pending'`;
    if (pending.length) throw new Error("Pending shop payment needs reconciliation");
  }
  return order ?? null;
}

export async function submitOrderToPrintful(order: ShopOrder) {
  try {
    if (!order.shipping_address) throw new Error("Order has no shipping address");
    const created = await createOrder(
      {
        external_id: `dh-${order.id}`,
        shipping: order.shipping_rate_id,
        recipient: order.shipping_address,
        items: order.items.map((l) => ({
          sync_variant_id: l.syncVariantId,
          quantity: l.quantity,
          retail_price: centsToAmount(l.unitCents),
        })),
        retail_costs: {
          currency: "EUR",
          subtotal: centsToAmount(order.subtotal_cents),
          shipping: centsToAmount(order.shipping_cents),
          total: centsToAmount(order.total_cents),
        },
      },
      process.env.PRINTFUL_AUTO_CONFIRM === "true"
    );
    const [updated] = (await dbQuery`
      UPDATE shop_orders SET status = 'submitted', printful_order_id = ${created.id}, error = NULL, updated_at = NOW()
      WHERE id = ${order.id} RETURNING *`) as ShopOrder[];
    return updated;
  } catch (error) {
    const message = (error as Error).message;
    console.error(`printful order ${order.id}:`, message);
    const [updated] = (await dbQuery`
      UPDATE shop_orders SET status = 'failed', error = ${message}, updated_at = NOW()
      WHERE id = ${order.id} RETURNING *`) as ShopOrder[];
    return updated;
  }
}

/** Records a Printful shipment (latest package wins for the tracking columns). */
export async function markOrderShipped(id: number, shipment: ShipmentInfo) {
  await ensureShopTables();
  const [order] = (await dbQuery`
    UPDATE shop_orders SET
      status = 'shipped',
      tracking_number = ${shipment.trackingNumber || null},
      tracking_url = ${shipment.trackingUrl || null},
      shipped_at = COALESCE(shipped_at, NOW()),
      updated_at = NOW()
    WHERE id = ${id} AND status IN ('paid', 'submitted', 'failed', 'shipped')
    RETURNING *`) as ShopOrder[];
  return order ?? null;
}

export async function sendShippedEmail(order: ShopOrder, shipment: ShipmentInfo) {
  if (!isMailConfigured() || !order.email) return;
  try {
    await sendMail({
      to: order.email,
      ...orderShippedEmail({
        locale: order.locale,
        name: order.name,
        orderId: order.id,
        carrier: shipment.carrier,
        trackingNumber: shipment.trackingNumber,
        trackingUrl: shipment.trackingUrl,
      }),
      idempotencyKey: `order-${order.id}-shipped-${shipment.id}`,
    });
  } catch (error) {
    console.error("shop shipped email:", error);
  }
}

export async function getOrder(id: number) {
  const [order] = (await dbQuery`SELECT * FROM shop_orders WHERE id = ${id}`) as ShopOrder[];
  return order ?? null;
}

export async function listOrders() {
  await ensureShopTables();
  return (await dbQuery`SELECT * FROM shop_orders WHERE status <> 'pending' OR created_at > NOW() - INTERVAL '2 days'
                        ORDER BY created_at DESC LIMIT 200`) as ShopOrder[];
}

function orderLines(order: ShopOrder, locale: string) {
  return order.items.map((l) => `${l.quantity} × ${l.name} — ${formatEuro(l.unitCents * l.quantity, locale)}`);
}

export async function sendOrderEmails(order: ShopOrder) {
  if (!isMailConfigured()) return;
  const a = order.shipping_address;
  const address = a ? [a.name, a.address1, a.address2, `${a.zip} ${a.city}`, a.country_code].filter(Boolean).join("\n") : "—";
  const totals = (locale: string) => [
    `Subtotal: ${formatEuro(order.subtotal_cents, locale)}`,
    `Shipping: ${formatEuro(order.shipping_cents, locale)}`,
    `Total: ${formatEuro(order.total_cents, locale)}`,
  ];

  try {
    await sendMail({
      subject: `Das House shop order #${order.id} (${order.status})`,
      text: [
        `Order #${order.id} — status: ${order.status}`,
        order.printful_order_id ? `Printful order: ${order.printful_order_id}` : `Printful error: ${order.error ?? "—"}`,
        `Customer: ${order.name} <${order.email}> ${order.phone}`,
        "",
        ...orderLines(order, "de"),
        "",
        ...totals("de"),
        "",
        "Ship to:",
        address,
      ].join("\n"),
      replyTo: order.email || undefined,
      idempotencyKey: `order-${order.id}-owner-${order.status}`,
    });
  } catch (error) {
    console.error("shop owner email:", error);
  }

  if (!order.email) return;
  const locale = order.locale;
  try {
    await sendMail({
      to: order.email,
      ...orderEmail({
        locale,
        name: order.name,
        orderId: order.id,
        lines: order.items.map((l) => ({ label: `${l.quantity} × ${l.name}`, total: formatEuro(l.unitCents * l.quantity, locale) })),
        subtotal: formatEuro(order.subtotal_cents, locale),
        shipping: formatEuro(order.shipping_cents, locale),
        total: formatEuro(order.total_cents, locale),
        address,
      }),
      idempotencyKey: `order-${order.id}-customer`,
    });
  } catch (error) {
    console.error("shop customer email:", error);
  }
}
