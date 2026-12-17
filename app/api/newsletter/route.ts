import { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/admin-guard";
import { newsletterWelcomeEmail } from "@/lib/email-templates";
import { isMailConfigured, sendMail } from "@/lib/mail";
import { newsletterSchema, subscribersToCsv } from "@/lib/newsletter";
import { listSubscribers, subscribe } from "@/lib/newsletter-store";

export const dynamic = "force-dynamic";

export async function POST(req: NextRequest) {
  const parsed = newsletterSchema.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return fail("Please enter a valid email and accept the consent.", 400, { code: "VALIDATION_ERROR" });
  const data = parsed.data;
  if (data.website) return ok({ message: "Subscribed" });
  try {
    const token = await subscribe(data.email, data.locale, data.source);
    if (token && isMailConfigured()) {
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || req.nextUrl.origin;
      await sendMail({
        to: data.email,
        ...newsletterWelcomeEmail({
          locale: data.locale,
          unsubscribeUrl: `${siteUrl}/api/newsletter/unsubscribe?token=${encodeURIComponent(token)}`,
        }),
      }).catch((error) => console.error("newsletter welcome email:", error));
    }
    return ok({ message: "Subscribed" });
  } catch (error) {
    console.error("newsletter subscribe:", error);
    return fail("Could not subscribe right now.", 500, { code: "SAVE_FAILED" });
  }
}

export async function GET(req: NextRequest) {
  if (!(await requireAdmin())) return fail("Unauthorized", 401);
  try {
    const all = req.nextUrl.searchParams.get("all") === "1";
    const rows = await listSubscribers(all);
    if (req.nextUrl.searchParams.get("format") === "csv") {
      const siteUrl = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || req.nextUrl.origin;
      return new Response(subscribersToCsv(rows.filter((r) => !r.unsubscribed_at), siteUrl), {
        headers: {
          "Content-Type": "text/csv; charset=utf-8",
          "Content-Disposition": `attachment; filename="das-house-newsletter-${new Date().toISOString().slice(0, 10)}.csv"`,
        },
      });
    }
    return ok({ data: rows.map(({ unsubscribe_token: _token, ...row }) => row) });
  } catch (error) {
    return fail(`Failed to load subscribers: ${(error as Error).message}`, 500);
  }
}
