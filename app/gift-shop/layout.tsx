import "./gift-shop.css";
import { pageMetadata } from "@/lib/seo";

export function generateMetadata() {
  return pageMetadata("/gift-shop",
    ["Geschenkeladen | Das House Wien", "Geschenke aus dem Katzencafé Das House in Mariahilf."],
    ["Cat café gift shop | Das House Vienna", "Browse gifts from Das House cat café in Vienna and support our rescue cats."],
  );
}

export default function GiftShopLayout({ children }: { children: React.ReactNode }) {
  return children;
}
