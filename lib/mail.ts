import nodemailer from "nodemailer";

export function getMailRecipients(fallback = "info@dashouse.at,kakomea@yahoo.com") {
  const raw = process.env.CONTACT_TO_EMAIL || fallback;
  return raw
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
}

export type MailAttachment = { filename: string; content: Buffer; contentId?: string };

export type MailOptions = {
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  to?: string | string[];
  attachments?: MailAttachment[];
  /** Resend only: prevents duplicate sends for the same key within 24h (e.g. webhook retries). */
  idempotencyKey?: string;
};

function toRecipients(to: MailOptions["to"]) {
  return to ? (Array.isArray(to) ? to : [to]).map((e) => e.trim()).filter(Boolean) : getMailRecipients();
}

function hasResend() {
  return Boolean(process.env.RESEND_API_KEY?.trim());
}

function hasWeb3Forms() {
  return Boolean(process.env.WEB3FORMS_ACCESS_KEY?.trim());
}

function hasSmtp() {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
    process.env.SMTP_PORT?.trim() &&
    process.env.SMTP_USER?.trim() &&
    process.env.SMTP_PASS?.trim(),
  );
}

/** True when Resend (preferred), Web3Forms or SMTP is ready to send */
export function isMailConfigured() {
  return hasResend() || hasWeb3Forms() || hasSmtp();
}

/** Kept for older imports — same as isMailConfigured */
export function isSmtpConfigured() {
  return isMailConfigured();
}

export class PermanentMailError extends Error {}

async function sendViaResend(options: MailOptions) {
  const to = toRecipients(options.to);
  const headers: Record<string, string> = {
    Authorization: `Bearer ${process.env.RESEND_API_KEY!.trim()}`,
    "Content-Type": "application/json",
  };
  if (options.idempotencyKey) headers["Idempotency-Key"] = options.idempotencyKey;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers,
    body: JSON.stringify({
      from: process.env.RESEND_FROM?.trim() || "Das House <onboarding@resend.dev>",
      to,
      subject: options.subject,
      text: options.text,
      html: options.html,
      reply_to: options.replyTo || undefined,
      attachments: options.attachments?.map((a) => ({
        filename: a.filename,
        content: a.content.toString("base64"),
        content_id: a.contentId,
      })),
    }),
  });

  const data = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
  if (!res.ok) {
    if (res.status >= 400 && res.status < 500 && ![408, 409, 429].includes(res.status))
      throw new PermanentMailError("Mail rejected");
    throw new Error(data.message || `Resend failed (${res.status})`);
  }
  return { to, id: data.id };
}

async function sendViaWeb3Forms(options: MailOptions) {
  const accessKey = process.env.WEB3FORMS_ACCESS_KEY!.trim();
  const recipients = toRecipients(options.to);
  const [primary, ...cc] = recipients;

  const payload: Record<string, string> = {
    access_key: accessKey,
    subject: options.subject,
    from_name: "Das House Website",
    email: options.replyTo || primary,
    message: options.text,
  };

  if (options.html) {
    payload.html = options.html;
  }

  // Inbox is the email used when creating the Web3Forms key.
  // Extra addresses (e.g. your yahoo) go on ccemail.
  if (cc.length) {
    payload.ccemail = cc.join(",");
  }
  if (primary) {
    payload.to = primary;
  }

  const res = await fetch("https://api.web3forms.com/submit", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  const data = (await res.json().catch(() => ({}))) as {
    success?: boolean;
    message?: string;
  };

  if (!res.ok || data.success === false) {
    throw new Error(data.message || `Web3Forms failed (${res.status})`);
  }

  return recipients;
}

async function sendViaSmtp(options: MailOptions) {
  const user = process.env.SMTP_USER!.trim();
  const pass = process.env.SMTP_PASS!.replace(/\s+/g, "");
  const host = process.env.SMTP_HOST!.trim();
  const port = Number(process.env.SMTP_PORT);
  const isYahoo = /yahoo\./i.test(host) || /yahoo\./i.test(user);

  const transporter = nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    requireTLS: port !== 465,
    auth: { user, pass },
  });

  // Yahoo rejects Reply-To / From addresses that aren't the authenticated mailbox
  const from = `"Das House" <${user}>`;
  let text = options.text;
  let html = options.html;
  const to = toRecipients(options.to);

  const mail: {
    from: string;
    to: string[];
    subject: string;
    text: string;
    html?: string;
    replyTo?: string;
    attachments?: { filename: string; content: Buffer; cid?: string }[];
  } = {
    from,
    to,
    subject: options.subject,
    text,
    attachments: options.attachments?.map((a) => ({ filename: a.filename, content: a.content, cid: a.contentId })),
  };

  if (options.replyTo) {
    const replyLine = `Reply to applicant: ${options.replyTo}`;
    text = `${replyLine}\n\n${text}`;
    mail.text = text;
    if (html) {
      html = `<p><strong>${replyLine}</strong></p>${html}`;
      mail.html = html;
    }
    // Only set Reply-To header when Yahoo won't reject it
    if (!isYahoo) {
      mail.replyTo = options.replyTo;
    }
  } else if (html) {
    mail.html = html;
  }

  await transporter.sendMail(mail);
  return mail.to;
}

export async function sendMail(options: MailOptions) {
  if (hasResend()) {
    return (await sendViaResend(options)).to;
  }
  if (hasWeb3Forms()) {
    return sendViaWeb3Forms(options);
  }
  if (hasSmtp()) {
    return sendViaSmtp(options);
  }
  throw new Error("MAIL_NOT_CONFIGURED");
}

// Gift messages require an addressable transport with inline attachments.
export function directGiftDeliveryEnabled() {
  return process.env.VOUCHER_DELIVERY_ENABLED === "true" && (hasResend() || hasSmtp());
}
export async function sendGiftMail(options: MailOptions) {
  if (!options.to) throw new PermanentMailError("Missing destination");
  if (hasResend()) return (await sendViaResend(options)).id ?? null;
  if (hasSmtp()) {
    try {
      await sendViaSmtp(options);
      return null;
    } catch (e) {
      if (Number((e as { responseCode?: number }).responseCode) >= 500) throw new PermanentMailError("Mail rejected");
      throw e;
    }
  }
  throw new Error("Voucher mail unavailable");
}

// Use a directly addressed, idempotent transport for scheduled reminders.
export async function sendReminderMail(options: MailOptions & { to: string; idempotencyKey: string }) {
  if (!hasResend()) throw new Error("Adoption reminders require Resend");
  await sendViaResend(options);
}
