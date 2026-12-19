import { canSaveVoucher, walletSigner } from "./voucher-wallet";
import { voucherPdf } from "./voucher-pdf";
import QRCode from "qrcode";
import { dbQuery } from "./db";
import { voucherConfirmation, voucherEmail } from "./email-templates";
import { PermanentMailError, sendGiftMail } from "./mail";
import { deliveryLabel, formatVoucherAmount, type Voucher } from "./vouchers";

type Job = Voucher & { purpose: "gift" | "confirmation"; attempts: number; generation: number };

async function send(job: Job, origin: string) {
  const direct = job.delivery !== "self";

  const amount = formatVoucherAmount(job.amount_cents, job.locale);
  const idempotencyKey = `voucher-${job.id}-${job.purpose}-${job.generation}`;
  if (job.purpose === "confirmation") {
    const when = deliveryLabel(job.send_at, job.locale);
    return sendGiftMail({
      to: job.buyer_email,
      idempotencyKey,
      ...voucherConfirmation({
        locale: job.locale,
        amount,
        email: job.recipient_email!,
        when,
        name: job.recipient_name,
        sender: job.sender,
        message: job.message,
        design: job.design,
      }),
    });
  }
  const query = direct ? "gift=" + job.gift_token : "session_id=" + encodeURIComponent(job.stripe_session_id!);
  const qr = await QRCode.toBuffer(job.code, { width: 280, margin: 4 });
  const email = voucherEmail({
    design: job.design,
    locale: job.locale,
    gift: direct,
    buyerName: direct ? job.recipient_name : job.buyer_name,
    recipientName: job.recipient_name,
    sender: job.sender,
    amount,
    code: job.code,
    message: job.message,
    link: origin + "/gutschein/success?" + query,
    qrCid: "voucher-qr",
    pdfAttached: true,
    walletLink: canSaveVoucher(job, direct) && walletSigner()
      ? origin + "/api/vouchers/session?format=pkpass&" + query
      : undefined,
  });
  return sendGiftMail({
    ...email,
    to: direct ? job.recipient_email! : job.buyer_email,
    idempotencyKey,
    attachments: [
      { filename: "voucher.png", content: qr, contentId: "voucher-qr" },
      { filename: job.locale === "en" ? "Das-House-Voucher.pdf" : "Das-House-Gutschein.pdf", content: await voucherPdf(job, qr) },
    ],
  });
}

// Claim due jobs atomically. A worker that stops mid-send loses its lease after five minutes.
export async function deliverDue(origin: string, id: number | null = null) {
  const jobs = await dbQuery<Job[]>`
 WITH due AS (
 SELECT m.voucher_id,m.purpose FROM voucher_mail m JOIN gift_vouchers v ON v.id=m.voucher_id
 WHERE v.status='active' AND (${id}::bigint IS NULL OR v.id=${id})
 AND m.state IN ('scheduled','sending') AND m.due_at<=now()
 ORDER BY m.due_at LIMIT 10 FOR UPDATE OF m SKIP LOCKED
 ), claimed AS (
 UPDATE voucher_mail m SET state='sending',attempts=attempts+1,due_at=now()+interval '5 minutes'
 FROM due WHERE m.voucher_id=due.voucher_id AND m.purpose=due.purpose RETURNING m.*)
 SELECT v.*,c.purpose,c.generation,c.attempts FROM claimed c JOIN gift_vouchers v ON v.id=c.voucher_id`;
  // Limit simultaneous sends to avoid exhausting provider rate limits.
  for (const job of jobs) {
    let provider = null,
      state = "accepted";
    try {
      const active = await dbQuery`SELECT id FROM gift_vouchers WHERE id=${job.id} AND status='active'`;
      if (!active.length) state = "skipped";
      else if (job.attempts > 5) state = "failed";
      else provider = await send(job, origin);
    } catch (error) {
      state = error instanceof PermanentMailError || job.attempts >= 5 ? "failed" : "scheduled";
      console.warn("Voucher mail", job.id, job.purpose, state);
    }
    await dbQuery`UPDATE voucher_mail SET state=${state},provider_id=${provider},
 due_at=now()+make_interval(mins=>${[0, 5, 15, 60, 180][job.attempts] ?? 0}::integer)
 WHERE voucher_id=${job.id} AND purpose=${job.purpose} AND generation=${job.generation} AND attempts=${job.attempts} AND state='sending'`;
  }
  return jobs.length;
}

export async function resend(id: number, purpose: "confirmation" | "gift", origin: string) {
  const rows =
    await dbQuery`UPDATE voucher_mail m SET state='scheduled',attempts=0,generation=generation+1,due_at=now(),provider_id=null
 FROM gift_vouchers v WHERE v.id=m.voucher_id AND v.id=${id} AND m.purpose=${purpose}
 AND v.status='active' AND (m.purpose='confirmation' OR v.send_at IS NULL OR v.send_at<=now())
 AND m.state IN ('accepted','failed') RETURNING m.voucher_id`;
  if (!rows.length) return false;
  await deliverDue(origin, id);
  return true;
}
