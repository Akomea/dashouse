import { linkOutcome } from "@/lib/analytics/server";
import { randomBytes } from "node:crypto";
import { dbQuery } from "@/lib/db";
import type { NewsletterSubscriber } from "@/lib/newsletter";

let ensured: Promise<void> | null = null;

export function ensureNewsletterTable() {
  ensured ??= (async () => {
    await dbQuery`
      CREATE TABLE IF NOT EXISTS newsletter_subscribers (
        id BIGSERIAL PRIMARY KEY,
        email VARCHAR(200) UNIQUE NOT NULL,
        locale VARCHAR(8) DEFAULT 'de',
        source VARCHAR(40) DEFAULT 'website',
        consent_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
        unsubscribed_at TIMESTAMP WITH TIME ZONE,
        unsubscribe_token VARCHAR(64) UNIQUE NOT NULL,
        created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
      )`;
  })().catch((error) => {
    ensured = null;
    throw error;
  });
  return ensured;
}

export async function subscribe(email: string, locale: string, source: string, voucherId?: number) {
  await ensureNewsletterTable();
  const rows = (await dbQuery`
    WITH prior AS (SELECT id,unsubscribed_at FROM newsletter_subscribers WHERE email=${email.trim().toLowerCase()}),
    saved AS (INSERT INTO newsletter_subscribers (email, locale, source, unsubscribe_token)
    VALUES (${email.trim().toLowerCase()}, ${locale}, ${source}, ${randomBytes(24).toString("hex")})
    ON CONFLICT (email) DO UPDATE
    SET locale = EXCLUDED.locale, consent_at = NOW(), unsubscribed_at = NULL
    RETURNING id,unsubscribe_token,(xmax=0) AS fresh)
    SELECT saved.*,prior.unsubscribed_at IS NOT NULL AS renewed FROM saved LEFT JOIN prior USING(id)
  `) as { id:number; unsubscribe_token:string; fresh:boolean; renewed:boolean }[];
  const row=rows[0];
  if (row?.fresh || row?.renewed) await linkOutcome(row.fresh ? "signup" : "reactivation",row.id,voucherId);
  return rows[0]?.unsubscribe_token ?? null;
}

export async function unsubscribe(token: string) {
  await ensureNewsletterTable();
  const rows = (await dbQuery`
    UPDATE newsletter_subscribers SET unsubscribed_at = COALESCE(unsubscribed_at, NOW())
    WHERE unsubscribe_token = ${token}
    RETURNING id`) as { id: number }[];
  return rows.length > 0;
}

export async function listSubscribers(includeUnsubscribed = false) {
  await ensureNewsletterTable();
  return (await dbQuery`
    SELECT id, email, locale, source, consent_at, unsubscribed_at, unsubscribe_token, created_at
    FROM newsletter_subscribers
    WHERE ${includeUnsubscribed} OR unsubscribed_at IS NULL
    ORDER BY created_at DESC`) as NewsletterSubscriber[];
}
