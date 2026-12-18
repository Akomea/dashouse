import type { MetadataRoute } from "next";
import { getActiveShopItems } from "@/lib/cached-reads";
import { productSlug } from "@/lib/shop";
import { languages, routes } from "@/lib/i18n/routes";
import { origin } from "@/lib/seo";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const items = await getActiveShopItems();
  const paths = [...Object.keys(routes), ...items.map(item => "/gift-shop/" + productSlug(item))];
  return paths.flatMap(path => {
    const urls = languages(path);
    const alternates = { languages: Object.fromEntries(
      Object.entries(urls).map(([lang, route]) => [lang, origin + route])
    ) };
    return [urls["de-AT"], urls.en].map(route => ({ url: origin + route, alternates }));
  });
}
