import { NextRequest } from "next/server";
import { fail, ok } from "@/lib/api";
import { requireAdmin } from "@/lib/admin-guard";
import { dbQuery } from "@/lib/db";
import { messageReceivedEmail } from "@/lib/email-templates";
import { ensureFeedbackTable, feedbackSchema, saveFeedback } from "@/lib/feedback-store";
import { FEEDBACK_STATUSES } from "@/lib/feedback-types";
import { isMailConfigured, sendMail } from "@/lib/mail";

export const dynamic = "force-dynamic";

const TYPE_LABELS = { suggestion: "Suggestion", feedback: "Feedback", issue: "Issue" } as const;

export async function POST(req: NextRequest) {
  try {
    const parsed = feedbackSchema.safeParse(await req.json());
    if (!parsed.success) {
      return fail("Please check the form fields.", 400, {
        code: "VALIDATION_ERROR",
        fieldErrors: parsed.error.flatten().fieldErrors,
      });
    }

    const data = parsed.data;
    // Honeypot: bots fill the hidden "website" field
    if (data.website) {
      return ok({ message: "Thanks!" });
    }

    const saved = await saveFeedback(data, req.headers.get("user-agent") ?? "");

    let emailed = false;
    if (isMailConfigured()) {
      const label = TYPE_LABELS[data.type];
      try {
        await sendMail({
          subject: `Das House ${label}: ${data.message.slice(0, 60)}`,
          text: [
            `Type: ${label}`,
            `Name: ${data.name || "—"}`,
            `Email: ${data.email || "—"}`,
            `Page: ${data.pageUrl || "—"}`,
            `Language: ${data.locale.toUpperCase()}`,
            "",
            data.message,
          ].join("\n"),
          replyTo: data.email || undefined,
        });
        emailed = true;
      } catch (error) {
        console.error("feedback email:", error);
      }

      if (data.email) {
        await sendMail({
          to: data.email,
          ...messageReceivedEmail({ locale: data.locale, name: data.name, kind: "feedback", message: data.message }),
          idempotencyKey: saved?.id ? `feedback-${saved.id}-ack` : undefined,
        }).catch((error) => console.error("feedback ack email:", error));
      }
    }

    return ok({ message: "Feedback saved", id: saved?.id, emailed });
  } catch (error) {
    console.error("feedback save:", error);
    return fail("We couldn't send your feedback right now.", 500, { code: "SAVE_FAILED" });
  }
}

export async function GET() {
  try {
    if (!(await requireAdmin())) {
      return fail("Unauthorized", 401);
    }
    await ensureFeedbackTable();
    const data = await dbQuery`
      SELECT id, type, message, name, email, page_url, locale, user_agent, status, created_at
      FROM feedback
      ORDER BY created_at DESC
      LIMIT 200
    `;
    return ok({ data });
  } catch (error) {
    return fail(`Failed to load feedback: ${(error as Error).message}`, 500);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    if (!(await requireAdmin())) {
      return fail("Unauthorized", 401);
    }
    const body = await req.json();
    const id = Number(body?.id);
    const status = String(body?.status ?? "").trim();
    if (!id || !(FEEDBACK_STATUSES as readonly string[]).includes(status)) {
      return fail("id and valid status are required");
    }
    await ensureFeedbackTable();
    const result = await dbQuery`
      UPDATE feedback
      SET status = ${status}
      WHERE id = ${id}
      RETURNING id, status
    `;
    return ok({ data: result });
  } catch (error) {
    return fail(`Failed to update feedback: ${(error as Error).message}`, 500);
  }
}
