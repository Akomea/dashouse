import assert from "node:assert/strict";
import test from "node:test";
import { validateAdoptPayload } from "./adopt.ts";

const application = {
  fullName: "Test Applicant",
  dateOfBirth: "1990-01-01",
  phone: "123456",
  email: "test@example.com",
  address: "Test Street 1",
  cityPostal: "1010 Wien",
  householdSize: "1",
  children: "no",
  otherAnimals: "no",
  homeType: "apartment",
  livingSpace: "60",
  balcony: "no",
  renting: "no",
  employmentStatus: "fullTime",
  hoursAway: "hours4to6",
  hadCats: "no",
  specialNeeds: "no",
  whyAdopt: "I want to give a cat a home.",
  consent: true,
};

test("online applications require consent but no signature or place and date", () => {
  assert.ok(validateAdoptPayload(application).success);
  const result = validateAdoptPayload({ ...application, consent: false });
  assert.ok(!result.success);
  assert.equal(result.fieldErrors.consent, "consent");
});

for (const [parent, detail, answer] of [
  ["children", "childrenAges", "9"],
  ["otherAnimals", "otherAnimalsDetail", "One dog"],
  ["balcony", "secured", "no"],
  ["renting", "landlordPermission", "pending"],
  ["hadCats", "hadCatsDetail", "Ten years"],
] as const) {
  test(`${detail} is required only when ${parent} is yes`, () => {
    const visible = { ...application, [parent]: "yes" };
    const missing = validateAdoptPayload(visible);
    assert.ok(!missing.success);
    assert.equal(missing.fieldErrors[detail], "required");

    const complete = validateAdoptPayload({ ...visible, [detail]: answer });
    assert.ok(complete.success);
    assert.equal(complete.data[detail], answer);

    const hidden = validateAdoptPayload({ ...application, [detail]: answer });
    assert.ok(hidden.success);
    assert.ok(!(detail in hidden.data));
  });
}
