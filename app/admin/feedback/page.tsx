"use client";

import { useEffect, useMemo, useState } from "react";
import { FEEDBACK_STATUSES } from "@/lib/feedback-types";

type FeedbackItem = {
  id: number;
  type: string;
  message: string;
  name: string;
  email: string;
  page_url: string;
  locale: string;
  user_agent: string;
  status: string;
  created_at: string;
};

const TYPE_LABELS: Record<string, string> = { suggestion: "Suggestion", feedback: "Feedback", issue: "Issue" };

export default function AdminFeedbackPage() {
  const [items, setItems] = useState<FeedbackItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all");

  useEffect(() => {
    fetch("/api/feedback")
      .then((r) => r.json())
      .then((d) => {
        if (d.success === false) {
          setError(d.error || "Failed to load");
          return;
        }
        setItems(d.data ?? []);
      })
      .catch(() => setError("Failed to load"))
      .finally(() => setLoading(false));
  }, []);

  const filtered = useMemo(() => (filter === "all" ? items : items.filter((i) => i.status === filter)), [items, filter]);

  const counts = useMemo(() => {
    const next: Record<string, number> = { all: items.length, new: 0, reviewed: 0, resolved: 0 };
    for (const item of items) next[item.status] = (next[item.status] ?? 0) + 1;
    return next;
  }, [items]);

  const setStatus = async (id: number, status: string) => {
    const res = await fetch("/api/feedback", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || data.success === false) {
      setError(data.error || "Update failed");
      return;
    }
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, status } : item)));
  };

  return (
    <>
      <div className="admin-page-header">
        <div>
          <h2>Feedback</h2>
          <p className="text-muted mb-0">Suggestions, feedback and issues sent from the website button</p>
        </div>
      </div>

      {error ? <div className="alert alert-danger">{error}</div> : null}

      <div className="adopt-filter-bar">
        {["all", ...FEEDBACK_STATUSES].map((value) => (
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
      {!loading && filtered.length === 0 ? <p>No feedback in this view.</p> : null}

      {!loading && filtered.length > 0 ? (
        <div className="adopt-app-list">
          {filtered.map((item) => (
            <article key={item.id} className={`adopt-app-card status-${item.status}`}>
              <div className="adopt-app-card-main">
                <div className="adopt-app-card-top">
                  <h3>
                    <span className={`feedback-type-badge type-${item.type}`}>{TYPE_LABELS[item.type] ?? item.type}</span>{" "}
                    {item.name || "Anonymous"}
                  </h3>
                  <span className={`adopt-status-badge status-${item.status}`}>{item.status}</span>
                </div>
                <p className="adopt-app-meta">
                  #{item.id} · {new Date(item.created_at).toLocaleString()} · {(item.locale || "de").toUpperCase()}
                  {item.page_url ? (
                    <>
                      {" · "}
                      <a href={item.page_url} target="_blank" rel="noopener noreferrer">
                        {item.page_url.replace(/^https?:\/\/[^/]+/, "") || "/"}
                      </a>
                    </>
                  ) : null}
                </p>
                <p className="feedback-message">{item.message}</p>
                {item.email ? (
                  <p className="adopt-app-contact">
                    <a href={`mailto:${item.email}`}>{item.email}</a>
                  </p>
                ) : null}
              </div>
              <div className="adopt-app-card-actions">
                <select
                  className="form-select form-select-sm"
                  value={item.status}
                  onChange={(e) => setStatus(item.id, e.target.value)}
                  aria-label={`Status for feedback #${item.id}`}
                >
                  {FEEDBACK_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {s[0].toUpperCase() + s.slice(1)}
                    </option>
                  ))}
                </select>
                {item.email ? (
                  <a className="btn btn-sm btn-outline-dark" href={`mailto:${item.email}`}>
                    Reply
                  </a>
                ) : null}
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </>
  );
}
