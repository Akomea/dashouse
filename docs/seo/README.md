# Das House in AI search

## What the first round showed

On 18 December 2026, ChatGPT recommended Das House in seven of 14 fresh guest chats. It mentioned the café once more. Five answers visibly linked to dashouse.at. The clearest opportunity is the English voucher journey. The answer advised asking about vouchers even though guests can buy them online.

| Visitor question | English | German | What the answer highlighted |
| --- | --- | --- | --- |
| Vienna cat cafés | Recommended | Recommended | Rescue cats and Café Neko. The German answer mixed up competitor names. |
| Coffee near Gumpendorfer Straße | Omitted | Omitted | Nord Brewbar, phil and Café Sperl |
| Breakfast in Mariahilf | Omitted | Omitted | Drechsler and Café Sperl in English, phil’s breakfast page in German |
| Vienna activities for cat lovers | Recommended | Recommended | A stop for coffee or lunch |
| Online reservations | Recommended | Recommended | Online booking, with a direct Reservly link in German |
| Gift vouchers | Mentioned | Recommended | Café Neko in English. The German answer linked to the Das House homepage. |
| Applying to adopt a cat | Omitted | Omitted | TierQuarTier and other shelters |

The [42-row record](baseline.json) contains the exact questions, verdicts, observed links and gaps. The Vienna location was in the questions. Physical location and personalisation were not controlled. These were guest ChatGPT answers with automatic retrieval. No explicit search setting was verified for each answer. Links reflect visible outbound links, not an exhaustive list of sources used internally.

Google AI Mode displayed a network traffic check and Perplexity requested sign-up on the first question. The remaining 13 questions on each were not submitted. Exclude all 28 from the result. A single sample per question cannot estimate future recommendation frequency.

## Website evidence and changes

The published [robots file](https://dashouse.at/robots.txt) allowed public pages. The homepage, adoption, shop, vouchers and [sitemap](https://dashouse.at/sitemap.xml) returned HTTP 200. The live adoption and shop pages pointed to the homepage as their canonical URL. Public access does not prove indexing or platform crawler access.

The local build gives public pages their own canonical links, reciprocal language links and sitemap entries. English pages load without a preference cookie. The menu uses the same prices and ingredients as the visible page. The [translation map](../../lib/i18n/menu.ts) uses exact text matches. Review new or edited menu entries before publication because unmatched text falls back to its source language. Product copy managed in the shop retains its original language.

The new content highlights breakfast, Turkish coffee, the district, online gift vouchers and adoption applications. It avoids promising that any particular cat is available. The address and pin now match Maps. Neither checkout payments nor applications were submitted during testing.

## Public listings and corrections

No edits or outreach have been sent. The café team owns approvals. Publishers control when external corrections appear.

| Priority and source | Evidence on 18 December | Action and status |
| --- | --- | --- |
| High · [HappyCow](https://www.happycow.net/reviews/das-house-cafe-bar-vienna-451739) | Tue–Thu closing listed as 23:30 and Sun as 19:00. The website and Maps both say 20:00 on those days. | Draft below. Verify toast options with the kitchen before changing individual dish claims. |
| High · [ÖffnungszeitenBuch](https://www.oeffnungszeitenbuch.at/de/1052/wien/restaurants-fast-food/das-house-e5fQi8A6rZF6WXFU) | Search listings showed 1052. The [legal notice](https://dashouse.at/impressum) and Maps show 1060. Direct listing access was inconsistent. | Recheck before sending the draft. |
| High · [Google Maps](https://www.google.com/maps/search/Das+House+Gumpendorfer+Stra%C3%9Fe+51+Vienna) | Public name DAS HOUSE Café & Bar. Address, phone, website and weekly hours matched. Pin 48.1978975, 16.3556447 differed from the site markup. | Pin fixed locally. Check the owner profile for booking and menu links. No owner access verified. |
| Medium · [Cat Cafe Map](https://catcafemap.com/cat-cafe/das-house-wien) | Correct address, hours, bookings and adoption context. Also lists Café Neko. | Offer direct English links after release. |
| Medium · [Goodnight.at](https://goodnight.at/locations/das-house) | Focus on cocktails, cats and toast. The website highlights breakfast and coffee too. | Suggest a breakfast update and verify current dishes. |

Maps displayed 4.4 stars from 627 reviews. Sample reviews focused on cats and their comfort. HappyCow reviewers discussed vegan breakfast and reservations. These observations are qualitative. Keep review invitations open to every visitor without rewards or requests for a particular rating.

### Drafts for approval

**HappyCow** — Please update Das House, Gumpendorfer Straße 51, 1060 Vienna. We are closed Mondays, open Tuesday to Thursday and Sunday from 10:00 to 20:00, and Friday and Saturday from 10:00 to 01:00 the next morning. Our current hours and menu are at https://dashouse.at/.

**ÖffnungszeitenBuch** — Bitte korrigieren Sie die Postleitzahl für Das House in der Gumpendorfer Straße 51 auf 1060 Wien. Die Adresse finden Sie unter https://dashouse.at/impressum.

**Guide editors after release** — Das House in Vienna’s sixth district serves Turkish coffee and vegan breakfast in the company of rescue cats. Visitors can [reserve a table](https://dashouse.at/en#reservations), [buy a gift voucher](https://dashouse.at/en/gift-vouchers) or [apply to adopt](https://dashouse.at/en/adopt). Would these links help readers plan a visit?

**Google profile suggestion** — In unserem Katzencafé in der Gumpendorfer Straße 51 in Wien Mariahilf leben gerettete Katzen. Bei uns gibt es türkischen Kaffee, veganes Frühstück und Cocktails. Auf unserer Website kannst du einen Tisch reservieren, einen Gutschein kaufen oder dich über die Adoption einer Katze informieren.

**Review invitation** — Wie war dein Besuch bei Das House? Wir freuen uns über eine ehrliche Bewertung. / How was your visit to Das House? We welcome your honest feedback.

## Release and measurement

1. Run `npm test`, `npm run build` and `npm run start -- -p 3218`. In another terminal run `node scripts/check-seo.mjs http://127.0.0.1:3218`. Check the sitemap count against active shop inventory. The verified build had 32 public URLs, 27 items per menu and six private routes.
2. After an authorised deployment, run `node scripts/check-seo.mjs https://dashouse.at`. Confirm the language switcher, unsent form entries, booking anchor and cart on desktop and mobile. Verify current menu and booking links on the business profile. Recheck each approved directory change on the publisher’s page.
3. Inspect the German and English homepage, voucher, shop and adoption URLs in Search Console when available. Record selected canonicals and indexing status. Verify the sitemap is processed. Until recrawling is confirmed, treat changes in recommendations as inconclusive.
4. After recrawling, run each question in a fresh conversation on the same platform, in comparable location and account conditions. Record date, region, publication state and access limits. Create a new JSON array with the same platform, topic, language and question fields as the baseline. Fill in fresh notes, links and one status per row. Use recommended for an explicit suggestion, mentioned for a passing reference, omitted for an answer that leaves the café out, no_answer for no AI response and unavailable for access barriers.
5. Run `node scripts/compare-search.mjs` for the baseline or `node scripts/compare-search.mjs docs/seo/followup.json` for a comparison. Compare paired counts and inspect factual errors and links separately. First-time results on unavailable platforms establish a new baseline. Repeat surprising outcomes before drawing conclusions.
