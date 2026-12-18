import { paused, budgetHeaders, dailyLimit, observeBudget } from "@/lib/analytics/budget";
import { z } from "zod";
import { NextResponse } from "next/server";
import { actions, categories, sources } from "@/lib/analytics/shared";
import { acceptWrite, hash, session, token } from "@/lib/analytics/server";
import { dbQuery } from "@/lib/db";

const schema = z
  .object({
    source: z.string().refine((s) => sources.includes(s) && s !== "unattributed"),
    lang: z.enum(["en", "de"]),
    route: z.enum(categories),
    events: z
      .array(
        z
          .object({
            id: z.string().uuid(),
            name: z.enum(actions),
            placement: z.enum(["", "banner", "story", "navigation", "instagram", "tiktok"]),
          })
          .strict(),
      )
      .min(1)
      .max(12),
  })
  .strict();

export async function POST(req: Request) {
  const res = new NextResponse(null, { status: 204, headers: { "Cache-Control": "no-store" } });
  function setVisit(value: string) {
    res.cookies.set("dh_visit", value, {
      httpOnly: true,
      secure: req.headers.get("origin")?.startsWith("https://"),
      sameSite: "lax",
      path: "/",
      maxAge: value ? 1800 : 0,
    });
  }
  if (!acceptWrite(req)) return new NextResponse(null, { status: 403 });
  const { allowed, value } = await session();
  if (!allowed) {
    setVisit("");
    return res;
  }
  if (paused()) return new NextResponse(null, { status: 204, headers: budgetHeaders() });
  const raw = await req.text();
  if (raw.length > 4096) return new NextResponse(null, { status: 413 });
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const result = schema.safeParse(payload);
  if (!result.success) return new NextResponse(null, { status: 400 });
  const { events, lang, route, source } = result.data;
  const ua = req.headers.get("user-agent") || "";
  const device = /ipad|tablet|android(?!.*mobile)/i.test(ua)
    ? "tablet"
    : /mobile|iphone/i.test(ua)
      ? "mobile"
      : "desktop";
  const fresh = token();
  try {
    const [row] = await dbQuery<{ id: string | null; remaining: number }[]>`
      WITH budget AS (SELECT analytics_reserve(${dailyLimit}) remaining), input AS (
        SELECT DISTINCT ON (id) * FROM jsonb_to_recordset(${JSON.stringify(events)}::jsonb)
          AS e(id uuid,name text,placement text)
        WHERE (SELECT remaining FROM budget)>=0 AND NOT EXISTS (SELECT 1 FROM analytics_events old WHERE old.id=e.id)
      ), resumed AS (
        UPDATE analytics_visits SET touched=now()
        WHERE id=${value ? hash(value) : ""} AND touched>now()-interval '30 minutes' AND EXISTS(SELECT 1 FROM input)
        RETURNING id
      ), created AS (
        INSERT INTO analytics_visits(id,source,lang,device,entry)
        SELECT ${hash(fresh)},${source},${lang},${device},${route}
        WHERE NOT EXISTS(SELECT 1 FROM resumed) AND EXISTS(SELECT 1 FROM input)
        RETURNING id
      ), current_visit AS (SELECT id FROM resumed UNION ALL SELECT id FROM created),
      saved AS (
        INSERT INTO analytics_events(id,visit,name,route,lang,placement)
        SELECT e.id,v.id,e.name,${route},${lang},e.placement FROM input e CROSS JOIN current_visit v
        ON CONFLICT DO NOTHING
      ) SELECT id,remaining FROM budget LEFT JOIN current_visit ON true`;
    observeBudget(row.remaining);
    if (paused()) res.headers.set("X-Analytics-Paused", budgetHeaders()["X-Analytics-Paused"]!);
    if (row.id) setVisit(value && row.id === hash(value) ? value : fresh);
    return res;
  } catch {
    return new NextResponse(null, { status: 503 });
  }
}
