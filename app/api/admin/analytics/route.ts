import { dailyLimit, observeBudget } from "@/lib/analytics/budget";
import { requireAdmin } from "@/lib/admin-guard";
import { dbQuery } from "@/lib/db";
import { enabled } from "@/lib/analytics/server";
import { sources, languages, devices, shiftDay, viennaDay, type Counts } from "@/lib/analytics/shared";
import { fail } from "@/lib/api";

// Private, bounded, per-process cache. Always authenticate before looking up a report.
const cache = new Map<string, { expires: number; body: string }>();
const headers = { "Cache-Control": "private, no-store", "Content-Type": "application/json" };
export const dynamic = "force-dynamic";
const date = (s: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && shiftDay(s, 0) === s;

export async function GET(request: Request) {
  if (!(await requireAdmin())) return fail("Unauthorized", 401);
  const q = new URL(request.url).searchParams;
  const from = q.get("from") || "",
    to = q.get("to") || "",
    today = viennaDay();
  const source = q.get("source") || "",
    lang = q.get("lang") || "",
    device = q.get("device") || "";
  if (
    !date(from) ||
    !date(to) ||
    from > to ||
    to > today ||
    from < shiftDay(today, -1096) ||
    (source && !sources.includes(source)) ||
    (lang && !languages.includes(lang)) ||
    (device && !devices.includes(device))
  )
    return fail("Invalid report filters", 400);
  const days = (Date.parse(to) - Date.parse(from)) / 86400000 + 1;
  const previous = shiftDay(from, -days);
  const key = JSON.stringify([today, from, to, source, lang, device]);
  const cached = cache.get(key);
  if (cached && cached.expires > Date.now() && q.get("fresh") !== "1")
    return new Response(cached.body, { headers });
  try {
    const [status] = await dbQuery<
      {
        installed: string;
        refreshed: string | null;
        writes: number;
        cut: string;
        capped_days: string | null;
      }[]
    >`SELECT installed,refreshed, coalesce(writes,0) AS writes,
      (SELECT string_agg(day::text,', ' ORDER BY day) FROM analytics_usage
       WHERE capped AND day BETWEEN ${previous} AND ${to} AND day<${today}::date) AS capped_days,
      greatest(((now()-interval '2160 hours') AT TIME ZONE 'Europe/Vienna')::date+1,
               (refreshed AT TIME ZONE 'Europe/Vienna')::date)::text AS cut
      FROM analytics_status LEFT JOIN analytics_usage ON day=${today}::date`;
    if (!status) throw Error();
    observeBudget(dailyLimit - status.writes);
    // The day of the last successful refresh was still in progress. Include it
    // and any missing days live. A completed period never needs an event scan.
    const cut = status.cut;
    const rows = await dbQuery<{ day: string; source: string; metric: string; total: string }[]>`
      WITH results AS (
        SELECT * FROM analytics_facts(greatest(${previous}::date,${cut}::date),${to}::date+1)
        WHERE ${to}::date >= ${cut}::date
        UNION ALL
        SELECT d.* FROM analytics_daily d WHERE day<${cut}::date AND day BETWEEN ${previous} AND ${to}
      )
      SELECT day::text, source, metric, sum(total)::text AS total FROM results
      WHERE (${source}='' OR source=${source}) AND (${lang}='' OR lang=${lang})
        AND (${device}='' OR device=${device})
      GROUP BY day,source,metric ORDER BY day`;
    const current: Counts = {},
      prior: Counts = {},
      series: Record<string, Counts> = {},
      channels: Record<string, Counts> = {};
    function add(dest: Counts, key: string, n: number) {
      dest[key] = (dest[key] || 0) + n;
    }
    for (const { day, source: channel, metric, total } of rows) {
      const n = Number(total);
      const key = metric.endsWith("_paid") && !["unattributed", "Direct / unknown"].includes(channel);
      const targets = day < from ? [prior] : [current, (series[day] ??= {}), (channels[channel] ??= {})];
      for (const t of targets) {
        add(t, metric, n);
        if (key) add(t, "known", n);
      }
    }
    // Suppress sparse application breakdowns. Never return individual events.
    for (const group of [
      ...Object.values(channels),
      ...Object.values(series),
      ...(source || lang || device ? [current, prior] : []),
    ]) {
      for (const metric of ["applications", "application_starts", "completed_visits", "adoption_start"]) {
        if ((group[metric] || 0) > 0 && group[metric] < 5) group[metric] = -1;
      }
    }
    const body = JSON.stringify({
      success: true,
      writes: status.writes,
      cappedDays: status.capped_days,
      limit: dailyLimit,
      current,
      prior,
      channels,
      series,
      previous,
      enabled: enabled(),
      today,
      installed: viennaDay(new Date(status.installed)),
      refreshed: status.refreshed,
      asOf: new Date().toISOString(),
    });
    if (body.length < 500_000) {
      cache.delete(key);
      if (cache.size >= 24) cache.delete(cache.keys().next().value!);
      cache.set(key, { expires: Date.now() + 60_000, body });
    }
    return new Response(body, { headers });
  } catch {
    return fail("Report unavailable. Check the analytics migration and database connection.", 503);
  }
}
