import { viennaDay } from "./shared";

const limit = Number(process.env.DH_ANALYTICS_DAILY_LIMIT ?? 2000);
export const dailyLimit = Number.isSafeInteger(limit) && limit > 0 && limit <= 2147483647 ? limit : 0;

// Postgres enforces the shared limit. Warm instances can skip further round trips.
let pausedDay = "";
export function paused() {
  return dailyLimit === 0 || (pausedDay !== "" && pausedDay === viennaDay());
}
export function observeBudget(remaining: number) {
  if (remaining <= 0) pausedDay = viennaDay();
}
export function budgetHeaders(): Record<string, string> {
  return paused() ? { "X-Analytics-Paused": viennaDay() } : {};
}
