-- Apply after schema.sql, before the matching app release. Safe to rerun.
BEGIN;
ALTER TABLE gift_vouchers ADD COLUMN IF NOT EXISTS campaign_archived boolean NOT NULL DEFAULT false,
  ADD COLUMN IF NOT EXISTS campaign_placement text, ADD COLUMN IF NOT EXISTS campaign_variant text,
  ADD COLUMN IF NOT EXISTS checkout_started_at timestamptz, ADD COLUMN IF NOT EXISTS paid_at timestamptz;
CREATE TABLE IF NOT EXISTS voucher_campaign_events (
  day date NOT NULL, placement text NOT NULL, variant text NOT NULL, event text NOT NULL,
  hits bigint NOT NULL DEFAULT 0, PRIMARY KEY(day,placement,variant,event)
);
ALTER TABLE shop_orders ADD COLUMN IF NOT EXISTS checkout_started_at timestamptz,
  ADD COLUMN IF NOT EXISTS paid_at timestamptz;
CREATE TABLE IF NOT EXISTS analytics_visits (
  id text PRIMARY KEY, started timestamptz NOT NULL DEFAULT now(),
  touched timestamptz NOT NULL DEFAULT now(), source text NOT NULL,
  lang text NOT NULL, device text NOT NULL, entry text NOT NULL
);
CREATE TABLE IF NOT EXISTS analytics_events (
  id uuid PRIMARY KEY, visit text NOT NULL REFERENCES analytics_visits ON DELETE CASCADE,
  occurred timestamptz NOT NULL DEFAULT now(), name text NOT NULL,
  route text NOT NULL, lang text NOT NULL, placement text NOT NULL DEFAULT ''
);
CREATE TABLE IF NOT EXISTS analytics_outcomes (
  kind text NOT NULL, record_id bigint NOT NULL, visit text NOT NULL REFERENCES analytics_visits ON DELETE CASCADE,
  occurred timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(kind,record_id)
);
CREATE INDEX IF NOT EXISTS av_started ON analytics_visits(started);
CREATE INDEX IF NOT EXISTS ae_visit_time ON analytics_events(visit,occurred);
CREATE INDEX IF NOT EXISTS ao_visit_time ON analytics_outcomes(visit,occurred);
CREATE INDEX IF NOT EXISTS ae_time ON analytics_events(occurred);
CREATE INDEX IF NOT EXISTS ao_time ON analytics_outcomes(occurred);
CREATE INDEX IF NOT EXISTS shop_paid ON shop_orders(paid_at);
CREATE INDEX IF NOT EXISTS shop_checkout ON shop_orders(checkout_started_at);
CREATE INDEX IF NOT EXISTS voucher_paid ON gift_vouchers(paid_at);
CREATE INDEX IF NOT EXISTS voucher_checkout ON gift_vouchers(checkout_started_at);
CREATE TABLE IF NOT EXISTS analytics_daily (
  day date NOT NULL, source text NOT NULL, lang text NOT NULL, device text NOT NULL,
  metric text NOT NULL, total bigint NOT NULL,
  PRIMARY KEY(day,source,lang,device,metric)
);
CREATE TABLE IF NOT EXISTS analytics_status (
  singleton boolean PRIMARY KEY DEFAULT true CHECK(singleton),
  installed timestamptz NOT NULL DEFAULT now(), refreshed timestamptz
);
INSERT INTO analytics_status DEFAULT VALUES ON CONFLICT DO NOTHING;

-- One reservation per optional write statement, including batched events.
CREATE TABLE IF NOT EXISTS analytics_usage (
 day date PRIMARY KEY, writes integer NOT NULL
);
ALTER TABLE analytics_usage ADD COLUMN IF NOT EXISTS capped boolean NOT NULL DEFAULT false;
CREATE OR REPLACE FUNCTION analytics_reserve(max_writes integer) RETURNS integer LANGUAGE plpgsql AS $$
DECLARE remaining integer;
BEGIN
 IF max_writes IS NULL OR max_writes<=0 THEN RETURN -1; END IF;
 INSERT INTO analytics_usage(day,writes,capped) VALUES ((now() AT TIME ZONE 'Europe/Vienna')::date,1,max_writes=1)
 ON CONFLICT(day) DO UPDATE SET writes=analytics_usage.writes+1,
   capped=analytics_usage.capped OR analytics_usage.writes+1>=max_writes
 WHERE analytics_usage.writes<max_writes RETURNING max_writes-writes INTO remaining;
 RETURN coalesce(remaining,-1);
END $$;

-- All-time operational records never depend on the browser or an analytics write.
-- Only report activity from the new collection period. Dates are Vienna dates.
CREATE OR REPLACE FUNCTION analytics_facts(first_day date, until_day date)
RETURNS TABLE(day date, source text, lang text, device text, metric text, total bigint)
LANGUAGE sql STABLE AS $$
WITH bounds AS (
 SELECT greatest(first_day::timestamp AT TIME ZONE 'Europe/Vienna', installed) lo,
        until_day::timestamp AT TIME ZONE 'Europe/Vienna' hi FROM analytics_status
), period_events AS (
 SELECT e.* FROM analytics_events e,bounds WHERE occurred>=lo AND occurred<hi
), period_visits AS (
 SELECT v.* FROM analytics_visits v,bounds WHERE started>=lo AND started<hi
), sales AS (
 SELECT 'voucher' kind,id,checkout_started_at opened,paid_at paid,amount_cents cents,status FROM gift_vouchers,bounds
 WHERE checkout_started_at>=lo OR paid_at>=lo
 UNION ALL
 SELECT 'shop',id,checkout_started_at,paid_at,total_cents,status FROM shop_orders,bounds
 WHERE checkout_started_at>=lo OR paid_at>=lo
), facts AS (
 SELECT started t,id visit,'visits' k,1 n FROM period_visits
 UNION ALL
 SELECT occurred,visit,name,1 FROM period_events WHERE name<>'menu_view'
 UNION ALL
 SELECT started,id,'menu_view',1 FROM period_visits v WHERE EXISTS(
    SELECT 1 FROM analytics_events e WHERE e.visit=v.id AND name='menu_view')
 UNION ALL
 SELECT occurred,visit,'reservation_'||placement,1 FROM period_events WHERE name='reservation_click'
 UNION ALL
 SELECT occurred,visit,'social_'||placement,1 FROM period_events WHERE name='social_click'
 UNION ALL
 SELECT occurred,visit,'page_'||route,1 FROM period_events WHERE name='page_view'
 UNION ALL
 SELECT v.started,v.id,'booking_visits',1 FROM period_visits v
 WHERE EXISTS(SELECT 1 FROM analytics_events e WHERE e.visit=v.id AND e.name='reservation_click')
 UNION ALL
 SELECT v.started,v.id,'application_starts',1 FROM period_visits v
 WHERE EXISTS(SELECT 1 FROM analytics_events e WHERE e.visit=v.id AND e.name='adoption_start')
 UNION ALL
 SELECT v.started,v.id,'completed_visits',1 FROM period_visits v
 WHERE EXISTS(SELECT 1 FROM analytics_events e JOIN analytics_outcomes o ON e.visit=o.visit
    WHERE o.kind='adoption' AND e.name='adoption_start' AND e.visit=v.id AND e.occurred<=o.occurred)
 UNION ALL
 SELECT a.created_at,o.visit,'applications',1 FROM adoption_applications a
 LEFT JOIN analytics_outcomes o ON o.kind='adoption' AND o.record_id=a.id
 UNION ALL
 SELECT occurred,visit,kind,1 FROM analytics_outcomes WHERE kind IN ('signup','reactivation')
 UNION ALL
 SELECT f.t,o.visit,s.kind||f.suffix,f.n FROM sales s
 LEFT JOIN analytics_outcomes o ON o.kind=s.kind AND o.record_id=s.id
 CROSS JOIN LATERAL (VALUES (opened,'_starts',1),(opened,'_pending',(paid IS NULL AND status='pending')::int),(opened,'_converted',(paid IS NOT NULL)::int),
   (paid,'_paid',1),(paid,'_cents',cents)) f(t,suffix,n)
)
SELECT (t AT TIME ZONE 'Europe/Vienna')::date,coalesce(v.source,'unattributed'),
       coalesce(v.lang,'unknown'),coalesce(v.device,'unknown'),k,sum(n)::bigint
FROM facts f CROSS JOIN bounds LEFT JOIN analytics_visits v ON v.id=f.visit
WHERE t>=lo AND t<hi GROUP BY 1,2,3,4,5
$$;

-- Freeze completed days before their first detail expires. Never rebuild an
-- archived day from partially deleted detail. Keep operational orders intact.
CREATE OR REPLACE FUNCTION analytics_refresh() RETURNS void LANGUAGE plpgsql AS $$
DECLARE
 today date := (now() AT TIME ZONE 'Europe/Vienna')::date;
 cutoff timestamptz := now() - interval '2160 hours';
 first_live date := (cutoff AT TIME ZONE 'Europe/Vienna')::date + 1;
 mismatch boolean;
BEGIN
 PERFORM pg_advisory_xact_lock(47289301);
 DELETE FROM analytics_daily WHERE day>=first_live;
 -- Reconcile against the same snapshot, even if a webhook arrives mid-refresh.
 WITH written AS (
   INSERT INTO analytics_daily SELECT * FROM analytics_facts(first_live,today+1)
   RETURNING day,metric,total
 ), reported AS (
   SELECT day,metric,sum(total) amount FROM written
   WHERE metric IN ('shop_cents','voucher_cents','shop_paid','voucher_paid')
   GROUP BY day,metric
 ), payments AS (
   SELECT 'voucher' kind,paid_at,amount_cents cents FROM gift_vouchers WHERE paid_at IS NOT NULL
   UNION ALL
   SELECT 'shop',paid_at,total_cents FROM shop_orders WHERE paid_at IS NOT NULL
 ), expected AS (
   SELECT (paid_at AT TIME ZONE 'Europe/Vienna')::date AS day,kind||suffix metric,sum(n) amount
   FROM payments CROSS JOIN analytics_status
   CROSS JOIN LATERAL (VALUES ('_paid',1),('_cents',cents)) x(suffix,n)
   WHERE paid_at>=greatest(installed,first_live::timestamp AT TIME ZONE 'Europe/Vienna')
     AND paid_at<(today+1)::timestamp AT TIME ZONE 'Europe/Vienna'
   GROUP BY 1,2
 )
 SELECT EXISTS(SELECT FROM expected e FULL JOIN reported r USING(day,metric)
   WHERE e.amount IS DISTINCT FROM r.amount) INTO mismatch;
 IF mismatch THEN RAISE EXCEPTION 'Daily gross sales reconciliation failed'; END IF;
 DELETE FROM analytics_usage WHERE day < (today - interval '3 years')::date;
 DELETE FROM analytics_daily WHERE day < (today - interval '3 years')::date;
 DELETE FROM analytics_events WHERE occurred<cutoff;
 DELETE FROM analytics_outcomes WHERE occurred<cutoff;
 DELETE FROM analytics_visits WHERE started<cutoff;
 -- Preserve aggregate voucher placement counts before expiring attribution.
 WITH expired AS (
   SELECT id,coalesce(campaign_placement,'unattributed') campaign_placement,coalesce(campaign_variant,'none') campaign_variant,checkout_started_at,paid_at,amount_cents
   FROM gift_vouchers WHERE campaign_archived=false AND created_at<cutoff
 ), historical AS (
   SELECT (stamp AT TIME ZONE 'Europe/Vienna')::date AS day,campaign_placement,campaign_variant,event,sum(hits) n
   FROM expired CROSS JOIN LATERAL (VALUES (checkout_started_at,'checkout',1),(paid_at,'paid',1),(paid_at,'cents',amount_cents)) x(stamp,event,hits)
   WHERE stamp IS NOT NULL GROUP BY 1,2,3,4
 ), archived AS (
   INSERT INTO voucher_campaign_events(day,placement,variant,event,hits)
   SELECT * FROM historical ON CONFLICT(day,placement,variant,event) DO UPDATE SET hits=voucher_campaign_events.hits+excluded.hits
 )
 UPDATE gift_vouchers SET campaign_placement=NULL,campaign_variant=NULL,campaign_archived=true WHERE id IN (SELECT id FROM expired);
 DELETE FROM voucher_campaign_events WHERE day < (today - interval '3 years')::date;
 UPDATE analytics_status SET refreshed=now();
END $$;
COMMIT;
