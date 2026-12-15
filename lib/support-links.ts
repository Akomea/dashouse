export type SupportLinks = { url: string; monthlyUrl: string };

export const emptySupportLinks: SupportLinks = { url: "", monthlyUrl: "" };

export function safeHttpsUrl(value: unknown): string {
  const v = typeof value === "string" ? value.trim() : "";
  return /^https:\/\/\S+$/i.test(v) ? v : "";
}
