"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { germanPath } from "@/lib/i18n/routes";
import { category, referral, type Action } from "@/lib/analytics/shared";
import { measured, observeResponse, preference, setRunning } from "@/lib/analytics/client";
import "./site-analytics.css";

let queue = Promise.resolve();
let generation = 0;
let entry = "Direct / unknown";
let lastPage = "";
type Batch = {
  route: string;
  lang: string;
  events: { id: string; name: Action; placement: string }[];
};
let pending: Batch | undefined;
let timer: number | undefined;
function discard() {
  generation++;
  pending = undefined;
  clearTimeout(timer);
}
function send(name: Action, placement = "") {
  const path = location.pathname;
  const base = germanPath(path);
  const route = category(base);
  if (!route || !measured() || !crypto.randomUUID) return;
  const lang = path === base ? "de" : "en";
  if (pending && (pending.route !== route || pending.lang !== lang)) flush();
  if (!pending) {
    pending = { route, lang, events: [] };
    // Allow the one-second menu impression to travel with the home page view.
    timer = window.setTimeout(flush, route === "home" ? 1600 : 250);
  }
  pending.events.push({ id: crypto.randomUUID(), name, placement });
  if (pending.events.length >= 12 || name.endsWith("_click") || name === "adoption_start") flush();
}
function flush() {
  clearTimeout(timer);
  const batch = pending;
  pending = undefined;
  if (!batch) return;
  const version = generation;
  queue = queue
    .then(async () => {
      if (!measured() || version !== generation) return;
      const response = await fetch("/api/analytics/events", {
        method: "POST",
        body: JSON.stringify({ ...batch, source: entry }),
        headers: { "Content-Type": "application/json" },
        referrerPolicy: "no-referrer",
        keepalive: true,
      });
      observeResponse(response);
      if (response.ok && version === generation) entry = "Direct / unknown";
    })
    .catch(() => {});
}

export function SiteAnalytics({ enabled }: { enabled: boolean }) {
  const path = usePathname();
  const en = path !== germanPath(path);
  const [choice, setChoice] = useState("");
  const [open, setOpen] = useState(false);
  useEffect(() => {
    setRunning(enabled);
    if (!enabled) return;
    function read() {
      const pref = preference();
      if (pref !== "yes") {
        discard();
        lastPage = "";
        entry = "Direct / unknown";
      }
      setChoice(pref);
      setOpen(!pref);
    }
    function manage() {
      setOpen(true);
    }
    function visibility() {
      if (document.hidden) flush();
    }
    read();
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", visibility);
    document.addEventListener("submit", flush, true);
    window.addEventListener("dh-preferences", manage);
    window.addEventListener("focus", read);
    return () => {
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", visibility);
      document.removeEventListener("submit", flush, true);
      window.removeEventListener("dh-preferences", manage);
      window.removeEventListener("focus", read);
    };
  }, [enabled]);
  useEffect(() => {
    if (!enabled || choice !== "yes") return;
    const page = category(germanPath(path));
    const previous = lastPage;
    lastPage = path;
    if (!page) return;
    if (!previous) {
      const referrer = document.referrer.startsWith(location.origin + "/") ? "" : document.referrer;
      entry = referral(new URLSearchParams(location.search).get("utm_source"), referrer);
    }
    if (previous !== path) {
      send("page_view");
      if (previous && germanPath(previous) === germanPath(path)) send("language_change");
    }
    function click(e: MouseEvent) {
      const a = e.target instanceof Element && e.target.closest("a");
      if (!a || !e.isTrusted) return;
      if (a.hash === "#reservations" && !a.hasAttribute("hreflang"))
        send("reservation_click", a.closest("nav") ? "navigation" : a.closest("#story") ? "story" : "banner");
      else if (a.protocol === "tel:") send("phone_click");
      else if (a.hasAttribute("data-menu-pdf")) send("menu_pdf_click");
      else if (a.hasAttribute("data-directions")) send("directions_click");
      else if (a.pathname === "/docs/katzen-adoptionsantrag.pdf") send("adoption_pdf_click");
      else if (a.hostname === "www.instagram.com" || a.hostname === "www.tiktok.com")
        send("social_click", a.hostname.includes("instagram") ? "instagram" : "tiktok");
    }
    function start(e: Event) {
      if (e.target instanceof Element && e.target.closest(".adopt-page form")) {
        send("adoption_start");
        document.removeEventListener("input", start, true);
      }
    }
    document.addEventListener("input", start, true);
    document.addEventListener("click", click, true);
    let timer: number | undefined;
    const visible = new Set<Element>();
    const observer = new IntersectionObserver((entries) => {
      for (const e of entries)
        if (e.isIntersecting) visible.add(e.target);
        else visible.delete(e.target);
      if (!visible.size) {
        clearTimeout(timer);
        timer = undefined;
      } else if (timer === undefined)
        timer = window.setTimeout(() => {
          changes.disconnect();
          observer.disconnect();
          send("menu_view");
        }, 1000);
    });
    const observe = () => document.querySelectorAll("#menu li").forEach((el) => observer.observe(el));
    observe();
    const changes = new MutationObserver(observe);
    if (page === "home" && !document.querySelector("#menu li"))
      changes.observe(document.body, { childList: true, subtree: true });
    return () => {
      changes.disconnect();
      observer.disconnect();
      clearTimeout(timer);
      document.removeEventListener("input", start, true);
      document.removeEventListener("click", click, true);
    };
  }, [enabled, choice, path]);

  function choose(yes: boolean) {
    const withdrawing = preference() === "yes" && !yes;
    const pref = yes ? "yes" : "no";
    try {
      document.cookie =
        "dh_measure=" +
        pref +
        "; Path=/; SameSite=Lax; Max-Age=15552000" +
        (location.protocol === "https:" ? "; Secure" : "");
    } catch {
      setRunning(false);
    }
    if (!yes && preference() === "yes") setRunning(false);
    setChoice(preference() === "yes" ? "yes" : "no");
    setOpen(false);
    if (!yes) {
      discard();
      lastPage = "";
      try {
        sessionStorage.removeItem("dh:voucher-source");
      } catch {}
      if (!withdrawing) return;
      void fetch("/api/analytics/events", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
        referrerPolicy: "no-referrer",
      }).catch(() => {});
    }
  }
  if (!enabled || !open || !category(germanPath(path))) return null;
  return (
    <aside className="dh-consent" aria-label={en ? "Analytics preferences" : "Analyse-Einstellungen"}>
      <strong>{en ? "Help us improve Das House" : "Hilf uns, Das House zu verbessern"}</strong>
      <p>
        {en
          ? "May we use an optional visit cookie to measure traffic sources, clicks, applications and purchases? You can change your choice in the footer."
          : "Dürfen wir mit einem optionalen Cookie Besuche, Herkunft, Klicks, Anträge und Käufe auswerten? Du kannst deine Wahl unten auf der Seite ändern."}{" "}
        <a href={en ? "/en/privacy" : "/datenschutz"}>{en ? "Privacy" : "Datenschutz"}</a>
      </p>
      <div>
        <button onClick={() => choose(false)}>{en ? "Decline" : "Ablehnen"}</button>
        <button onClick={() => choose(true)}>{en ? "Accept" : "Zustimmen"}</button>
      </div>
    </aside>
  );
}
