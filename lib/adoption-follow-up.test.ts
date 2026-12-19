import assert from "node:assert/strict";
import test from "node:test";
import { deliverReminders, reminderMessage, stageHours, type Reminder } from "./adoption-follow-up.ts";

const origin = "https://dashouse.at";
const sample: Reminder = {
  id: "222",
  full_name: "Example Applicant",
  cat: "Milo",
  status: "new",
  stage_key: "123.000001",
};

test("each reminder goes only to the team inbox and links to the right application", () => {
  assert.deepEqual(stageHours, { new: 48, reviewed: 120, accepted: 168, declined: null });
  for (const status of ["new", "reviewed", "accepted"] as const) {
    const mail = reminderMessage({ ...sample, status }, origin);
    assert.equal(mail.to, "info@dashouse.at");
    assert.ok(mail.text.includes("Example Applicant"));
    assert.ok(mail.text.includes("Milo"));
    assert.ok(mail.text.includes("https://dashouse.at/admin/adoptions?id=222"));
    assert.ok(mail.text.includes(stageHours[status] / 24 + " days"));
  }
});

test("the retry key stays stable until the application enters a new stage", () => {
  const key = (row: Reminder) => reminderMessage(row, origin).idempotencyKey;
  assert.equal(key(sample), key({ ...sample }));
  assert.notEqual(key(sample), key({ ...sample, stage_key: "124.000001" }));
  assert.notEqual(key(sample), key({ ...sample, id: "223" }));
});

test("one failure leaves that reminder pending without blocking other applicants", async () => {
  const queue = [sample, { ...sample, id: "223" }];
  const recorded: string[] = [];
  const result = await deliverReminders(origin, {
    claim: async () => queue.shift(),
    send: async (mail) => {
      if (mail.subject.includes("#222")) throw new Error("test failure");
    },
    record: async (row) => {
      recorded.push(row.id);
    },
  });
  assert.deepEqual(result, { sent: 1, failed: 1 });
  assert.deepEqual(recorded, ["223"]);
});
