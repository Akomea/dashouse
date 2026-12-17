import type { PrintfulRecipient } from "@/lib/shop";

const BASE_URL = "https://api.printful.com";

export type PrintfulSyncProductSummary = {
  id: number;
  name: string;
  thumbnail_url: string | null;
  is_ignored: boolean;
};

export type PrintfulSyncVariant = {
  id: number;
  name: string;
  variant_id: number;
  retail_price: string;
  currency: string;
  is_ignored: boolean;
  size?: string | null;
  color?: string | null;
  availability_status?: string;
  product?: { image?: string };
  files?: { type: string; preview_url?: string | null; thumbnail_url?: string | null }[];
};

export type PrintfulSyncProduct = {
  sync_product: PrintfulSyncProductSummary;
  sync_variants: PrintfulSyncVariant[];
};

export type PrintfulShippingRate = {
  id: string;
  name: string;
  rate: string;
  currency: string;
  minDeliveryDays?: number;
  maxDeliveryDays?: number;
};

export type PrintfulOrderInput = {
  external_id: string;
  shipping: string;
  recipient: PrintfulRecipient;
  items: { sync_variant_id: number; quantity: number; retail_price: string }[];
  retail_costs: { currency: string; subtotal: string; shipping: string; total: string };
};

export function isPrintfulConfigured() {
  return Boolean(process.env.PRINTFUL_API_TOKEN?.trim());
}

async function printful<T>(path: string, init?: { method?: string; body?: unknown }): Promise<{ result: T; paging?: { total: number } }> {
  const token = process.env.PRINTFUL_API_TOKEN?.trim();
  if (!token) throw new Error("PRINTFUL_API_TOKEN is required");
  const headers: Record<string, string> = { Authorization: `Bearer ${token}`, "Content-Type": "application/json" };
  const storeId = process.env.PRINTFUL_STORE_ID?.trim();
  if (storeId) headers["X-PF-Store-Id"] = storeId;

  const res = await fetch(`${BASE_URL}${path}`, {
    method: init?.method ?? "GET",
    headers,
    body: init?.body === undefined ? undefined : JSON.stringify(init.body),
    cache: "no-store",
  });
  const data = (await res.json().catch(() => ({}))) as {
    result?: T;
    paging?: { total: number };
    error?: { message?: string };
  };
  if (!res.ok) {
    const message = data.error?.message || (typeof data.result === "string" ? data.result : "") || `HTTP ${res.status}`;
    throw new Error(`Printful: ${message}`);
  }
  return { result: data.result as T, paging: data.paging };
}

export async function listSyncProducts() {
  const all: PrintfulSyncProductSummary[] = [];
  for (let offset = 0; ; offset += 100) {
    const { result, paging } = await printful<PrintfulSyncProductSummary[]>(`/store/products?limit=100&offset=${offset}`);
    all.push(...result);
    if (!paging || all.length >= paging.total || result.length === 0) break;
  }
  return all;
}

export async function getSyncProduct(id: number) {
  return (await printful<PrintfulSyncProduct>(`/store/products/${id}`)).result;
}

export async function getShippingRates(country: string, items: { variant_id: string; quantity: number }[]) {
  const { result } = await printful<PrintfulShippingRate[]>("/shipping/rates", {
    method: "POST",
    body: { recipient: { country_code: country }, items, currency: "EUR" },
  });
  return result;
}

export async function createOrder(order: PrintfulOrderInput, confirm: boolean) {
  const { result } = await printful<{ id: number; status: string }>(`/orders${confirm ? "?confirm=true" : ""}`, {
    method: "POST",
    body: order,
  });
  return result;
}

/** Printful keeps a single webhook URL per store; this replaces any existing configuration. */
export async function setWebhook(url: string, types: string[]) {
  const { result } = await printful<{ url: string; types: string[] }>("/webhooks", { method: "POST", body: { url, types } });
  return result;
}
