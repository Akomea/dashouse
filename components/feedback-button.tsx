"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import { FEEDBACK_TYPES } from "@/lib/feedback-types";

type FeedbackType = (typeof FEEDBACK_TYPES)[number];
type Status = "idle" | "sending" | "success" | "error" | "invalid";

const EMPTY_FORM = { type: "suggestion" as FeedbackType, message: "", name: "", email: "", website: "" };

export function FeedbackButton() {
  const { t, locale } = useLanguage();
  const f = t.feedback;
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState<Status>("idle");
  const [form, setForm] = useState(EMPTY_FORM);
  const rootRef = useRef<HTMLDivElement>(null);
  const messageRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (!open) return;
    messageRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    const onClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  const update = (key: keyof typeof EMPTY_FORM, value: string) => setForm((prev) => ({ ...prev, [key]: value }));

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setStatus("sending");
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, locale, pageUrl: window.location.href }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data.success !== false) {
        setStatus("success");
        setForm(EMPTY_FORM);
      } else {
        setStatus(data.code === "VALIDATION_ERROR" ? "invalid" : "error");
      }
    } catch {
      setStatus("error");
    }
  };

  return (
    <div ref={rootRef}>
      {open ? (
        <div className="feedback-panel" role="dialog" aria-modal="false" aria-labelledby="feedback-panel-title">
          <div className="feedback-panel-header">
            <h4 id="feedback-panel-title">{f.title}</h4>
            <button type="button" className="feedback-close" aria-label={f.close} onClick={() => setOpen(false)}>
              ×
            </button>
          </div>

          {status === "success" ? (
            <div className="feedback-success">
              <p>{f.success}</p>
              <button type="button" className="feedback-submit" onClick={() => setStatus("idle")}>
                {f.sendAnother}
              </button>
            </div>
          ) : (
            <form onSubmit={submit} noValidate>
              <p className="feedback-intro">{f.intro}</p>

              <fieldset className="feedback-types">
                <legend>{f.typeLabel}</legend>
                {FEEDBACK_TYPES.map((type) => (
                  <label key={type} className={form.type === type ? "is-active" : undefined}>
                    <input
                      type="radio"
                      name="feedback-type"
                      value={type}
                      checked={form.type === type}
                      onChange={() => update("type", type)}
                    />
                    {f.types[type]}
                  </label>
                ))}
              </fieldset>

              <label className="feedback-field">
                <span>{f.message}</span>
                <textarea
                  ref={messageRef}
                  required
                  minLength={3}
                  maxLength={2000}
                  rows={4}
                  placeholder={f.messagePlaceholder}
                  value={form.message}
                  onChange={(e) => update("message", e.target.value)}
                />
              </label>

              <label className="feedback-field">
                <span>
                  {f.name} <small>({f.optional})</small>
                </span>
                <input type="text" maxLength={200} value={form.name} onChange={(e) => update("name", e.target.value)} />
              </label>

              <label className="feedback-field">
                <span>
                  {f.email} <small>({f.optional})</small>
                </span>
                <input
                  type="email"
                  maxLength={200}
                  value={form.email}
                  onChange={(e) => update("email", e.target.value)}
                />
              </label>

              <input
                type="text"
                name="website"
                className="feedback-hp"
                tabIndex={-1}
                autoComplete="off"
                aria-hidden="true"
                value={form.website}
                onChange={(e) => update("website", e.target.value)}
              />

              {status === "error" || status === "invalid" ? (
                <p className="feedback-error" role="alert">
                  {status === "invalid" ? f.invalid : f.error}
                </p>
              ) : null}

              <button
                type="submit"
                className="feedback-submit"
                disabled={status === "sending" || form.message.trim().length < 3}
              >
                {status === "sending" ? f.sending : f.submit}
              </button>
            </form>
          )}
        </div>
      ) : null}

      <button
        type="button"
        className="feedback-fab"
        aria-label={f.button}
        title={f.button}
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
          <path d="M8 9h8M8 13h5" />
        </svg>
      </button>
    </div>
  );
}
