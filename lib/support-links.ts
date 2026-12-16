export type SupportLinks = { url: string; monthlyUrl: string };

export const emptySupportLinks: SupportLinks = { url: "", monthlyUrl: "" };

export function safeHttpsUrl(value: unknown): string {
  const v = typeof value === "string" ? value.trim() : "";
  return /^https:\/\/\S+$/i.test(v) ? v : "";
}

export function kofiPanelSrc(value: unknown): string {
  const url = safeHttpsUrl(value);
  if (!url) return "";
  try {
    const { hostname, pathname } = new URL(url);
    const name = pathname.replace(/^\/+|\/+$/g, "");
    if (!/^(www\.)?ko-fi\.com$/i.test(hostname) || !/^[\w-]+$/.test(name)) return "";
    return `https://ko-fi.com/${name}/?hidefeed=true&widget=true&embed=true`;
  } catch {
    return "";
  }
}
