"use client";

import { useCallback, useEffect, useState } from "react";
import { formatEuro } from "@/lib/shop";

type OrderLine = { name: string; quantity: number; unitCents: number };
type Order = {
  id: number;
  status: string;
  email: string;
  name: string;
  country: string;
  items: OrderLine[];
  total_cents: number;
  printful_order_id: number | null;
  stripe_session_id: string | null;
  error: string | null;
  created_at: string;
};

const STATUS_COLORS: Record<string, string> = {
  pending: "#adb5bd",
  paid: "#0d6efd",
  submitted: "#198754",
  shipped: "#20c997",
  failed: "#dc3545",
  canceled: "#6c757d",
};

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [alert, setAlert] = useState<{ type: "success" | "danger"; message: string } | null>(null);
  const [retrying, setRetrying] = useState<number | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/shop-orders");
    const data = await res.json();
    if (!data.success) throw new Error(data.error);
    setOrders(data.data ?? []);
  }, []);

  useEffect(() => {
    load()
      .catch((e) => setAlert({ type: "danger", message: e.message || "Failed to load orders" }))
      .finally(() => setLoading(false));
  }, [load]);

  async function retry(id: number) {
    setRetrying(id);
    const res = await fetch("/api/admin/shop-orders", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, action: "retry" }),
    });
    const data = await res.json().catch(() => ({}));
    setAlert(
      data.success
        ? { type: "success", message: `Order #${id} sent to Printful.` }
        : { type: "danger", message: data.error ?? "Retry failed" }
    );
    setRetrying(null);
    load().catch(() => {});
  }

  return (
    <>
      <div className="admin-page-header">
        <h2>Shop Orders</h2>
      </div>

      {alert && <div className={`admin-alert admin-alert-${alert.type}`}>{alert.message}</div>}

      <div className="admin-card" style={{ overflowX: "auto" }}>
        {loading ? (
          <p style={{ margin: 0 }}>Loading…</p>
        ) : orders.length === 0 ? (
          <p style={{ margin: 0, color: "#6c757d" }}>No orders yet.</p>
        ) : (
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.9rem" }}>
            <thead>
              <tr style={{ textAlign: "left", borderBottom: "2px solid #dee2e6" }}>
                <th style={{ padding: 8 }}>#</th>
                <th style={{ padding: 8 }}>Date</th>
                <th style={{ padding: 8 }}>Customer</th>
                <th style={{ padding: 8 }}>Items</th>
                <th style={{ padding: 8 }}>Total</th>
                <th style={{ padding: 8 }}>Status</th>
                <th style={{ padding: 8 }}>Printful</th>
                <th style={{ padding: 8 }} />
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => (
                <tr key={o.id} style={{ borderBottom: "1px solid #f0f0f0", verticalAlign: "top" }}>
                  <td style={{ padding: 8 }}>{o.id}</td>
                  <td style={{ padding: 8, whiteSpace: "nowrap" }}>{new Date(o.created_at).toLocaleString("de-AT")}</td>
                  <td style={{ padding: 8 }}>
                    {o.name || "—"}
                    <div style={{ color: "#6c757d" }}>{o.email}</div>
                    <div style={{ color: "#6c757d" }}>{o.country}</div>
                  </td>
                  <td style={{ padding: 8 }}>
                    {o.items.map((l, i) => (
                      <div key={i}>
                        {l.quantity} × {l.name}
                      </div>
                    ))}
                  </td>
                  <td style={{ padding: 8, whiteSpace: "nowrap" }}>{formatEuro(o.total_cents)}</td>
                  <td style={{ padding: 8 }}>
                    <span
                      style={{
                        background: STATUS_COLORS[o.status] ?? "#6c757d",
                        color: "#fff",
                        borderRadius: 4,
                        padding: "2px 8px",
                        fontSize: "0.8rem",
                      }}
                    >
                      {o.status}
                    </span>
                    {o.error && o.status === "failed" && (
                      <div style={{ color: "#dc3545", fontSize: "0.8rem", marginTop: 4, maxWidth: 260 }}>{o.error}</div>
                    )}
                  </td>
                  <td style={{ padding: 8 }}>
                    {o.printful_order_id ?? "—"}
                  </td>
                  <td style={{ padding: 8 }}>
                    {(o.status === "failed" || o.status === "paid") && (
                      <button
                        type="button"
                        className="admin-btn admin-btn-primary admin-btn-sm"
                        disabled={retrying === o.id}
                        onClick={() => retry(o.id)}
                      >
                        {retrying === o.id ? "Retrying…" : "Retry"}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
      <p style={{ color: "#6c757d", fontSize: "0.85rem" }}>
        Refunds and cancellations are handled in the Stripe and Printful dashboards.
      </p>
    </>
  );
}
