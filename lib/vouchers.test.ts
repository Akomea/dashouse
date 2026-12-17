import assert from "node:assert/strict";
import test from "node:test";
import { subscribersToCsv, newsletterSchema } from "./newsletter.ts";
import {
  VOUCHER_CODE_PATTERN,
  formatVoucherAmount,
  generateVoucherCode,
  normalizeVoucherCode,
  voucherCheckoutSchema,
} from "./vouchers.ts";

test("generates codes in the DH-XXXX-XXXX format without look-alike characters", () => {
  for (let i = 0; i < 500; i++) {
    const code = generateVoucherCode();
    assert.match(code, VOUCHER_CODE_PATTERN);
    assert.doesNotMatch(code.slice(3), /[01IO]/);
  }
});

test("generated codes are effectively unique", () => {
  const codes = new Set(Array.from({ length: 5000 }, () => generateVoucherCode()));
  assert.equal(codes.size, 5000);
});

test("uses the injected picker for deterministic codes", () => {
  assert.equal(generateVoucherCode(() => 0), "DH-AAAA-AAAA");
  assert.equal(generateVoucherCode((max) => max - 1), "DH-9999-9999");
});

test("normalizes codes typed by staff", () => {
  assert.equal(normalizeVoucherCode("dh-abcd-efgh"), "DH-ABCD-EFGH");
  assert.equal(normalizeVoucherCode("DH ABCD EFGH"), "DH-ABCD-EFGH");
  assert.equal(normalizeVoucherCode("abcdefgh"), "DH-ABCD-EFGH");
  assert.equal(normalizeVoucherCode("dh-abc"), "DH-ABC");
});

test("validates voucher amounts and trims text", () => {
  assert.equal(voucherCheckoutSchema.safeParse({ amount: 9 }).success, false);
  assert.equal(voucherCheckoutSchema.safeParse({ amount: 301 }).success, false);
  assert.equal(voucherCheckoutSchema.safeParse({ amount: 25.5 }).success, false);
  assert.equal(voucherCheckoutSchema.safeParse({ amount: "25" }).success, false);
  const parsed = voucherCheckoutSchema.parse({ amount: 50, recipientName: "  Anna ", message: " Hi " });
  assert.deepEqual(parsed, { amount: 50, recipientName: "Anna", message: "Hi", newsletter: false, locale: "de" });
  assert.equal(voucherCheckoutSchema.safeParse({ amount: 50, message: "x".repeat(301) }).success, false);
});

test("formats voucher amounts in euros", () => {
  assert.match(formatVoucherAmount(2500, "de"), /25,00/);
  assert.match(formatVoucherAmount(2500, "de"), /€/);
  assert.match(formatVoucherAmount(2500, "en"), /€\s?25\.00/);
});

test("newsletter requires explicit consent and a valid email", () => {
  assert.equal(newsletterSchema.safeParse({ email: "a@b.at" }).success, false);
  assert.equal(newsletterSchema.safeParse({ email: "a@b.at", consent: false }).success, false);
  assert.equal(newsletterSchema.safeParse({ email: "nope", consent: true }).success, false);
  assert.equal(newsletterSchema.parse({ email: " Anna@Example.AT ", consent: true }).email, "anna@example.at");
});

test("exports subscribers as CSV with escaping and formula protection", () => {
  const csv = subscribersToCsv(
    [
      { email: "a@b.at", locale: "de", source: "footer", consent_at: "2026-12-16T10:00:00Z", unsubscribe_token: "abc" },
      { email: "=evil@b.at", locale: "en", source: 'x,"y"', consent_at: "2026-12-16T10:00:00Z", unsubscribe_token: "def" },
    ],
    "https://dashouse.at"
  );
  const lines = csv.split("\n");
  assert.equal(lines[0], "email,locale,source,consent_at,unsubscribe_url");
  assert.equal(lines[1], "a@b.at,de,footer,2026-12-16T10:00:00.000Z,https://dashouse.at/api/newsletter/unsubscribe?token=abc");
  assert.ok(lines[2].startsWith(`'=evil@b.at,en,"x,""y""",`));
});
