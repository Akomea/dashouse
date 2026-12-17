"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/i18n/language-context";

export function NewsletterSignup({ source = "website", compact = false }: { source?: string; compact?: boolean }) {
  const { locale, t } = useLanguage();
  const n = t.newsletter;
  const [email, setEmail] = useState("");
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState("");
  const [state, setState] = useState<"idle" | "sending" | "done" | "error" | "invalid">("idle");
  const id = `newsletter-${source}`;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!consent || !/^\S+@\S+\.\S+$/.test(email.trim())) {
      setState("invalid");
      return;
    }
    setState("sending");
    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, consent, locale, source, website }),
      });
      setState(res.ok ? "done" : res.status === 400 ? "invalid" : "error");
    } catch {
      setState("error");
    }
  };

  if (state === "done") {
    return (
      <p className={`newsletter-success mb-0${compact ? " small" : " lead"}`} role="status">
        <i className="icon-check-circle" aria-hidden="true" /> {n.success}
      </p>
    );
  }

  return (
    <form onSubmit={submit} className={`newsletter-form${compact ? " is-compact" : ""}`} noValidate>
      <div className="newsletter-row">
        <label htmlFor={`${id}-email`} className="visually-hidden">{n.emailLabel}</label>
        <input
          id={`${id}-email`}
          type="email"
          autoComplete="email"
          required
          className="form-control"
          placeholder={n.emailPlaceholder}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <button type="submit" className="button button-rounded fw-semibold m-0" disabled={state === "sending"}>
          {state === "sending" ? n.sending : n.submit}
        </button>
      </div>
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        className="newsletter-hp"
        value={website}
        onChange={(e) => setWebsite(e.target.value)}
        aria-hidden="true"
      />
      <div className="form-check mt-2 text-start">
        <input id={`${id}-consent`} type="checkbox" className="form-check-input" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <label htmlFor={`${id}-consent`} className="form-check-label small">{n.consent}</label>
      </div>
      {state === "invalid" && <p className="newsletter-error small mb-0 mt-2" role="alert">{n.invalid}</p>}
      {state === "error" && <p className="newsletter-error small mb-0 mt-2" role="alert">{n.error}</p>}
    </form>
  );
}
