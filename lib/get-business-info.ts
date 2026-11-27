import { unstable_noStore as noStore } from "next/cache";
import { dbQuery } from "@/lib/db";
import { defaultBusinessInfo, normalizeBusinessInfo, type BusinessInfo } from "@/lib/business-info";

export async function getBusinessInfo(): Promise<BusinessInfo> {
  noStore();
  try {
    const result = (await dbQuery`SELECT * FROM business_info WHERE id = 1`) as Record<string, unknown>[];
    return normalizeBusinessInfo(result[0] ?? null);
  } catch (err) {
    console.error("business-info:", err);
    return defaultBusinessInfo;
  }
}
