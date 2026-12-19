"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { navigation } from "../navigation";

const metrics = [
  { label: "Active menu items", url: "/api/menu-items?is_active=1", icon: "book-open" },
  { label: "Active categories", url: "/api/categories?is_active=1", icon: "layers" },
  { label: "Photos", url: "/api/photos", icon: "image" }
];

function Metric({ label, url, icon }: typeof metrics[number]) {
  const [count, setCount] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    fetch(url, { signal: controller.signal })
      .then(async response => {
        const result = await response.json();
        if (!response.ok || !Array.isArray(result.data)) throw new Error();
        setCount(result.data.length);
      })
      .catch(() => { if (!controller.signal.aborted) setFailed(true); });
    return () => controller.abort();
  }, [url]);

  return (
    <div className="admin-card admin-stat-card">
      <i aria-hidden="true" className={`icon-line-${icon}`} />
      <div>{label}<strong role="status">{failed ? "Unavailable" : count ?? "…"}</strong></div>
    </div>
  );
}

export default function AdminDashboardPage() {
  return (
    <>
      <div className="admin-page-header"><h2>Dashboard</h2></div>
      <div className="admin-stats-grid">
        {metrics.map(metric => <Metric key={metric.url} {...metric} />)}
      </div>
      <h3 className="admin-shortcuts-title">Quick links</h3>
      <div className="admin-quick-actions">
        {navigation.flatMap(group => group.items).filter(item => item.slug !== "dashboard").map(({ slug, label, description, icon }) => (
          <Link key={slug} href={`/admin/${slug}`} className="admin-quick-card">
            <i aria-hidden="true" className={`icon-line-${icon}`} />
            <span><strong>{label}</strong>{description}</span>
            <i aria-hidden="true" className="icon-line-arrow-right" />
          </Link>
        ))}
      </div>
    </>
  );
}
