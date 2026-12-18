"use client";

import Link from "@/components/local-link";
import { useLanguage } from "@/lib/i18n/language-context";

export default function ProductNotFound() {
  const { t } = useLanguage();
  return (
    <div className="gift-shop-page">
      <section id="content">
        <div className="content-wrap" style={{ paddingTop: 0 }}>
          <div className="shop-body shop-body-plain">
            <div className="container shop-notfound">
              <h1>{t.giftShop.notFoundTitle}</h1>
              <p>{t.giftShop.notFoundBody}</p>
              <Link href="/gift-shop" className="btn gift-add-btn">
                {t.giftShop.backToShop}
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
