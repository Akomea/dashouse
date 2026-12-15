import { NextRequest } from "next/server";
import { ok } from "@/lib/api";
import { getGoogleReviews } from "@/lib/google-reviews";
import { parseLocale } from "@/lib/i18n/locales";

export async function GET(req: NextRequest) {
  const data = await getGoogleReviews(parseLocale(req.nextUrl.searchParams.get("lang")));
  return ok({ data }, { headers: { "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400" } });
}
