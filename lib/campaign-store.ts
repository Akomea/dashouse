import { dbQuery } from "./db";
import { ensureVoucherTable } from "./voucher-store";
import type { CampaignSource } from "./vouchers";

export async function recordInteraction(source: CampaignSource, event: string) {
  await ensureVoucherTable();
  const [placement, variant] = source.split(":");
  await dbQuery`INSERT INTO voucher_campaign_events(day,placement,variant,event,hits)
 VALUES ((now() AT TIME ZONE 'Europe/Vienna')::date,${placement},${variant},${event},1)
 ON CONFLICT(day,placement,variant,event) DO UPDATE SET hits=voucher_campaign_events.hits+1`;
}

// Count orders independently of the admin search list. Paid orders remain sales after redemption.
export async function campaignReport(from: string, to: string) {
  await ensureVoucherTable();
  return dbQuery`
 WITH dates AS (
 SELECT ${from}::date AS first_day, ${to}::date AS last_day
 ), bounds AS (
 SELECT first_day::timestamp AT TIME ZONE 'Europe/Vienna' AS start_time,
 (last_day+1)::timestamp AT TIME ZONE 'Europe/Vienna' AS end_time FROM dates
 ), facts AS (
 SELECT placement,variant,event,hits,0 AS cents FROM voucher_campaign_events,dates
 WHERE day BETWEEN first_day AND last_day
 UNION ALL
 SELECT campaign_placement,campaign_variant,'checkout',1,0 FROM gift_vouchers,bounds
 WHERE checkout_started_at>=start_time AND checkout_started_at<end_time
 UNION ALL
 SELECT campaign_placement,campaign_variant,'paid',1,amount_cents FROM gift_vouchers,bounds
 WHERE paid_at>=start_time AND paid_at<end_time
 )
 SELECT coalesce(placement||':'||variant,'unattributed') AS source,
 sum(CASE WHEN event='view' THEN hits ELSE 0 END)::int AS views,
 sum(CASE WHEN event='open' THEN hits ELSE 0 END)::int AS opens,
 sum(CASE WHEN event='dismiss' THEN hits ELSE 0 END)::int AS dismissals,
 sum(CASE WHEN event='click' THEN hits ELSE 0 END)::int AS clicks,
 sum(CASE WHEN event='checkout' THEN hits ELSE 0 END)::int AS checkouts,
 sum(CASE WHEN event='paid' THEN hits ELSE 0 END)::int AS paid,
 sum(cents)::float8 AS cents FROM facts GROUP BY placement,variant`;
}
