import { getCachedBusinessInfoRow } from "@/lib/cached-reads";
import { defaultBusinessInfo, normalizeBusinessInfo, type BusinessInfo } from "@/lib/business-info";

export async function getBusinessInfo(): Promise<BusinessInfo> {
  try {
    const row = await getCachedBusinessInfoRow();
    return normalizeBusinessInfo(row);
  } catch (err) {
    console.error("business-info:", err);
    return defaultBusinessInfo;
  }
}
