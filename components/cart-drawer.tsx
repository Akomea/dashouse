"use client";

import Link from "@/components/local-link";
import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";
import { useCart } from "@/components/cart-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { formatEuro } from "@/lib/shop";
import "./cart-drawer.css";

export function CartDrawer() {
  const { t, locale } = useLanguage();
  const { lines, subtotalCents, setQuantity, remove, drawerOpen, closeDrawer } = useCart();
  const closeRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();

  useEffect(() => {
    closeDrawer();
  }, [pathname, closeDrawer]);

  useEffect(() => {
    if (!drawerOpen) return;
    const { overflow } = document.body.style;
    document.body.style.overflow = "hidden";
    closeRef.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeDrawer();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = overflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [drawerOpen, closeDrawer]);

  return (
    <div className={`cart-drawer-root ${drawerOpen ? "open" : ""}`} inert={!drawerOpen} aria-hidden={!drawerOpen}>
      <div className="cart-drawer-backdrop" onClick={closeDrawer} />
      <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-drawer-title">
        <div className="cart-drawer-header">
          <h2 id="cart-drawer-title">{t.giftShop.cartDrawerTitle}</h2>
          <button ref={closeRef} type="button" className="cart-drawer-close" aria-label={t.giftShop.close} onClick={closeDrawer}>
            ×
          </button>
        </div>

        {lines.length === 0 ? (
          <div className="cart-drawer-empty">
            <p>{t.giftShop.cartEmpty}</p>
            <Link href="/gift-shop" className="btn gift-add-btn" onClick={closeDrawer}>
              {t.giftShop.visitGiftShop}
            </Link>
          </div>
        ) : (
          <>
            <ul className="cart-drawer-lines">
              {lines.map((line) => (
                <li key={line.variantId} className="cart-drawer-line">
                  {line.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={line.imageUrl} alt="" />
                  ) : (
                    <span className="cart-drawer-thumb" />
                  )}
                  <div className="cart-drawer-line-info">
                    <strong>{line.name}</strong>
                    {line.variantName && <span className="cart-drawer-variant">{line.variantName}</span>}
                    <div className="cart-drawer-line-actions">
                      <div className="cart-qty">
                        <button type="button" aria-label={t.giftShop.decrease} onClick={() => setQuantity(line.variantId, line.quantity - 1)}>
                          −
                        </button>
                        <span>{line.quantity}</span>
                        <button type="button" aria-label={t.giftShop.increase} onClick={() => setQuantity(line.variantId, line.quantity + 1)}>
                          +
                        </button>
                      </div>
                      <button type="button" className="cart-drawer-remove" onClick={() => remove(line.variantId)}>
                        {t.giftShop.remove}
                      </button>
                    </div>
                  </div>
                  <span className="cart-drawer-price">{formatEuro(line.priceCents * line.quantity, locale)}</span>
                </li>
              ))}
            </ul>
            <div className="cart-drawer-footer">
              <div className="cart-drawer-subtotal">
                <span>{t.giftShop.subtotal}</span>
                <strong>{formatEuro(subtotalCents, locale)}</strong>
              </div>
              <p className="cart-drawer-note">{t.giftShop.taxNote}</p>
              <Link href="/gift-shop/cart" className="btn gift-checkout-btn w-100">
                {t.giftShop.checkout}
              </Link>
              <Link href="/gift-shop/cart" className="btn cart-drawer-secondary w-100 mt-2">
                {t.giftShop.viewCart}
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
