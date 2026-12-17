import { z } from "zod";

export const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email().max(200),
  locale: z.enum(["de", "en"]).optional().default("de"),
  source: z.string().trim().max(40).optional().default("website"),
  consent: z.literal(true),
  website: z.string().optional().default(""),
});

export type NewsletterInput = z.infer<typeof newsletterSchema>;

export type NewsletterSubscriber = {
  id: number;
  email: string;
  locale: string;
  source: string;
  consent_at: string;
  unsubscribed_at: string | null;
  unsubscribe_token: string;
  created_at: string;
};

const csvCell = (value: unknown) => {
  const text = String(value ?? "");
  const safe = /^[=+\-@\t\r]/.test(text) ? `'${text}` : text;
  return /[",\n]/.test(safe) ? `"${safe.replace(/"/g, '""')}"` : safe;
};

export function subscribersToCsv(
  rows: Pick<NewsletterSubscriber, "email" | "locale" | "source" | "consent_at" | "unsubscribe_token">[],
  siteUrl: string
) {
  const unsubscribeUrl = (token: string) => `${siteUrl}/api/newsletter/unsubscribe?token=${token}`;
  return [
    ["email", "locale", "source", "consent_at", "unsubscribe_url"],
    ...rows.map((r) => [r.email, r.locale, r.source, new Date(r.consent_at).toISOString(), unsubscribeUrl(r.unsubscribe_token)]),
  ]
    .map((row) => row.map(csvCell).join(","))
    .join("\n");
}
