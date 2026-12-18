import type { Locale } from "./locales";

export const routes = {
  "/": "/en",
  "/adopt": "/en/adopt",
  "/gutschein": "/en/gift-vouchers",
  "/gift-shop": "/en/gift-shop",
  "/impressum": "/en/legal-notice",
  "/datenschutz": "/en/privacy",
} as const;

export function germanPath(path: string) {
  for (const [de, en] of Object.entries(routes)) {
    if (path === en || (de !== "/" && path.startsWith(en + "/"))) return de + path.slice(en.length);
  }
  return path;
}

export function localized(path: string, lang: Locale) {
  const base = path.split(/[?#]/, 1)[0];
  const suffix = path.slice(base.length);
  const de = germanPath(base);
  if (lang === "en") {
    for (const [key, en] of Object.entries(routes)) {
      if (de === key || (key !== "/" && de.startsWith(key + "/"))) return en + de.slice(key.length) + suffix;
    }
  }
  return de + suffix;
}

export function languages(path: string) {
  return { "de-AT": localized(path, "de"), en: localized(path, "en"), "x-default": localized(path, "de") };
}
