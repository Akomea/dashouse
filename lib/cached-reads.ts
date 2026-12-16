import { unstable_cache } from "next/cache";
import { dbQuery } from "@/lib/db";
import { ensureShopTables } from "@/lib/shop-store";
import type { ShopItem } from "@/lib/shop";

const REVALIDATE_SECONDS = 3600;

export const publicCacheTags = {
  businessInfo: "business-info",
  categories: "categories",
  menuItems: "menu-items",
  settings: "settings",
  photos: "photos",
  giftShop: "gift-shop",
} as const;

export const getCachedBusinessInfoRow = unstable_cache(
  async () => {
    const result = (await dbQuery`SELECT * FROM business_info WHERE id = 1`) as Record<string, unknown>[];
    return result[0] ?? null;
  },
  ["business-info"],
  { revalidate: REVALIDATE_SECONDS, tags: [publicCacheTags.businessInfo] }
);

export const getCachedCategories = unstable_cache(
  async (active: boolean) => {
    return (await dbQuery`SELECT *
                           FROM categories
                           WHERE is_active = ${active}
                           ORDER BY sort_order, name`) as Record<string, unknown>[];
  },
  ["categories"],
  { revalidate: REVALIDATE_SECONDS, tags: [publicCacheTags.categories] }
);

export const getCachedMenuItems = unstable_cache(
  async (active: boolean, categoryId: string) => {
    if (categoryId) {
      return (await dbQuery`SELECT m.*, c.name AS category_name
                  FROM menu_items m
                  LEFT JOIN categories c ON c.id = m.category_id
                  WHERE m.is_active = ${active} AND m.category_id = ${Number(categoryId)}
                  ORDER BY m.sort_order, m.name`) as Record<string, unknown>[];
    }
    return (await dbQuery`SELECT m.*, c.name AS category_name
                  FROM menu_items m
                  LEFT JOIN categories c ON c.id = m.category_id
                  WHERE m.is_active = ${active}
                  ORDER BY m.sort_order, m.name`) as Record<string, unknown>[];
  },
  ["menu-items"],
  { revalidate: REVALIDATE_SECONDS, tags: [publicCacheTags.menuItems] }
);

export const getCachedSettings = unstable_cache(
  async () => {
    return (await dbQuery`SELECT * FROM settings ORDER BY setting_key`) as Record<string, unknown>[];
  },
  ["settings"],
  { revalidate: REVALIDATE_SECONDS, tags: [publicCacheTags.settings] }
);

export const getCachedPhotos = unstable_cache(
  async (categoryId: string) => {
    if (categoryId) {
      return (await dbQuery`SELECT * FROM photos WHERE category_id = ${Number(categoryId)} ORDER BY sort_order, uploaded_at DESC`) as Record<
        string,
        unknown
      >[];
    }
    return (await dbQuery`SELECT * FROM photos ORDER BY sort_order, uploaded_at DESC`) as Record<string, unknown>[];
  },
  ["photos"],
  { revalidate: REVALIDATE_SECONDS, tags: [publicCacheTags.photos] }
);

export const getCachedGiftShopItems = unstable_cache(
  async (activeFilter: string) => {
    await ensureShopTables();
    const all = activeFilter === "all";
    const active = activeFilter === "true";
    return (await dbQuery`SELECT g.id, g.name, g.description, g.image_url, g.active, g.sort_order, g.created_at,
                         COALESCE(g.source, 'manual') AS source, g.price_from_cents,
                         COALESCE((
                           SELECT json_agg(json_build_object(
                             'id', v.id, 'name', v.name, 'size', v.size, 'color', v.color,
                             'price_cents', v.retail_price_cents, 'image_url', v.image_url
                           ) ORDER BY v.id)
                           FROM shop_variants v
                           WHERE v.item_id = g.id AND v.available
                         ), '[]'::json) AS variants
                  FROM gift_shop_items g
                  WHERE ${all} OR g.active = ${active}
                  ORDER BY g.sort_order, g.name`) as Record<string, unknown>[];
  },
  ["gift-shop"],
  { revalidate: REVALIDATE_SECONDS, tags: [publicCacheTags.giftShop] }
);

export async function getActiveShopItems(): Promise<ShopItem[]> {
  try {
    const rows = (await getCachedGiftShopItems("true")) as unknown as ShopItem[];
    return rows.map((row) => ({
      ...row,
      id: Number(row.id),
      sort_order: Number(row.sort_order ?? 0),
      price_from_cents: row.price_from_cents === null ? null : Number(row.price_from_cents),
      variants: (row.variants ?? []).map((v) => ({ ...v, id: Number(v.id), price_cents: Number(v.price_cents) })),
    }));
  } catch (error) {
    console.error("gift shop items:", error);
    return [];
  }
}
