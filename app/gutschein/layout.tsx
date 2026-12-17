import type { Metadata } from "next";
import "../gift-shop/gift-shop.css";
import "./gutschein.css";

const TITLE = "Gutschein verschenken | Das House Katzenkaffee Wien 1060";
const DESCRIPTION =
  "Digitale Geschenkgutscheine für das Das House Katzenkaffee in Wien 1060 – sofort per E-Mail, zum Ausdrucken. Kaffee, Cocktails und Katzenkuscheln verschenken.";

export const metadata: Metadata = {
  title: TITLE,
  description: DESCRIPTION,
  alternates: { canonical: "/gutschein" },
  openGraph: { title: TITLE, description: DESCRIPTION, url: "/gutschein", locale: "de_AT", type: "website" },
};

export default function GutscheinLayout({ children }: { children: React.ReactNode }) {
  return children;
}
