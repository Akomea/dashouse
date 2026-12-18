import type { Metadata } from "next";
import { headers } from "next/headers";
import { languages, localized } from "./i18n/routes";

export const origin = "https://dashouse.at";
export async function requestLocale() {
  return (await headers()).get("x-dh-language") === "en" ? "en" : "de";
}

export async function pageMetadata(path: string, german: [string, string], english: [string, string]): Promise<Metadata> {
  const lang = await requestLocale();
  const [title, description] = lang === "en" ? english : german;
  const url = localized(path, lang);
  return {
    title, description,
    alternates: { canonical: url, languages: languages(path) },
    openGraph: {
      title, description, url, siteName: "Das House", type: "website",
      locale: lang === "en" ? "en_GB" : "de_AT",
      alternateLocale: [lang === "en" ? "de_AT" : "en_GB"],
    },
    twitter: { card: "summary_large_image", title, description },
  };
}
