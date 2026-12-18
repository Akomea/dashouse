"use client";
import { Analytics } from "@vercel/analytics/next";
export function SiteAnalytics() {
  return (
    <Analytics
      beforeSend={(event) => {
        const url = new URL(event.url, window.location.origin);
        // Never include payment references or gift links in analytics.
        if (/^\/(?:gutschein|en\/gift-vouchers)(?:\/|$)/.test(url.pathname)) return { ...event, url: url.origin + url.pathname };
        return event;
      }}
    />
  );
}
