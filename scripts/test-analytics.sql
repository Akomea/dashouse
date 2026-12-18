-- Disposable PostgreSQL only, after schema.sql and analytics.sql.
-- All synthetic records and retention changes are rolled back.
BEGIN;
SET LOCAL TIME ZONE 'UTC';
DO $$ BEGIN
 ASSERT analytics_reserve(0)=-1;
 ASSERT analytics_reserve(2)=1;
 ASSERT analytics_reserve(2)=0;
 ASSERT analytics_reserve(2)=-1;
 ASSERT (SELECT capped FROM analytics_usage WHERE day=(now() AT TIME ZONE 'Europe/Vienna')::date);
 ASSERT (SELECT writes FROM analytics_usage WHERE day=(now() AT TIME ZONE 'Europe/Vienna')::date)=2;
END $$;
INSERT INTO analytics_usage(day,writes) VALUES(current_date-1200,10);
UPDATE analytics_status SET installed='2025-01-01';
INSERT INTO analytics_visits(id,started,touched,source,lang,device,entry) VALUES
 ('test-a','2026-03-29 21:43Z','2026-03-29 21:48Z','ChatGPT','en','mobile','home'),
 ('test-b','2026-03-29 21:58Z','2026-03-29 21:59Z','Instagram','de','desktop','adopt');
INSERT INTO analytics_events(id,visit,occurred,name,route,lang,placement)
 SELECT gen_random_uuid(),'test-a','2026-03-29 21:44Z',n,'home','en','banner'
 FROM unnest(array['reservation_click','reservation_click','menu_view','menu_view']) n;
INSERT INTO analytics_events(id,visit,occurred,name,route,lang) VALUES
 (gen_random_uuid(),'test-b','2026-03-29 21:58Z','adoption_start','adopt','de');
INSERT INTO adoption_applications(id,full_name,email,phone,payload,created_at)
 VALUES (-11,'Test','example@example.invalid','0','{}','2026-03-29 21:59Z');
INSERT INTO gift_vouchers(id,code,amount_cents,status,created_at,checkout_started_at,paid_at,campaign_placement,campaign_variant)
 VALUES (-12,'TEST_12',5000,'redeemed','2026-03-29 21:46Z','2026-03-29 21:46Z','2026-03-29 22:31Z','home_section','evergreen');
INSERT INTO shop_orders(id,country,items,subtotal_cents,shipping_cents,total_cents,shipping_rate_id,status,checkout_started_at,paid_at)
 VALUES (-13,'AT','[]',1100,400,1500,'test','failed','2026-03-29 21:45Z','2026-03-29 21:46Z'),
 (-14,'AT','[]',500,200,700,'test','pending','2026-03-29 21:46Z',NULL);
INSERT INTO analytics_outcomes(kind,record_id,visit,occurred) VALUES
 ('voucher',-12,'test-a','2026-03-29 21:46Z'),('adoption',-11,'test-b','2026-03-29 21:59Z');
INSERT INTO analytics_outcomes(kind,record_id,visit) VALUES('voucher',-12,'test-b') ON CONFLICT DO NOTHING;
CREATE TEMP TABLE result AS SELECT * FROM analytics_facts('2026-03-29','2026-03-31');
DO $$ BEGIN
 ASSERT (SELECT total FROM result WHERE metric='booking_visits')=1;
 ASSERT (SELECT total FROM result WHERE metric='reservation_click')=2;
 ASSERT (SELECT total FROM result WHERE metric='menu_view')=1;
 ASSERT (SELECT total FROM result WHERE metric='completed_visits')=1;
 ASSERT (SELECT total FROM result WHERE metric='applications' AND source='Instagram')=1;
 ASSERT (SELECT total FROM result WHERE metric='voucher_converted' AND day='2026-03-29')=1;
 ASSERT (SELECT total FROM result WHERE metric='voucher_cents' AND source='ChatGPT' AND day='2026-03-30')=5000;
 ASSERT (SELECT total FROM result WHERE metric='shop_pending')=1;
 ASSERT (SELECT total FROM result WHERE metric='shop_cents' AND source='unattributed')=1500;
END $$;
INSERT INTO analytics_daily VALUES(current_date-1200,'test','de','mobile','old',1);
INSERT INTO analytics_visits(id,started,source,lang,device,entry) VALUES
 ('old',now()-interval '91 days','Other','de','mobile','home'),
 ('current',now()-interval '1 day','Other','de','mobile','home');
SELECT analytics_refresh();
SELECT analytics_refresh();
DO $$ BEGIN
 ASSERT NOT EXISTS(SELECT FROM analytics_usage WHERE day=current_date-1200);
 ASSERT NOT EXISTS(SELECT FROM analytics_visits WHERE id='old');
 ASSERT NOT EXISTS(SELECT FROM analytics_daily WHERE metric='old');
 ASSERT EXISTS(SELECT FROM analytics_visits WHERE id='current');
 ASSERT (SELECT sum(total) FROM analytics_daily WHERE metric='visits' AND source='Other')=1;
 ASSERT EXISTS(SELECT FROM gift_vouchers WHERE id=-12 AND amount_cents=5000);
 ASSERT EXISTS(SELECT FROM adoption_applications WHERE id=-11);
END $$;
ROLLBACK;
