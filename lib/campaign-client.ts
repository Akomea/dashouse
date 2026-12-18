import { track } from "@vercel/analytics";
import { parseCampaign, type CampaignSource } from "./vouchers";

const sourceKey = "dh:voucher-source";
const hiddenKey = "dh:gift-hidden";
let hidden = false;

export function hideGift() {
  hidden = true;
  try {
    sessionStorage.setItem(hiddenKey, "yes");
  } catch {
    /* In-memory fallback for this visit. */
  }
}
export function giftHidden() {
  try {
    return hidden || sessionStorage.getItem(hiddenKey) === "yes";
  } catch {
    return hidden;
  }
}

export function currentSource() {
  const fallback = parseCampaign(new URLSearchParams(location.search).get("campaign"));
  try {
    return parseCampaign(sessionStorage.getItem(sourceKey)) ?? fallback;
  } catch {
    return fallback;
  }
}

export function rememberClick(source: CampaignSource) {
  try {
    sessionStorage.setItem(sourceKey, source);
    return true;
  } catch {
    return false;
  }
}

export function campaignEvent(
  source: CampaignSource,
  event: "view" | "click" | "dismiss" | "open" | "checkout" | "paid",
) {
  if (event !== "checkout" && event !== "paid") {
    void fetch("/api/vouchers/campaign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source, event }),
      keepalive: true,
      referrerPolicy: "no-referrer",
    }).catch(() => {});
  }
  if (process.env.NEXT_PUBLIC_VOUCHER_EVENTS === "true") {
    try {
      track("voucher_" + event, { source });
    } catch {
      /* Optional analytics cannot block checkout. */
    }
  }
}
