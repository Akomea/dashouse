"use client";

import { useState } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import { VOUCHER_MAX_EUR, VOUCHER_MIN_EUR, VOUCHER_PRESETS_EUR, formatVoucherAmount } from "@/lib/vouchers";

const fill = (text: string, values: Record<string, string | number>) =>
  Object.entries(values).reduce((acc, [k, v]) => acc.replace(`{${k}}`, String(v)), text);

export function VoucherForm() {
  const { locale, t } = useLanguage();
  const v = t.voucher;
  const [preset, setPreset] = useState<number | "custom">(50);
  const [custom, setCustom] = useState("");
  const [recipientName, setRecipientName] = useState("");
  const [message, setMessage] = useState("");
  const [newsletter, setNewsletter] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const amount = preset === "custom" ? Math.round(Number(custom)) : preset;
  const valid = Number.isFinite(amount) && amount >= VOUCHER_MIN_EUR && amount <= VOUCHER_MAX_EUR;
  const range = { min: VOUCHER_MIN_EUR, max: VOUCHER_MAX_EUR };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!valid) {
      setError(fill(v.errorAmount, range));
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/vouchers/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amount, recipientName, message, newsletter, locale }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.url) throw new Error(data.error);
      window.location.href = data.url;
    } catch {
      setError(v.errorGeneric);
      setSubmitting(false);
    }
  };

  return (
    <div className="gift-shop-page voucher-page">
      <section id="content">
        <div className="content-wrap" style={{ paddingTop: 0 }}>
          <div className="gift-shop-header">
            <div className="container">
              <h1>{v.title}</h1>
              <p>{v.subtitle}</p>
            </div>
          </div>

          <div className="shop-body">
            <div className="container">
              <div className="row g-5">
                <div className="col-lg-7">
                  <form onSubmit={submit} className="voucher-form" noValidate>
                    <fieldset className="mb-4">
                      <legend className="voucher-label">{v.amountLabel}</legend>
                      <div className="voucher-amounts">
                        {VOUCHER_PRESETS_EUR.map((value) => (
                          <button
                            key={value}
                            type="button"
                            className={`voucher-amount${preset === value ? " is-active" : ""}`}
                            aria-pressed={preset === value}
                            onClick={() => setPreset(value)}
                          >
                            €{value}
                          </button>
                        ))}
                        <button
                          type="button"
                          className={`voucher-amount${preset === "custom" ? " is-active" : ""}`}
                          aria-pressed={preset === "custom"}
                          onClick={() => setPreset("custom")}
                        >
                          {v.customAmount}
                        </button>
                      </div>
                      {preset === "custom" && (
                        <div className="input-group mt-3" style={{ maxWidth: 220 }}>
                          <span className="input-group-text">€</span>
                          <input
                            type="number"
                            inputMode="numeric"
                            className="form-control"
                            min={VOUCHER_MIN_EUR}
                            max={VOUCHER_MAX_EUR}
                            step={1}
                            value={custom}
                            onChange={(e) => setCustom(e.target.value)}
                            placeholder={fill(v.customHint, range)}
                            aria-label={v.customAmount}
                            autoFocus
                          />
                        </div>
                      )}
                    </fieldset>

                    <div className="mb-3">
                      <label htmlFor="voucher-recipient" className="voucher-label">{v.recipientLabel}</label>
                      <input
                        id="voucher-recipient"
                        className="form-control"
                        maxLength={120}
                        value={recipientName}
                        onChange={(e) => setRecipientName(e.target.value)}
                        placeholder={v.recipientPlaceholder}
                      />
                    </div>

                    <div className="mb-3">
                      <label htmlFor="voucher-message" className="voucher-label">{v.messageLabel}</label>
                      <textarea
                        id="voucher-message"
                        className="form-control"
                        rows={3}
                        maxLength={300}
                        value={message}
                        onChange={(e) => setMessage(e.target.value)}
                        placeholder={v.messagePlaceholder}
                      />
                      <small className="text-muted">{message.length}/300</small>
                    </div>

                    <div className="form-check mb-4">
                      <input
                        id="voucher-newsletter"
                        type="checkbox"
                        className="form-check-input"
                        checked={newsletter}
                        onChange={(e) => setNewsletter(e.target.checked)}
                      />
                      <label htmlFor="voucher-newsletter" className="form-check-label small">{v.newsletterOptIn}</label>
                    </div>

                    {error && <div className="alert alert-danger" role="alert">{error}</div>}

                    <button type="submit" className="btn gift-add-btn voucher-buy" disabled={submitting || !valid}>
                      {submitting ? v.redirecting : fill(v.buy, { amount: valid ? formatVoucherAmount(amount * 100, locale) : "—" })}
                    </button>
                    <p className="small text-muted mt-2 mb-0">{v.taxNote}</p>
                  </form>
                </div>

                <div className="col-lg-5">
                  <div className="voucher-preview" aria-hidden="true">
                    <div className="voucher-preview-brand">Das House</div>
                    <div className="voucher-preview-title">{v.cardTitle}</div>
                    <div className="voucher-preview-amount">{valid ? formatVoucherAmount(amount * 100, locale) : "€ —"}</div>
                    {recipientName && <div className="voucher-preview-for">{v.cardFor} {recipientName}</div>}
                    {message && <p className="voucher-preview-message">“{message}”</p>}
                  </div>
                  <div className="shop-about mt-4">
                    <h2>{v.howHeading}</h2>
                    <ol className="voucher-steps">
                      {v.howSteps.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                    <p className="small text-muted mb-0">{v.terms}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
