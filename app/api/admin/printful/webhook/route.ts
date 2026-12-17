import { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/admin-guard";
import { isPrintfulConfigured, setWebhook } from "@/lib/printful";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  if (!(await requireAdmin())) return fail("Unauthorized", 401);
  if (!isPrintfulConfigured()) return fail("PRINTFUL_API_TOKEN is not configured", 500);
  const secret = process.env.PRINTFUL_WEBHOOK_SECRET?.trim();
  if (!secret) return fail("PRINTFUL_WEBHOOK_SECRET is not configured", 500);
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || req.nextUrl.origin;
  if (!origin.startsWith("https://")) return fail("Printful needs a public https URL — set NEXT_PUBLIC_SITE_URL", 400);
  try {
    await setWebhook(`${origin}/api/shop/printful-webhook?token=${encodeURIComponent(secret)}`, ["package_shipped"]);
    return ok({ message: "Printful shipping notifications connected" });
  } catch (error) {
    return fail(`Could not register webhook: ${(error as Error).message}`, 502);
  }
}
