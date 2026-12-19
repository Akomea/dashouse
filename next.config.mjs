/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ["pdfkit"],
  outputFileTracingIncludes: {
    "/api/**": ["./lib/voucher-assets/*", "./node_modules/pdfkit/js/data/*.afm"],
  },
  images: {
    remotePatterns: [
      { protocol: "https", hostname: "res.cloudinary.com" },
      { protocol: "https", hostname: "lvatvujwtyqwdsbqxjvm.supabase.co" }
    ]
  },
  async redirects() {
    return [
      { source: "/gift-shop.html", destination: "/gift-shop", permanent: true },
      { source: "/index.html", destination: "/", permanent: true },
    ];
  },
  async rewrites() {
    return [
      { source: "/favicon.ico", destination: "/demos/burger/images/logo-hakane3.png" },
      // Legacy PHP API URLs → Next.js API (avoids 500 from PHP/__dirname on Vercel)
      { source: "/admin/api/menu-items.php", destination: "/api/menu-items" },
      { source: "/admin/api/categories.php", destination: "/api/categories" },
      { source: "/admin/api/business-info.php", destination: "/api/business-info" },
      { source: "/admin/api/gift-shop.php", destination: "/api/gift-shop" },
      // Legacy PHP stylesheet (no PHP on Vercel) → static CSS
      { source: "/css/colors.php", destination: "/css/colors.css" },
    ];
  },
};

export default nextConfig;
