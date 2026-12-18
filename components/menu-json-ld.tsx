import type { MenuCategory, MenuItem } from "@/lib/home-data";

const SITE_URL = "https://dashouse.at";

export function MenuJsonLd({ categories, items, locale }: { locale: "de" | "en"; categories: MenuCategory[]; items: MenuItem[] }) {
  const sections = [...categories]
    .sort((a, b) => (a.sort_order ?? 0) - (b.sort_order ?? 0))
    .map((category) => ({
      "@type": "MenuSection",
      name: category.name,
      ...(category.description ? { description: category.description } : {}),
      hasMenuItem: items
        .filter((item) => item.category_id === category.id)
        .map((item) => ({
          "@type": "MenuItem",
          name: item.name,
          ...(item.description ? { description: item.description } : {}),
          offers: { "@type": "Offer", price: Number(item.price).toFixed(2), priceCurrency: "EUR" },
          ...(item.is_vegan
            ? { suitableForDiet: "https://schema.org/VeganDiet" }
            : item.is_vegetarian
              ? { suitableForDiet: "https://schema.org/VegetarianDiet" }
              : item.is_gluten_free
                ? { suitableForDiet: "https://schema.org/GlutenFreeDiet" }
                : {}),
        })),
    }))
    .filter((section) => section.hasMenuItem.length > 0);

  if (!sections.length) return null;

  const url = SITE_URL + (locale === "en" ? "/en#menu" : "/#menu");
  const data = {
    "@context": "https://schema.org",
    "@type": "Menu",
    "@id": url,
    name: locale === "en" ? "Das House menu" : "Das House Menü",
    url,
    inLanguage: locale,
    hasMenuSection: sections,
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}
