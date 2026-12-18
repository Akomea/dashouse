"use client";

import Link from "@/components/local-link";
import { useEffect } from "react";
import { useCart } from "@/components/cart-context";
import { useT } from "@/lib/i18n/language-context";
import "../gift-shop.css";

export default function CheckoutSuccessPage() {
  const t = useT();
  const { clear, ready } = useCart();

  useEffect(() => {
    if (ready) clear();
  }, [ready, clear]);

  return (
    <div className="gift-shop-page">
      <section id="content">
        <div className="content-wrap" style={{ paddingTop: 0 }}>
          <div className="gift-shop-header">
            <div className="container">
              <h1 style={{ color: "white" }}>{t.giftShop.successTitle}</h1>
            </div>
          </div>
          <div className="section py-5" style={{ backgroundColor: "#f8f9fa" }}>
            <div className="container text-center" style={{ maxWidth: 640 }}>
              <i className="icon-check-circle" style={{ fontSize: "3rem", color: "#39706a" }} />
              <p className="mt-3 mb-4">{t.giftShop.successBody}</p>
              <Link href="/gift-shop" className="btn gift-add-btn">{t.giftShop.continueShopping}</Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
