import { viennaDay } from "./shared";
let pausedDay = "";
export function observeResponse(response: Response) {
  const day = response.headers.get("X-Analytics-Paused");
  if (day) pausedDay = day;
}
let running = false;
export function setRunning(value: boolean) {
  running = value;
}
export function preference() {
  if (!running || typeof document === "undefined") return "no";
  try {
    const cookies = document.cookie.split("; ");
    return cookies.includes("dh_measure=yes") ? "yes" : cookies.includes("dh_measure=no") ? "no" : "";
  } catch {
    return "no";
  }
}
export function measured() {
  return preference() === "yes" && (!pausedDay || pausedDay !== viennaDay());
}
