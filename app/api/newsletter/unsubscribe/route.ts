import { NextRequest } from "next/server";
import { unsubscribe } from "@/lib/newsletter-store";

export const dynamic = "force-dynamic";

const page = (title: string, body: string) =>
  new Response(
    `<!doctype html><html lang="de"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${title}</title></head><body style="font-family:system-ui,sans-serif;background:#101010;color:#fff;display:grid;place-items:center;min-height:100vh;margin:0;text-align:center;padding:1rem"><div><h1 style="color:#f0b24e">${title}</h1><p>${body}</p><p><a href="/" style="color:#f0b24e">dashouse.at</a></p></div></body></html>`,
    { headers: { "Content-Type": "text/html; charset=utf-8" } }
  );

async function handle(req: NextRequest) {
  const token = req.nextUrl.searchParams.get("token")?.trim() ?? "";
  if (!/^[a-f0-9]{48}$/.test(token)) return page("Link ungültig / Invalid link", "Dieser Abmeldelink ist ungültig. / This unsubscribe link is not valid.");
  const done = await unsubscribe(token).catch(() => false);
  return done
    ? page("Abgemeldet / Unsubscribed", "Du erhältst keine Newsletter mehr von Das House. / You will no longer receive newsletters from Das House.")
    : page("Link ungültig / Invalid link", "Dieser Abmeldelink ist ungültig. / This unsubscribe link is not valid.");
}

export const GET = handle;
export const POST = handle;
