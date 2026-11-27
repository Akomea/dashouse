"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { GotoTop } from "@/components/goto-top";
import { LanguageProvider } from "@/lib/i18n/language-context";

export function SiteLayoutWrapper({
  children,
  phone
}: {
  children: React.ReactNode;
  phone?: string | null;
}) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <LanguageProvider>
      <SiteHeader phone={phone} />
      {children}
      <SiteFooter />
      <GotoTop />
    </LanguageProvider>
  );
}
