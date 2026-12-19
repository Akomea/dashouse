"use client";

import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError("");
    const form = new FormData(e.currentTarget);
    const username = String(form.get("username") ?? "");
    const password = String(form.get("password") ?? "");

    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password })
      });
      const data = await res.json();
      if (!data.success) {
        setError(data.error ?? "Login failed");
        return;
      }
      const id = new URLSearchParams(window.location.search).get("adoption");
      router.push(id && /^[1-9]\d{0,17}$/.test(id) ? `/admin/adoptions?id=${id}` : "/admin/dashboard");
    } catch {
      setError("Could not connect. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="admin-login-card">
      <h1>Das House Admin</h1>
      <p className="muted">Sign in with your admin credentials.</p>
      <form onSubmit={onSubmit}>
        <div className="admin-form-group">
          <label htmlFor="username">Username</label>
          <input id="username" name="username" type="text" required autoComplete="username" />
        </div>
        <div className="admin-form-group">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" required autoComplete="current-password" />
        </div>
        <button type="submit" className="admin-btn admin-btn-primary" disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </button>
        {error ? <p role="alert" className="error">{error}</p> : null}
      </form>
    </div>
  );
}
