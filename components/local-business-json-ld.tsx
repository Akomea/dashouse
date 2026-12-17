import {
  businessDays,
  defaultBusinessInfo,
  phoneDial,
  type BusinessInfo
} from "@/lib/business-info";

/** Suggested Google Business Profile description (paste into GBP manually):
 * Das House ist ein Katzenkaffee & Café in Wien 1060 (Gumpendorf). Veganes Frühstück,
 * Kaffee, Cocktails und Samtpfoten — Gumpendorfer Straße 51.
 */
const SITE_URL = "https://dashouse.at";

const schemaDays: Record<(typeof businessDays)[number], string> = {
  monday: "Monday",
  tuesday: "Tuesday",
  wednesday: "Wednesday",
  thursday: "Thursday",
  friday: "Friday",
  saturday: "Saturday",
  sunday: "Sunday"
};

export function LocalBusinessJsonLd({ info }: { info: BusinessInfo }) {
  const phone = info.phone.trim() || defaultBusinessInfo.phone;
  const address = info.address.replace(/\s*\n\s*/g, ", ").trim();
  const openingHoursSpecification = businessDays.flatMap((day) => {
    const opens = info[`${day}_open`];
    const closes = info[`${day}_close`];
    if (!opens || !closes) return [];
    return [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: schemaDays[day],
        opens,
        closes
      }
    ];
  });

  const data = {
    "@context": "https://schema.org",
    "@type": ["CafeOrCoffeeShop", "Restaurant"],
    name: info.business_name.trim() || defaultBusinessInfo.business_name,
    description:
      info.description.trim() ||
      "Dein gemütliches Revier im Sechsten. Katzenkaffee & Café in Wien 1060 – Kaffee genießen in samtiger Gesellschaft.",
    url: SITE_URL,
    telephone: phoneDial(phone),
    email: info.email.trim() || defaultBusinessInfo.email,
    image: `${SITE_URL}/demos/burger/images/logo-hakane3.png`,
    address: {
      "@type": "PostalAddress",
      streetAddress: address || "Gumpendorfer Straße 51",
      addressLocality: "Wien",
      postalCode: "1060",
      addressCountry: "AT"
    },
    geo: {
      "@type": "GeoCoordinates",
      latitude: 48.1965,
      longitude: 16.3505
    },
    servesCuisine: ["Café", "Vegan", "Breakfast", "Cocktails"],
    priceRange: "€€",
    hasMenu: `${SITE_URL}/#menu`,
    acceptsReservations: `${SITE_URL}/#reservations`,
    sameAs: ["https://www.instagram.com/dashousevienna", "https://www.tiktok.com/@dashousevienna"],
    openingHoursSpecification
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
