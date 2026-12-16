import { getActiveShopItems } from "@/lib/cached-reads";
import { GiftShopView } from "./gift-shop-view";

export default async function GiftShopPage() {
  return <GiftShopView items={await getActiveShopItems()} />;
}
