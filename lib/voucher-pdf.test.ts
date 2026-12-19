import assert from "node:assert/strict";
import test from "node:test";
import QRCode from "qrcode";
import { designs } from "./vouchers.ts";
import { voucherPdf } from "./voucher-pdf.ts";

const code = "DH-ABCD-2345";

test("all voucher designs print on one page in both languages", async () => {
  const qr = await QRCode.toBuffer(code, { width: 280, margin: 4 });
  for (const design of [...designs, "legacy"] as const) {
    for (const locale of ["de", "en"]) {
      const pdf = await voucherPdf({
        design, locale, code, amount_cents: 30000,
        recipient_name: "Jürgen".repeat(20),
        sender: "Zoë ".repeat(30),
        message: locale === "de" ? "W".repeat(300) : "A\n".repeat(150),
      }, qr);
      const data = pdf.toString("latin1");
      assert.ok(data.startsWith("%PDF-"));
      assert.equal(data.match(/\/Type \/Page\b/g)?.length, 1, design);
      assert.ok(data.includes("/Width 280"), "QR image missing");
      assert.ok(data.includes("/Width 720"), "Cat illustration missing");
      assert.ok(data.trimEnd().endsWith("%%EOF"));
    }
  }
});
