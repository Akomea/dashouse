import "../gift-shop/gift-shop.css";
import "./gutschein.css";
import { pageMetadata } from "@/lib/seo";

export function generateMetadata() {
  return pageMetadata("/gutschein",
    ["Geschenkgutscheine für das Katzencafé | Das House Wien", "Einen digitalen Gutschein für Das House in Wien gestalten, ausdrucken oder per E-Mail verschenken."],
    ["Cat café gift vouchers | Das House Vienna", "Personalise a digital gift voucher for a visit to Das House cat café in Vienna. Print it or send it by email."],
  );
}

export default function GutscheinLayout({ children }: { children: React.ReactNode }) {
  return children;
}
