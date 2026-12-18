// Compare only paired, observed answers. Never count inaccessible tools as omissions.
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const read = path => JSON.parse(readFileSync(path, "utf8"));
const before = read("docs/seo/baseline.json");
const after = process.argv[2] ? read(process.argv[2]) : [];
const key = r => JSON.stringify([r.platform, r.language, r.topic, r.question]);
const valid = r => ["recommended", "mentioned", "omitted"].includes(r?.status);
const byKey = new Map(after.map(r => [key(r), r]));
assert.equal(byKey.size, after.length, "Duplicate follow-up rows");
assert.equal(new Set(before.map(key)).size, 42);
if (process.argv[2]) assert.ok(after.length === 42 && before.every(r => byKey.has(key(r))), "Use all 42 original prompts");
const tally = rows => rows.length ? rows.filter(r => r.status === "recommended").length + "/" + rows.length : "no data";
function report(rows) {
  const available = rows.filter(valid);
  const paired = available.filter(r => valid(byKey.get(key(r))));
  return {
    baseline: tally(available),
    missing: rows.length - available.length,
    ...(after.length ? {
      followUp: tally(rows.map(r => byKey.get(key(r))).filter(valid)),
      pairedBefore: tally(paired),
      pairedAfter: tally(paired.map(r => byKey.get(key(r)))),
    } : {}),
  };
}
console.table({ overall: report(before), ...Object.fromEntries(["platform","language","topic"].flatMap(
  field => Object.entries(Object.groupBy(before, r => r[field])).map(([name, rows]) => [name, report(rows)])
)) });
