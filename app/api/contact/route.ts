import { fail, ok } from "@/lib/api";
import { messageReceivedEmail } from "@/lib/email-templates";
import { isMailConfigured, sendMail } from "@/lib/mail";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const name = String(body?.name ?? "").trim();
    const email = String(body?.email ?? "").trim();
    const message = String(body?.message ?? "").trim();
    const locale = body?.locale === "en" ? "en" : "de";

    if (!name || !email || !message) {
      return fail("name, email and message are required");
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return fail("Please enter a valid email address");
    }

    if (!isMailConfigured()) {
      return fail("Email delivery is not configured on the server.", 503, {
        code: "SMTP_NOT_CONFIGURED",
      });
    }

    await sendMail({
      subject: `Das House Contact: ${name}`,
      text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
      replyTo: email,
    });

    await sendMail({ to: email, ...messageReceivedEmail({ locale, name, kind: "contact", message }) }).catch((error) =>
      console.error("contact ack email:", error)
    );

    return ok({ message: "Message sent successfully" });
  } catch (error) {
    return fail(`Failed to send message: ${(error as Error).message}`, 500);
  }
}
