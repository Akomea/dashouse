"use client";

import {CampaignReport} from "./campaign-report";
import { useCallback, useEffect, useMemo, useState } from "react";
import { seasons, seasonalDesign, deliveryLabel, formatVoucherAmount, type Voucher } from "@/lib/vouchers";

const FILTERS = ["all", "active", "redeemed", "cancelled"] as const;

export default function AdminVouchersPage() {
  const [season, setSeason] = useState("");
  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((r) => {
        if (r.success)
          setSeason(
            r.data.find((i: { setting_key: string }) => i.setting_key === "voucher_season")?.setting_value || "auto",
          );
      })
      .catch(() => setError("Unable to load seasonal design"));
  }, []);
  async function saveSeason(value: string) {
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ setting_key: "voucher_season", setting_value: value }),
    }).catch(() => null);
    if (res?.ok) setSeason(value);
    else setError("Unable to save seasonal design");
  }
  const [items, setItems] = useState<Voucher[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]>("all");

  const load = useCallback(async (q = "") => {
    setLoading(true);
    setError("");
    try {
      const res = await fetch(`/api/admin/vouchers?q=${encodeURIComponent(q)}`, { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || data.success === false) throw new Error(data.error || "Failed to load");
      setItems(data.data ?? []);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const filtered = useMemo(
    () => (filter === "all" ? items : items.filter((i) => i.status === filter)),
    [items, filter],
  );
  const counts = useMemo(() => {
    const next: Record<string, number> = { all: items.length };
    for (const item of items) next[item.status] = (next[item.status] ?? 0) + 1;
    return next;
  }, [items]);
  const activeValue = useMemo(
    () => items.filter((i) => i.status === "active").reduce((sum, i) => sum + i.amount_cents, 0),
    [items],
  );
  const soldValue = useMemo(
    () => items.filter((i) => i.status !== "cancelled").reduce((sum, i) => sum + i.amount_cents, 0),
    [items],
  );

  const act = async (voucher: Voucher, action: "redeem" | "cancel" | "gift" | "confirmation") => {
    const sending = action === "gift" || action === "confirmation";
    const label = sending ? "Resend " + action + " for" : action === "redeem" ? "Redeem" : "Cancel";
    const amount = formatVoucherAmount(voucher.amount_cents, "de");
    if (!window.confirm(`${label} voucher ${voucher.code} (${amount})? This cannot be undone.`)) return;
    const note = sending ? "" : (window.prompt("Optional note (e.g. table, staff name):", "") ?? "");
    setError("");
    setNotice("");
    const res = await fetch("/api/admin/vouchers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: Number(voucher.id), action, note }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.success === false) {
      setError(data.error || "Update failed");
      return;
    }
    if (sending) {
      await load(query);
      return;
    }
    setItems((prev) => prev.map((item) => (item.id === voucher.id ? data.data : item)));
    setNotice(`${voucher.code} ${action === "redeem" ? "redeemed" : "cancelled"}.`);
  };

  return (
    <>
      <div className="admin-page-header">
        <div>
          <h2>Gift Vouchers</h2>
          <p className="text-muted mb-0">
            Look up a code at the till and mark it as redeemed. Sold: {formatVoucherAmount(soldValue, "de")} ·
            Outstanding: {formatVoucherAmount(activeValue, "de")}
          </p>
        </div>
        <a className="btn btn-sm btn-outline-dark" href="/gutschein" target="_blank" rel="noopener noreferrer">
          Open voucher page
        </a>
      </div>

      <label>
        Seasonal voucher artwork · active {seasonalDesign(season)}
        <select className="form-select" value={season} disabled={!season} onChange={(e) => saveSeason(e.target.value)}>
          <option value="auto">Automatic (Vienna calendar)</option>
          {seasons.map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </label>
      <CampaignReport/>
      <form
        className="voucher-search"
        onSubmit={(e) => {
          e.preventDefault();
          load(query);
        }}
      >
        <input
          className="form-control"
          placeholder="Code (DH-XXXX-XXXX), email or name"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          autoFocus
        />
        <button type="submit" className="btn btn-dark">
          Search
        </button>
        {query && (
          <button
            type="button"
            className="btn btn-outline-secondary"
            onClick={() => {
              setQuery("");
              load();
            }}
          >
            Clear
          </button>
        )}
      </form>

      {error ? <div className="alert alert-danger">{error}</div> : null}
      {notice ? <div className="alert alert-success">{notice}</div> : null}

      <div className="adopt-filter-bar">
        {FILTERS.map((value) => (
          <button
            key={value}
            type="button"
            className={`adopt-filter-btn${filter === value ? " is-active" : ""}`}
            onClick={() => setFilter(value)}
          >
            {value[0].toUpperCase() + value.slice(1)}
            <span>{counts[value] ?? 0}</span>
          </button>
        ))}
      </div>

      {loading ? <p>Loading…</p> : null}
      {!loading && filtered.length === 0 ? <p>No vouchers found.</p> : null}

      {!loading && filtered.length > 0 ? (
        <div className="adopt-app-list">
          {filtered.map((item) => (
            <article key={item.id} className={`adopt-app-card status-${item.status}`}>
              <div className="adopt-app-card-main">
                <div className="adopt-app-card-top">
                  <h3>
                    <span className="voucher-code">{item.code}</span> · {formatVoucherAmount(item.amount_cents, "de")}
                  </h3>
                  <span className={`adopt-status-badge status-${item.status}`}>{item.status}</span>
                </div>
                <p className="adopt-app-meta">
                  #{item.id} · sold {new Date(item.created_at).toLocaleString()} · {(item.locale || "de").toUpperCase()}
                  {item.redeemed_at ? ` · redeemed ${new Date(item.redeemed_at).toLocaleString()}` : ""}
                </p>
                <p className="mb-1">
                  Buyer: {item.buyer_name || "—"}
                  {item.buyer_email ? (
                    <>
                      {" "}
                      <a href={`mailto:${item.buyer_email}`}>{item.buyer_email}</a>
                    </>
                  ) : null}
                  {item.recipient_name ? ` · For: ${item.recipient_name}` : ""}
                </p>
                {item.delivery_state && item.status === "active" && (
                  <div>
                    Voucher email · {item.recipient_email || item.buyer_email} · {deliveryLabel(item.send_at, "en")} ·{" "}
                    {item.delivery_state}
                    {["failed", "accepted"].includes(item.delivery_state) && (
                      <button className="btn btn-link" onClick={() => act(item, "gift")}>
                        Resend voucher
                      </button>
                    )}
                    {item.confirmation_state && (
                      <div>
                        Buyer confirmation · {item.confirmation_state}{" "}
                        {item.confirmation_state === "failed" && (
                          <button className="btn btn-link" onClick={() => act(item, "confirmation")}>
                            Retry confirmation
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}
                {item.message ? <p className="feedback-message">“{item.message}”</p> : null}
                {item.redeemed_note ? <p className="text-muted small mb-0">Note: {item.redeemed_note}</p> : null}
                {item.status !== "active" ? (
                  <p className="text-danger fw-semibold small mb-0 mt-1">
                    {item.status === "redeemed" ? "Already redeemed — do not accept again." : "Cancelled — not valid."}
                  </p>
                ) : null}
              </div>
              {item.status === "active" ? (
                <div className="adopt-app-card-actions">
                  <button
                    type="button"
                    disabled={!!item.send_at && +new Date(item.send_at) > Date.now()}
                    className="btn btn-sm btn-success"
                    onClick={() => act(item, "redeem")}
                  >
                    Redeem
                  </button>
                  <button type="button" className="btn btn-sm btn-outline-danger" onClick={() => act(item, "cancel")}>
                    Cancel
                  </button>
                </div>
              ) : null}
            </article>
          ))}
        </div>
      ) : null}
    </>
  );
}
