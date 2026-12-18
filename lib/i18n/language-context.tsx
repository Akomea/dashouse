"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { getDictionary, type Dictionary } from "./dictionaries";
import { type Locale, writeLocaleCookie } from "./locales";
import { germanPath } from "./routes";

type LanguageContextValue = {
  locale: Locale;
  t: Dictionary;
  drafts: Map<string, unknown>;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const page = germanPath(path);
  const locale: Locale = path === page ? "de" : "en";
  // Only keep draft data in memory while switching between translations of the same page.
  const drafts = useMemo(() => new Map<string, unknown>(), [page]);
  useEffect(() => {
    document.documentElement.lang = locale;
    writeLocaleCookie(locale);
  }, [locale]);
  const value = useMemo(() => ({ locale, t: getDictionary(locale), drafts }), [locale, drafts]);
  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLanguage must be used within LanguageProvider");
  return ctx;
}

export function useTranslatedDraft<T>(key: string, initial: T) {
  const { drafts } = useLanguage();
  const [value, setValue] = useState<T>(() => drafts.has(key) ? drafts.get(key) as T : initial);
  useEffect(() => { drafts.set(key, value); }, [drafts, key, value]);
  return [value, setValue] as const;
}

export function useT(): Dictionary {
  return useLanguage().t;
}
