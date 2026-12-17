import { MenuJsonLd } from "@/components/menu-json-ld";
import { getHomeData } from "@/lib/home-data";
import { HomeView } from "./home-view";

export default async function HomePage() {
  const data = await getHomeData();
  return (
    <>
      <HomeView {...data} />
      <MenuJsonLd categories={data.categories} items={data.menuItems} />
    </>
  );
}
