export const sources = [
  "ChatGPT",
  "Perplexity",
  "Gemini",
  "Copilot",
  "Google",
  "Instagram",
  "Wien Uncovered",
  "Bing",
  "Other",
  "Direct / unknown",
  "unattributed",
];
export const devices = ["mobile", "tablet", "desktop", "unknown"];
export const languages = ["en", "de", "unknown"];
const hosts: Record<string, string> = {
  "chatgpt.com": "ChatGPT",
  "chat.openai.com": "ChatGPT",
  "perplexity.ai": "Perplexity",
  "gemini.google.com": "Gemini",
  "copilot.microsoft.com": "Copilot",
  "google.com": "Google",
  "google.at": "Google",
  "google.de": "Google",
  "google.co.uk": "Google",
  "instagram.com": "Instagram",
  "l.instagram.com": "Instagram",
  "lm.instagram.com": "Instagram",
  "wienuncovered.com": "Wien Uncovered",
  "bing.com": "Bing",
};
function hostName(input: string) {
  return input.toLowerCase().replace(/^www\./, "");
}
export function referral(tag: string | null, referrer: string) {
  const key = hostName(tag?.trim() || "");
  if (Object.hasOwn(hosts, key)) return hosts[key];
  const named = sources.slice(0, 8).find((s) => s.toLowerCase() === key);
  if (named) return named;
  try {
    const host = hostName(new URL(referrer).hostname);
    if (["dashouse.at", "checkout.stripe.com", "stripe.com", "pay.stripe.com"].includes(host))
      return "Direct / unknown";
    return Object.hasOwn(hosts, host) ? hosts[host] : "Other";
  } catch {
    return "Direct / unknown";
  }
}
export const categories = ["home", "shop", "product", "voucher", "adopt", "legal", "cart"] as const;
export const actions = [
  "page_view",
  "reservation_click",
  "menu_view",
  "menu_pdf_click",
  "phone_click",
  "directions_click",
  "adoption_start",
  "adoption_pdf_click",
  "language_change",
  "social_click",
] as const;
export type Action = (typeof actions)[number];
export function category(path: string) {
  if (path === "/") return "home";
  if (path === "/gift-shop") return "shop";
  if (path === "/gift-shop/cart") return "cart";
  if (/^\/gift-shop\/\d+[^/]*$/.test(path)) return "product";
  if (path === "/gutschein") return "voucher";
  if (path === "/adopt") return "adopt";
  if (["/impressum", "/datenschutz"].includes(path)) return "legal";
  return null;
}
export function viennaDay(d = new Date()) {
  return d.toLocaleDateString("sv-SE", { timeZone: "Europe/Vienna" });
}
export function shiftDay(day: string, n: number) {
  const date = new Date(day + "T12:00:00Z");
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
}
export type Counts = Record<string, number>;
export function rate(n: number, d: number) {
  return d ? ((100 * n) / d).toFixed(1) + "%" : "—";
}
