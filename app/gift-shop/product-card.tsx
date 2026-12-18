"use client";
import { localized } from "@/lib/i18n/routes";

import Link from "@/components/local-link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { toCartLine, useCart, variantLabel } from "@/components/cart-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { formatEuro, isBuyable, productSlug, variantOptions, type ShopItem, type ShopItemVariant } from "@/lib/shop";

const QUICK_PICK_MAX = 12;

type Action = "add" | "buy";

function OptionsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
      <rect x="1" y="1" width="7" height="7" rx="1.5" fill="currentColor" />
      <rect x="10" y="1" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <rect x="1" y="10" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <rect x="10" y="10" width="7" height="7" rx="1.5" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  );
}

function QuickPicker({
  item,
  onPick,
  onClose,
}: {
  item: ShopItem;
  onPick: (variant: ShopItemVariant) => void;
  onClose: () => void;
}) {
  const { t, locale } = useLanguage();
  const ref = useRef<HTMLDivElement>(null);
  const prices = item.variants.map((v) => v.price_cents);
  const showPrices = Math.min(...prices) !== Math.max(...prices);

  useEffect(() => {
    ref.current?.querySelector<HTMLButtonElement>(".shop-pick-option")?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div ref={ref} className="shop-card-picker" role="dialog" aria-label={t.giftShop.chooseOption}>
      <div className="shop-card-picker-head">
        <span>{t.giftShop.chooseOption}</span>
        <button type="button" className="shop-card-picker-close" aria-label={t.giftShop.close} onClick={onClose}>
          ×
        </button>
      </div>
      <div className="shop-card-picker-options">
        {item.variants.map((v) => (
          <button key={v.id} type="button" className="shop-pick-option" onClick={() => onPick(v)}>
            {variantLabel(v)}
            {showPrices && <small>{formatEuro(v.price_cents, locale)}</small>}
          </button>
        ))}
      </div>
    </div>
  );
}

export function ProductCard({ item }: { item: ShopItem }) {
  const { t, locale } = useLanguage();
  const { add, openDrawer } = useCart();
  const router = useRouter();
  const [picking, setPicking] = useState<Action | null>(null);
  const href = `/gift-shop/${productSlug(item)}`;
  const buyable = isBuyable(item);
  const { colors, sizes } = variantOptions(item.variants);
  const hint =
    colors.length > 1 && sizes.length > 1
      ? t.giftShop.moreColoursSizes
      : colors.length > 1
        ? t.giftShop.moreColours
        : sizes.length > 1
          ? t.giftShop.moreSizes
          : "";
  const prices = item.variants.map((v) => v.price_cents);
  const hasRange = prices.length > 1 && Math.min(...prices) !== Math.max(...prices);

  const run = (action: Action, variant: ShopItemVariant) => {
    add(toCartLine(item, variant));
    setPicking(null);
    if (action === "buy") router.push(localized("/gift-shop/cart", locale));
    else openDrawer();
  };

  const start = (action: Action) => {
    if (item.variants.length === 1) run(action, item.variants[0]);
    else if (item.variants.length > QUICK_PICK_MAX) router.push(localized(href, locale));
    else setPicking(action);
  };

  return (
    <div className="shop-card">
      <div className="shop-card-media">
        <Link href={href} className="shop-card-media-link" tabIndex={-1} aria-hidden="true">
          {item.image_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.image_url} alt="" loading="lazy" />
          ) : (
            <span className="shop-card-noimg">{t.giftShop.noImage}</span>
          )}
        </Link>
        {picking && <QuickPicker item={item} onPick={(v) => run(picking, v)} onClose={() => setPicking(null)} />}
      </div>
      <h3 className="shop-card-title">
        <Link href={href}>{item.name}</Link>
      </h3>
      {hint && (
        <p className="shop-card-hint">
          <OptionsIcon />
          {hint}
        </p>
      )}
      {buyable && item.price_from_cents !== null ? (
        <p className="shop-card-price">
          {hasRange ? `${t.giftShop.from} ` : ""}
          {formatEuro(item.price_from_cents, locale)}
        </p>
      ) : (
        <p className="shop-card-cafe">{t.giftShop.inCafe}</p>
      )}
      {buyable && (
        <div className="shop-card-actions">
          <button type="button" className="btn gift-add-btn shop-buy-btn" onClick={() => start("buy")}>
            {t.giftShop.buyNow}
          </button>
          <button
            type="button"
            className="shop-add-btn"
            aria-label={`${t.giftShop.addToCart}: ${item.name}`}
            title={t.giftShop.addToCart}
            onClick={() => start("add")}
          >
            <i className="icon-shopping-cart" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  );
}

export function ProductGrid({ items }: { items: ShopItem[] }) {
  return (
    <div className="shop-grid">
      {items.map((item) => (
        <ProductCard key={item.id} item={item} />
      ))}
    </div>
  );
}
