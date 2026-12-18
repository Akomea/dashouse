# Das House analytics release

The German site, English routes and [llms.txt](https://dashouse.at/llms.txt) were already public when analytics was tested. Preserve those routes in this build. The old dashboard screenshot shows 5,033 visitors, 9,978 page views, 87% mobile and no custom events. The leading flat period has unknown coverage. Keep the screenshot for context only. Opted-in visits have a different denominator and there is no historical reservation or purchase conversion baseline.

## Preflight

- Run `npm test` and `npm run build`. For SQL tests use an empty disposable PostgreSQL database only.
  ```sh
  psql "$TEST_DATABASE_URL" -v ON_ERROR_STOP=1 -f neon/schema.sql -f neon/analytics.sql -f scripts/test-analytics.sql
  ```
- Use a local production build with an isolated database and DH_ANALYTICS=true for end-to-end testing. Hosted previews intentionally disable collection. Check the bilingual notice, decline, withdrawal, blocked cookies, language switching and admin exclusion. Review both privacy pages and storage settings before launch.
- In Stripe test mode with fulfilment and emails isolated, exercise successful, failed, expired, delayed and duplicate payments. Verify one sale per paid checkout, including shipping for merchandise. Reconcile both order counts and gross cents. Check that declining consent leaves purchases unattributed and all public actions usable.

## Deployment order

1. Verify the production target and backup. Apply the additive migration to the existing schema immediately before deployment. The first migration records the reporting start time. Do not load fixtures.
   ```sh
   psql "$DATABASE_URL" -v ON_ERROR_STOP=1 -f neon/analytics.sql
   ```
2. Set DH_ANALYTICS=true for production, check NEXT_PUBLIC_SITE_URL and the existing CRON_SECRET, then deploy the application with vercel.json. Record the deployment time in Europe/Vienna. Leave voucher delivery enabled.
3. Run `node scripts/check-seo.mjs https://dashouse.at`. Verify /admin/analytics requires login, then check Today for launch-day activity. The default period excludes today. Verify the first real transactions against order records. Avoid test purchases in production.
4. Confirm the maintenance request succeeds daily at 05:15 UTC. Configure an operator alert for non-2xx responses on /api/analytics/maintenance. The report warns after 36 hours without a successful refresh. Review logs if stale and retry the authenticated job after correcting the cause. The database equivalent is `SELECT analytics_refresh()`. A reconciliation failure rolls back the refresh and expiry together. Check for missed days before relying on archived results.
5. To pause collection, set DH_ANALYTICS=false and redeploy. This preserves operational orders and maintenance. Roll back the application if checkout or applications fail. Keep the additive schema and record the coverage gap.

## Reading results

- Start comparisons on the first full verified Vienna day. Compare four complete weeks with the next four, noting outages, holidays and changes in consent. Do not attribute differences to SEO alone.
- Visits expire after 30 minutes of inactivity. Source, language and device describe entry. Direct or unknown means a tracked visit without a recognised referral. Unattributed orders have no linked visit. Filters can exclude those orders.
- Compare ChatGPT, Perplexity, Gemini and Copilot referrals with the separate [recommendation benchmark](https://chatgpt.com/space/page_f0d1932e47b08191a312f2a01f690e80). Referrals alone cannot measure recommendation frequency. Google remains separate.
- Reservation clicks indicate interest only. Checkout conversion follows the start date, while gross sales follow the payment date before refunds, expenses or fees. The daily check compares the report with recorded payments. It cannot detect a payment missing from the order system entirely.
- Daily maintenance expires detailed analytics after 90 days and summaries after three calendar years. Operational orders and saved applications remain separate. Missing attribution cannot be reconstructed after expiry.

## Performance controls

- DH_ANALYTICS_DAILY_LIMIT defaults to 2000 optional write batches across the whole site per Vienna calendar day. This is an initial traffic budget, independent of provider plans. A zero or invalid value disables these writes. The setting requires a redeploy. Apply the latest analytics migration first, including analytics_usage and analytics_reserve.
- Each accepted event batch, promotion interaction or deferred attribution statement consumes one slot, including duplicate attempts. The browser groups up to 12 events per page and language for up to 1.6 seconds on the homepage and 250 ms elsewhere. Clicks, form starts, submissions and hiding the page trigger early delivery. Leaving during an in-flight request can lose optional events.
- The admin report warns at 80% and flags days that reach the ceiling. PostgreSQL enforces the shared cap even across concurrent instances. Warm instances and open pages skip further optional writes once they learn of the pause. The next Vienna day gets a fresh budget. During a pause, orders and saved applications continue to count. Source and conversion coverage can drop. Daily maintenance and reporting remain available.
- This limit cannot guarantee a particular invoice or database uptime. New sessions and cold instances may still issue requests. Review total function invocations and CPU in Vercel and compute hours, storage and transfer in Neon after the first full day and week. Compare with the actual plan and enable provider alerts separately. Lower the limit or switch off collection if necessary.
- Reports require admin access on every request. A warm server may reuse up to 24 filtered responses for 60 seconds. Refresh bypasses this cache. Days before the last successful summary use stored totals. Subsequent days use live data. Late payments update earlier checkout cohorts at the next daily reconciliation within the detail window.
- Attribution runs after the response. If this work fails, the operational record remains valid and the source can be missing. Check logs for attribution warnings and reconcile gross sales independently.
