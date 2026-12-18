"use client";

import { ChristmasContext } from "./christmas-context";
import { germanPath } from "@/lib/i18n/routes";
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
  analytics,
  phone,
  christmas = false,
  support = emptySupportLinks
}: {
  children: React.ReactNode;
  analytics: boolean;
  phone?: string | null;
  christmas?: boolean;
  support?: SupportLinks;
}) {
  const pathname = germanPath(usePathname());
  const isAdmin = pathname?.startsWith("/admin");

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <LanguageProvider>
      <CartProvider>
        <SiteHeader phone={phone} christmas={christmas} supportUrl={support.url} />
        <ChristmasContext.Provider value={christmas}>{children}</ChristmasContext.Provider>
        <SiteFooter analytics={analytics} supportUrl={support.url} />
        <GotoTop />
        {pathname!=="/gutschein/success"&&<FeedbackButton />}
        {christmas && !pathname?.startsWith("/gutschein") && <ChristmasSnow />}
        <CartDrawer />
      </CartProvider>
    </LanguageProvider>
  );
}
