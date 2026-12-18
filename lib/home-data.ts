import { getCachedCategories, getCachedMenuItems, getCachedSettings } from "@/lib/cached-reads";
import { getBusinessInfo } from "@/lib/get-business-info";
import type { BusinessInfo } from "@/lib/business-info";
import { safeHttpsUrl } from "@/lib/support-links";

export type MenuCategory = {
  id: number;
  name: string;
  description: string | null;
  image_url?: string | null;
  sort_order?: number;
};

export type MenuItem = {
  id: number;
  name: string;
  description: string | null;
  price: string | number;
  category_id: number;
  category_name?: string | null;
  is_vegetarian?: boolean;
  is_vegan?: boolean;
  is_gluten_free?: boolean;
};

export const defaultCategories: MenuCategory[] = [
  { id: 1, name: "Breakfast & Waffles", description: null, image_url: "/demos/burger/images/others/burger.png", sort_order: 0 },
  { id: 2, name: "Snacks & Meze", description: null, image_url: "/demos/burger/images/others/snacks.png", sort_order: 1 },
  { id: 3, name: "Beverages", description: null, image_url: "/demos/burger/images/others/beverage.png", sort_order: 2 },
  { id: 4, name: "Cocktails & Spirits", description: null, image_url: "/demos/burger/images/others/beverage-1.png", sort_order: 3 },
];

export const defaultMenuItems: MenuItem[] = [
  { id: 1, category_id: 1, name: "Classic Waffle", description: "Fluffy waffle with syrup", price: 8.5, category_name: "Breakfast & Waffles" },
  { id: 2, category_id: 2, name: "Chicken Wings", description: "Crispy wings with sauce", price: 12, category_name: "Snacks & Meze" },
  { id: 3, category_id: 3, name: "Fresh Coffee", description: "Aromatic coffee blend", price: 3.5, category_name: "Beverages" },
  { id: 4, category_id: 4, name: "House Cocktail", description: "Signature cocktail", price: 9, category_name: "Cocktails & Spirits" },
];

export type HomeData = {
  categories: MenuCategory[];
  menuItems: MenuItem[];
  business: BusinessInfo;
  voucherSeason:string;
  menuPdfUrl: string;
  supportUrl: string;
  supportMonthlyUrl: string;
};

async function orDefault<T>(load: () => Promise<T[]>, fallback: T[]) {
  try {
    const rows = await load();
    return rows.length ? rows : fallback;
  } catch (error) {
    console.error("home data:", error);
    return fallback;
  }
}

export async function getHomeData(): Promise<HomeData> {
  const [categories, menuItems, business, settings] = await Promise.all([
    orDefault(async () => (await getCachedCategories(true)) as unknown as MenuCategory[], defaultCategories),
    orDefault(async () => (await getCachedMenuItems(true, "")) as unknown as MenuItem[], defaultMenuItems),
    getBusinessInfo(),
    orDefault(async () => (await getCachedSettings()) as { setting_key: string; setting_value: string | null }[], []),
  ]);
  const setting = (key: string) => settings.find((s) => s.setting_key === key)?.setting_value ?? "";

  return {
    categories: categories.slice(0, 20).map((c) => ({
      id: Number(c.id),
      name: c.name,
      description: c.description ?? null,
      image_url: c.image_url ?? null,
      sort_order: Number(c.sort_order ?? 0),
    })),
    menuItems: menuItems.map((m) => ({
      id: Number(m.id),
      name: m.name,
      description: m.description ?? null,
      price: Number(m.price),
      category_id: Number(m.category_id),
      category_name: m.category_name ?? null,
      is_vegetarian: Boolean(m.is_vegetarian),
      is_vegan: Boolean(m.is_vegan),
      is_gluten_free: Boolean(m.is_gluten_free),
    })),
    business,
    voucherSeason:setting("voucher_season"),
    menuPdfUrl: setting("menu_pdf_url").trim(),
    supportUrl: safeHttpsUrl(setting("support_url")),
    supportMonthlyUrl: safeHttpsUrl(setting("support_monthly_url")),
  };
}
