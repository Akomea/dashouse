import { linkOutcome } from "@/lib/analytics/server";
import { fail, ok } from "@/lib/api";
import { validateAdoptPayload } from "@/lib/adopt";
import { isAdoptionStorageUp, saveAdoptionApplication } from "@/lib/adoption-store";
import { adoptionConfirmationEmail, adoptionTeamNotificationEmail } from "@/lib/email-templates";
import { isMailConfigured, sendMail } from "@/lib/mail";

export const dynamic = "force-dynamic";

export async function GET() {
  const accepting = await isAdoptionStorageUp();
  return ok({ accepting }, { headers: { "Cache-Control": "no-store" } });
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = validateAdoptPayload(body);
    if (!parsed.success) {
      return fail("Please check the highlighted fields.", 400, {
        code: "VALIDATION_ERROR",
        fieldErrors: parsed.fieldErrors,
      });
    }

    const data = parsed.data;
    const saved = await saveAdoptionApplication(data);
    await linkOutcome("adoption", saved.id);

    // Email is optional — DB save is what makes submit succeed
    let emailed = false;
    let confirmationSent = false;
    if (isMailConfigured()) {
      const origin = process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") || new URL(req.url).origin;
      const link = new URL("/admin/adoptions", origin);
      link.searchParams.set("id", String(saved.id));
      try {
        await sendMail({
          ...adoptionTeamNotificationEmail({ id: saved.id, name: data.fullName, cats: data.whichCats, link: link.href }),
          replyTo: data.email,
          idempotencyKey: `adopt-${saved.id}-team`,
        });
        emailed = true;
      } catch (error) {
        console.error("adopt team email:", error);
      }

      try {
        await sendMail({
          to: data.email,
          ...adoptionConfirmationEmail({ locale: data.locale, name: data.fullName }),
          idempotencyKey: saved?.id ? `adopt-${saved.id}-applicant` : undefined,
        });
        confirmationSent = true;
      } catch (error) {
        console.error("adopt applicant email:", error);
      }
    }

    return ok({
      message: "Application saved successfully",
      id: saved?.id,
      emailed,
      confirmationSent,
    });
  } catch (error) {
    console.error("adopt save:", error);
    return fail("We couldn't save the application right now.", 500, {
      code: "SAVE_FAILED",
    });
  }
}
