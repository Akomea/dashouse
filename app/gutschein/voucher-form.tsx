"use client";
import { useTranslatedDraft } from "@/lib/i18n/language-context";
import {campaignEvent,currentSource,hideGift} from "@/lib/campaign-client";
import {useEffect, useRef, useState } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import { type Design, VOUCHER_PRESETS_EUR, formatVoucherAmount, deliveryLabel, scheduledGiftsEnabled, sendAt } from "@/lib/vouchers";
import { Artwork, Cat } from "./artwork";

export function VoucherForm({ edition, minDate, enabled }: { edition: Design; minDate: string; enabled: boolean }) {
  useEffect(()=>{hideGift()},[]);
  const { locale, t } = useLanguage();
  const v = t.voucher,
    d = locale === "de",
    c = v.gift;
  const [design, setDesign] = useTranslatedDraft<Design>("design", "classic");
  const [amount, setAmount] = useTranslatedDraft("amount", "50");
  const [custom, setCustom] = useTranslatedDraft("custom", false);
  const [recipientName, setRecipientName] = useTranslatedDraft("recipientName", "");
  const [sender, setSender] = useTranslatedDraft("sender", "");
  const preview = useRef<HTMLDialogElement>(null);
  const recipient = useRef<HTMLInputElement>(null);
  const [occasion, setOccasion] = useTranslatedDraft<number | null>("occasion", null);
  const [choice, setChoice] = useTranslatedDraft("choice", 1);
  const [draft, setDraft] = useTranslatedDraft("draft", "");
  const [savedDraft, setSavedDraft] = useTranslatedDraft("savedDraft", "");
  const suggestions = occasion === null ? null : c.occasions[occasion];
  const suggestion = suggestions?.[choice] ?? "";
  const message = draft || suggestion;
  const personalised = Boolean(recipientName.trim() || sender.trim() || message.trim());
  const [delivery, setDelivery] = useTranslatedDraft("delivery", "self");
  const [email, setEmail] = useTranslatedDraft("email", "");
  const [date, setDate] = useTranslatedDraft("date", "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);
  const direct = delivery !== "self",
    later = delivery === "scheduled";
  const valid = Number.isInteger(+amount) && +amount >= 10 && +amount <= 300;
  const price = valid ? formatVoucherAmount(+amount * 100, locale) : "—";
  const artwork = (
    <Artwork
      design={design}
      amount={valid ? +amount * 100 : 0}
      name={recipientName}
      sender={sender}
      message={message}
    />
  );
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy || !valid) return;
    setBusy(true);
    setError(false);
    try {
      const campaign=currentSource();
      const res = await fetch("/api/vouchers/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          campaign,design,
          amount: +amount,
          recipientName,
          sender,
          message,
          locale,
          delivery,
          email: direct ? email : undefined,
          date: later ? date : undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.url) throw Error();
      if(campaign)campaignEvent(campaign,"checkout");
      window.location.assign(data.url);
    } catch {
      setError(true);
      setBusy(false);
    }
  }
  return (
    <main className="dh-gifts">
      <div className="dh-hero">
        <div>
          <span className="dh-kicker">Das House · 1060 Wien</span>
          <h1>{c.heading}</h1>
          <p>{c.lead}</p>
        </div>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/demos/burger/images/others/customers-with-food-cat.jpg" alt={c.photo} />
      </div>
      <div className="dh-grid">
        <aside id="gift-preview">
          <div className="dh-stay">
            <div className="dh-kicker">{c.preview}</div>
            {artwork}
            <div className="dh-caption">{c.caption}</div>
          </div>
        </aside>
        <form onSubmit={submit}>
          <fieldset>
            <legend>{c.choose}</legend>
            <div className="dh-options">
              {(["classic", "playful", edition] as Design[]).map((art, i) => (
                <button
                  type="button"
                  key={art}
                  className={"dh-" + art}
                  aria-pressed={art === design}
                  onClick={() => setDesign(art)}
                >
                  <Cat design={art} />
                  {c.designs[i]}
                </button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend>{v.amountLabel}</legend>
            <div className="dh-options dh-prices">
              {VOUCHER_PRESETS_EUR.map((a) => (
                <button
                  key={a}
                  type="button"
                  aria-pressed={!custom && +amount === a}
                  onClick={() => {
                    setCustom(false);
                    setAmount(String(a));
                  }}
                >
                  {a} €
                </button>
              ))}
            </div>
            <button
              type="button"
              className="dh-custom"
              aria-expanded={custom}
              onClick={() => {
                setCustom(!custom);
                setAmount(custom ? "50" : "");
              }}
            >
              {custom ? "− " : "+ "}
              {c.custom}
            </button>
            {custom ? (
              <label>
                {c.range}
                <input
                  type="number"
                  inputMode="numeric"
                  required
                  min="10"
                  max="300"
                  step="1"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </label>
            ) : (
              <small>{c.ideas[VOUCHER_PRESETS_EUR.findIndex((a) => a === +amount)]}</small>
            )}
          </fieldset>
          <fieldset>
            <legend>{c.personal}</legend>
            <p className="dh-invite">{c.intro}</p>
            <div className="dh-names">
              <label>
                {v.recipientLabel}
                <input
                  ref={recipient}
                  maxLength={120}
                  value={recipientName}
                  onChange={(e) => setRecipientName(e.target.value)}
                />
              </label>
              <label>
                {c.from}
                <input maxLength={120} value={sender} onChange={(e) => setSender(e.target.value)} />
              </label>
            </div>
            <div className="dh-occasions" role="group" aria-label={c.ideasLabel}>
              {c.occasions.map(([label], index) => (
                <button
                  type="button"
                  key={index}
                  aria-pressed={occasion === index}
                  onClick={() => {
                    setOccasion(index === occasion ? null : index);
                    setChoice(1);
                  }}
                >
                  {label}
                </button>
              ))}
            </div>
            {suggestions && (
              <div className="dh-idea">
                <span aria-live="polite">{draft ? suggestion : null}</span>
                {draft && (
                  <button
                    type="button"
                    onClick={() => {
                      setSavedDraft(draft);
                      setDraft("");
                    }}
                  >
                    {c.replace}
                  </button>
                )}
                <button type="button" onClick={() => setChoice(choice === suggestions.length - 1 ? 1 : choice + 1)}>
                  ↻ {c.another}
                </button>
              </div>
            )}
            <label className="dh-note">
              <span aria-hidden="true">✎ </span>
              {v.messageLabel}
              <textarea
                rows={4}
                maxLength={300}
                value={message}
                placeholder={c.example}
                onChange={(e) => {
                  setDraft(e.target.value);
                  setOccasion(null);
                  setSavedDraft("");
                }}
              />
            </label>
            <div className="dh-note-meta">
              <small>{c.optional}</small>
              <small>{message.length}/300</small>
            </div>
            {savedDraft && (
              <button
                type="button"
                className="dh-custom"
                onClick={() => {
                  setDraft(savedDraft);
                  setOccasion(null);
                  setSavedDraft("");
                }}
              >
                {c.undo}
              </button>
            )}
            <button
              className="dh-preview-link"
              type="button"
              aria-haspopup="dialog"
              onClick={() => preview.current?.showModal()}
            >
              {c.openPreview}
            </button>
          </fieldset>
          <fieldset>
            <legend>{c.delivery}</legend>
            {(enabled ? ["self", "direct", ...(scheduledGiftsEnabled ? ["scheduled"] : [])] : ["self"]).map((m, i) => (
              <label className="dh-radio" key={m}>
                <input
                  type="radio"
                  name="delivery"
                  value={m}
                  checked={delivery === m}
                  onChange={() => setDelivery(m)}
                />
                {c.modes[i]}
              </label>
            ))}
            {direct && (
              <label>
                {c.email}
                <input
                  type="email"
                  required
                  autoComplete="off"
                  maxLength={254}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </label>
            )}
            {later && (
              <label>
                {c.date}
                <input type="date" required min={minDate} value={date} onChange={(e) => setDate(e.target.value)} />
              </label>
            )}
            {direct && (
              <div className="dh-review">
                {c.review}
                <br />
                <b>
                  {email} · {later && !date ? "08:00" : deliveryLabel(later ? sendAt(date) : null, locale)}
                </b>
              </div>
            )}
          </fieldset>
          {!personalised && (
            <div className="dh-reminder">
              <strong>{c.reminder}</strong> {c.hint}{" "}
              <button type="button" onClick={() => recipient.current?.focus()}>
                {c.personalise} →
              </button>
            </div>
          )}
          <small>
            {v.terms} {c.balance}
          </small>
          {error && <p role="alert">{v.errorGeneric}</p>}
          <div className="dh-pay">
            <button disabled={busy} type="submit">
              {busy ? v.redirecting : v.buy.replace("{amount}", price)}
            </button>
          </div>
          <small>{v.taxNote}</small>
        </form>
      </div>
      <dialog className="dh-popup" ref={preview} aria-label={c.preview}>
        <button type="button" onClick={() => preview.current?.close()}>
          {c.closePreview} ×
        </button>
        {artwork}
      </dialog>
      <section className="dh-faq">
        <h2>{c.faq}</h2>
        {c.questions.map((q, i) =>
          i === 2 && !enabled ? null : (
            <details key={q}>
              <summary>{q}</summary>
              <p>{c.answers[i]}</p>
            </details>
          ),
        )}
      </section>
      <section className="dh-story">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/demos/burger/images/others/lady-petting-cat.jpg"
          alt={
            d ? "Eine Frau streichelt eine getigerte Katze im Das House" : "A woman petting a tabby cat at Das House"
          }
          loading="lazy"
        />
        <div>
          <h2>{c.story}</h2>
          <p>{t.support.body1}</p>
        </div>
      </section>
    </main>
  );
}
