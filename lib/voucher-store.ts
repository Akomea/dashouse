import { deliverDue } from "./voucher-delivery";
import type Stripe from "stripe";
import { dbQuery } from "@/lib/db";
import { voucherRedeemedEmail } from "@/lib/email-templates";
import { isMailConfigured, sendMail } from "@/lib/mail";
import { subscribe } from "@/lib/newsletter-store";
import {
  sendAt,
  formatVoucherAmount,
  generateVoucherCode,
  type Voucher,
  type VoucherCheckoutInput,
} from "@/lib/vouchers";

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
    await dbQuery`ALTER TABLE gift_vouchers
 ADD COLUMN IF NOT EXISTS design text NOT NULL DEFAULT 'legacy',
 ADD COLUMN IF NOT EXISTS sender text NOT NULL DEFAULT '',
 ADD COLUMN IF NOT EXISTS delivery text NOT NULL DEFAULT 'self',
 ADD COLUMN IF NOT EXISTS recipient_email text,
 ADD COLUMN IF NOT EXISTS send_at timestamptz,
 ADD COLUMN IF NOT EXISTS gift_token uuid UNIQUE`;
    await dbQuery`CREATE TABLE IF NOT EXISTS voucher_mail (
 voucher_id bigint REFERENCES gift_vouchers(id) ON DELETE CASCADE,
 purpose text NOT NULL,
 due_at timestamptz NOT NULL,
 state text NOT NULL DEFAULT 'scheduled',
 attempts integer NOT NULL DEFAULT 0,
 generation integer NOT NULL DEFAULT 0,
 provider_id text,
 PRIMARY KEY(voucher_id,purpose)
)`;
    await dbQuery`CREATE INDEX IF NOT EXISTS voucher_mail_due ON voucher_mail(due_at) WHERE state IN ('scheduled','sending')`;
    await dbQuery`ALTER TABLE gift_vouchers
 ADD COLUMN IF NOT EXISTS campaign_archived boolean NOT NULL DEFAULT false,
 ADD COLUMN IF NOT EXISTS campaign_placement text,
 ADD COLUMN IF NOT EXISTS campaign_variant text,
 ADD COLUMN IF NOT EXISTS checkout_started_at timestamptz,
 ADD COLUMN IF NOT EXISTS paid_at timestamptz`;
    await dbQuery`CREATE TABLE IF NOT EXISTS voucher_campaign_events (
 day date NOT NULL,
 placement text NOT NULL,
 variant text NOT NULL,
 event text NOT NULL,
 hits bigint NOT NULL DEFAULT 0,
 PRIMARY KEY(day,placement,variant,event)
)`;
  })().catch((error) => {
    ensured = null;
    throw error;
  });
  return ensured;
}

export async function createPendingVoucher(input: VoucherCheckoutInput) {
  await ensureVoucherTable();
  const [placement, variant] = input.campaign?.split(":") ?? [null, null];
  for (let attempt = 0; attempt < 5; attempt++) {
    const rows = (await dbQuery`
      INSERT INTO gift_vouchers (code, amount_cents, recipient_name, message, locale, design, sender, delivery, recipient_email, send_at, gift_token,campaign_placement,campaign_variant)
      VALUES (${generateVoucherCode()}, ${input.amount * 100}, ${input.recipientName}, ${input.message}, ${input.locale}, ${input.design}, ${input.sender}, ${input.delivery}, ${input.email ?? null}, ${input.date ? sendAt(input.date) : null}, ${input.delivery === "self" ? null : crypto.randomUUID()},${placement},${variant})
      ON CONFLICT (code) DO NOTHING
      RETURNING *`) as Voucher[];
    if (rows[0]) return rows[0];
  }
  throw new Error("Could not allocate a unique voucher code");
}

export async function setVoucherSession(id: number, sessionId: string) {
  await dbQuery`UPDATE gift_vouchers SET checkout_started_at=COALESCE(checkout_started_at,now()), stripe_session_id = ${sessionId} WHERE id = ${id}`;
}

export async function cancelPendingVoucher(id: number) {
  await ensureVoucherTable();
  await dbQuery`UPDATE gift_vouchers SET status = 'cancelled' WHERE id = ${id} AND status = 'pending'`;
}

/** Returns the voucher only on the pending → active transition, so webhook retries don't resend emails. */
export async function activateVoucher(
  id: number,
  details: { amount: number; sessionId: string; email: string; name: string },
) {
  await ensureVoucherTable();
  const rows = (await dbQuery`
    WITH paid AS (UPDATE gift_vouchers
    SET status = 'active', paid_at=now(), stripe_session_id = ${details.sessionId}, buyer_email = ${details.email}, buyer_name = ${details.name}
    WHERE id = ${id} AND status = 'pending' AND stripe_session_id=${details.sessionId} AND amount_cents=${details.amount}
    RETURNING *), queued AS (
    INSERT INTO voucher_mail(voucher_id,purpose,due_at)
    SELECT id,'gift',coalesce(send_at,now()) FROM paid
    UNION ALL SELECT id,'confirmation',now() FROM paid WHERE delivery <> 'self'
    ON CONFLICT DO NOTHING)
    SELECT * FROM paid`) as Voucher[];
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
    SELECT v.*, (select state from voucher_mail where voucher_id=v.id and purpose='gift') delivery_state,
    (select state from voucher_mail where voucher_id=v.id and purpose='confirmation') confirmation_state FROM gift_vouchers v
    WHERE status <> 'pending' AND (${search.trim()} = '' OR UPPER(code) LIKE ${q} OR UPPER(recipient_email) LIKE ${q} OR UPPER(buyer_email) LIKE ${q} OR UPPER(recipient_name) LIKE ${q})
    ORDER BY created_at DESC
    LIMIT 200`) as Voucher[];
}

export async function redeemVoucher(id: number, note: string) {
  await ensureVoucherTable();
  const rows = (await dbQuery`
    UPDATE gift_vouchers SET status = 'redeemed', redeemed_at = NOW(), redeemed_note = ${note}
    WHERE id = ${id} AND status = 'active' AND (send_at IS NULL OR send_at<=NOW())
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

export async function getGift(token: string) {
  await ensureVoucherTable();
  const rows = await dbQuery<
    Voucher[]
  >`SELECT * FROM gift_vouchers WHERE gift_token=${token} AND status <> 'pending' AND (send_at IS NULL OR send_at<=NOW())`;
  return rows[0];
}

async function notifyCafe(voucher: Voucher) {
  const amountDe = formatVoucherAmount(voucher.amount_cents, "de");
  try {
    await sendMail({
      subject: `Das House Gutschein verkauft: ${amountDe}`,
      text: [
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
}

export async function sendVoucherRedeemedEmail(voucher: Voucher) {
  if (voucher.delivery !== "self" || !isMailConfigured() || !voucher.buyer_email) return;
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
  if (!voucherId || session.payment_status !== "paid" || session.currency !== "eur" || !session.amount_total)
    return null;
  const email = session.customer_details?.email ?? "";
  const activated = await activateVoucher(voucherId, {
    amount: session.amount_total,
    sessionId: session.id,
    email,
    name: session.customer_details?.name ?? "",
  });
  if (!activated) return null;

  if (session.metadata?.newsletter === "1" && email) {
    await subscribe(email, activated.locale, "voucher", activated.id).catch((error) => {
      console.error("voucher newsletter:", error);
      return null;
    });
  }
  await Promise.all([notifyCafe(activated), deliverDue(siteUrl, activated.id)]);
  return activated;
}
