"use client";
import { useEffect, useState } from "react";
import { campaignSources, formatVoucherAmount, viennaDate } from "@/lib/vouchers";
const labels = {
  "home_section:evergreen": "Homepage · Evergreen",
  "home_section:christmas": "Homepage · Christmas",
  "home_box:christmas": "Homepage gift box",
  "adopt_box:christmas": "Adoption gift box",
  unattributed: "Unattributed",
};
type Row = {
  source: string;
  views: number;
  opens: number;
  dismissals: number;
  clicks: number;
  checkouts: number;
  paid: number;
  cents: number;
};
function defaultRange() {
  const to = viennaDate(),
    start = new Date(to + "T12:00:00Z");
  start.setUTCDate(start.getUTCDate() - 29);
  return { from: viennaDate(start), to };
}
export function CampaignReport() {
  const [range, setRange] = useState(defaultRange);
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setError(false);
    setRows(null);
    if (range.from && range.to && range.from <= range.to) {
      fetch("/api/admin/vouchers/campaign?" + new URLSearchParams(range), {
        signal: controller.signal,
        cache: "no-store",
      })
        .then(async (r) => {
          if (!r.ok) throw Error();
          const body = await r.json();
          if (!controller.signal.aborted) setRows(body.data);
        })
        .catch(() => {
          if (!controller.signal.aborted) setError(true);
        });
    }
    return () => controller.abort();
  }, [range, refresh]);
  return (
    <details className="border rounded p-3 my-3" open>
      <summary className="fw-bold">Voucher campaign performance</summary>
      <div className="d-flex align-items-end gap-3 flex-wrap my-3">
        {(["from", "to"] as const).map((k) => (
          <label key={k}>
            {k === "from" ? "From" : "Through"}
            <input
              className="form-control"
              type="date"
              value={range[k]}
              onChange={(e) => setRange({ ...range, [k]: e.target.value })}
            />
          </label>
        ))}
        <button className="btn btn-outline-dark w-auto" onClick={() => setRefresh((n) => n + 1)}>
          Refresh
        </button>
      </div>
      {!range.from || !range.to || range.from > range.to ? (
        <p>Choose a valid date range.</p>
      ) : error ? (
        <p role="alert">Campaign report unavailable.</p>
      ) : !rows ? (
        <p>Loading report…</p>
      ) : (
        <div className="table-responsive">
          <table className="table table-sm text-end text-nowrap">
            <thead>
              <tr>
                {[
                  "Placement",
                  "Views",
                  "Opens",
                  "Dismissals",
                  "Clicks",
                  "Clicks / view",
                  "Checkouts",
                  "Paid orders",
                  "Gross sales",
                ].map((s, i) => (
                  <th key={s} className={i ? "" : "text-start"}>
                    {s}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[...campaignSources, "unattributed" as const].map((source) => {
                const row = rows.find((r) => r.source === source);
                const box = source.includes("_box"),
                  known = source !== "unattributed";
                return (
                  <tr key={source}>
                    <th className="text-start">{labels[source]}</th>
                    <td>{known ? (row?.views ?? 0) : "—"}</td>
                    <td>{box ? (row?.opens ?? 0) : "—"}</td>
                    <td>{box ? (row?.dismissals ?? 0) : "—"}</td>
                    <td>{known ? (row?.clicks ?? 0) : "—"}</td>
                    <td>{row?.views ? ((row.clicks / row.views) * 100).toFixed(1) + "%" : "—"}</td>
                    <td>{row?.checkouts ?? 0}</td>
                    <td>{row?.paid ?? 0}</td>
                    <td>{formatVoucherAmount(row?.cents ?? 0, "de")}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <small>
        Vienna dates · Interactions count events, not unique visitors. The last voucher link clicked in the session gets
        credit. Sales use payment date before refunds. Reporting starts with the campaign release.
      </small>
    </details>
  );
}
