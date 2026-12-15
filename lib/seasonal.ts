import { toBool } from "@/lib/api";
import { getCachedSettings } from "@/lib/cached-reads";

export async function getChristmasMode(): Promise<boolean> {
  try {
    const settings = await getCachedSettings();
    const row = settings.find((setting) => setting.setting_key === "christmas_mode");
    return toBool(row?.setting_value);
  } catch (err) {
    console.error("seasonal:", err);
    return false;
  }
}
