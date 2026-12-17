import QRCode from "qrcode";
import type Stripe from "stripe";
import { dbQuery } from "@/lib/db";
import { voucherEmail, voucherRedeemedEmail } from "@/lib/email-templates";
import { isMailConfigured, sendMail } from "@/lib/mail";
import { subscribe } from "@/lib/newsletter-store";
import { formatVoucherAmount, generateVoucherCode, type Voucher, type VoucherCheckoutInput } from "@/lib/vouchers";

let ensured: Promise<void> | null = null;

export function ensureVoucherTable() {
  ensured ??= (async () => {
    await dbQuery`
      CREATE TABLE IF NOT EXISTS gift_vouchers (
        id BIGSERIAL PRIMARY KEY,
        code VARCHAR(16) UNIQUE NOT NULL,
        amount_cents INTEGER NOT NULL,
        status VARCHAR(16) NOT NULL DEFAULT 'pending',
        stripe_session_id VARCHAR(255) UNIQUE,
        buyer_name VARCHAR(255) DEFAULT '',
        buyer_email VARCHAR(255) DEFAULT '',
        recipient_name VARCHAR(120) DEFAULT '',
        message TEXT DEFAULT '',
        locale VARCHAR(8) DEFAULT 'de',
        redeemed_at TIMESTAMP WITH TIME ZONE,
        redeemed_note TEXT DEFAULT '',
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        expires_at TIMESTAMP WITH TIME ZONE
      )`;
  })().catch((error) => {
    ensured = null;
    throw error;
  });
  return ensured;
}

export async function createPendingVoucher(input: VoucherCheckoutInput) {
  await ensureVoucherTable();
  for (let attempt = 0; attempt < 5; attempt++) {
    const rows = (await dbQuery`
      INSERT INTO gift_vouchers (code, amount_cents, recipient_name, message, locale)
      VALUES (${generateVoucherCode()}, ${input.amount * 100}, ${input.recipientName}, ${input.message}, ${input.locale})
      ON CONFLICT (code) DO NOTHING
      RETURNING *`) as Voucher[];
    if (rows[0]) return rows[0];
  }
  throw new Error("Could not allocate a unique voucher code");
}

export async function setVoucherSession(id: number, sessionId: string) {
  await dbQuery`UPDATE gift_vouchers SET stripe_session_id = ${sessionId} WHERE id = ${id}`;
}

export async function cancelPendingVoucher(id: number) {
  await ensureVoucherTable();
  await dbQuery`UPDATE gift_vouchers SET status = 'cancelled' WHERE id = ${id} AND status = 'pending'`;
}

/** Returns the voucher only on the pending → active transition, so webhook retries don't resend emails. */
export async function activateVoucher(id: number, details: { sessionId: string; email: string; name: string }) {
  await ensureVoucherTable();
  const rows = (await dbQuery`
    UPDATE gift_vouchers
    SET status = 'active', stripe_session_id = ${details.sessionId}, buyer_email = ${details.email}, buyer_name = ${details.name}
    WHERE id = ${id} AND status = 'pending'
    RETURNING *`) as Voucher[];
  return rows[0] ?? null;
}

export async function getVoucherBySession(sessionId: string) {
  await ensureVoucherTable();
  const rows = (await dbQuery`SELECT * FROM gift_vouchers WHERE stripe_session_id = ${sessionId}`) as Voucher[];
  return rows[0] ?? null;
}

export async function listVouchers(search: string) {
  await ensureVoucherTable();
  const q = `%${search.trim().toUpperCase()}%`;
  return (await dbQuery`
    SELECT * FROM gift_vouchers
    WHERE status <> 'pending' AND (${search.trim()} = '' OR UPPER(code) LIKE ${q} OR UPPER(buyer_email) LIKE ${q} OR UPPER(recipient_name) LIKE ${q})
    ORDER BY created_at DESC
    LIMIT 200`) as Voucher[];
}

export async function redeemVoucher(id: number, note: string) {
  await ensureVoucherTable();
  const rows = (await dbQuery`
    UPDATE gift_vouchers SET status = 'redeemed', redeemed_at = NOW(), redeemed_note = ${note}
    WHERE id = ${id} AND status = 'active'
    RETURNING *`) as Voucher[];
  return rows[0] ?? null;
}

export async function cancelVoucher(id: number, note: string) {
  await ensureVoucherTable();
  const rows = (await dbQuery`
    UPDATE gift_vouchers SET status = 'cancelled', redeemed_note = ${note}
    WHERE id = ${id} AND status = 'active'
    RETURNING *`) as Voucher[];
  return rows[0] ?? null;
}

const QR_CID = "voucher-qr";

export async function sendVoucherEmails(voucher: Voucher, siteUrl: string, opts: { unsubscribeToken?: string | null } = {}) {
  if (!isMailConfigured()) return;
  const amountDe = formatVoucherAmount(voucher.amount_cents, "de");
  try {
    await sendMail({
      subject: `Das House Gutschein verkauft: ${amountDe} (${voucher.code})`,
      text: [
        `Code: ${voucher.code}`,
        `Betrag: ${amountDe}`,
        `Käufer: ${voucher.buyer_name} <${voucher.buyer_email}>`,
        `Für: ${voucher.recipient_name || "—"}`,
        `Nachricht: ${voucher.message || "—"}`,
      ].join("\n"),
      replyTo: voucher.buyer_email || undefined,
      idempotencyKey: `voucher-${voucher.id}-owner`,
    });
  } catch (error) {
    console.error("voucher owner email:", error);
  }

  if (!voucher.buyer_email) return;
  const link = `${siteUrl}/gutschein/success?session_id=${encodeURIComponent(voucher.stripe_session_id ?? "")}`;
  try {
    const qr = await QRCode.toBuffer(voucher.code, { width: 240, margin: 1, errorCorrectionLevel: "M" }).catch(() => null);
    const email = voucherEmail({
      locale: voucher.locale,
      buyerName: voucher.buyer_name,
      code: voucher.code,
      amount: formatVoucherAmount(voucher.amount_cents, voucher.locale),
      recipientName: voucher.recipient_name,
      message: voucher.message,
      link,
      qrCid: qr ? QR_CID : undefined,
      unsubscribeUrl: opts.unsubscribeToken
        ? `${siteUrl}/api/newsletter/unsubscribe?token=${encodeURIComponent(opts.unsubscribeToken)}`
        : undefined,
    });
    await sendMail({
      to: voucher.buyer_email,
      ...email,
      attachments: qr ? [{ filename: `${voucher.code}.png`, content: qr, contentId: QR_CID }] : undefined,
      idempotencyKey: `voucher-${voucher.id}-buyer`,
    });
  } catch (error) {
    console.error("voucher buyer email:", error);
  }
}

export async function sendVoucherRedeemedEmail(voucher: Voucher) {
  if (!isMailConfigured() || !voucher.buyer_email) return;
  try {
    await sendMail({
      to: voucher.buyer_email,
      ...voucherRedeemedEmail({
        locale: voucher.locale,
        buyerName: voucher.buyer_name,
        code: voucher.code,
        amount: formatVoucherAmount(voucher.amount_cents, voucher.locale),
        recipientName: voucher.recipient_name,
      }),
      idempotencyKey: `voucher-${voucher.id}-redeemed`,
    });
  } catch (error) {
    console.error("voucher redeemed email:", error);
  }
}

/** Activates the voucher for a paid Checkout session (webhook or success-page fallback); emails only once. */
export async function fulfillVoucherSession(session: Stripe.Checkout.Session, siteUrl: string) {
  const voucherId = Number(session.metadata?.voucher_id);
  if (!voucherId) return null;
  const email = session.customer_details?.email ?? "";
  const activated = await activateVoucher(voucherId, { sessionId: session.id, email, name: session.customer_details?.name ?? "" });
  if (!activated) return null;
  let unsubscribeToken: string | null = null;
  if (session.metadata?.newsletter === "1" && email) {
    unsubscribeToken = await subscribe(email, activated.locale, "voucher").catch((error) => {
      console.error("voucher newsletter:", error);
      return null;
    });
  }
  await sendVoucherEmails(activated, siteUrl, { unsubscribeToken });
  return activated;
}
