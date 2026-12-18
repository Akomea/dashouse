"use client";

import Link from "@/components/local-link";
import { usePathname, useRouter } from "next/navigation";
import { Fragment, useCallback, useEffect, useState } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import { useCart } from "@/components/cart-context";
import { germanPath, localized } from "@/lib/i18n/routes";
import NextLink from "next/link";
import { defaultBusinessInfo, phoneTelHref } from "@/lib/business-info";

const LOGO_SRC = "/demos/burger/images/logo-hakane3.png";
const LOGO_FALLBACK = "/demos/burger/images/das-logo.svg";
const STICKY_SCROLL_THRESHOLD = 50;
const BULBS_PER_DRAPE = 10;

function ChristmasLights() {
  return (
    <div className="xmas-lights" aria-hidden="true">
      {Array.from({ length: 6 }, (_, drape) => (
        <div className="xmas-drape" key={drape}>
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" focusable="false">
            <path d="M0 0 Q50 200 100 0" fill="none" stroke="#24372c" strokeWidth="2" vectorEffect="non-scaling-stroke" />
          </svg>
          {Array.from({ length: BULBS_PER_DRAPE }, (_, i) => {
            const index = drape * BULBS_PER_DRAPE + i;
            const t = (i + 0.5) / BULBS_PER_DRAPE;
            return (
              <span
                key={i}
                className="xmas-bulb"
                style={{
                  left: `${100 * t}%`,
                  // Match the quadratic wire above, regardless of the drape width.
                  top: `${400 * t * (1 - t)}%`,
                  transform: `translateX(-50%) rotate(${(index * 13) % 23 - 11}deg)`,
                  animationDuration: `${2400 + (index * 373) % 1800}ms`,
                  animationDelay: `-${(index * 997) % 4100}ms`
                }}
              />
            );
          })}
        </div>
      ))}
    </div>
  );
}

function SantaHat() {
  return (
    <svg className="xmas-santa-hat" viewBox="0 0 64 56" aria-hidden="true" focusable="false">
      <path d="M8 44 C14 22 28 6 46 8 C54 9 58 16 57 26 L52 24 C50 18 46 16 42 18 C36 22 34 34 34 44 Z" fill="#d42426" />
      <path d="M42 18 C46 16 50 18 52 24 L57 26 C56 22 52 14 46 13 Z" fill="#a51b1d" />
      <rect x="4" y="40" width="40" height="11" rx="5.5" fill="#fff" />
      <circle cx="56" cy="29" r="6" fill="#fff" />
    </svg>
  );
}

export function SiteHeader({
  phone,
  christmas = false,
  supportUrl = ""
}: {
  phone?: string | null;
  christmas?: boolean;
  supportUrl?: string;
}) {
  const pathname = germanPath(usePathname());
  const router = useRouter();
  const isHome = pathname === "/";
  const [logoSrc, setLogoSrc] = useState(LOGO_SRC);
  const [isSticky, setIsSticky] = useState(false);
  const { locale, t } = useLanguage();
  const { count: cartCount, openDrawer } = useCart();

  useEffect(() => {
    const header = document.getElementById("header");
    if (!header) return;
    const updateSticky = () => {
      const scrolled = window.scrollY > STICKY_SCROLL_THRESHOLD;
      const shouldBeSticky = isHome ? scrolled : true;
      setIsSticky(shouldBeSticky);
      if (shouldBeSticky) {
        header.classList.add("sticky-header");
      } else {
        header.classList.remove("sticky-header");
      }
    };
    updateSticky();
    window.addEventListener("scroll", updateSticky, { passive: true });
    return () => window.removeEventListener("scroll", updateSticky);
  }, [isHome]);

  const toggleMenu = useCallback(() => {
    document.body.classList.toggle("primary-menu-open");
    const menu = document.querySelector(".primary-menu .menu-container");
    if (menu) menu.classList.toggle("d-block");
  }, []);

  const closeMenu = useCallback(() => {
    document.body.classList.remove("primary-menu-open");
    const menu = document.querySelector(".primary-menu .menu-container");
    if (menu) menu.classList.remove("d-block");
  }, []);

  useEffect(() => {
    const trigger = document.getElementById("primary-menu-trigger");
    const menu = document.querySelector(".primary-menu .menu-container");
    if (!trigger || !menu) return;
    const handler = (e: Event) => {
      e.preventDefault();
      toggleMenu();
    };
    trigger.addEventListener("click", handler);
    return () => trigger.removeEventListener("click", handler);
  }, [toggleMenu]);

  // Close menu when route changes (e.g. after client nav)
  useEffect(() => {
    document.body.classList.remove("primary-menu-open");
    const menu = document.querySelector(".primary-menu .menu-container");
    if (menu) menu.classList.remove("d-block");
  }, [pathname]);

  const displayPhone = phone?.trim() || defaultBusinessInfo.phone;
  const telHref = phoneTelHref(displayPhone);
  const headerBackground = isHome && !isSticky ? "transparent" : "#101010";

  return (
    <header
      id="header"
      className={`${isHome ? "transparent-header dark" : "dark"} header-size-md${christmas ? " christmas-header" : ""}`}
      data-sticky-class="dark-color"
      data-sticky-shrink-offset="0"
    >
      <div id="header-wrap" style={{ backgroundColor: headerBackground, transition: "background-color 220ms ease" }}>
        <div className="container">
          <div className="header-row">
            <div id="logo">
              {christmas && <SantaHat />}
              <Link href="/" className="standard-logo" data-dark-logo={logoSrc} data-sticky-logo={logoSrc}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logoSrc}
                  alt="Das House Logo"
                  onError={() => setLogoSrc(LOGO_FALLBACK)}
                />
              </Link>
              <Link href="/" className="retina-logo" data-dark-logo={logoSrc} data-sticky-logo={logoSrc}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={logoSrc}
                  alt="Das House Logo"
                  onError={() => setLogoSrc(LOGO_FALLBACK)}
                />
              </Link>
            </div>

            <div className="header-cart">
              <button
                type="button"
                className="header-cart-btn"
                onClick={() => {
                  closeMenu();
                  openDrawer();
                }}
                aria-label={`${t.giftShop.cartDrawerTitle} (${cartCount})`}
              >
                <i className="icon-shopping-cart" aria-hidden="true" />
                {cartCount > 0 && <span className="header-cart-count">{cartCount}</span>}
              </button>
            </div>

            <div id="primary-menu-trigger" aria-label="Toggle menu">
              <svg className="svg-trigger" viewBox="0 0 100 100">
                <path d="m 30,33 h 40 c 3.722839,0 7.5,3.126468 7.5,8.578427 0,5.451959 -2.727029,8.421573 -7.5,8.421573 h -20" />
                <path d="m 30,50 h 40" />
                <path d="m 70,67 h -40 c 0,0 -7.5,-0.802118 -7.5,-8.365747 0,-7.563629 7.5,-8.634253 7.5,-8.634253 h 20" />
              </svg>
            </div>

            <nav className="primary-menu mobile-menu-off-canvas">
              <ul
                className={`menu-container ${isHome ? "one-page-menu" : ""}`}
                data-easing="easeInOutExpo"
                data-speed="1250"
                data-offset="60"
              >
                {isHome ? (
                  <>
                    <li className="current menu-item">
                      <a className="menu-link" href="#slider" onClick={closeMenu}>
                        <div>{t.nav.home}</div>
                      </a>
                    </li>
                    <li className="menu-item">
                      <a className="menu-link" href="#menu" onClick={closeMenu}>
                        <div>{t.nav.menu}</div>
                      </a>
                    </li>
                    <li className="menu-item">
                      <a className="menu-link" href="#reservations" onClick={closeMenu}>
                        <div>{t.nav.reservations}</div>
                      </a>
                    </li>
                    <li className="menu-item">
                      <Link href="/gift-shop" className="menu-link">
                        <div>{t.nav.giftShop}</div>
                      </Link>
                    </li>
                    <li className="menu-item">
                      <Link href="/adopt" className="menu-link">
                        <div>{t.nav.adopt}</div>
                      </Link>
                    </li>
                  </>
                ) : (
                  <>
                    <li className="menu-item">
                      <Link href="/" className="menu-link">
                        <div>{t.nav.home}</div>
                      </Link>
                    </li>
                    <li className="menu-item">
                      <Link href="/#menu" className="menu-link">
                        <div>{t.nav.menu}</div>
                      </Link>
                    </li>
                    <li className="menu-item">
                      <Link href="/#reservations" className="menu-link">
                        <div>{t.nav.reservations}</div>
                      </Link>
                    </li>
                    <li className={`menu-item ${pathname.startsWith("/gift-shop") ? "current" : ""}`}>
                      <Link href="/gift-shop" className="menu-link">
                        <div>{t.nav.giftShop}</div>
                      </Link>
                    </li>
                    <li className={`menu-item ${pathname === "/adopt" ? "current" : ""}`}>
                      <Link href="/adopt" className="menu-link">
                        <div>{t.nav.adopt}</div>
                      </Link>
                    </li>
                  </>
                )}
                {supportUrl && (
                  <li className="menu-item support-menu-item">
                    <Link className="menu-link" href={isHome ? "#support" : "/#support"} onClick={closeMenu}>
                      <div className="support-pill">
                        <i className="icon-heart" aria-hidden="true" /> {t.support.navLabel}
                      </div>
                    </Link>
                  </li>
                )}
                <li className="menu-item lang-toggle-item">
                  <div className="menu-link lang-toggle" role="group" aria-label={t.nav.langLabel}>
                    {(["de", "en"] as const).map((lang) => (
                      <Fragment key={lang}>
                        {lang === "en" && <span className="lang-toggle-sep" aria-hidden="true"> | </span>}
                        <NextLink
                          href={localized(pathname, lang)}
                          hrefLang={lang}
                          className={`lang-toggle-btn${locale === lang ? " is-active" : ""}`}
                          aria-current={locale === lang ? "page" : undefined}
                          scroll={false}
                          onClick={(event) => {
                            closeMenu();
                            if (lang === locale) event.preventDefault();
                            else if (window.location.search || window.location.hash) {
                              // Preserve campaign, checkout and in-page references on client navigation.
                              event.preventDefault();
                              router.push(localized(pathname, lang) + window.location.search + window.location.hash, { scroll: false });
                            }
                          }}
                        >
                          {lang.toUpperCase()}
                        </NextLink>
                      </Fragment>
                    ))}
                  </div>
                </li>
                <li className="noborder menu-item">
                  <a className="menu-link" href={telHref}>
                    <div>{displayPhone}</div>
                  </a>
                </li>
              </ul>
            </nav>
          </div>
        </div>
        {christmas && <ChristmasLights />}
      </div>
      <div className="header-wrap-clone" />
    </header>
  );
}
