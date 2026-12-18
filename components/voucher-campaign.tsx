"use client";
import { localized } from "@/lib/i18n/routes";

import Link from "@/components/local-link";
import { useContext, useEffect, useRef, useState, type RefObject } from "react";
import { Artwork } from "@/app/gutschein/artwork";
import { useLanguage } from "@/lib/i18n/language-context";
import { campaignEvent, giftHidden, hideGift, rememberClick } from "@/lib/campaign-client";
import type { CampaignSource } from "@/lib/vouchers";
import "./voucher-campaign.css";

import { ChristmasContext } from "./christmas-context";

function usePageVisible() {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  return visible;
}

function useView(ref: RefObject<HTMLElement | null>, source: CampaignSource, enabled: boolean) {
  const counted = useRef(false);
  const visible = usePageVisible();
  useEffect(() => {
    const el = ref.current;
    if (!visible || !enabled || !el || counted.current || !window.IntersectionObserver) return;
    let timer: number | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        clearTimeout(timer);
        if (entry.intersectionRatio >= 0.5)
          timer = window.setTimeout(() => {
            counted.current = true;
            observer.disconnect();
            campaignEvent(source, "view");
          }, 1000);
      },
      { threshold: 0.5 },
    );
    observer.observe(el);
    return () => {
      clearTimeout(timer);
      observer.disconnect();
    };
  }, [ref, visible, enabled, source]);
}

function VoucherLink({ source }: { source: CampaignSource }) {
  const { t, locale } = useLanguage();
  return (
    <Link
      className="vc-link"
      href="/gutschein"
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        campaignEvent(source, "click");
        if (!rememberClick(source)) {
          event.preventDefault();
          location.assign(localized("/gutschein", locale) + "?campaign=" + encodeURIComponent(source));
        }
      }}
    >
      {t.voucher.campaign.action} <span aria-hidden="true">→</span>
    </Link>
  );
}

export function VoucherSection({ holidayAvailable }: { holidayAvailable: boolean }) {
  const christmas = useContext(ChristmasContext);
  const { t } = useLanguage();
  const copy = t.voucher.campaign;
  const ref = useRef<HTMLElement>(null);
  const source = christmas ? "home_section:christmas" : "home_section:evergreen";
  useView(ref, source, true);
  return (
    <section
      id="voucher-offer"
      ref={ref}
      aria-labelledby="vc-heading"
      className={"vc-section" + (christmas ? " vc-festive" : "")}
    >
      <div className="vc-inner">
        <div className="vc-copy">
          <span className="vc-eyebrow">{christmas ? copy.holiday : copy.eyebrow}</span>
          <h2 id="vc-heading">{christmas ? copy.headline : copy.evergreen}</h2>
          <p>{copy.body}</p>
          <VoucherLink source={source} />
        </div>
        <div className="vc-sample" aria-hidden="true">
          <Artwork design={christmas && holidayAvailable ? "christmas" : "classic"} amount={5000} />
        </div>
      </div>
    </section>
  );
}

function GiftAnimation({ play }: { play: boolean }) {
  const container = useRef<HTMLSpanElement>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const target = container.current;
    if (!target || !play) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    if (motion.matches) return;
    let disposed = false;
    let player: import("lottie-web").AnimationItem | undefined;
    const stop = () => {
      disposed = true;
      player?.destroy();
      setReady(false);
    };
    motion.addEventListener("change", stop);
    import("lottie-web/build/player/lottie_light")
      .then(({ default: lottie }) => {
        if (disposed) return;
        player = lottie.loadAnimation({
          container: target,
          renderer: "svg",
          loop: false,
          autoplay: false,
          path: "/lottie/ebiten-box.json",
        });
        player.addEventListener("DOMLoaded", () => {
          if (disposed) return;
          setReady(true);
          player?.playSegments([0, 91], true);
        });
        player.addEventListener("complete", () => player?.goToAndStop(90, true));
      })
      .catch(stop);
    return () => {
      motion.removeEventListener("change", stop);
      disposed = true;
      player?.destroy();
    };
  }, [play]);
  return (
    <span aria-hidden="true" className={"vc-cat" + (play && ready ? " is-playing" : "")}>
      <span ref={container} />
    </span>
  );
}

export function GiftBox({ adoption = false, editing = false }: { adoption?: boolean; editing?: boolean }) {
  const christmas = useContext(ChristmasContext);
  if (!christmas || process.env.NEXT_PUBLIC_GIFT_BOX === "off") return null;
  return <SeasonalBox adoption={adoption} editing={editing} />;
}

function SeasonalBox({ adoption, editing }: { adoption: boolean; editing: boolean }) {
  const { t } = useLanguage();
  const copy = t.voucher.campaign;
  const source = adoption ? "adopt_box:christmas" : "home_box:christmas";
  const [dismissed, setDismissed] = useState(true);
  const [obstructed, setObstructed] = useState(false);
  const [overControls, setOverControls] = useState(false);
  const [inSection, setInSection] = useState(false);
  const [shown, setShown] = useState(false);
  const [open, setOpen] = useState(false);
  const [bubble, setBubble] = useState(false);
  const [played, setPlayed] = useState(false);
  const visible = usePageVisible();
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const eligible = visible && !dismissed && !editing && !obstructed && !inSection && !overControls;
  const active = eligible && shown;
  useView(root, source, active);

  useEffect(() => {
    if (adoption) return;
    const buttons = Array.from(document.querySelectorAll("#slider a.button"));
    // Keep the teaser and dismiss button clear of both hero actions on short screens.
    const check = () =>
      setOverControls(
        buttons.some((button) => {
          const rect = button.getBoundingClientRect();
          return rect.left < 245 && rect.bottom > window.innerHeight - 210 && rect.top < window.innerHeight;
        }),
      );
    check();
    const observer = new ResizeObserver(check);
    buttons.forEach((button) => observer.observe(button));
    window.addEventListener("scroll", check, { passive: true });
    window.addEventListener("resize", check);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", check);
      window.removeEventListener("resize", check);
    };
  }, [adoption]);

  useEffect(() => {
    const sync = () => {
      const preview = process.env.NODE_ENV === "development" &&
        new URLSearchParams(window.location.search).get("previewGift") === "1";
      setDismissed(!preview && giftHidden());
      if (preview) setShown(true);
    };
    sync();
    window.addEventListener("pageshow", sync);
    const check = () =>
      setObstructed(
        !!document.querySelector(
          "body.primary-menu-open,.feedback-panel,.cart-drawer-root.open,dialog[open],.modal.show,[aria-modal=true]:not(.cart-drawer)",
        ),
      );
    check();
    const observer = new MutationObserver(check);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["class", "open", "aria-modal"],
    });
    const sections = document.querySelectorAll("#voucher-offer, #reservations");
    const overlapping = new Set<Element>();
    const intersection =
      sections.length && window.IntersectionObserver
        ? new IntersectionObserver(
            (entries) => {
              for (const entry of entries) {
                if (entry.intersectionRatio >= 0.01) overlapping.add(entry.target);
                else overlapping.delete(entry.target);
              }
              setInSection(overlapping.size > 0);
            },
            { threshold: 0.01 },
          )
        : null;
    sections.forEach((section) => intersection?.observe(section));
    return () => {
      observer.disconnect();
      intersection?.disconnect();
      window.removeEventListener("pageshow", sync);
    };
  }, []);

  useEffect(() => {
    if (!eligible) {
      setOpen(false);
      setBubble(false);
      return;
    }
    if (shown) return;
    const timer = setTimeout(() => setShown(true), 5000);
    return () => clearTimeout(timer);
  }, [eligible, shown]);

  useEffect(() => {
    if (!active || played) return;
    const show = setTimeout(() => setBubble(true), 3000);
    const fade = setTimeout(() => setBubble(false), 11000);
    return () => {
      clearTimeout(show);
      clearTimeout(fade);
      setPlayed(true);
    };
  }, [active, played]);

  function collapse() {
    setOpen(false);
    trigger.current?.focus();
  }
  if (!active) return null;
  return (
    <div
      ref={root}
      className="vc-float"
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) collapse();
      }}
    >
      <button
        ref={trigger}
        type="button"
        className="vc-trigger"
        aria-label={copy.trigger}
        aria-expanded={open}
        aria-controls="vc-offer"
        onClick={() => {
          setBubble(false);
          setPlayed(true);
          if (open) collapse();
          else {
            campaignEvent(source, "open");
            setOpen(true);
          }
        }}
      >
        <GiftAnimation play={!played} />
        {bubble && !open && <span className="vc-bubble">{adoption ? copy.adoptBubble : copy.bubble}</span>}
      </button>
      <div className="vc-card" id="vc-offer" hidden={!open}>
        <button type="button" className="vc-close" aria-label={copy.close} onClick={collapse}>
          ×
        </button>
        <span className="vc-eyebrow">{copy.holiday}</span>
        <h3>{adoption ? copy.adoptTitle : copy.headline}</h3>
        <p>{copy.body}</p>
        <VoucherLink source={source} />
      </div>
      <button
        type="button"
        className="vc-dismiss"
        aria-label={copy.dismiss}
        title={copy.dismiss}
        onClick={() => {
          hideGift();
          setDismissed(true);
          campaignEvent(source, "dismiss");
        }}
      >
        ×
      </button>
    </div>
  );
}
