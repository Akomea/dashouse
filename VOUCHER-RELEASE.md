# Das House voucher release

## Prepare staging

1. Use an isolated database, Stripe test credentials, the existing signed Stripe webhook and controlled mailboxes. Set `NEXT_PUBLIC_SITE_URL` to the staging origin. Keep production orders separate.
2. Apply the additive voucher changes at the end of `neon/schema.sql` after the existing `gift_vouchers` table. The store also initializes these tables on first use. Existing rows default to self delivery and legacy artwork. The migration queues no emails.
3. Configure Resend with a verified sender or the existing SMTP settings. Web3Forms cannot deliver these gifts. Use Resend when possible for provider-side duplicate protection. SMTP can send duplicates if a worker stops after acceptance but before recording it.
4. Configure a private `CRON_SECRET` and confirm the deployment supports the minute schedule in `vercel.json`. The worker accepts authenticated GET requests to `/api/vouchers/deliver`. A scheduler must run even when new direct orders are paused. The worker handles up to ten queued messages per invocation. Larger batches or provider delays can push sends past 08:00.
5. Set `VOUCHER_DELIVERY_ENABLED=true` in staging to test direct and scheduled delivery. Without the flag, mail configuration and scheduler secret, checkout offers only self delivery.

## Acceptance checks

- Run `npm test` and `npm run build`. Try both languages with keyboard navigation, zoom and a phone. Verify the café photos, menu suggestions and terms with the café before launch.
- Buy a test voucher in each mode. Check Stripe totals, unpaid cancellation, address and date review, buyer confirmation, QR attachments and print links. Open an old voucher. Scan a printed code at the test till and verify a second redemption fails.
- For direct gifts, check the buyer page, session response and emails contain no redeemable code or recipient link. Only the recipient receives the private print URL. Check a future gift cannot be redeemed or resent early.
- Confirm the deployed scheduler runs and sends at 08:00 Vienna local time using a controlled test recipient. Check payment verification after the scheduled time and cancellation before dispatch. Confirm webhook retries and a simultaneous return to the success page do not duplicate emails.
- Temporarily simulate mail failure in staging. Temporary errors retry after 5, 15, 60 and 180 minutes. A permanent rejection or exhausted retries leaves a failed job. Verify admin resend preserves the code, address and artwork. Accepted means the mail provider accepted the request. It does not confirm inbox delivery.
- In Admin → Gift Vouchers, change the seasonal override and restore automatic mode. Previous purchases must retain their original design. Keep existing artwork IDs and renderers when adding new editions.

## Release and recovery

Apply the same additive database changes first. Deploy the compatible routes, UI and worker. Confirm job execution and mail configuration before enabling the flag in production. Monitor failed emails in Gift Vouchers and overdue active orders in `voucher_mail`. Review delivery capacity before holiday peaks.

To pause new direct purchases, turn off the flag and redeploy. Keep the worker, payment handlers, delivery credentials, private print route and database fields in place for existing orders. Do not roll back to a session endpoint that returns codes to all buyers.

## Voucher promotion

- Apply the campaign columns and daily counters in `neon/schema.sql` before rollout. Verify Admin → Gift Vouchers with a controlled checkout. The report uses Vienna dates and counts gross paid value before refunds. Historical orders without payment timestamps are excluded.
- With Christmas mode off, verify the year-round homepage offer and absence of the floating cat. With it on, check the homepage and adoption page in both languages. Focus the adoption form, trigger validation and complete a test application. The cat should stay hidden during editing and return after success. Dismiss it and reload in the same tab to check suppression.
- Click the gift box link, go back and follow the homepage section link. Confirm the latter receives the sale. Attribution lasts for the browser tab session. With storage blocked, a campaign query parameter carries the source into checkout. Interactions are event counts and can include repeated clicks.
- Set `NEXT_PUBLIC_GIFT_BOX=off` and rebuild to disable the floating cat independently. The homepage offer remains available.
- The admin report runs independently of Vercel. To mirror campaign events, verify custom events are available for this deployment, set `NEXT_PUBLIC_VOUCHER_EVENTS=true` and rebuild. Check that only the source label accompanies each event. Use the database report for sales reconciliation.
