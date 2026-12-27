# First iOS submission

Use Node 22.23.4 or compatible, install from the lockfile with npm ci, then run npm test and npm run typecheck. Run npm run check:release with the production public environment variables exported in the shell. The check reads app.json and process.env directly. It does not load .env files or verify remote accounts.

## Before TestFlight

- Match ios.bundleIdentifier to the registered Apple app. Verify the icon, splash and display name on an installed build.
- Open privacy and support links on a signed-out phone. Verify disclosures against RevenueCat, device backups, reminders and shared files.
- Verify both products in the current offering unlock premium. Confirm localized prices and renewal terms. Only eligible annual customers should see the seven-day trial.
- Build with the production environment. A successful Expo export only establishes that Metro can produce a bundle.

## TestFlight acceptance

Use synthetic records. For each check record build, device, iOS version and outcome.

1. Fresh install, explore the preview, cancel checkout, relaunch. No sample data should become personal records.
2. Purchase, finish onboarding, relaunch online and offline. Confirm purchase restoration from a second installation. Verify subscription management opens Apple.
3. Log once and immediately try again. Confirm the prior time appears. Cancel and verify one row. Add an intentional second entry, edit it, and add a past entry.
4. Upgrade from a legacy database. Confirm unknown medication stays unknown. Add weight, symptoms, inventory and notes. Verify all five record types in CSV and notes excluded by default from the appointment summary.
5. Cancel sharing and share again. Check the actual received files. Verify the appointment summary opens as HTML. Test notification denial, scheduling and cancellation.
6. Expire access. Verify read, export, individual deletion, reminder cancellation and full reset. Restore access and verify editing. Reset again and relaunch to check no prior records return.
7. Repeat core tasks on a small phone with large text and VoiceOver. Check iPad layout while tablet support is enabled.

## Draft listing

**GLP-1 Tracker**

**Dose, weight & daily check-ins**

Keep a personal record of medication you’ve taken, track weight changes and note how you feel each day. Review your week or share a summary at your next appointment. Try the sample journal before subscribing. A subscription is required to add and edit personal entries. You can still view, export and delete your records after it expires.

This journal does not recommend doses or provide medical advice.

## Draft review notes

Open the sample journal to try a fictional entry. Open subscription plans to purchase or restore access. After subscribing, complete the recorded plan and log an entry on Today. Use the data manager for corrections and CSV export. Appointment summaries are shared as HTML. The medication level visualization is excluded from production.
