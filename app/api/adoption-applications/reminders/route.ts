import { fail, ok } from "@/lib/api";
import { claimReminder, ensureAdoptionTable, recordReminder } from "@/lib/adoption-store";
import { deliverReminders } from "@/lib/adoption-follow-up";
import { sendReminderMail } from "@/lib/mail";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function GET(req: Request) {
  if (!process.env.CRON_SECRET || req.headers.get("authorization") !== "Bearer " + process.env.CRON_SECRET)
    return fail("Unauthorized", 401);
  await ensureAdoptionTable();
  const origin = process.env.NEXT_PUBLIC_SITE_URL || "https://dashouse.at";
  const result = await deliverReminders(origin, {
    claim: claimReminder,
    send: sendReminderMail,
    record: recordReminder,
  });
  return result.failed ? fail("Adoption reminder delivery failed", 502, result) : ok(result);
}
