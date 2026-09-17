import nodemailer from "nodemailer";

export function getMailRecipients(fallback = "info@dashouse.at,kakomea@yahoo.com") {
  const raw = process.env.CONTACT_TO_EMAIL || fallback;
  return raw
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
}

function hasWeb3Forms() {
  return Boolean(process.env.WEB3FORMS_ACCESS_KEY?.trim());
}

function hasSmtp() {
  return Boolean(
    process.env.SMTP_HOST?.trim() &&
      process.env.SMTP_PORT?.trim() &&
      process.env.SMTP_USER?.trim() &&
      process.env.SMTP_PASS?.trim()
  );
}

/** True when Web3Forms (preferred) or SMTP is ready to send */
export function isMailConfigured() {
  return hasWeb3Forms() || hasSmtp();
}

/** Kept for older imports — same as isMailConfigured */
export function isSmtpConfigured() {
  return isMailConfigured();
}

async function sendViaWeb3Forms(options: {
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  to?: string | string[];
}) {
  const accessKey = process.env.WEB3FORMS_ACCESS_KEY!.trim();
  const recipients = options.to
    ? (Array.isArray(options.to) ? options.to : [options.to]).map((e) => e.trim()).filter(Boolean)
    : getMailRecipients();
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

async function sendViaSmtp(options: {
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  to?: string | string[];
}) {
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
  const to = options.to
    ? (Array.isArray(options.to) ? options.to : [options.to]).map((e) => e.trim()).filter(Boolean)
    : getMailRecipients();

  const mail: {
    from: string;
    to: string[];
    subject: string;
    text: string;
    html?: string;
    replyTo?: string;
  } = {
    from,
    to,
    subject: options.subject,
    text,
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

export async function sendMail(options: {
  subject: string;
  text: string;
  html?: string;
  replyTo?: string;
  to?: string | string[];
}) {
  if (hasWeb3Forms()) {
    return sendViaWeb3Forms(options);
  }
  if (hasSmtp()) {
    return sendViaSmtp(options);
  }
  throw new Error("MAIL_NOT_CONFIGURED");
}
