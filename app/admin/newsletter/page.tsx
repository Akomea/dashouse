"use client";

import { useEffect, useState } from "react";
import type { NewsletterSubscriber } from "@/lib/newsletter";

type Row = Omit<NewsletterSubscriber, "unsubscribe_token">;

export default function AdminNewsletterPage() {
  const [items, setItems] = useState<Row[]>([]);
  const [showAll, setShowAll] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    fetch(`/api/newsletter${showAll ? "?all=1" : ""}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success === false) throw new Error(d.error || "Failed to load");
        setItems(d.data ?? []);
        setError("");
      })
      .catch((e) => setError((e as Error).message))
      .finally(() => setLoading(false));
  }, [showAll]);

  const activeCount = items.filter((i) => !i.unsubscribed_at).length;

  return (
    <>
      <div className="admin-page-header">
        <div>
          <h2>Newsletter</h2>
          <p className="text-muted mb-0">
            {activeCount} active subscriber{activeCount === 1 ? "" : "s"}. Export to CSV and import into Brevo, Mailchimp or similar.
          </p>
        </div>
        <a className="btn btn-dark" href="/api/newsletter?format=csv">
          Export CSV
        </a>
      </div>

      {error ? <div className="alert alert-danger">{error}</div> : null}

      <div className="form-check mb-3">
        <input id="nl-all" type="checkbox" className="form-check-input" checked={showAll} onChange={(e) => setShowAll(e.target.checked)} />
        <label htmlFor="nl-all" className="form-check-label">Show unsubscribed</label>
      </div>

      {loading ? <p>Loading…</p> : null}
      {!loading && items.length === 0 ? <p>No subscribers yet.</p> : null}
      {!loading && items.length > 0 ? (
        <div className="admin-card table-responsive">
          <table className="table table-sm align-middle mb-0">
            <thead>
              <tr>
                <th>Email</th>
                <th>Lang</th>
                <th>Source</th>
                <th>Subscribed</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <a href={`mailto:${item.email}`}>{item.email}</a>
                  </td>
                  <td>{item.locale.toUpperCase()}</td>
                  <td>{item.source}</td>
                  <td>{new Date(item.consent_at).toLocaleDateString()}</td>
                  <td>{item.unsubscribed_at ? <span className="text-muted">Unsubscribed</span> : "Active"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </>
  );
}
