import assert from "node:assert/strict";
import test from "node:test";
import {
  adoptionConfirmationEmail,
  adoptionTeamNotificationEmail,
  escapeHtml,
  messageReceivedEmail,
  newsletterWelcomeEmail,
  orderEmail,
  orderShippedEmail,
  voucherEmail,
  voucherConfirmation,
  voucherRedeemedEmail,
} from "./email-templates.ts";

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

test("shared email header shows the centered signboard instead of plain text", () => {
  for (const html of [
    adoptionConfirmationEmail({ locale: "en", name: "Jo" }).html,
    voucherEmail(base).html,
    newsletterWelcomeEmail({ locale: "de", unsubscribeUrl: "https://dashouse.at/unsubscribe" }).html,
  ]) {
    assert.match(
      html,
      /<td align="center"[^>]*>\s*<img src="https:\/\/dashouse\.at\/email-signboard\.png" width="180" height="173" alt="Das House"/,
    );
  }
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
  assert.equal(
    voucherEmail({ ...base, locale: "en", amount: "€50.00" }).subject,
    "Your Das House gift voucher (€50.00)",
  );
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

test("adoption confirmation follows locale and escapes the name", () => {
  const de = adoptionConfirmationEmail({ locale: "de", name: "Eva <i>" });
  assert.equal(de.subject, "Wir haben deinen Katzen-Adoptionsantrag erhalten — Das House");
  assert.ok(de.html.includes("Hallo Eva &lt;i&gt;,"));
  assert.ok(de.text.startsWith("Hallo Eva <i>,"));
  assert.equal(
    adoptionConfirmationEmail({ locale: "en", name: "Eva" }).subject,
    "We received your cat adoption application — Das House",
  );
});

test("adoption team notification links to the admin panel without personal details", () => {
  const link = "https://dashouse.at/admin/adoptions?id=12&x=1";
  const { subject, html, text } = adoptionTeamNotificationEmail({ id: 12, name: "Eva <i>", cats: "Mia", link });
  assert.equal(subject, "Das House · New adoption application · #12");
  assert.ok(html.includes("Eva &lt;i&gt;"));
  assert.ok(html.includes(`href="${escapeHtml(link)}"`));
  assert.ok(html.includes("Open application"));
  assert.ok(text.includes(`Open application: ${link}`));
  assert.ok(text.includes("Cat(s) of interest: Mia"));
  assert.match(html, /email-signboard\.png/);
});

test("newsletter welcome includes the unsubscribe link in html and text", () => {
  const url = "https://dashouse.at/api/newsletter/unsubscribe?token=abc&x=1";
  const { subject, html, text } = newsletterWelcomeEmail({ locale: "en", unsubscribeUrl: url });
  assert.equal(subject, "Welcome to the Das House newsletter");
  assert.ok(html.includes(escapeHtml(url)));
  assert.ok(text.includes(url));
});

test("message received email quotes the escaped message and varies by kind", () => {
  const contact = messageReceivedEmail({ locale: "de", name: "Jo", kind: "contact", message: "Hi <b>\nZeile 2" });
  assert.equal(contact.subject, "Wir haben deine Nachricht erhalten — Das House");
  assert.ok(contact.html.includes("Hi &lt;b&gt;<br>Zeile 2"));
  assert.ok(contact.text.includes("Zeile 2"));
  assert.equal(
    messageReceivedEmail({ locale: "en", kind: "feedback", message: "x" }).subject,
    "Thanks for your feedback — Das House",
  );
});

test("shipped email shows tracking button only when a url is given", () => {
  const base = { locale: "en", name: "Jo", orderId: 7, carrier: "DHL", trackingNumber: "123" };
  const without = orderShippedEmail(base);
  assert.equal(without.subject, "Your Das House order is on its way (#7)");
  assert.ok(without.html.includes("123"));
  assert.ok(!without.html.includes("Track your package"));
  const withUrl = orderShippedEmail({ ...base, trackingUrl: "https://track.example/123?a=1&b=2" });
  assert.ok(withUrl.html.includes("https://track.example/123?a=1&amp;b=2"));
  assert.ok(withUrl.text.includes("Track your package: https://track.example/123?a=1&b=2"));
});

test("voucher redeemed email mentions code and amount", () => {
  const { subject, text } = voucherRedeemedEmail({
    locale: "de",
    buyerName: "Anna",
    code: "DH-ABCD-EFGH",
    amount: "€ 50,00",
    recipientName: "Max",
  });
  assert.equal(subject, "Dein Das House Gutschein wurde eingelöst (DH-ABCD-EFGH)");
  assert.ok(text.includes("€ 50,00 für Max"));
});

test("direct gift confirmation escapes preview text and contains no redemption details", () => {
  const preview = voucherConfirmation({
    locale: "de",
    email: "gift@example.org",
    name: base.recipientName,
    sender: "<cat>",
    message: base.message,
    when: "08:00",
    design: "summer",
    amount: base.amount,
  });
  assert.match(preview.html, /&lt;cat&gt;/);
  assert.doesNotMatch(preview.html, /<script>|session_id|gift=|voucher-qr/);
  const gift = voucherEmail({ ...base, gift: true, sender: "Susi", design: "summer" });
  assert.match(gift.text, /Von: Susi/);
  assert.doesNotMatch(gift.text, /danke für deinen Gutschein-Kauf/);
});

test("voucher emails explain mobile redemption and mention the PDF only when attached", () => {
  for (const locale of ["de", "en"]) {
    const email = voucherEmail({ ...base, locale, pdfAttached: true });
    for (const body of [email.text, email.html]) {
      assert.match(body, /PDF/);
      assert.match(body, locale === "de" ? /auf deinem Handy/ : /on your phone/);
      assert.doesNotMatch(body, /ausdrucken|print voucher|printable version/i);
    }
    assert.doesNotMatch(voucherEmail({ ...base, locale }).text, /PDF/);
  }
});

test("voucher emails only offer Wallet when a pass link is provided", () => {
  assert.doesNotMatch(voucherEmail(base).html, /Apple Wallet/);
  const walletLink = "https://dashouse.at/api/vouchers/session?format=pkpass&gift=test";
  for (const locale of ["de", "en"]) {
    const email = voucherEmail({ ...base, locale, walletLink });
    assert.ok(email.text.includes(walletLink));
    assert.ok(email.html.includes(escapeHtml(walletLink)));
    assert.ok(email.html.includes(locale === "de" ? "Zu Apple Wallet hinzufügen" : "Add to Apple Wallet"));
  }
});
