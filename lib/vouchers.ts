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
  const raw = input.toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/^DH/, "");
  return raw.length === 8 ? `DH-${raw.slice(0, 4)}-${raw.slice(4)}` : input.trim().toUpperCase();
}

export const voucherCheckoutSchema = z.object({
  amount: z.number().int().min(VOUCHER_MIN_EUR).max(VOUCHER_MAX_EUR),
  recipientName: z.string().trim().max(120).optional().default(""),
  message: z.string().trim().max(300).optional().default(""),
  newsletter: z.boolean().optional().default(false),
  locale: z.enum(["de", "en"]).optional().default("de"),
});

export type VoucherCheckoutInput = z.infer<typeof voucherCheckoutSchema>;

export type Voucher = {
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
  return new Intl.NumberFormat(locale === "en" ? "en-IE" : "de-AT", { style: "currency", currency: "EUR" }).format(cents / 100);
}
