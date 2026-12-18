"use client";

import Link from "next/link";
import { useLanguage } from "@/lib/i18n/language-context";
import { localized } from "@/lib/i18n/routes";

export default function LocalLink({ href, ...props }: React.ComponentProps<typeof Link>) {
  const { locale } = useLanguage();
  return <Link {...props} href={typeof href === "string" ? localized(href, locale) : href} />;
}
