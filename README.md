# DocuSafe

A mobile-first demo of a personal document-expiry tracker. DocuSafe keeps passports, licences, insurance papers and other records in one calm, offline vault, then counts down to each expiry date with 90, 30 and 7-day reminders.

Built with Expo SDK 58, Expo Router and React Native. The UI is fully static/demo: records live in memory for the session and there is no backend, account service or upload.

## Screens

| Route | Screen |
| --- | --- |
| `/(auth)/login` | Sign in, including a one-tap demo account |
| `/(auth)/signup` | Local account creation with validation |
| `/(app)` | Dashboard: greeting, nearest expiry hero, status stats, search and filters |
| `/(app)/alerts` | Reminder timeline grouped by this week / month / later |
| `/(app)/profile` | Account card, notification preferences, vault summary and sign out |
| `/add-document` | Add or edit a record, category picker, calendar, photo and reminder preview |
| `/document/[id]` | Document details, photo preview, reminder schedule, edit and delete |
| `/reminder-confirmation` | Post-save confirmation with notification state and schedule |

## Demo flow

1. Open the app and choose **Continue with demo account** (or sign in with any valid email and a 6+ character password).
2. The dashboard is seeded with six realistic records: an urgent driving licence, upcoming passport and insurance, valid ID and registration, and an expired visit visa.
3. Tap the coral **+** button to add a document, or open any card to edit, toggle reminders or delete it.
4. Open the **Reminders** tab to see the generated 90/30/7-day schedule. Reminders whose dates have already passed are marked as sent.

## Design

The identity borrows from archival stationery: warm paper surfaces, deep forest ink, coral stamp accents, civic seal motifs and a Fraunces/Manrope type pairing. Expiry statuses are always colour-coded:

- **Green** — valid (more than 90 days)
- **Amber** — expiring soon (8–90 days)
- **Red** — renew now (7 days or fewer) or expired

Light and dark palettes are defined in `src/constants/theme.ts`.

## Project structure

```text
src/
  app/            Expo Router routes, grouped into (auth) and (app)
  components/     Brand marks, document views, form sheets and UI primitives
  constants/      Colours, typography, spacing and radius tokens
  context/        In-memory auth and documents providers
  data/           Category metadata and seeded demo documents
  hooks/          Theme and colour-scheme hooks
  lib/            Dates, reminders, haptics, icons and colour helpers
```

## Commands

```bash
npm install
npx expo start
npx tsc --noEmit
npx expo lint
npx expo-doctor
```

## Notes

- Data resets when the app reloads; the final build would move the same provider API to local storage.
- Document photos are represented by a generated sample card instead of a real camera capture.
- Notification toggles simulate permission state so the reminder-confirmation flow can be demonstrated.
