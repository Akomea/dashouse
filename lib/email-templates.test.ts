import assert from "node:assert/strict";
import test from "node:test";
import { escapeHtml, orderEmail, voucherEmail } from "./email-templates.ts";

const base = {
  locale: "de",
  buyerName: "Anna <b>",
  code: "DH-ABCD-EFGH",
  amount: "€ 50,00",
  recipientName: "Max & Co",
  message: "Alles Gute <script>alert(1)</script>",
  link: "https://dashouse.at/gutschein/success?session_id=cs_test_1&x=1",
};

test("escapeHtml escapes markup characters", () => {
  assert.equal(escapeHtml(`<a href="x">'&'</a>`), "&lt;a href=&quot;x&quot;&gt;&#39;&amp;&#39;&lt;/a&gt;");
});

test("voucher email escapes user input in html", () => {
  const { html } = voucherEmail(base);
  assert.ok(!html.includes("<script>"));
  assert.ok(html.includes("&lt;script&gt;"));
  assert.ok(html.includes("Anna &lt;b&gt;"));
  assert.ok(html.includes("Max &amp; Co"));
});

test("voucher email contains code and success link in html and text", () => {
  const { html, text } = voucherEmail(base);
  assert.ok(html.includes(base.code));
  assert.ok(text.includes(base.code));
  assert.ok(html.includes(escapeHtml(base.link)));
  assert.ok(text.includes(base.link));
});

test("voucher email includes QR image only when a cid is given", () => {
  assert.ok(!voucherEmail(base).html.includes("cid:"));
  assert.ok(voucherEmail({ ...base, qrCid: "voucher-qr" }).html.includes(`src="cid:voucher-qr"`));
});

test("voucher email includes unsubscribe link only when provided", () => {
  const url = "https://dashouse.at/api/newsletter/unsubscribe?token=abc";
  assert.ok(!voucherEmail(base).html.includes("unsubscribe"));
  assert.ok(!voucherEmail(base).text.includes("unsubscribe"));
  const withUrl = voucherEmail({ ...base, unsubscribeUrl: url });
  assert.ok(withUrl.html.includes(url));
  assert.ok(withUrl.text.includes(url));
});

test("voucher email subject follows locale", () => {
  assert.equal(voucherEmail(base).subject, "Dein Das House Gutschein (€ 50,00)");
  assert.equal(voucherEmail({ ...base, locale: "en", amount: "€50.00" }).subject, "Your Das House gift voucher (€50.00)");
});

test("order email renders lines, totals and escaped address", () => {
  const { subject, html, text } = orderEmail({
    locale: "en",
    name: "Jo",
    orderId: 42,
    lines: [{ label: "2 × Tote <bag>", total: "€40.00" }],
    subtotal: "€40.00",
    shipping: "€5.00",
    total: "€45.00",
    address: "Jo\nMain St 1\n1060 Vienna",
  });
  assert.equal(subject, "Thanks for your Das House order (#42)");
  assert.ok(html.includes("2 × Tote &lt;bag&gt;"));
  assert.ok(html.includes("€45.00"));
  assert.ok(html.includes("Main St 1<br>1060 Vienna"));
  assert.ok(text.includes("Total: €45.00"));
});
