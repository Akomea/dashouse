"use client";

import { usePathname } from "next/navigation";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { GotoTop } from "@/components/goto-top";
import { FeedbackButton } from "@/components/feedback-button";
import { ChristmasSnow } from "@/components/christmas-snow";
import { LanguageProvider } from "@/lib/i18n/language-context";
import { CartProvider } from "@/components/cart-context";
import { CartDrawer } from "@/components/cart-drawer";
import { emptySupportLinks, type SupportLinks } from "@/lib/support-links";

export function SiteLayoutWrapper({
  children,
  phone,
  christmas = false,
  support = emptySupportLinks
}: {
  children: React.ReactNode;
  phone?: string | null;
  christmas?: boolean;
  support?: SupportLinks;
}) {
  const pathname = usePathname();
  const isAdmin = pathname?.startsWith("/admin");

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <LanguageProvider>
      <CartProvider>
        <SiteHeader phone={phone} christmas={christmas} supportUrl={support.url} />
        {children}
        <SiteFooter supportUrl={support.url} />
        <GotoTop />
        <FeedbackButton />
        {christmas && <ChristmasSnow />}
        <CartDrawer />
      </CartProvider>
    </LanguageProvider>
  );
}
