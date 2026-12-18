import type { MetadataRoute } from "next";

const SITE_URL = "https://dashouse.at";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/admin", "/api/", "/gift-shop/cart", "/gift-shop/success", "/gutschein/success", "/en/gift-shop/cart", "/en/gift-shop/success", "/en/gift-vouchers/success"] }],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
