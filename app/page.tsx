import { MenuJsonLd } from "@/components/menu-json-ld";
import { getHomeData } from "@/lib/home-data";
import { HomeView } from "./home-view";

import { englishMenu } from "@/lib/i18n/menu";
import { requestLocale, pageMetadata } from "@/lib/seo";

export function generateMetadata() {
  return pageMetadata("/",
    ["Katzencafé in Wien Mariahilf | Das House", "Frühstück, Kaffee und Cocktails mit geretteten Katzen in der Gumpendorfer Straße 51, 1060 Wien. Speisekarte ansehen und Tisch reservieren."],
    ["Cat café in Vienna’s 6th district | Das House", "Meet rescue cats over breakfast, coffee or cocktails at Gumpendorfer Straße 51, Vienna. Browse the menu or book a table online."],
  );
}

export default async function HomePage() {
  const [data, locale] = await Promise.all([getHomeData(), requestLocale()]);
  const items = locale === "en" ? englishMenu(data.menuItems) : data.menuItems;
  return (
    <>
      <HomeView {...data} menuItems={items} />
      <MenuJsonLd categories={data.categories} items={items} locale={locale} />
    </>
  );
}
