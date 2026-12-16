import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { getActiveShopItems } from "@/lib/cached-reads";
import { isBuyable, parseProductId, productSlug, SHOP_CURRENCY, type ShopItem } from "@/lib/shop";
import { ProductDetail } from "../product-detail";

const SITE_URL = "https://dashouse.at";

type Props = { params: Promise<{ slug: string }> };

async function findItem(slug: string) {
  const id = parseProductId(slug);
  if (id === null) return { item: null, items: [] as ShopItem[] };
  const items = await getActiveShopItems();
  return { item: items.find((i) => i.id === id) ?? null, items };
}

function describe(item: ShopItem) {
  return (
    item.description?.trim() ||
    `${item.name} aus dem Das House Geschenkeladen — jeder Kauf unterstützt unser Katzenkaffee in Wien 1060.`
  );
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { item } = await findItem((await params).slug);
  if (!item) return { title: "Produkt nicht gefunden | Das House Geschenkeladen" };
  const title = `${item.name} | Das House Geschenkeladen`;
  const description = describe(item);
  return {
    title,
    description,
    alternates: { canonical: `/gift-shop/${productSlug(item)}` },
    openGraph: {
      title,
      description,
      url: `/gift-shop/${productSlug(item)}`,
      images: item.image_url ? [{ url: item.image_url, alt: item.name }] : undefined,
      locale: "de_AT",
      type: "website",
    },
  };
}

function jsonLd(item: ShopItem) {
  const url = `${SITE_URL}/gift-shop/${productSlug(item)}`;
  const breadcrumbs = {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Das House", item: SITE_URL },
      { "@type": "ListItem", position: 2, name: "Geschenkeladen", item: `${SITE_URL}/gift-shop` },
      { "@type": "ListItem", position: 3, name: item.name, item: url },
    ],
  };
  const prices = item.variants.map((v) => v.price_cents);
  const product = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: item.name,
    description: describe(item),
    image: item.image_url || undefined,
    url,
    brand: { "@type": "Brand", name: "Das House" },
    ...(isBuyable(item) && prices.length
      ? {
          offers: {
            "@type": "AggregateOffer",
            priceCurrency: SHOP_CURRENCY,
            lowPrice: (Math.min(...prices) / 100).toFixed(2),
            highPrice: (Math.max(...prices) / 100).toFixed(2),
            offerCount: prices.length,
            availability: "https://schema.org/InStock",
            url,
          },
        }
      : {}),
  };
  return [breadcrumbs, product];
}

export default async function ProductPage({ params }: Props) {
  const { slug } = await params;
  const { item, items } = await findItem(slug);
  if (!item) notFound();
  const canonical = productSlug(item);
  if (decodeURIComponent(slug) !== canonical) redirect(`/gift-shop/${canonical}`);

  const buyable = isBuyable(item);
  const others = items.filter((i) => i.id !== item.id);
  const related = [...others.filter((i) => isBuyable(i) === buyable), ...others.filter((i) => isBuyable(i) !== buyable)].slice(0, 4);

  return (
    <>
      {jsonLd(item).map((data, i) => (
        <script
          key={i}
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
        />
      ))}
      <ProductDetail key={item.id} item={item} related={related} />
    </>
  );
}
