"use client";

import Link from "@/components/local-link";
import { useEffect, useMemo, useState } from "react";
import { useCart } from "@/components/cart-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { EU_COUNTRIES, formatEuro, type EuCountry } from "@/lib/shop";
import "../gift-shop.css";

type Quote = {
  subtotalCents: number;
  totalCents: number;
  shipping: { name: string; cents: number; minDays: number | null; maxDays: number | null };
};

const COUNTRY_KEY = "dh_cart_country";

export default function CartPage() {
  const { t, locale } = useLanguage();
  const { lines, ready, subtotalCents, setQuantity, remove } = useCart();
  const [country, setCountry] = useState<EuCountry>("AT");
  const [quote, setQuote] = useState<Quote | null>(null);
  const [quoting, setQuoting] = useState(false);
  const [error, setError] = useState("");
  const [redirecting, setRedirecting] = useState(false);

  useEffect(() => {
    const stored = localStorage.getItem(COUNTRY_KEY);
    if (stored && (EU_COUNTRIES as readonly string[]).includes(stored)) setCountry(stored as EuCountry);
  }, []);

  const countryNames = useMemo(() => {
    const names = new Intl.DisplayNames([locale], { type: "region" });
    return EU_COUNTRIES.map((code) => ({ code, name: names.of(code) ?? code })).sort((a, b) =>
      a.name.localeCompare(b.name, locale)
    );
  }, [locale]);

  const payload = useMemo(
    () => ({ country, locale, items: lines.map((l) => ({ variantId: l.variantId, quantity: l.quantity })) }),
    [country, locale, lines]
  );

  const errorMessage = (code?: string) => (code === "UNAVAILABLE" ? t.giftShop.errorUnavailable : t.giftShop.errorGeneric);

  useEffect(() => {
    if (!ready || payload.items.length === 0) {
      setQuote(null);
      return;
    }
    const controller = new AbortController();
    setQuoting(true);
    setError("");
    fetch("/api/shop/shipping-rates", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: controller.signal,
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setQuote(d.data);
        else {
          setQuote(null);
          setError(errorMessage(d.code));
        }
      })
      .catch((e) => {
        if (e.name !== "AbortError") setError(t.giftShop.errorGeneric);
      })
      .finally(() => {
        if (!controller.signal.aborted) setQuoting(false);
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [payload, ready]);

  async function checkout() {
    setRedirecting(true);
    setError("");
    try {
      const res = await fetch("/api/shop/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!data.success || !data.url) throw Object.assign(new Error("checkout"), { code: data.code });
      window.location.href = data.url;
    } catch (e) {
      setError(errorMessage((e as { code?: string }).code));
      setRedirecting(false);
    }
  }

  const delivery =
    quote?.shipping.minDays && quote.shipping.maxDays
      ? t.giftShop.deliveryDays.replace("{min}", String(quote.shipping.minDays)).replace("{max}", String(quote.shipping.maxDays))
      : "";

  return (
    <div className="gift-shop-page">
      <section id="content">
        <div className="content-wrap" style={{ paddingTop: 0 }}>
          <div className="gift-shop-header">
            <div className="container">
              <h1 style={{ color: "white" }}>{t.giftShop.cartTitle}</h1>
            </div>
          </div>

          <div className="section py-5" style={{ backgroundColor: "#f8f9fa" }}>
            <div className="container">
              {ready && lines.length === 0 ? (
                <div className="text-center py-5">
                  <p className="text-muted">{t.giftShop.cartEmpty}</p>
                  <Link href="/gift-shop" className="btn gift-add-btn">{t.giftShop.continueShopping}</Link>
                </div>
              ) : (
                <div className="row g-4">
                  <div className="col-lg-8">
                    <div className="gift-cart-card">
                      {lines.map((line) => (
                        <div key={line.variantId} className="gift-cart-line">
                          {line.imageUrl && (
                            // eslint-disable-next-line @next/next/no-img-element
                            <img src={line.imageUrl} alt={line.name} />
                          )}
                          <div className="flex-grow-1">
                            <strong>{line.name}</strong>
                            <div className="text-muted small">{line.variantName}</div>
                            <button type="button" className="btn btn-link btn-sm p-0 text-danger" onClick={() => remove(line.variantId)}>
                              {t.giftShop.remove}
                            </button>
                          </div>
                          <div className="gift-qty">
                            <button type="button" aria-label="-" onClick={() => setQuantity(line.variantId, line.quantity - 1)}>−</button>
                            <span>{line.quantity}</span>
                            <button type="button" aria-label="+" onClick={() => setQuantity(line.variantId, line.quantity + 1)}>+</button>
                          </div>
                          <div style={{ minWidth: 80, textAlign: "right", fontWeight: 600 }}>
                            {formatEuro(line.priceCents * line.quantity, locale)}
                          </div>
                        </div>
                      ))}
                      <Link href="/gift-shop" className="d-inline-block mt-3">← {t.giftShop.continueShopping}</Link>
                    </div>
                  </div>

                  <div className="col-lg-4">
                    <div className="gift-cart-card">
                      <label className="form-label fw-semibold" htmlFor="cart-country">{t.giftShop.country}</label>
                      <select
                        id="cart-country"
                        className="form-select mb-2"
                        value={country}
                        onChange={(e) => {
                          setCountry(e.target.value as EuCountry);
                          localStorage.setItem(COUNTRY_KEY, e.target.value);
                        }}
                      >
                        {countryNames.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
                      </select>
                      <p className="gift-eu-note mb-4">{t.giftShop.euOnly}</p>

                      <div className="gift-summary-row">
                        <span>{t.giftShop.subtotal}</span>
                        <span>{formatEuro(quote?.subtotalCents ?? subtotalCents, locale)}</span>
                      </div>
                      <div className="gift-summary-row">
                        <span>
                          {t.giftShop.shipping}
                          {delivery && <span className="d-block small text-muted">{delivery}</span>}
                        </span>
                        <span>{quoting ? t.giftShop.calculating : quote ? formatEuro(quote.shipping.cents, locale) : "—"}</span>
                      </div>
                      <div className="gift-summary-row gift-summary-total">
                        <span>{t.giftShop.total}</span>
                        <span>{quote && !quoting ? formatEuro(quote.totalCents, locale) : "—"}</span>
                      </div>

                      {error && <div className="alert alert-danger mt-3 mb-0 small">{error}</div>}

                      <button
                        type="button"
                        className="btn gift-checkout-btn w-100 mt-3"
                        disabled={!quote || quoting || redirecting}
                        onClick={checkout}
                      >
                        {redirecting ? t.giftShop.redirecting : t.giftShop.checkout}
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
