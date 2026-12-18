import { measured, observeResponse } from "./analytics/client";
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
  if (!measured()) return;
  const fallback = parseCampaign(new URLSearchParams(location.search).get("campaign"));
  try {
    const saved = sessionStorage.getItem(sourceKey)?.split("|");
    return saved && Number(saved[0])>Date.now()-1800000 ? parseCampaign(saved[1]) : fallback;
  } catch {
    return fallback;
  }
}

export function rememberClick(source: CampaignSource) {
  if (!measured()) return true;
  try {
    sessionStorage.setItem(sourceKey, Date.now()+"|"+source);
    return true;
  } catch {
    return false;
  }
}

export function campaignEvent(
  source: CampaignSource,
  event: "view" | "click" | "dismiss" | "open" | "checkout" | "paid",
) {
  if (!measured()) return;
  if (event !== "checkout" && event !== "paid") {
    void fetch("/api/vouchers/campaign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source, event }),
      keepalive: true,
      referrerPolicy: "no-referrer",
    }).then(observeResponse).catch(() => {});
  }
}
