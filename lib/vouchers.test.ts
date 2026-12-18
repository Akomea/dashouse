import assert from "node:assert/strict";
import test from "node:test";
import { subscribersToCsv, newsletterSchema } from "./newsletter.ts";
import {
  type Voucher,
  seasonalDesign,
  sendAt,
  publicVoucher,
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
  assert.equal(
    generateVoucherCode(() => 0),
    "DH-AAAA-AAAA",
  );
  assert.equal(
    generateVoucherCode((max) => max - 1),
    "DH-9999-9999",
  );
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
  assert.deepEqual(parsed, {
    design: "classic",
    sender: "",
    delivery: "self",
    amount: 50,
    recipientName: "Anna",
    message: "Hi",
    newsletter: false,
    locale: "de",
  });
  assert.equal(voucherCheckoutSchema.safeParse({ amount: 50, message: "x".repeat(301) }).success, false);
});

test("formats voucher amounts in euros", () => {
  assert.match(formatVoucherAmount(2500, "de"), /^€\s?25$/);
  assert.match(formatVoucherAmount(2500, "de"), /€/);
  assert.match(formatVoucherAmount(2500, "en"), /^€\s?25$/);
  assert.match(formatVoucherAmount(2550, "de"), /25,50/);
  assert.equal(formatVoucherAmount(2512, "en"), "€25.12");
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
      {
        email: "=evil@b.at",
        locale: "en",
        source: 'x,"y"',
        consent_at: "2026-12-16T10:00:00Z",
        unsubscribe_token: "def",
      },
    ],
    "https://dashouse.at",
  );
  const lines = csv.split("\n");
  assert.equal(lines[0], "email,locale,source,consent_at,unsubscribe_url");
  assert.equal(
    lines[1],
    "a@b.at,de,footer,2026-12-16T10:00:00.000Z,https://dashouse.at/api/newsletter/unsubscribe?token=abc",
  );
  assert.ok(lines[2].startsWith(`'=evil@b.at,en,"x,""y""",`));
});

test("08:00 Vienna stays local across daylight saving transitions", () => {
  assert.equal(sendAt("2027-03-27"), "2027-03-27T07:00:00.000Z");
  assert.equal(sendAt("2027-03-28"), "2027-03-28T06:00:00.000Z");
  assert.equal(sendAt("2027-10-31"), "2027-10-31T07:00:00.000Z");
  assert.equal(sendAt("2027-02-29"), null);
});
test("Vienna calendar rolls over locally and honours the saved override", () => {
  const instant = new Date("2026-10-31T23:30Z");
  assert.equal(seasonalDesign("auto", instant), "christmas");
  assert.equal(seasonalDesign("summer", instant), "summer");
});
test("checkout allows immediate delivery but rejects scheduled gifts even with a valid date", () => {
  const valid = {
    amount: 10,
    design: "christmas",
    delivery: "direct",
    email: "gift@example.org",
  };
  assert.ok(voucherCheckoutSchema.safeParse(valid).success);
  assert.ok(voucherCheckoutSchema.safeParse({ amount: 10, delivery: "self" }).success);
  for (const edit of [
    { delivery: "scheduled", date: "2099-12-24" },
    { delivery: "scheduled" },
    { email: undefined },
    { email: "no" },
    { delivery: "self" },
    { date: "2099-12-24" },
    { sender: "a".repeat(121) },
    { design: "invalid" },
  ])
    assert.equal(voucherCheckoutSchema.safeParse({ ...valid, ...edit }).success, false);
});
test("buyer responses never expose a direct gift code or private print link", () => {
  const row = {
    status: "active",
    delivery: "scheduled",
    code: "SECRET",
    gift_token: "PRIVATE",
    stripe_session_id: "BUYER",
    recipient_email: "gift@example.org",
    design: "christmas",
  } as Voucher;
  for (const delivery of ["scheduled", "direct"] as const) {
    const response = JSON.stringify(publicVoucher({ ...row, delivery }));
    assert.doesNotMatch(response, /SECRET|PRIVATE|BUYER/);
    assert.match(response, /christmas/);
  }
  assert.doesNotMatch(JSON.stringify(publicVoucher(row, true)), /BUYER|PRIVATE|@/);
  assert.match(JSON.stringify(publicVoucher(row, true)), /SECRET/);
  assert.match(JSON.stringify(publicVoucher({ ...row, delivery: "self" })), /SECRET/);
  assert.deepEqual(publicVoucher({ ...row, status: "pending" }), { status: "pending" });
});

test("checkout accepts only known campaign placements and variants", () => {
  for (const campaign of [
    "home_box:christmas",
    "adopt_box:christmas",
    "home_section:christmas",
    "home_section:evergreen",
  ]) {
    assert.equal(voucherCheckoutSchema.parse({ amount: 50, campaign }).campaign, campaign);
  }
  for (const campaign of [null, {}, "adopt_box:evergreen", "home_section:unknown", "buyer@example.org"]) {
    assert.equal(voucherCheckoutSchema.parse({ amount: 50, campaign }).campaign, undefined);
  }
});
