"use client";
import { useEffect, useRef, useState } from "react";
import { devices, languages, sources, shiftDay, rate, type Counts } from "@/lib/analytics/shared";
import "./report.css";

type ReportData = {
  current: Counts;
  prior: Counts;
  series: Record<string, Counts>;
  channels: Record<string, Counts>;
  installed: string;
  previous: string;
  asOf: string;
  refreshed: string | null;
  enabled: boolean;
  writes: number;
  cappedDays: string | null;
  limit: number;
  today: string;
};
const euros = (cents: number) =>
  (cents / 100).toLocaleString("en-IE", { style: "currency", currency: "EUR" });
const count = (n: number) => (n < 0 ? "<5" : (n || 0).toLocaleString("en-GB"));
const paid = (r: Counts) => (r.shop_paid || 0) + (r.voucher_paid || 0);
const sales = (r: Counts) => (r.shop_cents || 0) + (r.voucher_cents || 0);
const when = (s: string) =>
  new Date(s).toLocaleString("en-GB", { timeZone: "Europe/Vienna", dateStyle: "medium", timeStyle: "short" });
const aiSources = ["ChatGPT", "Perplexity", "Gemini", "Copilot"];
const panels: Record<string, Record<string, string>> = {
  Overview: {
    visits: "Tracked visits",
    page_view: "Page views",
    booking_visits: "Visits with reservation clicks",
    applications: "Saved applications",
    signup: "New tracked subscribers",
  },
  Sources: {},
  Reservations: {
    reservation_click: "All reservation clicks",
    booking_visits: "Visits with a click",
    reservation_navigation: "Navigation",
    reservation_banner: "Homepage banner",
    reservation_story: "Café story",
  },
  Commerce: {},
  Adoption: {
    application_starts: "Visits starting an application",
    completed_visits: "Visits with start and submission",
    applications: "Saved applications",
    adoption_pdf_click: "PDF clicks",
  },
  Engagement: {
    menu_view: "Visits viewing menu",
    menu_pdf_click: "Menu PDF clicks",
    directions_click: "Directions clicks",
    phone_click: "Phone clicks",
    language_change: "Language changes",
    social_click: "Social clicks",
    social_instagram: "Instagram clicks",
    social_tiktok: "TikTok clicks",
    signup: "New tracked subscribers",
    reactivation: "Tracked reactivations",
    page_home: "Homepage views",
    page_voucher: "Voucher views",
    page_shop: "Shop views",
    page_product: "Product views",
    page_adopt: "Adoption views",
  },
};

export default function Report({ today }: { today: string }) {
  const [filters, set] = useState({
    from: shiftDay(today, -28),
    to: shiftDay(today, -1),
    source: "",
    device: "",
    lang: "",
  });
  const [section, select] = useState("Overview");
  const [chart, metric] = useState("visits");
  const lastRefresh = useRef(0);
  const [refresh, reload] = useState(0);
  const [data, load] = useState<ReportData>();
  const [error, fail] = useState("");
  const { from, to, source, device, lang } = filters;
  useEffect(() => {
    const controller = new AbortController();
    load(undefined);
    fail("");
    if (!from || !to || from > to) {
      fail("Choose a valid date range.");
      return;
    }
    const params = new URLSearchParams(filters);
    if (lastRefresh.current !== refresh) params.set("fresh", "1");
    lastRefresh.current = refresh;
    fetch("/api/admin/analytics?" + params, {
      signal: controller.signal,
      cache: "no-store",
    })
      .then(async (r) => {
        const result = await r.json();
        if (!r.ok) throw Error(result.error);
        if (!controller.signal.aborted) load(result);
      })
      .catch((e) => {
        if (!controller.signal.aborted) fail(e.message);
      });
    return () => controller.abort();
  }, [filters, refresh, from, to]);
  const c = data?.current || {},
    p = data?.prior || {};
  const filtered = Boolean(source || device || lang);
  const ai = Object.entries(data?.channels || {})
    .filter(([name]) => aiSources.includes(name))
    .map(([, r]) => r);
  const aiVisits = ai.reduce((n, r) => n + (r.visits || 0), 0);
  const dates = Array.from(
    { length: Math.max(0, Math.min(1097, 1 + (Date.parse(to) - Date.parse(from)) / 86400000)) },
    (_, i) => shiftDay(from, i),
  );
  const value = (r: Counts) => (chart === "sales" ? sales(r) : r[chart] || 0);
  const peak = Math.max(0, ...dates.map((d) => value(data?.series[d] || {})));
  const comparison = data && data.previous > data.installed;
  const present = data && to >= data.installed;
  const card = (label: string, val: string, prev?: string) => (
    <article key={label}>
      <small>{label}</small>
      <b>{val}</b>
      {prev && <small>{comparison ? "Prior period · " + prev : "No full comparison yet"}</small>}
    </article>
  );
  const cell = (r: Counts, k: string) => count(r[k] || 0);
  function range(n: number) {
    set({ ...filters, from: shiftDay(today, -n), to: shiftDay(today, -1) });
  }
  return (
    <div className="dh-report">
      <header>
        <div>
          <small>DAS HOUSE / VIENNA</small>
          <h1>Analytics</h1>
        </div>
        <button onClick={() => reload(refresh + 1)}>Refresh</button>
      </header>
      <div className="filters">
        {(
          [
            ["from", "From"],
            ["to", "To"],
          ] as const
        ).map(([k, title]) => (
          <label key={k}>
            {title}
            <input
              type="date"
              value={filters[k]}
              max={today}
              min={shiftDay(today, -1096)}
              onChange={(e) => set({ ...filters, [k]: e.target.value })}
            />
          </label>
        ))}
        {(
          [
            ["source", "Source", sources],
            ["lang", "Entry language", languages],
            ["device", "Device", devices],
          ] as const
        ).map(([k, title, opts]) => (
          <label key={k}>
            {title}
            <select value={filters[k]} onChange={(e) => set({ ...filters, [k]: e.target.value })}>
              <option value="">All</option>
              {opts.map((o) => (
                <option key={o}>{o}</option>
              ))}
            </select>
          </label>
        ))}
        {[7, 28, 90].map((n) => (
          <button key={n} onClick={() => range(n)}>
            {n} days
          </button>
        ))}
        <button onClick={() => set({ ...filters, source: "", lang: "", device: "", from: today, to: today })}>
          Today
        </button>
      </div>
      <nav>
        {Object.keys(panels).map((k) => (
          <button key={k} aria-pressed={section === k} onClick={() => select(k)}>
            {k}
          </button>
        ))}
      </nav>
      {error ? (
        <p role="alert">{error}</p>
      ) : !data ? (
        <p role="status">Loading report…</p>
      ) : (
        <>
          <p>
            Vienna time · Updated {when(data.asOf)} · Last daily summary{" "}
            {data.refreshed ? when(data.refreshed) : "pending"}
          </p>
          <p>
            Completed days use daily summaries. Late payments update earlier checkout conversions at the next
            summary.
          </p>
          {data.enabled && (
            <p className={data.writes >= data.limit * 0.8 ? "notice" : undefined}>
              Optional analytics today · {data.writes.toLocaleString("en-IE")} of{" "}
              {data.limit.toLocaleString("en-IE")} write batches.
              {data.limit === 0
                ? " Collection disabled by configuration."
                : data.writes >= data.limit
                  ? " Collection paused until midnight in Vienna. Visit data is incomplete. Orders still count."
                  : data.writes >= data.limit * 0.8
                    ? " Approaching the daily limit."
                    : ""}
            </p>
          )}
          {data.cappedDays && (
            <details className="notice">
              <summary>
                Tracking reached its limit on {data.cappedDays.split(", ").length} days in this report or its
                comparison period. Visit counts may be incomplete.
              </summary>
              <p>{data.cappedDays}</p>
            </details>
          )}
          {!data.enabled && <p className="notice">Optional visit tracking is switched off.</p>}
          {(!data.refreshed || Date.parse(data.asOf) - Date.parse(data.refreshed) > 36 * 3600000) && (
            <p className="notice">Check the daily maintenance job. Archived data may be incomplete.</p>
          )}
          {from <= data.installed && (
            <p className="notice">
              Reporting began on {data.installed}. Earlier days are unavailable and the first day is partial.
            </p>
          )}
          {to === today && <p className="notice">Today is still in progress.</p>}
          {filtered && (
            <p>Only records matching the filters are shown. Unattributed outcomes lack visit details.</p>
          )}
          {!present ? (
            <p>
              No coverage for this period.{" "}
              <button onClick={() => set({ ...filters, from: today, to: today })}>View today</button>
            </p>
          ) : (
            <>
              <div className="metrics">
                {section === "Sources" && (
                  <>
                    {card("AI referral visits", count(aiVisits))}
                    {card("AI share of visits", rate(aiVisits, c.visits))}
                    {card("AI-linked orders", count(ai.reduce((n, r) => n + paid(r), 0)))}
                    {card("AI-linked gross sales", euros(ai.reduce((n, r) => n + sales(r), 0)))}
                  </>
                )}
                {Object.entries(panels[section]).map(([k, title]) => card(title, cell(c, k), cell(p, k)))}
                {["Overview", "Commerce", "Sources"].includes(section) && (
                  <>
                    {card("Gross sales", euros(sales(c)), euros(sales(p)))}
                    {card("Paid orders", count(paid(c)), count(paid(p)))}
                    {card("Average order", paid(c) ? euros(sales(c) / paid(c)) : "—")}
                    {card("Known source", rate(c.known || 0, paid(c)))}
                  </>
                )}
                {["Reservations", "Overview"].includes(section) &&
                  card("Reservation interest", rate(c.booking_visits || 0, c.visits))}
                {section === "Adoption" &&
                  card(
                    "Completion",
                    c.completed_visits < 0 || c.application_starts < 0
                      ? "—"
                      : rate(c.completed_visits || 0, c.application_starts),
                  )}
              </div>
              <section>
                <header>
                  <h2>Daily trend</h2>
                  <select aria-label="Chart measure" value={chart} onChange={(e) => metric(e.target.value)}>
                    <option value="visits">Tracked visits</option>
                    <option value="reservation_click">Reservation clicks</option>
                    <option value="page_view">Page views</option>
                    <option value="sales">Gross sales</option>
                  </select>
                </header>
                <div className="bars">
                  {dates.map((d) => {
                    const n = value(data.series[d] || {});
                    return (
                      <span
                        key={d}
                        title={
                          d +
                          " · " +
                          (d < data.installed ? "No data" : chart === "sales" ? euros(n) : count(n))
                        }
                        style={{
                          height:
                            d < data.installed ? "100%" : Math.max(1, (n / Math.max(1, peak)) * 100) + "%",
                          background: d < data.installed ? "#edf0f3" : undefined,
                        }}
                      />
                    );
                  })}
                </div>
                <header>
                  <small>{from}</small>
                  <small>Peak {chart === "sales" ? euros(peak) : count(peak)}</small>
                  <small>{to}</small>
                </header>
              </section>
              {section === "Commerce" && (
                <section>
                  <h2>Checkout to payment</h2>
                  <table>
                    <thead>
                      <tr>
                        <th>Category</th>
                        <th>Started</th>
                        <th>Converted</th>
                        <th>Pending</th>
                        <th>Rate</th>
                        <th>Paid</th>
                        <th>Gross</th>
                      </tr>
                    </thead>
                    <tbody>
                      {["voucher", "shop"].map((k) => (
                        <tr key={k}>
                          <th>{k === "shop" ? "Merchandise" : "Vouchers"}</th>
                          <td>{cell(c, k + "_starts")}</td>
                          <td>{cell(c, k + "_converted")}</td>
                          <td>{cell(c, k + "_pending")}</td>
                          <td>{rate(c[k + "_converted"] || 0, c[k + "_starts"])}</td>
                          <td>{cell(c, k + "_paid")}</td>
                          <td>{euros(c[k + "_cents"] || 0)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <p>
                    Conversion follows checkouts started in the period. Paid orders and gross sales use
                    payment date. Shop totals include shipping. Refunds and fees are excluded from
                    calculations.
                  </p>
                </section>
              )}
              <section>
                <h2>Traffic sources</h2>
                <table>
                  <thead>
                    <tr>
                      <th>Source</th>
                      <th>Visits</th>
                      <th>Reservation clicks</th>
                      <th>Interest</th>
                      <th>Applications</th>
                      <th>Orders</th>
                      <th>Gross</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(data.channels)
                      .sort((a, b) => (b[1].visits || 0) - (a[1].visits || 0))
                      .map(([name, r]) => (
                        <tr key={name}>
                          <th>{name}</th>
                          <td>{cell(r, "visits")}</td>
                          <td>{cell(r, "reservation_click")}</td>
                          <td>{rate(r.booking_visits || 0, r.visits)}</td>
                          <td>{cell(r, "applications")}</td>
                          <td>{count(paid(r))}</td>
                          <td>{euros(sales(r))}</td>
                        </tr>
                      ))}
                  </tbody>
                </table>
                {!Object.keys(data.channels).length && <p>No matching activity recorded.</p>}
                <p>
                  Visits require consent and expire after 30 minutes of inactivity. Direct / unknown means no
                  recognised source. Unattributed means no linked visit. Google includes traffic that cannot
                  be separated from AI results. Application breakdowns below five are hidden.
                </p>
              </section>
              {section === "Reservations" && (
                <p>
                  Interest is the share of tracked visits with at least one reservation click. Confirmed
                  bookings remain in Reservly.
                </p>
              )}
              {section === "Adoption" && (
                <p>
                  Completion counts tracked visits that started and submitted the form. Saved applications
                  also include untracked submissions when no filters apply.
                </p>
              )}
              {section === "Sources" && (
                <p>
                  AI totals include identifiable ChatGPT, Perplexity, Gemini and Copilot visits. Missing
                  referrers cannot be recovered. A referral does not establish that an AI recommended Das
                  House.
                </p>
              )}
              {comparison && (
                <p>
                  Prior period · {data.previous} to {shiftDay(from, -1)}
                </p>
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
