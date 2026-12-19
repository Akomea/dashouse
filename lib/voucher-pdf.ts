import path from "node:path";
import { buffer } from "node:stream/consumers";
import PDFDocument from "pdfkit";
import { de } from "./i18n/dictionaries/de.ts";
import { en } from "./i18n/dictionaries/en.ts";
import { formatVoucherAmount, type Design, type Voucher } from "./vouchers.ts";

// Print colours and high-resolution Cat exports from app/gutschein/artwork.tsx and artwork.css.
const palette: Record<Design, [paper: string, accent: string, serialInk: string]> = {
  classic: ["#104b40", "#f4c56f", "#f4c56f"],
  playful: ["#ffd4d5", "#b94b60", "#663841"],
  spring: ["#edf6db", "#9166ae", "#524668"],
  summer: ["#dff5f3", "#c97325", "#6e4c24"],
  autumn: ["#ffecd2", "#ad4722", "#603622"],
  christmas: ["#dcebe3", "#ad3b3f", "#603031"],
  valentine: ["#fad2d8", "#be2a51", "#69283a"],
  evergreen: ["#e3ede1", "#397269", "#264c46"],
};

type PrintableVoucher = Pick<Voucher, "locale" | "design" | "recipient_name" | "sender" | "message" | "code" | "amount_cents">;

export async function voucherPdf(v: PrintableVoucher, qr: Buffer) {
  const design = v.design === "legacy" ? "classic" : v.design;
  const [paper, accent, serialInk] = palette[design];
  const classic = design === "classic";
  const green = "#214d45";
  const heading = classic ? accent : green;
  const ink = classic ? "#fff7df" : green;
  const english = v.locale === "en";
  const copy = (english ? en : de).voucher;
  const assets = path.join(process.cwd(), "lib/voucher-assets");
  const doc = new PDFDocument({ size: "A4", margin: 0, info: { Title: "Das House · " + copy.cardTitle } });
  doc.registerFont("Parisienne", path.join(assets, "parisienne.woff"));
  const width = 510, split = width * 0.68;
  const left = (doc.page.width - width) / 2;
  const body = { width: split - 44, align: "center" as const };
  const lines = [
    { text: v.recipient_name && copy.cardFor + " " + v.recipient_name, font: "Parisienne", size: 26, color: ink },
    { text: v.message && `“${v.message}”`, font: "Times-Italic", size: 16, color: ink },
    { text: v.sender && (english ? "From " : "Von ") + v.sender, font: "Parisienne", size: 19, color: classic ? "#d5e3cf" : green },
  ].filter(line => line.text);
  // Reserve space for the QR and terms even at maximum checkout field lengths.
  for (const line of lines) line.text = line.text.normalize().replace(/\s*\n\s*/g, "\n");
  function measure(scale: number) {
    return lines.reduce((sum, line) => sum + 8 + doc.font(line.font).fontSize(line.size * scale)
      .heightOfString(line.text, body), 0);
  }
  let scale = 1;
  while (measure(scale) > 360 && scale > 0.55) scale -= 0.05;
  if (measure(scale) > 360) {
    for (const line of lines) line.text = line.text.replace(/\s+/g, " ");
    while (measure(scale) > 360 && scale > 0.3) scale -= 0.05;
  }
  const height = 208 + measure(scale);
  const top = (doc.page.height - height - 174) / 2;
  doc.save().translate(left, top);
  doc.save().roundedRect(0, 0, width, height, 16).clip();
  doc.rect(0, 0, width, height).fill(design === "christmas"
    ? doc.linearGradient(0, 0, 0, height).stop(0, "#fffdf3").stop(0.85, paper) : paper);
  if (classic) doc.rect(split, 0, width - split, height).fill("#07382f");
  doc.restore();
  doc.save().dash(4, { space: 3 }).roundedRect(8, 8, width - 16, height - 16, 10).stroke(accent);
  doc.moveTo(split, 0).lineTo(split, height).stroke(accent).restore();
  for (const y of [0, height]) doc.circle(split, y, 19).fill("#ffffff");

  doc.fillColor(heading).font("Times-BoldItalic").fontSize(26).text("Das House", 22, 21, body);
  doc.image(path.join(assets, design + ".png"), (split - 140) / 2, 54, { width: 140 });
  doc.font("Helvetica-Bold").fontSize(10).text(copy.cardTitle.toUpperCase() + " · WIEN", 22, 130,
    { ...body, characterSpacing: 1.6 });
  let y = 149;
  for (const line of lines) {
    doc.font(line.font).fontSize(line.size * scale).fillColor(line.color).text(line.text, 22, y, body);
    y += doc.heightOfString(line.text, body) + 8;
  }
  doc.save().translate((width + split) / 2, height / 2).rotate(-90);
  doc.font("Times-Roman").fontSize(51).fillColor(heading)
    .text(formatVoucherAmount(v.amount_cents, v.locale), -height / 2, -23, { width: height, align: "center" });
  doc.restore();

  doc.save().translate(split / 2, height - 30).font("Courier-Bold").fontSize(11);
  const spacing = 1.3;
  const codeWidth = doc.widthOfString(v.code, { characterSpacing: spacing });
  const halfWidth = codeWidth / 2 + 12;
  doc.lineWidth(0.8).fillOpacity(classic ? 0.1 : 0.02).strokeOpacity(0.18)
    .roundedRect(-halfWidth, -12, halfWidth * 2, 24, 5).fillAndStroke("#001e19", accent);
  doc.strokeOpacity(1).fillOpacity(1);
  doc.fillColor(serialInk).text(v.code, -codeWidth / 2, -5, { lineBreak: false, characterSpacing: spacing });
  doc.restore();

  const centered = { width, align: "center" as const };
  doc.image(qr, (width - 110) / 2, height + 16, { width: 110 });
  doc.fillColor(green).font("Helvetica").fontSize(10).text(copy.cardRedeem, 0, height + 136, centered)
    .text(copy.cardOneTime, 0, height + 152, centered);
  doc.restore();
  doc.end();
  return buffer(doc);
}
