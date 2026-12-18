"use client";

import Link from "@/components/local-link";
import { useMemo, useState } from "react";
import { useLanguage } from "@/lib/i18n/language-context";
import { isBuyable, type ShopItem } from "@/lib/shop";
import { ProductGrid } from "./product-card";

type Sort = "featured" | "price-asc" | "price-desc";

function sortItems(items: ShopItem[], sort: Sort) {
  if (sort === "featured") return items;
  const dir = sort === "price-asc" ? 1 : -1;
  return [...items].sort((a, b) => dir * ((a.price_from_cents ?? 0) - (b.price_from_cents ?? 0)));
}

export function GiftShopView({ items }: { items: ShopItem[] }) {
  const { t } = useLanguage();
  const [sort, setSort] = useState<Sort>("featured");
  const online = useMemo(() => sortItems(items.filter(isBuyable), sort), [items, sort]);
  const inCafe = useMemo(() => items.filter((i) => !isBuyable(i)), [items]);

  return (
    <div className="gift-shop-page">
      <section id="content">
        <div className="content-wrap" style={{ paddingTop: 0 }}>
          <div className="gift-shop-header">
            <div className="container">
              <h1>{t.giftShop.title}</h1>
              <p>{t.giftShop.subtitle}</p>
            </div>
          </div>

          <div className="shop-body">
            <div className="container">
              <Link href="/gutschein" className="shop-voucher-card">
                <div>
                  <span className="shop-voucher-eyebrow">{t.voucher.promoEyebrow}</span>
                  <h2>{t.voucher.promoHeading}</h2>
                  <p>{t.voucher.promoBody}</p>
                </div>
                <span className="btn gift-add-btn">{t.voucher.promoCta}</span>
              </Link>
              {items.length === 0 ? (
                <p className="shop-empty">{t.giftShop.empty}</p>
              ) : (
                <>
                  {online.length > 0 && (
                    <section className="shop-section" aria-labelledby="shop-online-heading">
                      <div className="shop-section-head">
                        <div>
                          <h2 id="shop-online-heading">{t.giftShop.shopOnline}</h2>
                          <p>{t.giftShop.shopOnlineIntro}</p>
                        </div>
                        <div className="shop-toolbar">
                          <span className="shop-count">{t.giftShop.itemsCount.replace("{count}", String(online.length))}</span>
                          <label className="shop-sort">
                            <span className="visually-hidden">{t.giftShop.sortLabel}</span>
                            <select className="form-select form-select-sm" value={sort} onChange={(e) => setSort(e.target.value as Sort)}>
                              <option value="featured">{t.giftShop.sortFeatured}</option>
                              <option value="price-asc">{t.giftShop.sortPriceAsc}</option>
                              <option value="price-desc">{t.giftShop.sortPriceDesc}</option>
                            </select>
                          </label>
                        </div>
                      </div>
                      <ProductGrid items={online} />
                    </section>
                  )}

                  {inCafe.length > 0 && (
                    <section className="shop-section shop-section-cafe" aria-labelledby="shop-cafe-heading">
                      <div className="shop-section-head">
                        <div>
                          <h2 id="shop-cafe-heading">{t.giftShop.inCafeHeading}</h2>
                          <p>{t.giftShop.inCafeIntro}</p>
                        </div>
                      </div>
                      <ProductGrid items={inCafe} />
                    </section>
                  )}
                </>
              )}

              <div className="shop-about">
                <h2>{t.giftShop.aboutHeading}</h2>
                <p>{t.giftShop.aboutBody}</p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
