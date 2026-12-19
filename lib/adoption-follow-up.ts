export const stageHours = { new: 48, reviewed: 120, accepted: 168, declined: null } as const;
export type Stage = keyof typeof stageHours;
export const reminderInbox = "info@dashouse.at";

export type Reminder = {
  id: string;
  full_name: string;
  cat: string | null;
  status: Exclude<Stage, "declined">;
  stage_key: string;
};

export function reminderMessage(row: Reminder, origin: string) {
  const action = {
    new: "Review application",
    reviewed: "Make a decision",
    accepted: "Contact applicant",
  }[row.status];
  const link = new URL("/admin/adoptions", origin);
  link.searchParams.set("id", row.id);
  return {
    to: reminderInbox,
    subject: `Das House · ${action} · #${row.id}`,
    text: [
      action,
      `Applicant: ${row.full_name}`,
      `Cat(s): ${row.cat?.trim() || "Unspecified"}`,
      `Status: ${row.status} for at least ${stageHours[row.status] / 24} days`,
      "",
      `Open application: ${link.href}`,
    ].join("\n"),
    idempotencyKey: `adoption-${row.id}-${row.stage_key}`,
  };
}

type Delivery = {
  claim: () => Promise<Reminder | undefined>;
  send: (mail: ReturnType<typeof reminderMessage>) => Promise<void>;
  record: (row: Reminder) => Promise<void>;
};

export async function deliverReminders(origin: string, delivery: Delivery) {
  const deadline = Date.now() + 45000;
  let sent = 0;
  let failed = 0;
  while (Date.now() < deadline && sent + failed < 50) {
    const row = await delivery.claim();
    if (!row) break;
    try {
      await delivery.send(reminderMessage(row, origin));
      await delivery.record(row);
      sent++;
    } catch {
      // Leave the lease in place for retry. Other applications can still be sent.
      failed++;
    }
  }
  return { sent, failed };
}
