import test from "node:test";
import assert from "node:assert/strict";
import { category, referral, rate, shiftDay, viennaDay } from "./shared.ts";

test("known referral sources, exact hosts and tag precedence", () => {
  assert.equal(referral("chatgpt.com", "https://google.com/"), "ChatGPT");
  assert.equal(referral(null, "https://www.perplexity.ai/search/anything"), "Perplexity");
  assert.equal(referral(null, "https://gemini.google.com/app"), "Gemini");
  assert.equal(referral(null, "https://google.at/search?q=cat"), "Google");
  assert.equal(referral(null, "https://chatgpt.com.example.org"), "Other");
  assert.equal(referral("random", "https://l.instagram.com/"), "Instagram");
  assert.equal(referral(null, "https://checkout.stripe.com"), "Direct / unknown");
  assert.equal(referral(null, ""), "Direct / unknown");
});
test("sensitive URLs never become page categories", () => {
  for (const p of [
    "/admin",
    "/admin/analytics",
    "/api/adopt",
    "/gutschein/success",
    "/gift-shop/success",
    "/unknown",
  ])
    assert.equal(category(p), null);
  assert.equal(category("/gift-shop/123-mug"), "product");
});
test("Vienna days and comparisons across clock changes", () => {
  assert.equal(viennaDay(new Date("2026-03-29T22:10Z")), "2026-03-30");
  assert.equal(viennaDay(new Date("2026-10-25T22:10Z")), "2026-10-25");
  assert.equal(shiftDay("2026-03-30", -1), "2026-03-29");
  assert.equal(shiftDay("2026-10-25", 1), "2026-10-26");
  assert.equal(rate(0, 0), "—");
  assert.equal(rate(1, 3), "33.3%");
});
