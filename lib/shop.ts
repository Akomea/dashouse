import { z } from "zod";

export const EU_COUNTRIES = [
  "AT", "BE", "BG", "HR", "CY", "CZ", "DK", "EE", "FI", "FR", "DE", "GR", "HU", "IE",
  "IT", "LV", "LT", "LU", "MT", "NL", "PL", "PT", "RO", "SK", "SI", "ES", "SE",
] as const;

export type EuCountry = (typeof EU_COUNTRIES)[number];

export const SHOP_CURRENCY = "EUR";
export const MAX_QUANTITY = 20;
export const ORDER_STATUSES = ["pending", "paid", "submitted", "failed", "shipped", "canceled"] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const cartItemSchema = z.object({
  variantId: z.number().int().positive(),
  quantity: z.number().int().min(1).max(MAX_QUANTITY),
});

export const quoteSchema = z.object({
  country: z.enum(EU_COUNTRIES),
  items: z.array(cartItemSchema).min(1).max(50),
  locale: z.enum(["de", "en"]).optional().default("de"),
});

export type QuoteInput = z.infer<typeof quoteSchema>;
export type CartItemInput = z.infer<typeof cartItemSchema>;

export type ShopVariantRow = {
  id: number;
  item_id: number;
  item_name: string;
  item_active: boolean;
  printful_sync_variant_id: number;
  printful_variant_id: number | null;
  name: string;
  retail_price_cents: number;
  currency: string;
  image_url: string;
  available: boolean;
};

export type ShopItemVariant = {
  id: number;
  name: string;
  size: string | null;
  color: string | null;
  price_cents: number;
  image_url: string;
};

export type ShopItem = {
  id: number;
  name: string;
  description: string | null;
  image_url: string;
  active: boolean;
  sort_order: number;
  source: "manual" | "printful";
  price_from_cents: number | null;
  variants: ShopItemVariant[];
};

export const isBuyable = (item: Pick<ShopItem, "source" | "variants">) =>
  item.source === "printful" && item.variants.length > 0;

const UMLAUTS: Record<string, string> = { ä: "ae", ö: "oe", ü: "ue", ß: "ss" };

export function productSlug(item: Pick<ShopItem, "id" | "name">) {
  const name = item.name
    .toLowerCase()
    .replace(/[äöüß]/g, (c) => UMLAUTS[c])
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return name ? `${item.id}-${name}` : String(item.id);
}

export function parseProductId(slug: string) {
  const match = /^(\d+)(?:-|$)/.exec(slug);
  const id = match ? Number(match[1]) : NaN;
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

function unique(values: (string | null | undefined)[]) {
  return [...new Set(values.filter((v): v is string => Boolean(v)))];
}

export function variantOptions(variants: Pick<ShopItemVariant, "color" | "size">[]) {
  return { colors: unique(variants.map((v) => v.color)), sizes: unique(variants.map((v) => v.size)) };
}

export function productImages(item: Pick<ShopItem, "image_url" | "variants">) {
  return unique([item.image_url, ...item.variants.map((v) => v.image_url)]);
}

export type PricedLine = {
  variantId: number;
  syncVariantId: number;
  catalogVariantId: number | null;
  name: string;
  imageUrl: string;
  quantity: number;
  unitCents: number;
};

export class CartError extends Error {
  code: "UNAVAILABLE" | "INVALID";
  constructor(message: string, code: "UNAVAILABLE" | "INVALID" = "INVALID") {
    super(message);
    this.code = code;
  }
}

/** Prices a cart strictly from DB rows; client-supplied prices are never used. */
export function priceCart(items: CartItemInput[], variants: ShopVariantRow[]) {
  const merged = new Map<number, number>();
  for (const { variantId, quantity } of items) {
    merged.set(variantId, (merged.get(variantId) ?? 0) + quantity);
  }
  const byId = new Map(variants.map((v) => [Number(v.id), v]));
  const lines: PricedLine[] = [];
  for (const [variantId, quantity] of merged) {
    const v = byId.get(variantId);
    if (!v || !v.available || !v.item_active) {
      throw new CartError(`Variant ${variantId} is not available`, "UNAVAILABLE");
    }
    if (quantity > MAX_QUANTITY) throw new CartError(`Quantity for variant ${variantId} exceeds ${MAX_QUANTITY}`);
    if (v.currency.toUpperCase() !== SHOP_CURRENCY) throw new CartError(`Variant ${variantId} is not priced in EUR`);
    lines.push({
      variantId,
      syncVariantId: Number(v.printful_sync_variant_id),
      catalogVariantId: v.printful_variant_id === null ? null : Number(v.printful_variant_id),
      name: v.name || v.item_name,
      imageUrl: v.image_url,
      quantity,
      unitCents: Number(v.retail_price_cents),
    });
  }
  const subtotalCents = lines.reduce((sum, l) => sum + l.unitCents * l.quantity, 0);
  return { lines, subtotalCents };
}

export function toCents(amount: string | number | null | undefined) {
  const n = typeof amount === "number" ? amount : Number.parseFloat(amount ?? "");
  return Number.isFinite(n) ? Math.round(n * 100) : 0;
}

export function centsToAmount(cents: number) {
  return (cents / 100).toFixed(2);
}

export function formatEuro(cents: number, locale = "de") {
  return new Intl.NumberFormat(locale === "en" ? "en-IE" : "de-AT", { style: "currency", currency: SHOP_CURRENCY }).format(
    cents / 100
  );
}

export type StripeAddressLike = {
  line1?: string | null;
  line2?: string | null;
  city?: string | null;
  state?: string | null;
  postal_code?: string | null;
  country?: string | null;
};

export type PrintfulRecipient = {
  name: string;
  address1: string;
  address2?: string;
  city: string;
  state_code?: string;
  country_code: string;
  zip: string;
  email?: string;
  phone?: string;
};

export function toPrintfulRecipient(input: {
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  address?: StripeAddressLike | null;
}): PrintfulRecipient {
  const a = input.address ?? {};
  if (!input.name || !a.line1 || !a.city || !a.postal_code || !a.country) {
    throw new CartError("Incomplete shipping address");
  }
  const recipient: PrintfulRecipient = {
    name: input.name,
    address1: a.line1,
    city: a.city,
    country_code: a.country.toUpperCase(),
    zip: a.postal_code,
  };
  if (a.line2) recipient.address2 = a.line2;
  if (a.state) recipient.state_code = a.state;
  if (input.email) recipient.email = input.email;
  if (input.phone) recipient.phone = input.phone;
  return recipient;
}
