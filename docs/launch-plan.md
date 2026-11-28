# RR-002: minimum competitive product
Decisions (2026-11-28): limited interactive preview before paid tracking; candidate US pricing $39.99/year and $5.99/month, annual seven-day trial only if StoreKit confirms eligibility. Users retain access to read/export/delete their own records when expired. No real health entries in marketing demos or purchase analytics.

## Build gates
- Round 4A: today dashboard, weight chart, daily check-ins, descriptive weekly summaries, schema v2 migration and export/reset coverage.
- Round 4B: isolated synthetic-data preview, entitlement lifecycle, StoreKit offering/purchase/restore and management, signed production configuration, working privacy/terms, expired read-only access.
- Round 5: injection-site logging, reminders (generic lock-screen text, user-controlled), inventory, full check-in history and corrections, appointment PDF reports, customization.
- Round 6: accessibility/safe areas, performance, polished empty/error states, device QA, widgets and Apple Health as separately verified native workstreams. Medication curve remains dev-only pending independent clinical and policy validation.
- Native migration, export, reset and all purchase paths must pass before submission. No unimplemented features in App Store copy.
 
## Product page and organic acquisition
Apple app previews: 15–30s, actual app footage, silent-first, synthetic profile only. https://developer.apple.com/app-store/app-previews/
Proposed 25s: 0–3 dashboard; 3–8 dose log; 8–13 check-in; 13–19 trend; 19–25 weekly summary/report. Record only functioning production features. Poster frame designed for small search results.
Screenshot narrative: journal / dose history / daily check-in / progress / reports / privacy (claims verified first).
First 14 days: 2 short organic creative tests/day, one screen recording and one useful text-led post; reuse footage, vary one hook at a time. No fabricated testimonials, weight-loss promises or medical recommendations. Comply with platform policies. Spend $0 until there is evidence of conversion.
Campaign links per channel/creative where supported; App Store Connect product page optimization after adequate traffic. https://developer.apple.com/help/app-store-connect-analytics/acquisition/campaign-links
Track aggregate impressions, product page views, first-time downloads, trials, paid starts, renewal, refunds, net receipts and revenue per install. Use RevenueCat transaction metrics and App Store Connect first. No health values, symptom data, notes, medication identity, device-level ad tracking or health-based audience targeting. Additional product instrumentation requires privacy review, consent as applicable and app privacy disclosures. Do not equate aggregate channel attribution with individual-level funnels. No third-party ad pixels in the app.
