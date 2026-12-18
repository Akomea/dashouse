import { z } from "zod";

export const VOUCHER_PRESETS_EUR = [15, 25, 50, 75, 100] as const;
export const VOUCHER_MIN_EUR = 10;
export const VOUCHER_MAX_EUR = 300;
export const VOUCHER_STATUSES = ["pending", "active", "redeemed", "cancelled"] as const;
export type VoucherStatus = (typeof VOUCHER_STATUSES)[number];

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const VOUCHER_CODE_PATTERN = /^DH-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/;

const secureRandomIndex = (max: number) => crypto.getRandomValues(new Uint8Array(1))[0] % max;

export function generateVoucherCode(pick: (max: number) => number = secureRandomIndex) {
  const block = () => Array.from({ length: 4 }, () => CODE_ALPHABET[pick(CODE_ALPHABET.length)]).join("");
  return `DH-${block()}-${block()}`;
}

export function normalizeVoucherCode(input: string) {
  const raw = input
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, "")
    .replace(/^DH/, "");
  return raw.length === 8 ? `DH-${raw.slice(0, 4)}-${raw.slice(4)}` : input.trim().toUpperCase();
}

// Artwork IDs are immutable. Add a new ID and keep its predecessor for reprints.
export const seasons = ["valentine", "spring", "summer", "autumn", "christmas", "evergreen"] as const;
export const designs = ["classic", "playful", ...seasons] as const;
export type Design = (typeof designs)[number];

export function viennaDate(now = new Date()) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Vienna",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

export function seasonalDesign(override: unknown, now = new Date()): Design {
  if (seasons.some((s) => s === override)) return override as Design;
  const month = Number(viennaDate(now).slice(5, 7));
  return month <= 2
    ? "valentine"
    : month <= 5
      ? "spring"
      : month <= 8
        ? "summer"
        : month <= 10
          ? "autumn"
          : "christmas";
}

// Vienna changes offset before 08:00. Measure the local hour at 08:00 UTC on the same day.
export function sendAt(day: string) {
  const utc = new Date(day + "T08:00:00Z");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(+utc) || utc.toISOString().slice(0, 10) !== day) return null;
  const hour = Number(
    new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Vienna", hour: "2-digit", hourCycle: "h23" }).format(utc),
  );
  utc.setUTCHours(16 - hour);
  return utc.toISOString();
}

export function deliveryLabel(date: string | null, locale: string) {
  return date
    ? new Intl.DateTimeFormat(locale === "de" ? "de-AT" : "en-GB", {
        timeZone: "Europe/Vienna",
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(date)) + (locale === "de" ? " (Wien)" : " (Vienna)")
    : locale === "de"
      ? "Sofort"
      : "Immediately";
}

export const campaignSources = [
  "home_section:evergreen",
  "home_section:christmas",
  "home_box:christmas",
  "adopt_box:christmas",
] as const;
export type CampaignSource = (typeof campaignSources)[number];
export function parseCampaign(value: unknown): CampaignSource | undefined {
  return campaignSources.find((s) => s === value);
}

// Daily retries cannot guarantee timed gifts. Keep existing orders readable.
export const scheduledGiftsEnabled = false;

export const voucherCheckoutSchema = z
  .object({
    campaign: z.preprocess(parseCampaign, z.enum(campaignSources).optional()),
    design: z.enum(designs).default("classic"),
    sender: z.string().trim().max(120).default(""),
    delivery: z.enum(["self", "direct", "scheduled"]).default("self"),
    email: z.string().trim().email().max(254).optional(),
    date: z.string().optional(),
    amount: z.number().int().min(VOUCHER_MIN_EUR).max(VOUCHER_MAX_EUR),
    recipientName: z.string().trim().max(120).optional().default(""),
    message: z.string().trim().max(300).optional().default(""),
    newsletter: z.boolean().optional().default(false),
    locale: z.enum(["de", "en"]).optional().default("de"),
  })
  .refine((i) => (i.delivery === "self" ? !i.email : !!i.email))
  .refine((i) => (i.delivery === "scheduled" ? scheduledGiftsEnabled && !!i.date && !!sendAt(i.date) && i.date > viennaDate() : !i.date));

export type VoucherCheckoutInput = z.infer<typeof voucherCheckoutSchema>;

export type Voucher = {
  campaign_placement: string | null;
  campaign_variant: string | null;
  design: Design | "legacy";
  sender: string;
  delivery: "self" | "direct" | "scheduled";
  recipient_email: string | null;
  send_at: string | null;
  gift_token: string | null;
  delivery_state?: string;
  confirmation_state?: string;
  id: number;
  code: string;
  amount_cents: number;
  status: VoucherStatus;
  stripe_session_id: string | null;
  buyer_name: string;
  buyer_email: string;
  recipient_name: string;
  message: string;
  locale: string;
  redeemed_at: string | null;
  redeemed_note: string;
  created_at: string;
  expires_at: string | null;
};

export function formatVoucherAmount(cents: number, locale: string) {
  return new Intl.NumberFormat(locale === "en" ? "en-IE" : "de-AT", {
    style: "currency",
    currency: "EUR",
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function publicVoucher(v: Voucher, recipient = false) {
  if (v.status === "pending") return { status: v.status };
  const direct = v.delivery !== "self";
  return {
    status: v.status,
    amount_cents: v.amount_cents,
    recipient_name: v.recipient_name,
    message: v.message,
    sender: v.sender,
    design: v.design,
    ...(direct && !recipient
      ? { delivery: v.delivery, send_at: v.send_at, recipient_email: v.recipient_email }
      : { code: v.code }),
  };
}
