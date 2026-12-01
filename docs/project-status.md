# Project status — 2026-10-25

## Verified locally

- React production build and ESLint checks pass.
- Flutter analysis and all 11 mobile tests pass (API fixtures, widgets, visual baselines).
- Configured PostgreSQL connection succeeds; 43 public tables are present.
- Backend startup and schema initialization complete successfully.
- Temporary API smoke check: `/api/health` returns 200 without credentials; `/api/tests` returns 401 without credentials. The temporary server was stopped after verification.

## Fixes in this review

- Added a recommended ESLint baseline with React JSX usage detection and generated-output exclusions; removed unused imports and bindings.
- Fixed the undefined function called after importing flashcards by using the existing deck-manager reload.
- Displayed mock-test loading errors and logged previously swallowed client errors.
- Moved the health route before authentication-enforcing routers.
- Corrected PostgreSQL setup instructions.

## Commit review

The mobile MVP is untracked (82 eligible files). Its ignore rules exclude generated builds, local SDK paths, and signing keys. The debug APK exists locally but was not rebuilt in this review. The mobile README documents supported flows and limitations.

Pre-existing database initialization edits add `IF NOT EXISTS` to column migrations. A local `server/db/init.js.backup_20261025_180446` backup remains untracked; omit it from source commits. No commits or pushes were made. The branch was two commits ahead of the cached remote reference; the remote was not fetched.

## Remaining work

- Configure Android release signing; verify installation and live account flows on devices. iOS requires macOS/Xcode verification.
- Exercise authenticated end-to-end workflows against the backend; fixture tests and the startup smoke check do not cover these.
- Consider splitting the web JavaScript bundle (1.26 MB minified, 353 KB gzip); refresh outdated browser compatibility data.
- Mobile attempt recovery is now implemented; offline account synchronization remains outside the MVP.

## Mobile recovery update — 2026-10-26

- Added account/server-scoped secure drafts and a Resume practice card with explicit discard confirmation.
- Restores answers, review marks, position, and original deadline; expired attempts submit on reopening.
- Serializes draft writes and clearing; surfaces save/recovery failures. Demo data remains in memory.
- Checks completed server attempts before resubmitting a restored draft.
- Expanded mobile coverage to 19 tests, including a completed-attempt recovery fixture that verifies no duplicate submission. Real device process termination and live-account recovery still need device verification.
- Android builds require a full JDK with `jlink`; the editor-bundled Java runtime is insufficient.

- Fresh Android debug APK built successfully with a full JDK 17 at `mobile/build/app/outputs/flutter-apk/app-debug.apk`. This build has no API_BASE_URL configured; use demo mode, or rebuild with the reachable backend URL for live accounts.

- Built split release APKs for phone testing: ARM64 18.4 MB, ARMv7 15.9 MB, x86_64 19.8 MB. ARM64 is about 90% smaller than the 175.5 MB debug APK. Release uses the existing debug signing key and has no live API URL configured.
