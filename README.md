# DocuSafe

**DocuSafe: A Mobile-Based Document Expiry Tracking and Reminder System**

DocuSafe is a single-user, offline-first Android app for keeping personal documents in order. Save a passport, licence, insurance policy or any other record with its dates and an optional photo, then let DocuSafe count down to expiry and schedule local reminders 90, 30 and 7 days before the document expires.

Built with **Expo SDK 58, React Native 0.88, Expo Router and TypeScript**.

## Features

### Core

- **Add and manage documents** — name, category (Passport, National ID card, Driving licence, Visa, Insurance, Other), optional issue date, expiry date, reference code, notes and per-document reminder switch. Records can be created, viewed, edited and deleted with a confirmation step.
- **Attach a document photo** — take a photo with the camera or choose one from the gallery. Images are copied into private app storage and referenced by a relative path; attaching a photo is optional.
- **Expiry dashboard and status** — documents are sorted by nearest expiry and colour-coded:
  - **Green** — valid (more than 90 days left)
  - **Amber** — expiring soon (8–90 days left)
  - **Red** — renew now (7 days or fewer) or already expired
- **Local expiry reminders** — schedules device notifications at 09:00 local time on the 90, 30 and 7-day marks, only when those dates are still in the future. Notifications are cancelled and rebuilt when a document is edited or deleted, when the master switch changes, and at launch. Notification permission is requested once, and a denied permission never blocks saving a record.

### Additional screens and features

- **Search and filters** on the dashboard (All / Expiring / Expired / Valid, plus name, category and reference search).
- **Reminders timeline** grouped by this week, this month and later, with recent/past reminder dates.
- **Reminder confirmation** after every save, showing the generated schedule and whether the device has granted notification permission, with a shortcut to the phone's notification settings if notifications are blocked.
- **Local profile** with the notification master switch, vault summary and sign-out. Signing out never deletes stored documents.
- **Light and dark themes** based on the device colour scheme.

## Screens

| Route | Screen |
| --- | --- |
| `/(auth)/login` | Local sign-in with validation |
| `/(auth)/signup` | Local account creation with validation |
| `/(app)` | Dashboard: greeting, nearest-expiry hero, stats, search, filters and document list |
| `/(app)/alerts` | Reminder timeline and notification master switch |
| `/(app)/profile` | Account card, preferences, vault summary and sign out |
| `/add-document` | Add or edit a document, category picker, calendar date fields, camera/library photo and reminder preview |
| `/document/[id]` | Document details, stored photo, expiry status, reminder schedule, edit and delete |
| `/reminder-confirmation` | Post-save confirmation with notification permission state and generated schedule |

## Data and privacy

Everything stays on the phone. There is no backend, cloud sync, analytics or upload.

- **SQLite** (`expo-sqlite`, database `docusafe.db`) stores documents in the `documents` table and preferences/session in `settings`.
- **Private image storage** (`expo-file-system`) keeps copied photos under the app's document directory in `images/`. Unreferenced files are cleaned up at launch, and edits replace the previous file only after the database update succeeds.
- **Local notifications** (`expo-notifications`) schedule one-time date triggers on the `docusafe-reminders` Android channel. Tapping a reminder opens the matching document.
- A **local account** stores only the display name and email in the settings table to personalise the app. It is not a server account: passwords are never sent or stored, and sign-in simply opens the vault on this device.

## Project structure

```text
src/
  app/                 Expo Router routes
    (auth)/            Local sign-in and sign-up
    (app)/             Dashboard, reminders and profile tabs
    add-document.tsx   Add / edit form
    document/[id].tsx  Document details
    reminder-confirmation.tsx
  components/          Brand marks, document views, date picker and UI primitives
  constants/           Theme colours, typography, spacing and radius tokens
  context/             Auth and documents providers (data-access layer)
  data/                SQLite schema, document store, categories and seed types
  hooks/               Theme and colour-scheme hooks
  lib/                 Dates, reminder scheduling, images, photo picker and helpers
  test-utils/          In-memory SQLite and file-system test doubles
```

## Getting started

Requirements: Node.js 20+, npm, and Expo Go or a development/production build for native features (SQLite, notifications, camera and file storage).

```bash
npm install
npx expo start          # development server
npm run android         # local Android build (requires Android SDK + JDK)
npm run web             # browser preview (SQLite WASM, no native notifications)
```

Quality checks:

```bash
npx tsc --noEmit        # typecheck
npm run lint            # eslint
npm test -- --runInBand # Jest: document store, validation, dates, reminders, name helper
npx expo-doctor         # dependency and config checks
```

## Building the Android APK

The project uses EAS Build with a `preview` profile that produces a standalone, installable APK:

```bash
npx eas-cli@latest build --platform android --profile preview
```

- App package: `com.laraibgulzar.docusafe`
- Expo project: `@laraib1119/docusafe` (`7ecdbf36-3cb1-460c-9a5a-5d555c12e74f`)
- EAS project credentials manage the Android signing key; `preview` builds are signed release APKs suitable for direct installation.
- `production` builds produce an Android App Bundle (`.aab`) for store submission.

The EAS build profile is defined in `eas.json`. Native project folders are generated by Expo Continuous Native Generation from `app.json` and the installed config plugins.

## Notes

- Notifications are scheduled locally at 09:00 device time on each reminder date. Android may deliver inexact alarms a few minutes later depending on battery optimisation.
- Reminder permission can be changed later in Android Settings. DocuSafe refreshes the stored permission whenever the app returns to the foreground.
- Search, filtering and dark mode are included; OCR/AI extraction, cloud backup, automatic renewal and a full monthly calendar are intentionally out of scope for version 1.0.0.
