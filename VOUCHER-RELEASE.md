# Das House voucher release

## Prepare staging

1. Use an isolated database, Stripe test credentials, the existing signed Stripe webhook and controlled mailboxes. Set `NEXT_PUBLIC_SITE_URL` to the staging origin. Keep production orders separate.
2. Apply the additive voucher changes at the end of `neon/schema.sql` after the existing `gift_vouchers` table. The store also initializes these tables on first use. Existing rows default to self delivery and legacy artwork. The migration queues no emails.
3. Configure Resend with a verified sender or the existing SMTP settings. Web3Forms cannot deliver these gifts. Use Resend when possible for provider-side duplicate protection. SMTP can send duplicates if a worker stops after acceptance but before recording it.
4. Configure a private `CRON_SECRET` and confirm the deployment supports the daily schedule (07:00 UTC hour) in `vercel.json`. The worker accepts authenticated GET requests to `/api/vouchers/deliver`. A scheduler must run even when new direct orders are paused. The worker handles up to ten queued messages per invocation. Check for backlogs because additional messages may wait another day.
5. Set `VOUCHER_DELIVERY_ENABLED=true` in staging to test immediate delivery to a recipient. Checkout requires this flag and Resend or SMTP for direct gifts. Verify direct checkout still works without `CRON_SECRET` and the retry endpoint returns 401 until the secret is configured.

## Acceptance checks

- Run `npm test` and `npm run build`. Try both languages with keyboard navigation, zoom and a phone. Verify the café photos, menu suggestions and terms with the café before launch.
- Buy a test voucher in each mode. Check Stripe totals, unpaid cancellation, address review, buyer confirmation, QR attachments and print links. Open an old voucher. Scan a printed code at the test till and verify a second redemption fails.
- For direct gifts, check the buyer page, session response and emails contain no redeemable code or recipient link. Only the recipient receives the private print URL. Check a future gift cannot be redeemed or resent early.
- Confirm both languages hide the date option and checkout rejects scheduled requests before payment. Verify the daily worker processes a due retry for a controlled test recipient. Confirm webhook retries and a simultaneous return to the success page do not duplicate emails.
- Temporarily simulate mail failure in staging. Temporary errors become eligible after 5, 15, 60 and 180 minutes. The next daily run processes eligible retries. A permanent rejection or exhausted retries leaves a failed job. Verify admin resend preserves the code, address and artwork. Accepted means the mail provider accepted the request. It does not confirm inbox delivery.
- In Admin → Gift Vouchers, change the seasonal override and restore automatic mode. Previous purchases must retain their original design. Keep existing artwork IDs and renderers when adding new editions.

## Release and recovery

Before switching schedules, check for active and pending scheduled gifts and arrange delivery at the promised time for any outstanding orders. Keep `scheduledGiftsEnabled` off until a frequent scheduler is available.

Apply the same additive database changes first. Deploy the compatible routes, UI and worker. Confirm job execution and mail configuration before enabling the flag in production. Monitor failed emails in Gift Vouchers and overdue active orders in `voucher_mail`. Review delivery capacity before holiday peaks.

To pause new direct purchases, turn off the flag and redeploy. Keep the worker, payment handlers, delivery credentials, private print route and database fields in place for existing orders. Do not roll back to a session endpoint that returns codes to all buyers.

## Voucher promotion

- Apply the campaign columns and daily counters in `neon/schema.sql` before rollout. Verify Admin → Gift Vouchers with a controlled checkout. The report uses Vienna dates and counts gross paid value before refunds. Historical orders without payment timestamps are excluded.
- With Christmas mode off, verify the year-round homepage offer and absence of the floating cat. With it on, check the homepage and adoption page in both languages. Focus the adoption form, trigger validation and complete a test application. The cat should stay hidden during editing and return after success. Dismiss it and reload in the same tab to check suppression.
- Click the gift box link, go back and follow the homepage section link. Confirm the latter receives the sale. Attribution lasts for the browser tab session. With storage blocked, a campaign query parameter carries the source into checkout. Interactions are event counts and can include repeated clicks.
- Set `NEXT_PUBLIC_GIFT_BOX=off` and rebuild to disable the floating cat independently. The homepage offer remains available.
- The admin report runs independently of Vercel. To mirror campaign events, verify custom events are available for this deployment, set `NEXT_PUBLIC_VOUCHER_EVENTS=true` and rebuild. Check that only the source label accompanies each event. Use the database report for sales reconciliation.

## Enable Apple Wallet

1. In [Apple Developer](https://developer.apple.com/help/account/capabilities/create-wallet-identifiers-and-certificates), register a Pass Type ID for Das House vouchers. Generate an RSA certificate signing request in Keychain Access. Issue a Pass Type ID certificate for that request, download it, and install it in the same keychain.
2. Export the certificate with its private key as a password-protected pass.p12. Download the matching [Apple WWDR intermediate](https://developer.apple.com/certificationauthority/) (currently G4). Keep all key files outside the repository.
3. Add the three values below as server-only Vercel environment variables. These macOS commands copy one value at a time. Paste each into Vercel before running the next command. Adjust filenames as needed.

```sh
# WALLET_CERT_BASE64 — Apple-issued pass certificate
openssl base64 -A -in pass.cer | pbcopy
# WALLET_WWDR_BASE64 — intermediate certificate
openssl base64 -A -in AppleWWDRCAG4.cer | pbcopy
# WALLET_KEY_BASE64 — private key, keep secret
openssl pkcs12 -in pass.p12 -nocerts -nodes | openssl pkey | openssl base64 -A | pbcopy
```

4. Clear the clipboard after pasting the key. Redeploy. The server reads the team and pass identifiers from the certificate. Missing or invalid credentials hide the links. Renew before certificate expiry and keep the same pass identifier.
5. Test on an iPhone with a staging purchase. Open the email and success page in Safari, add the pass and confirm both links reference the same card. Check the amount, name, QR and printed code. Test a direct gift and confirm only the recipient can save it. Redeem once and verify a second attempt fails. New downloads are blocked after redemption or cancellation. Saved passes are static, so staff must still check each code in the admin system.
