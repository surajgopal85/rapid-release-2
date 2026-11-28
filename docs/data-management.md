# Data management release checklist

- Schema v1 adds nullable medication, form and brand columns to historical doses. Existing rows stay unknown; do not infer them from the current plan.
- New dose records snapshot identity. Editing a plan does not modify any history.
- History allows manual additions, corrections and confirmed deletion. Local date input is interpreted in the current device time zone; DST ambiguity and travel-time entry remain limitations.
- CSV includes the current profile and every dose and weight record, UTC timestamps, and blank legacy identity fields. Exports use a temporary cache file and the system share sheet; no automatic upload. Verify native sharing and cleanup on physical devices. Copies outside the app cannot be recalled.
- Reset deletes the three local data tables transactionally and returns to onboarding; it does not cancel subscriptions or remove OS backups. Secure-delete is enabled but forensic erasure is not guaranteed. Backup exclusion and storage encryption require a separate privacy audit.
- No new dependencies. Expo SDK 58 FileSystem, Sharing and SQLite APIs used.
- Test upgrade from a seeded pre-v1 database, fresh install, profile switching, record edits, past/future/DST dates, duplicate taps, export and canceled export, reset, restart and disk failure. Run `node --experimental-strip-types --test tests/*.test.mjs`, `npx tsc --noEmit`, lint and Expo Doctor before merging. Native tests are outstanding.
