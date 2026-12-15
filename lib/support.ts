import { getCachedSettings } from "@/lib/cached-reads";
import { emptySupportLinks, safeHttpsUrl, type SupportLinks } from "@/lib/support-links";

export async function getSupportLinks(): Promise<SupportLinks> {
  try {
    const settings = await getCachedSettings();
    const get = (key: string) => safeHttpsUrl(settings.find((s) => s.setting_key === key)?.setting_value);
    return { url: get("support_url"), monthlyUrl: get("support_monthly_url") };
  } catch (err) {
    console.error("support:", err);
    return emptySupportLinks;
  }
}
