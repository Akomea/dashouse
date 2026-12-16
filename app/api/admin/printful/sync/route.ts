import { revalidateTag } from "next/cache";
import { fail, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/admin-guard";
import { publicCacheTags } from "@/lib/cached-reads";
import { isPrintfulConfigured } from "@/lib/printful";
import { syncFromPrintful } from "@/lib/shop-store";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST() {
  if (!(await requireAdmin())) return fail("Unauthorized", 401);
  if (!isPrintfulConfigured()) return fail("PRINTFUL_API_TOKEN is not configured", 500);
  try {
    const result = await syncFromPrintful();
    revalidateTag(publicCacheTags.giftShop);
    return ok({ message: "Printful sync complete", ...result });
  } catch (error) {
    return fail(`Printful sync failed: ${(error as Error).message}`, 500);
  }
}
