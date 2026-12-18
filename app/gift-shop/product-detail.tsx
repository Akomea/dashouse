"use client";
import { localized } from "@/lib/i18n/routes";

import Link from "@/components/local-link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { toCartLine, useCart } from "@/components/cart-context";
import { useLanguage } from "@/lib/i18n/language-context";
import { formatEuro, isBuyable, MAX_QUANTITY, productImages, variantOptions, type ShopItem } from "@/lib/shop";
import { ProductGrid } from "./product-card";

function Breadcrumbs({ name }: { name: string }) {
  const { t } = useLanguage();
  return (
    <nav aria-label="breadcrumb" className="shop-breadcrumb">
      <ol>
        <li>
          <Link href="/">{t.giftShop.home}</Link>
        </li>
        <li>
          <Link href="/gift-shop">{t.nav.giftShop}</Link>
        </li>
        <li aria-current="page">{name}</li>
      </ol>
    </nav>
  );
}

function PurchasePanel({ item, onImage }: { item: ShopItem; onImage: (url: string) => void }) {
  const { t, locale } = useLanguage();
  const { add, openDrawer } = useCart();
  const router = useRouter();
  const { colors, sizes } = useMemo(() => variantOptions(item.variants), [item]);
  const useOptions = colors.length > 0 || sizes.length > 0;
  const [color, setColor] = useState<string | null>(colors[0] ?? null);
  const sizeAvailable = (s: string, c = color) => item.variants.some((v) => v.size === s && (!c || v.color === c));
  const [size, setSize] = useState<string | null>(sizes.find((s) => sizeAvailable(s)) ?? null);
  const [variantId, setVariantId] = useState(item.variants[0].id);
  const [quantity, setQuantity] = useState(1);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const [showSticky, setShowSticky] = useState(false);

  const variant = useOptions
    ? item.variants.find((v) => (!color || v.color === color) && (!size || v.size === size)) ?? null
    : item.variants.find((v) => v.id === variantId) ?? null;

  useEffect(() => {
    const el = buttonRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) =>
      setShowSticky(!entry.isIntersecting && entry.boundingClientRect.top < 0)
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const chooseColor = (c: string) => {
    setColor(c);
    if (size && !sizeAvailable(size, c)) setSize(sizes.find((s) => sizeAvailable(s, c)) ?? null);
    const image = item.variants.find((v) => v.color === c && v.image_url)?.image_url;
    if (image) onImage(image);
  };

  const addToCart = () => {
    if (!variant) return;
    add(toCartLine(item, variant, quantity));
    openDrawer();
  };

  const buyNow = () => {
    if (!variant) return;
    add(toCartLine(item, variant, quantity));
    router.push(localized("/gift-shop/cart", locale));
  };

  const price = variant ? formatEuro(variant.price_cents, locale) : "—";

  return (
    <>
      <p className="pdp-price">{price}</p>
      <p className="pdp-tax">{t.giftShop.taxNote}</p>

      {colors.length > 1 && (
        <fieldset className="pdp-field">
          <legend>
            {t.giftShop.color}: <strong>{color}</strong>
          </legend>
          <div className="pdp-options">
            {colors.map((c) => (
              <button
                key={c}
                type="button"
                className={`pdp-option ${c === color ? "active" : ""}`}
                aria-pressed={c === color}
                onClick={() => chooseColor(c)}
              >
                {c}
              </button>
            ))}
          </div>
        </fieldset>
      )}

      {sizes.length > 1 && (
        <fieldset className="pdp-field">
          <legend>
            {t.giftShop.size}: <strong>{size}</strong>
          </legend>
          <div className="pdp-options">
            {sizes.map((s) => {
              const available = sizeAvailable(s);
              return (
                <button
                  key={s}
                  type="button"
                  className={`pdp-option ${s === size ? "active" : ""}`}
                  aria-pressed={s === size}
                  disabled={!available}
                  title={available ? undefined : t.giftShop.unavailableCombo}
                  onClick={() => setSize(s)}
                >
                  {s}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {!useOptions && item.variants.length > 1 && (
        <div className="pdp-field">
          <label className="pdp-label" htmlFor="pdp-variant">
            {t.giftShop.variant}
          </label>
          <select
            id="pdp-variant"
            className="form-select"
            value={variantId}
            onChange={(e) => {
              const next = item.variants.find((v) => v.id === Number(e.target.value));
              setVariantId(Number(e.target.value));
              if (next?.image_url) onImage(next.image_url);
            }}
          >
            {item.variants.map((v) => (
              <option key={v.id} value={v.id}>
                {v.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="pdp-field">
        <span className="pdp-label">{t.giftShop.quantity}</span>
        <div className="pdp-buy">
          <div className="pdp-qty">
            <button
              type="button"
              aria-label={t.giftShop.decrease}
              disabled={quantity <= 1}
              onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            >
              −
            </button>
            <span aria-live="polite">{quantity}</span>
            <button
              type="button"
              aria-label={t.giftShop.increase}
              disabled={quantity >= MAX_QUANTITY}
              onClick={() => setQuantity((q) => Math.min(MAX_QUANTITY, q + 1))}
            >
              +
            </button>
          </div>
          <button ref={buttonRef} type="button" className="btn gift-add-btn pdp-add" disabled={!variant} onClick={addToCart}>
            {variant ? t.giftShop.addToCart : t.giftShop.unavailableCombo}
          </button>
        </div>
        <button type="button" className="btn pdp-buy-now" disabled={!variant} onClick={buyNow}>
          {t.giftShop.buyNow}
        </button>
      </div>

      <ul className="pdp-trust">
        <li>
          <i className="icon-print" aria-hidden="true" />
          {t.giftShop.trustPrinted}
        </li>
        <li>
          <i className="icon-truck" aria-hidden="true" />
          {t.giftShop.euOnly}
        </li>
        <li>
          <i className="icon-lock" aria-hidden="true" />
          {t.giftShop.trustSecure}
        </li>
        <li>
          <i className="icon-heart" aria-hidden="true" />
          {t.giftShop.trustSupport}
        </li>
      </ul>

      <div className={`pdp-sticky-bar ${showSticky ? "visible" : ""}`} aria-hidden={!showSticky}>
        <div>
          <strong>{item.name}</strong>
          <span>{price}</span>
        </div>
        <button type="button" className="btn gift-add-btn" disabled={!variant} tabIndex={showSticky ? 0 : -1} onClick={addToCart}>
          {t.giftShop.addToCart}
        </button>
      </div>
    </>
  );
}

export function ProductDetail({ item, related }: { item: ShopItem; related: ShopItem[] }) {
  const { t } = useLanguage();
  const images = useMemo(() => productImages(item), [item]);
  const [activeImage, setActiveImage] = useState(images[0] ?? "");
  const buyable = isBuyable(item);
  const description = item.description?.trim();

  return (
    <div className="gift-shop-page">
      <section id="content">
        <div className="content-wrap" style={{ paddingTop: 0 }}>
          <div className="shop-body pdp">
            <div className="container">
              <Breadcrumbs name={item.name} />

              <div className="pdp-layout">
                <div className="pdp-gallery">
                  <div className="pdp-main-image">
                    {activeImage ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={activeImage} alt={item.name} />
                    ) : (
                      <span className="shop-card-noimg">{t.giftShop.noImage}</span>
                    )}
                  </div>
                  {images.length > 1 && (
                    <div className="pdp-thumbs">
                      {images.map((src, i) => (
                        <button
                          key={src}
                          type="button"
                          className={`pdp-thumb ${src === activeImage ? "active" : ""}`}
                          aria-label={`${item.name} ${i + 1}`}
                          aria-pressed={src === activeImage}
                          onClick={() => setActiveImage(src)}
                        >
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img src={src} alt="" loading="lazy" />
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pdp-info">
                  <h1 className="pdp-title">{item.name}</h1>

                  {buyable ? (
                    <PurchasePanel item={item} onImage={setActiveImage} />
                  ) : (
                    <div className="pdp-cafe-notice">
                      <i className="icon-map-marker" aria-hidden="true" />
                      <div>
                        <strong>{t.giftShop.inCafe}</strong>
                        <p>
                          {t.giftShop.inCafeNotice} {t.contact.fallbackAddressLine2}, 1060 Wien.
                        </p>
                      </div>
                    </div>
                  )}

                  <div className="pdp-accordions">
                    {description && (
                      <details className="pdp-accordion" open>
                        <summary>{t.giftShop.description}</summary>
                        <p>{description}</p>
                      </details>
                    )}
                    {buyable && (
                      <details className="pdp-accordion">
                        <summary>{t.giftShop.shippingHeading}</summary>
                        <p>{t.giftShop.shippingBody}</p>
                      </details>
                    )}
                    <details className="pdp-accordion">
                      <summary>{t.giftShop.aboutHeading}</summary>
                      <p>{t.giftShop.aboutBody}</p>
                    </details>
                  </div>
                </div>
              </div>

              {related.length > 0 && (
                <section className="shop-section pdp-related" aria-labelledby="pdp-related-heading">
                  <div className="shop-section-head">
                    <h2 id="pdp-related-heading">{t.giftShop.relatedHeading}</h2>
                    <Link href="/gift-shop" className="shop-link">
                      {t.giftShop.backToShop} →
                    </Link>
                  </div>
                  <ProductGrid items={related} />
                </section>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
