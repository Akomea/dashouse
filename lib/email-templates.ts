const INK = "#2c3e50";
const MUTED = "#6b7280";
const AMBER = "#fbaf32";
const CARD = "#101010";
const TEAL = "#39706a";
const FONT = "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif";
const ADDRESS_DE = "Das House · Gumpendorfer Straße 51 · 1060 Wien";
const ADDRESS_EN = "Das House · Gumpendorfer Straße 51 · 1060 Vienna";
const SIGNBOARD_URL = "https://dashouse.at/email-signboard.png";

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const nl2br = (value: string) => escapeHtml(value).replace(/\r?\n/g, "<br>");

function joinText(lines: string[]) {
  return lines
    .filter((line, i, all) => line !== "" || (i > 0 && all[i - 1] !== ""))
    .join("\n")
    .trim();
}

export function emailLayout({
  lang,
  preheader,
  bodyHtml,
  footerHtml = "",
}: {
  lang: string;
  preheader: string;
  bodyHtml: string;
  footerHtml?: string;
}) {
  return `<!DOCTYPE html>
<html lang="${lang === "en" ? "en" : "de"}">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Das House</title></head>
<body style="margin:0;padding:0;background:#f4f3ef;">
<div style="display:none;max-height:0;overflow:hidden;opacity:0;">${escapeHtml(preheader)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f4f3ef;">
<tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="600" cellpadding="0" cellspacing="0" style="width:100%;max-width:600px;background:#ffffff;border-radius:12px;overflow:hidden;font-family:${FONT};color:${INK};">
<tr><td align="center" style="background:#f4f3ef;padding:20px 32px;color:${INK};">
<img src="${SIGNBOARD_URL}" width="180" height="173" alt="Das House" style="display:block;width:180px;max-width:100%;height:auto;margin:0 auto;border:0;">
</td></tr>
<tr><td style="padding:32px;font-size:15px;line-height:1.6;">${bodyHtml}</td></tr>
<tr><td style="padding:20px 32px;border-top:1px solid #e8e8e6;font-size:12px;line-height:1.5;color:${MUTED};">
${escapeHtml(lang === "en" ? ADDRESS_EN : ADDRESS_DE)}${footerHtml ? `<br>${footerHtml}` : ""}
</td></tr>
</table>
</td></tr>
</table>
</body>
</html>`;
}

function button(href: string, label: string) {
  return `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px auto 0;"><tr><td style="border-radius:8px;background:${TEAL};">
<a href="${escapeHtml(href)}" style="display:inline-block;padding:14px 28px;font-family:${FONT};font-size:15px;font-weight:600;color:#ffffff;text-decoration:none;">${escapeHtml(label)}</a>
</td></tr></table>`;
}

export type VoucherEmailInput = {
  gift?: boolean;
  sender?: string;
  design?: string;
  locale: string;
  buyerName: string;
  code: string;
  /** Already formatted, e.g. "€ 50,00" */
  amount: string;
  recipientName?: string;
  message?: string;
  pdfAttached?: boolean;
  walletLink?: string;
  link: string;
  /** Content-ID of an attached QR PNG; omitted → no QR image */
  qrCid?: string;
  unsubscribeUrl?: string;
};

function voucherPaper(design?: string) {
  switch (design) {
    case "classic":
      return "#104b40";
    case "playful":
      return "#ffe7e6";
    case "christmas":
      return "#dcebe3";
    case "valentine":
      return "#fad2d8";
    case "spring":
      return "#edf6db";
    case "summer":
      return "#dff5f3";
    case "autumn":
      return "#ffecd2";
    case "evergreen":
      return "#e3ede1";
    default:
      return CARD;
  }
}

export function voucherConfirmation(input: {
  locale: string;
  amount: string;
  email: string;
  when: string;
  name: string;
  sender: string;
  message: string;
  design: string;
}) {
  const de = input.locale === "de";
  const subject = de ? "Das House · Zahlung bestätigt" : "Das House · Payment confirmed";
  const intro = de ? `Danke für deinen Kauf über ${input.amount}.` : `Thank you for your purchase of ${input.amount}.`;
  const note = de ? "Nur die beschenkte Person erhält das PDF und den Gutscheincode." : "Only the recipient receives the PDF and voucher code.";
  const lines = [intro, input.email, input.when, note];
  const preview = [input.amount, input.name, input.message, input.sender].filter(Boolean);
  const bodyHtml =
    lines.map((line) => `<p>${escapeHtml(line)}</p>`).join("") +
    `<div style="padding:24px;text-align:center;background:${voucherPaper(input.design)};border:1px solid #c69b59;color:${input.design === "classic" ? "#fff7df" : "#285c52"};font:18px Georgia,serif">Das House · ${de ? "Vorschau" : "Preview"}${preview.map((line) => `<p>${nl2br(line)}</p>`).join("")}</div>`;
  return {
    subject,
    text: [...lines, ...preview].join("\n"),
    html: emailLayout({ lang: input.locale, preheader: subject, bodyHtml }),
  };
}

export function voucherEmail(input: VoucherEmailInput) {
  const walletLabel = input.locale === "de" ? "Zu Apple Wallet hinzufügen" : "Add to Apple Wallet";
  const paper = voucherPaper(input.design);
  const ink = paper === CARD ? "#ffffff" : input.design === "classic" ? "#fff7df" : "#285c52";
  const de = input.locale !== "en";
  const name = input.buyerName.trim();
  const subject = de ? `Dein Das House Gutschein (${input.amount})` : `Your Das House gift voucher (${input.amount})`;
  const greeting = de ? `Hallo${name ? ` ${name}` : ""},` : `Hi${name ? ` ${name}` : ""},`;
  const intro = input.gift
    ? de
      ? "Eine Auszeit im Das House wartet auf dich!"
      : "A visit to Das House is waiting for you!"
    : de
      ? "danke für deinen Gutschein-Kauf! Hier sind die Details:"
      : "thank you for buying a gift voucher! Here are the details:";
  const attachment = de ? "Dein Gutschein ist als PDF angehängt." : "Your voucher is attached as a PDF.";
  const redeem = de
    ? "Zeig uns im Das House (Gumpendorfer Straße 51, 1060 Wien) einfach den Gutscheincode auf deinem Handy. Einmalig einlösbar. Keine Barablöse."
    : "Show our team the voucher code on your phone at Das House (Gumpendorfer Straße 51, 1060 Vienna). Valid for one-time use. Not exchangeable for cash.";
  const unsubscribeLabel = de ? "Newsletter abbestellen" : "Unsubscribe from the newsletter";

  const text = joinText([
    greeting,
    "",
    intro,
    "",
    `${de ? "Gutscheincode" : "Voucher code"}: ${input.code}`,
    `${de ? "Wert" : "Value"}: ${input.amount}`,
    input.sender ? `${de ? "Von" : "From"}: ${input.sender}` : "",
    input.recipientName ? `${de ? "Für" : "For"}: ${input.recipientName}` : "",
    input.message ? `${de ? "Nachricht" : "Message"}: ${input.message}` : "",
    "",
    input.pdfAttached ? attachment : "",
    de ? `Gutschein öffnen: ${input.link}` : `View voucher: ${input.link}`,
    input.walletLink ? `${walletLabel}: ${input.walletLink}` : "",
    "",
    redeem,
    "",
    input.unsubscribeUrl ? `${unsubscribeLabel}: ${input.unsubscribeUrl}` : "",
  ]);

  const card = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:24px;background:${paper};border-radius:16px;">
<tr><td align="center" style="padding:32px 24px;color:${ink};font-family:${FONT};">
<div style="font-size:14px;font-weight:700;letter-spacing:0.2em;text-transform:uppercase;color:${input.design === "classic" ? "#f4c56f" : paper === CARD ? AMBER : ink};">Das House</div>
<div style="margin-top:6px;font-size:18px;letter-spacing:0.05em;">${de ? "Geschenkgutschein" : "Gift voucher"}</div>
<div style="margin-top:12px;font-size:40px;font-weight:700;color:${input.design === "classic" ? "#f4c56f" : ink};">${escapeHtml(input.amount)}</div>
${input.recipientName ? `<div style="margin-top:8px;font-size:16px;">${de ? "für" : "for"} ${escapeHtml(input.recipientName)}</div>` : ""}
${input.sender ? `<div>${de ? "Von" : "From"} ${escapeHtml(input.sender)}</div>` : ""}
${input.message ? `<div style="margin-top:12px;font-size:15px;font-style:italic;opacity:0.85;">“${nl2br(input.message)}”</div>` : ""}
<div style="margin-top:24px;font-size:11px;letter-spacing:0.15em;text-transform:uppercase;opacity:0.8;">${de ? "Gutscheincode" : "Voucher code"}</div>
<div style="display:inline-block;margin-top:6px;padding:10px 18px;background:#ffffff;border-radius:8px;font-family:'Courier New',monospace;font-size:24px;font-weight:700;letter-spacing:0.12em;color:${CARD};">${escapeHtml(input.code)}</div>
${input.qrCid ? `<div style="margin-top:20px;"><img src="cid:${escapeHtml(input.qrCid)}" width="140" height="140" alt="${escapeHtml(input.code)}" style="display:block;margin:0 auto;border:8px solid #ffffff;border-radius:8px;background:#ffffff;"></div>` : ""}
<div style="margin-top:20px;font-size:12px;line-height:1.5;opacity:0.75;">${escapeHtml(redeem)}</div>
</td></tr></table>`;

  const bodyHtml = `<p style="margin:0 0 12px;">${escapeHtml(greeting)}</p>
<p style="margin:0;">${escapeHtml(intro)}</p>
${input.pdfAttached ? `<p>${attachment}</p>` : ""}
${card}
${button(input.link, de ? "Gutschein öffnen" : "View voucher")}
${input.walletLink ? button(input.walletLink, walletLabel) : ""}`;

  const footerHtml = input.unsubscribeUrl
    ? `<a href="${escapeHtml(input.unsubscribeUrl)}" style="color:${MUTED};">${escapeHtml(unsubscribeLabel)}</a>`
    : "";

  return {
    subject,
    text,
    html: emailLayout({ lang: input.locale, preheader: `${input.code} · ${input.amount}`, bodyHtml, footerHtml }),
  };
}

export type OrderEmailInput = {
  locale: string;
  name: string;
  orderId: number;
  /** label like "2 × T-Shirt", total already formatted */
  lines: { label: string; total: string }[];
  subtotal: string;
  shipping: string;
  total: string;
  /** Multi-line shipping address */
  address: string;
};

export function orderEmail(input: OrderEmailInput) {
  const de = input.locale !== "en";
  const name = input.name.trim();
  const subject = de
    ? `Danke für deine Bestellung bei Das House (#${input.orderId})`
    : `Thanks for your Das House order (#${input.orderId})`;
  const greeting = de ? `Hallo${name ? ` ${name}` : ""},` : `Hi${name ? ` ${name}` : ""},`;
  const intro = de
    ? "vielen Dank für deine Bestellung! Deine Artikel werden für dich gedruckt und in den nächsten Tagen verschickt."
    : "thank you for your order! Your items are printed just for you and will ship within the next few days.";
  const labels = de
    ? {
        subtotal: "Zwischensumme",
        shipping: "Versand",
        total: "Gesamt",
        address: "Lieferadresse:",
        order: "Bestellung",
      }
    : { subtotal: "Subtotal", shipping: "Shipping", total: "Total", address: "Shipping to:", order: "Order" };

  const text = joinText([
    greeting,
    "",
    intro,
    "",
    ...input.lines.map((l) => `${l.label} — ${l.total}`),
    "",
    `${labels.subtotal}: ${input.subtotal}`,
    `${labels.shipping}: ${input.shipping}`,
    `${labels.total}: ${input.total}`,
    "",
    labels.address,
    input.address,
  ]);

  const row = (label: string, value: string, strong = false) =>
    `<tr><td style="padding:8px 0;border-bottom:1px solid #e8e8e6;${strong ? "font-weight:700;" : ""}">${escapeHtml(label)}</td>` +
    `<td align="right" style="padding:8px 0;border-bottom:1px solid #e8e8e6;white-space:nowrap;${strong ? "font-weight:700;" : ""}">${escapeHtml(value)}</td></tr>`;

  const bodyHtml = `<p style="margin:0 0 12px;">${escapeHtml(greeting)}</p>
<p style="margin:0 0 24px;">${escapeHtml(intro)}</p>
<div style="font-size:12px;letter-spacing:0.15em;text-transform:uppercase;color:${MUTED};">${labels.order} #${input.orderId}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top:8px;font-size:15px;">
${input.lines.map((l) => row(l.label, l.total)).join("\n")}
${row(labels.subtotal, input.subtotal)}
${row(labels.shipping, input.shipping)}
${row(labels.total, input.total, true)}
</table>
<p style="margin:24px 0 4px;font-weight:700;">${escapeHtml(labels.address)}</p>
<p style="margin:0;">${nl2br(input.address)}</p>`;

  return {
    subject,
    text,
    html: emailLayout({
      lang: input.locale,
      preheader: `${labels.order} #${input.orderId} · ${input.total}`,
      bodyHtml,
    }),
  };
}

const greet = (de: boolean, name = "") => {
  const n = name.trim();
  return de ? `Hallo${n ? ` ${n}` : ""},` : `Hi${n ? ` ${n}` : ""},`;
};

/** Greeting + paragraphs + optional extra block, signed "Das House". */
function simpleEmail(input: {
  locale: string;
  subject: string;
  greeting: string;
  paragraphs: string[];
  extra?: { html: string; text: string[] };
  footer?: { label: string; url: string };
}) {
  const de = input.locale !== "en";
  const text = joinText([
    input.greeting,
    "",
    ...input.paragraphs.flatMap((p) => [p, ""]),
    ...(input.extra ? [...input.extra.text, ""] : []),
    de ? "Liebe Grüße," : "Warm regards,",
    "Das House",
    "",
    input.footer ? `${input.footer.label}: ${input.footer.url}` : "",
  ]);
  const bodyHtml = `<p style="margin:0 0 12px;">${escapeHtml(input.greeting)}</p>
${input.paragraphs.map((p) => `<p style="margin:0 0 12px;">${escapeHtml(p)}</p>`).join("\n")}
${input.extra?.html ?? ""}
<p style="margin:24px 0 0;">${de ? "Liebe Grüße," : "Warm regards,"}<br>Das House</p>`;
  const footerHtml = input.footer
    ? `<a href="${escapeHtml(input.footer.url)}" style="color:${MUTED};">${escapeHtml(input.footer.label)}</a>`
    : "";
  return {
    subject: input.subject,
    text,
    html: emailLayout({ lang: input.locale, preheader: input.paragraphs[0] ?? input.subject, bodyHtml, footerHtml }),
  };
}

const contactLine = (de: boolean) =>
  de ? "Bei Fragen erreichst du uns unter info@dashouse.at." : "If you have any questions, write to info@dashouse.at.";

export function adoptionConfirmationEmail(input: { locale: string; name: string }) {
  const de = input.locale !== "en";
  return simpleEmail({
    locale: input.locale,
    subject: de
      ? "Wir haben deinen Katzen-Adoptionsantrag erhalten — Das House"
      : "We received your cat adoption application — Das House",
    greeting: greet(de, input.name),
    paragraphs: de
      ? [
          "danke für dein Interesse, eine Katze vom Das House zu adoptieren.",
          "Wir haben deinen Antrag erhalten und prüfen ihn sorgfältig. Unser Team meldet sich so bald wie möglich bei dir.",
          contactLine(de),
        ]
      : [
          "Thank you for your interest in adopting a cat from Das House.",
          "We have received your application and will review it carefully. Our team will get back to you as soon as possible.",
          contactLine(de),
        ],
  });
}

export function adoptionTeamNotificationEmail(input: { id: number | string; name: string; cats?: string; link: string }) {
  const label = "Open application";
  return simpleEmail({
    locale: "en",
    subject: `Das House · New adoption application · #${input.id}`,
    greeting: "Hi team,",
    paragraphs: [
      `${input.name.trim() || "Someone"} has submitted a new cat adoption application (#${input.id}).`,
      `Cat(s) of interest: ${input.cats?.trim() || "Unspecified"}`,
      "The full application is in the admin panel. Reply to this email to contact the applicant directly.",
    ],
    extra: { text: [`${label}: ${input.link}`], html: button(input.link, label) },
  });
}

export function newsletterWelcomeEmail(input: { locale: string; unsubscribeUrl: string }) {
  const de = input.locale !== "en";
  const label = de ? "Newsletter abbestellen" : "Unsubscribe from the newsletter";
  return simpleEmail({
    locale: input.locale,
    subject: de ? "Willkommen beim Das House Newsletter" : "Welcome to the Das House newsletter",
    greeting: greet(de),
    paragraphs: de
      ? [
          "danke für deine Anmeldung zum Das House Newsletter!",
          "Ab jetzt erfährst du als Erste:r von Events, neuen Katzen, saisonalen Specials und Neuigkeiten aus dem Café.",
          "Falls du dich nicht angemeldet hast, kannst du dich jederzeit mit dem Link unten abmelden.",
        ]
      : [
          "thanks for signing up for the Das House newsletter!",
          "You'll be the first to hear about events, new cats, seasonal specials and news from the café.",
          "If you didn't sign up, you can unsubscribe at any time using the link below.",
        ],
    footer: { label, url: input.unsubscribeUrl },
  });
}

export function messageReceivedEmail(input: {
  locale: string;
  name?: string;
  kind: "contact" | "feedback";
  message: string;
}) {
  const de = input.locale !== "en";
  const feedback = input.kind === "feedback";
  const quoteLabel = de ? "Deine Nachricht:" : "Your message:";
  return simpleEmail({
    locale: input.locale,
    subject: feedback
      ? de
        ? "Danke für dein Feedback — Das House"
        : "Thanks for your feedback — Das House"
      : de
        ? "Wir haben deine Nachricht erhalten — Das House"
        : "We received your message — Das House",
    greeting: greet(de, input.name),
    paragraphs: feedback
      ? de
        ? ["danke für dein Feedback! Wir lesen jede Nachricht und melden uns, falls wir Rückfragen haben."]
        : ["thank you for your feedback! We read every message and will get back to you if we have any questions."]
      : de
        ? ["danke für deine Nachricht! Wir haben sie erhalten und melden uns so bald wie möglich bei dir."]
        : ["thank you for your message! We've received it and will get back to you as soon as possible."],
    extra: {
      text: [quoteLabel, input.message],
      html: `<p style="margin:12px 0 4px;font-weight:700;">${escapeHtml(quoteLabel)}</p>
<blockquote style="margin:0;padding:12px 16px;border-left:3px solid ${AMBER};background:#faf8f3;color:${INK};">${nl2br(input.message)}</blockquote>`,
    },
  });
}

export function orderShippedEmail(input: {
  locale: string;
  name: string;
  orderId: number;
  carrier?: string;
  trackingNumber?: string;
  trackingUrl?: string;
}) {
  const de = input.locale !== "en";
  const rows = [
    input.carrier ? [de ? "Versanddienst" : "Carrier", input.carrier] : null,
    input.trackingNumber ? [de ? "Sendungsnummer" : "Tracking number", input.trackingNumber] : null,
  ].filter((r): r is string[] => Boolean(r));
  const trackLabel = de ? "Sendung verfolgen" : "Track your package";
  return simpleEmail({
    locale: input.locale,
    subject: de
      ? `Deine Das House Bestellung ist unterwegs (#${input.orderId})`
      : `Your Das House order is on its way (#${input.orderId})`,
    greeting: greet(de, input.name),
    paragraphs: de
      ? [`gute Nachrichten: Deine Bestellung #${input.orderId} wurde verschickt!`]
      : [`good news: your order #${input.orderId} has shipped!`],
    extra: {
      text: [...rows.map(([k, v]) => `${k}: ${v}`), input.trackingUrl ? `${trackLabel}: ${input.trackingUrl}` : ""],
      html: `${rows.map(([k, v]) => `<p style="margin:0 0 4px;"><strong>${escapeHtml(k)}:</strong> ${escapeHtml(v)}</p>`).join("\n")}
${input.trackingUrl ? button(input.trackingUrl, trackLabel) : ""}`,
    },
  });
}

export function voucherRedeemedEmail(input: {
  locale: string;
  buyerName: string;
  code: string;
  amount: string;
  recipientName?: string;
}) {
  const de = input.locale !== "en";
  const forWhom = input.recipientName ? (de ? ` für ${input.recipientName}` : ` for ${input.recipientName}`) : "";
  return simpleEmail({
    locale: input.locale,
    subject: de
      ? `Dein Das House Gutschein wurde eingelöst (${input.code})`
      : `Your Das House voucher was redeemed (${input.code})`,
    greeting: greet(de, input.buyerName),
    paragraphs: de
      ? [
          `dein Gutschein ${input.code} über ${input.amount}${forWhom} wurde soeben im Das House eingelöst.`,
          "Wir hoffen, es hat geschmeckt! Falls du diese Einlösung nicht erwartet hast, melde dich bitte unter info@dashouse.at.",
        ]
      : [
          `your voucher ${input.code} worth ${input.amount}${forWhom} has just been redeemed at Das House.`,
          "We hope it was a treat! If you didn't expect this, please let us know at info@dashouse.at.",
        ],
  });
}
