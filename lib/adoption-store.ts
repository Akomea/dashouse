import { unstable_cache } from "next/cache";
import { dbQuery, pingDb } from "@/lib/db";
import { stageHours, type Stage, type Reminder } from "./adoption-follow-up";
import type { AdoptPayload } from "@/lib/adopt";

export const isAdoptionStorageUp = unstable_cache(
  async () => {
    try {
      return await pingDb();
    } catch (error) {
      console.error("adoption storage:", error);
      return false;
    }
  },
  ["adoption-storage"],
  { revalidate: 120 },
);

let ready: Promise<void> | undefined;

export function ensureAdoptionTable() {
  return (ready ??= prepareTable().catch((error) => {
    ready = undefined;
    throw error;
  }));
}

async function prepareTable() {
  await dbQuery`
    CREATE TABLE IF NOT EXISTS adoption_applications (
      id BIGSERIAL PRIMARY KEY,
      full_name VARCHAR(200) NOT NULL,
      email VARCHAR(200) NOT NULL,
      phone VARCHAR(50) NOT NULL,
      locale VARCHAR(8) DEFAULT 'de',
      payload JSONB NOT NULL,
      status VARCHAR(32) DEFAULT 'new',
      created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
    )
  `;
  // Null deadlines keep pre-launch records out of the reminder queue.
  await dbQuery`ALTER TABLE adoption_applications
  ADD COLUMN IF NOT EXISTS archived_at timestamptz,
  ADD COLUMN IF NOT EXISTS status_since timestamptz,
  ADD COLUMN IF NOT EXISTS contacted_at timestamptz,
  ADD COLUMN IF NOT EXISTS reminder_due_at timestamptz,
  ADD COLUMN IF NOT EXISTS reminder_sent_at timestamptz,
  ADD COLUMN IF NOT EXISTS claim_until timestamptz`;
}

export async function saveAdoptionApplication(data: AdoptPayload) {
  await ensureAdoptionTable();
  const result = await dbQuery`
    INSERT INTO adoption_applications (full_name, email, phone, locale, payload, status, status_since, reminder_due_at)
    VALUES (
      ${data.fullName},
      ${data.email},
      ${data.phone},
      ${data.locale ?? "de"},
      ${JSON.stringify(data)}::jsonb,
      'new', NOW(), NOW() + ${stageHours.new} * interval '1 hour'
    )
    RETURNING id, created_at
  `;
  const rows = result as { id: number; created_at: string }[];
  return rows[0];
}

export async function changeStage(id: string, status: Stage) {
  return dbQuery<{ id: string }[]>`
    UPDATE adoption_applications
    SET status = ${status}, status_since = now(),
        reminder_due_at = now() + ${stageHours[status]}::int * interval '1 hour',
        reminder_sent_at = NULL, claim_until = NULL
    WHERE id = ${id} AND archived_at IS NULL AND status IS DISTINCT FROM ${status}
    RETURNING id`;
}

export async function markContacted(id: string) {
  return dbQuery<{ id: string }[]>`
    UPDATE adoption_applications SET contacted_at = now(),
      reminder_due_at = CASE WHEN status = 'accepted' THEN NULL ELSE reminder_due_at END,
      claim_until = CASE WHEN status = 'accepted' THEN NULL ELSE claim_until END
    WHERE id = ${id} AND archived_at IS NULL RETURNING id`;
}

export async function archiveApplications(ids: string[], archive: boolean) {
  return dbQuery<{ id: string }[]>`
    UPDATE adoption_applications
    SET archived_at = CASE WHEN ${archive} THEN now() ELSE NULL END,
        reminder_due_at = NULL, claim_until = NULL
    WHERE id = ANY(${ids}::bigint[]) AND (archived_at IS NULL) = ${archive}
    RETURNING id`;
}

// Claim one stage at a time so another worker cannot send the same reminder.
// A failed attempt can be retried after the lease expires with the same mail key.
export async function claimReminder() {
  const rows = await dbQuery<Reminder[]>`
    UPDATE adoption_applications SET claim_until = now() + interval '10 minutes'
    WHERE id = (
      SELECT id FROM adoption_applications
      WHERE archived_at IS NULL AND status IN ('new','reviewed','accepted')
        AND reminder_due_at <= now() AND reminder_sent_at IS NULL
        AND (claim_until IS NULL OR claim_until < now())
      ORDER BY reminder_due_at, id LIMIT 1 FOR UPDATE SKIP LOCKED
    )
    RETURNING id::text, full_name, payload->>'whichCats' AS cat, status,
      extract(epoch from status_since)::text AS stage_key`;
  return rows[0];
}

export async function recordReminder(row: Reminder) {
  await dbQuery`
    UPDATE adoption_applications SET reminder_sent_at = now(), claim_until = NULL
    WHERE id = ${row.id} AND extract(epoch from status_since)::text = ${row.stage_key}
      AND reminder_due_at IS NOT NULL`;
}
