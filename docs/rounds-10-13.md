# Journal feature verification

The app uses schema 6. Test with a copy of a schema 5 journal. Older builds reject the upgraded database. Keep a separate copy before upgrading.

## Native setup

Register the app identifier and its .widget extension, set the app identifier in app.json and enable HealthKit for the host. Run the release check with production configuration. Generate the iOS project with Expo prebuild and install pods. Use a development build on an iPhone for the local Swift module. Expo Go falls back to HTML reports and omits the device panel. Widgets require iOS 17 or later.

## Acceptance checks

- Edit the plan under You and verify earlier records are unchanged. Confirm the site map is hidden for pills. Compare each marker with its label, then reopen the saved entry. Check daily and weekly reminders after reopening, after permission denial and after reset.
- Add water and protein increments. Check zero versus blank, edit a previous check-in and verify CSV columns. Review weekly averages across a local midnight and the maintenance range after two weigh-ins.
- Search notes and symptoms. Preview 30- and 90-day PDFs with long notes and multiple pages. Confirm notes are omitted unless selected. Check temporary file removal after sharing or cancellation.
- Test Health read denial, empty results, cancellation, a confirmed import and a repeated import. Confirm success haptics after a dose. Test widget shortcuts with the app terminated and active.
- Back up synthetic records to a private destination. The 10 MB JSON export is unencrypted. Restore only into a separate empty test journal after onboarding. Confirm plan and preferences are replaced and scheduled reminders remain local. Never delete a real journal to test restore.
