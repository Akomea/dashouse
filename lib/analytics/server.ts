import { createHash, randomBytes } from "node:crypto";
import { after } from "next/server";
import { dailyLimit, observeBudget, paused } from "./budget";
import { cookies } from "next/headers";
import { dbQuery } from "@/lib/db";

export const enabled = () => process.env.DH_ANALYTICS === "true" && process.env.VERCEL_ENV !== "preview";
export const hash = (key: string) => createHash("sha256").update(key).digest("hex");
export const token = () => randomBytes(32).toString("hex");

export async function session() {
  const jar = await cookies();
  const value = jar.get("dh_visit")?.value;
  const allowed = enabled() && jar.get("dh_measure")?.value === "yes" && !jar.has("admin_session");
  return { allowed, value: allowed && value && /^[0-9a-f]{64}$/.test(value) ? value : undefined };
}

// Capture consent in the request, but never wait on analytics I/O for a checkout.
export async function linkOutcome(
  kind: "voucher" | "shop" | "adoption" | "signup" | "reactivation",
  id: number,
  voucherId?: number,
  campaign?: string,
) {
  try {
    if (!enabled() || paused()) return;
    const value = voucherId ? undefined : (await session()).value;
    if (!value && !voucherId) return;
    const visit = value ? hash(value) : "";
    const [placement, variant] = campaign?.split(":") ?? [null, null];
    after(async () => {
      try {
        if (paused()) return;
        const [row] = await dbQuery<{ remaining: number }[]>`
          WITH budget AS (SELECT analytics_reserve(${dailyLimit}) remaining),
          linked AS (
            INSERT INTO analytics_outcomes(kind,record_id,visit)
            SELECT ${kind},${id},candidate.visit FROM budget CROSS JOIN (
              SELECT id AS visit FROM analytics_visits
              WHERE id=${visit} AND touched>now()-interval '30 minutes'
              UNION ALL
              SELECT visit FROM analytics_outcomes WHERE kind='voucher' AND record_id=${voucherId ?? null}
            ) candidate WHERE remaining>=0
            ON CONFLICT DO NOTHING RETURNING record_id
          ), placement_update AS (
            UPDATE gift_vouchers SET campaign_placement=${placement}, campaign_variant=${variant}
            WHERE ${kind}='voucher' AND ${!!placement} AND id IN (SELECT record_id FROM linked)
          ) SELECT remaining FROM budget`;
        observeBudget(row.remaining);
      } catch {
        console.warn("Analytics attribution unavailable");
      }
    });
  } catch {
    console.warn("Analytics attribution unavailable");
  }
}

const buckets = new Map<string, number>();
let minute = 0;
export function acceptWrite(req: Request) {
  const origin = req.headers.get("origin");
  if (
    !origin ||
    (origin !== new URL(req.url).origin && origin !== process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "")) ||
    !req.headers.get("content-type")?.startsWith("application/json") ||
    req.headers.get("sec-fetch-site") === "cross-site" ||
    Number(req.headers.get("content-length")) > 4096 ||
    /bot|crawler|spider|headless|preview/i.test(req.headers.get("user-agent") || "")
  )
    return false;
  const now = Math.floor(Date.now() / 60000);
  if (minute !== now) {
    buckets.clear();
    minute = now;
  }
  // Ephemeral rate limiter only. No network address enters analytics storage.
  const key = hash(
    now + ":" + (req.headers.get("x-real-ip") || req.headers.get("x-forwarded-for") || "local"),
  );
  const count = (buckets.get(key) || 0) + 1;
  if (buckets.size > 10000 || count > 120) return false;
  buckets.set(key, count);
  return true;
}
