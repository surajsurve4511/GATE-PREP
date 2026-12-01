# GATE Nexus mobile

Flutter student app for Android and iOS. This first mobile version shares the existing Express API; the React/desktop app remains available for the broader feature set.

## Design

[Editable Figma screens](https://www.figma.com/design/etaQYGgWhGYa46TbM8r68t) cover the five main destinations plus sign-in, the exam player, and the scorecard. Inter is bundled under its SIL Open Font License in `assets/Inter-OFL.txt` so typography works offline. Material 3 supplies native interaction, focus, accessibility, and navigation behavior.

## Run

Requires Flutter 3.41.6 / Dart 3.11.4 or compatible newer versions.

```bash
cd mobile
flutter pub get
flutter run
```

Choose **Explore the demo** to try the app without a backend. Demo changes stay in memory and reset on sign-out or restart. Sample questions and scores are labeled and never sent to an account.

For real accounts, start the existing GATE Nexus server and supply its API URL, including `/api`:

```bash
# Android emulator, backend running on the host at port 5000
flutter run --dart-define=API_BASE_URL=http://10.0.2.2:5000/api

# Physical devices / iOS: use your reachable HTTPS backend
flutter run --dart-define=API_BASE_URL=https://YOUR-SERVER/api
```

`localhost` on a physical phone is the phone, not the development computer. Android debug builds allow local HTTP; release builds require HTTPS. iOS uses the default App Transport Security policy, so use HTTPS. No backend URL or credentials are committed.

## Included

- Student sign-in and registration, secure session storage, restoration, token refresh, and sign-out.
- Home with navigation to the main study workflows.
- Planner with day-type filters and AM/PM time formatting. Schedule editing stays in the web app.
- CS and DA syllabus completion synchronized with the exact topic IDs used by the web app. `assets/syllabus.json` was extracted from its `App.jsx` constants, not independently redefined.
- Test catalog, timed MCQ/MSQ/NAT attempts, answer clearing, review marks, question navigation, confirmation, automatic submission at expiry, scorecards, and solutions. Live scoring is performed by the existing backend.
- Library folder browsing, search, authenticated downloads (50 MB limit), and opening supported documents with the system viewer. The files live on the backend machine; that machine must be reachable from the phone. A compatible viewer must be installed.
- Explicit loading, empty, and retry states; 320 px and 390 px phone layout tests, including enlarged text.

This is a student MVP. Mentor/parent dashboards, messages, AI tutoring, groups, notes, notifications, custom quiz generation, and offline account synchronization remain in the web app. The timer accounts for elapsed wall-clock time when the app is backgrounded, and signed-in students can resume locally saved attempts from Tests after an app restart. Answers, review marks, question position, and the original deadline are stored in secure device storage per account and server. Expired attempts submit when reopened; failed submissions remain available for retry. Saving errors are shown with a retry action. Sign-out clears the current account’s saved attempt. Demo attempts remain in memory only. Downloaded documents are cached in the app's temporary directory and may be removed by the OS; sign-out clears session credentials, not those temporary documents.

## Build

Android needs JDK 17 and the Android SDK:

```bash
flutter build apk --debug
# APK: build/app/outputs/flutter-apk/app-debug.apk
```

The generated Android release configuration still uses Flutter's debug signing key; configure your own signing before distribution. iOS compilation and device testing require macOS, Xcode, and your Apple signing team:

```bash
flutter build ios --no-codesign
```

Open `ios/Runner.xcworkspace` on the Mac and select the team before installing on an iPhone. Keychain entitlements are included for secure storage.

## Verify

```bash
flutter analyze
flutter test
```

Tests cover attempt recovery, account/server isolation, ordered draft writes and clearing, corrupt drafts, expiry without timer reset, authentication refresh, API error handling, submission contracts, authenticated file requests, demo scoring, time formatting, navigation, syllabus updates, completing a test, validation, and layout snapshots. API tests use HTTP fixtures and do not imply a live backend/database or native viewer has been tested. Visual baselines are under `test/goldens/`; regenerate intentionally with `flutter test --update-goldens` and inspect changes.

Implementation: `lib/data/nexus_api.dart` contains transport/session logic; `lib/screens/nexus_app.dart` contains sign-in and the five main screens; `lib/screens/test_player.dart` contains the exam flow. Existing backend files were not modified for this mobile app.

Networking follows [Flutter's networking guidance](https://docs.flutter.dev/data-and-backend/networking); session storage uses [flutter_secure_storage](https://pub.dev/packages/flutter_secure_storage).
