// Sends a sample voucher email through sendMail(). No DB or Stripe access.
// Usage: node --experimental-strip-types scripts/test-resend.mts [recipient]
import QRCode from "qrcode";
import { voucherEmail } from "../lib/email-templates.ts";
import { getMailRecipients, sendMail } from "../lib/mail.ts";

try {
  process.loadEnvFile(".env");
} catch {
  // rely on the current environment
}

if (!process.env.RESEND_API_KEY) {
  console.error("RESEND_API_KEY is not set");
  process.exit(1);
}

const to = process.argv[2] || process.env.RESEND_TEST_TO || getMailRecipients()[0];
const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || "https://dashouse.at";
const code = "DH-TEST-0000";
const qr = await QRCode.toBuffer(code, { width: 240, margin: 1, errorCorrectionLevel: "M" });

const email = voucherEmail({
  locale: "de",
  buyerName: "Test",
  code,
  amount: "€ 50,00",
  recipientName: "Testempfänger",
  message: "Dies ist eine Testmail.",
  link: `${siteUrl}/gutschein/success?session_id=test`,
  qrCid: "voucher-qr",
});

console.log(`Sending to ${to} from ${process.env.RESEND_FROM || "Das House <onboarding@resend.dev>"} …`);
const sent = await sendMail({
  to,
  ...email,
  subject: `[TEST] ${email.subject}`,
  attachments: [{ filename: `${code}.png`, content: qr, contentId: "voucher-qr" }],
});
console.log("Accepted by Resend for:", sent);
