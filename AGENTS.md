# Bhakti Khata: read this first

This file is for any AI assistant or developer who works on this project, on any computer, from any account.
You need nothing else to begin: no earlier chat, no private notes.

| Read | When |
|---|---|
| this file | always, before anything else |
| [docs/FEATURES.md](docs/FEATURES.md) | before building: does it already exist, and in which file? |
| [docs/DECISIONS.md](docs/DECISIONS.md) | before changing how something behaves: why it is so, what was tried and dropped |
| [docs/NEXT.md](docs/NEXT.md) | when asked "what next", and to see known gaps |
| [docs/HISTORY.md](docs/HISTORY.md) | when a change looks odd: what problem it solved, and when |

If this record and the code disagree, the code is right. Say so, and correct the record.

## What it is

A daily sādhana ledger for Gauḍīya Vaiṣṇava devotees, reviewed every Ekādaśī. The day is split into five blocks from
the time you wake; you log what you did, see where time was lost, and review the fortnight. It follows Amarendra Dāsa's class
"Where Is Your Time Going? An Ekādaśī Self-Check" and the teachings of Śrīla Prabhupāda.

One code base, two apps:

| | Website (PWA) | Android app |
|---|---|---|
| Address | https://bhakti-khata.web.app | [newest test APK](https://github.com/AshishRaj108-new/bhakti-khata/releases/download/beta/Bhakti-Khata-Beta.apk) |
| Made of | React 19, Vite 8, Tailwind 4, `motion` | the same screens in Capacitor 9, plus Java for timers, widgets and reminders |
| Goes live | push to `main` → `.github/workflows/deploy.yml` | push to `main` → `.github/workflows/android.yml` (test version); the store version only by hand, `store.yml` |
| Version | `APP_VERSION` in `src/lib/version.js` | `android/version.txt` |

Behind both: Firebase Auth and Firestore (free plan), and one Cloudflare Worker in `worker/` for the website's reminders and the free AI.
Running cost is ₹0 a month and must stay there.

## Never

1. **Never commit or ask for a secret.** Secret: any `service-account*.json`, `*.keystore`, `*.jks`, `signing-key-info.txt`,
   everything in `android-package/`, the Gemini key, the GitHub secrets. If someone pastes one, tell them to replace it.
   Public by design: the Firebase web config and the VAPID key in `src/config.js`, key fingerprints (SHA-1, SHA-256).
2. **Never lose a log.** Days are people's records. Do not rename or drop a stored field without reading old days correctly too.
3. **Never run `firebase init`.** It overwrites the hosting and rules files.
4. **Never change the package names** `app.web.bhakti_khata.twa` (store) and `app.web.bhakti_khata.beta` (test), or their signing keys. Phones would refuse the update.
5. **Never put copyrighted material in the app or its posts**: no BBT photos or translations, no songs. Sanskrit verses with our own
   short meaning and a link to vedabase.io are fine. The story music is our own.
6. **Never add a cost, an ad or a tracker.**
7. **Never read more from the phone than the app has explained first.** A new permission needs a screen that says what is read, where it
   goes and how to stop, with "Yes" and "Not now", and the app must work without it. `ScreenConsent` is the pattern.
8. **Never say "done" or "tested on a phone" for something that was only built or simulated.**

## Before you build anything

Do these in order. Tell the owner what you found in 3 to 5 plain lines, then build.

1. **Does it exist?** Search `docs/FEATURES.md`, then the code. If something close exists, extend it. Do not add a second way to do one thing.
2. **Was it tried and dropped?** Search `docs/DECISIONS.md`. If it was, say why it failed and what would be different now.
3. **What does it touch?** Use the table "If you change this" below.
4. **Both apps?** Decide what happens on the website, in the Android app, on iPhone, offline, and in the demo.
5. **What can go wrong?** Look for: time counted twice, two devices at once, midnight and 1 am, an empty or half-filled day, a slow connection, a phone that kills the app, a new permission.
6. **Is there a simpler way?** Prefer no new permission, no new server, no new library, and nothing new on the Today page.
7. **Recommend.** If you see a redundancy, a bug or a better idea, say so before building, even if nobody asked. Then do what the owner chooses.

## Before you hand over

```
npm install
npm run check          # secrets, links between the parts, three languages, dead code, logic tests
npm run build          # runs the check again, then builds
npm i --no-save playwright && npx playwright install chromium && npm run test:ui     # the real screens
cd android && ./gradlew :app:testDebugUnitTest     # only when Java changed (needs the Android SDK and JDK 21)
```

`npm run check` prints **errors**, which stop the build here and on GitHub, and **warnings**, which you read and judge.
Fix a mistaken rule in `scripts/check.mjs`; do not work around it.

Then:
- Add a row to `docs/HISTORY.md`: time, problem, change. Update `docs/FEATURES.md`, and `docs/DECISIONS.md` or `docs/NEXT.md` if they changed.
- Raise `APP_VERSION` and add to `CHANGES` in `src/lib/version.js` when people should hear about it (it opens "What's new" once).
- Raise `android/version.txt` when the Android app should offer an update.
- Say what was tested, how, and what only a real phone can show.

## How the owner works

- Writes in Hinglish or Hindi. Answer in the same language, briefly, in plain words.
- Uses Windows. Give commands for `cmd`, one block, run in the project folder:
  ```
  git add .
  git commit -m "What changed"
  git push
  ```
  GitHub does the rest. Tell him which version number to expect, and what to look at on the phone.
- Wants: professional, calm, uncluttered; free; honest about limits. Test on his own phone comes before "finished".
- Changes under `worker/` and `firestore.rules` do **not** go live with a push. He runs `cd worker && npx wrangler deploy`, or `firebase deploy --only firestore:rules`.

## How it is built

```
Screens (src/pages, src/components)
   │  read and save only through
   ▼
store.js ── Firestore  users/{uid}, days/{date}, reviews, insights, meta      or, in the demo, this browser
   │
   ├─ ledger.js     the one place that decides what a block contains
   ├─ timers.js     running timers, kept on the profile, so every device sees them
   ├─ analysis.js   every figure in Analysis, reports, the story and the AI prompt
   └─ native.js     the only door to Android ⇄ BhaktiNativePlugin.java ⇄ timers, widgets, tiles, reminders, screen time
Website reminders and free AI:  worker/  (Cloudflare, every 15 minutes)
```

**Ideas that hold it together**
- **Two kinds of record, one count.** A day has `entries` (exact from–to) and `blocks[i].acts` (typed minutes). Exact time wins; typed minutes give way. Always read through `dayBlocks()`.
- **The day starts 90 minutes before you wake.** 1 am belongs to yesterday. Use `logicalNow()`, never today's date from the clock.
- **One activity clock at a time**; the time-lost clock is separate and cuts into it.
- **Taps outside the app are queued.** Widgets, tiles and the notification write a command with its time; `applyTaps()` saves it and only then confirms it. So a tap survives a closed app and is never saved twice.
- **Saves do not wait for the server** (about 1 second at most); Firestore finishes in the background.
- **Three languages** in every new sentence: `pick({ en, hi, hg })` or `src/lib/i18n.js`.

**Stored data.** `users/{uid}` (the profile): `name, email, wake, bed, roundsTarget, lang, theme, lite, location, ekadashi, ekadashiManual, ekAuto,
customActs, hiddenActs, tagColors, recentNow, routine, speakers, quotes, timers, timerNotes, todoSuggest, mentorEmail, notify, fcmTokens,
snoozeKey, snooze, notified, tzOffset, aiUsage, onboarded, guideSeen, seenVersion`.
`days/{YYYY-MM-DD}`: `wakeAt, sleptAt, bedAt, blocks, entries, japa, gaya` (time lost)`, lectures, todos, screen, title, diary, kaash, vyavhaar`.
Only on this phone (`localStorage`): `bk-lang, bk-theme, bk-demo, bk-remind, bk-asked-notes, bk-screen-ok, bk-story-sound, bk-icons, bk-tools-off, bk:vcal:v2`, and `bk:*` in the demo.

**If you change this, also look at**

| Change | Look at |
|---|---|
| block times or `blocksFor` | `src/lib/time.js`, `worker/src/logic.js`, `src/lib/reminders.js` (the same rule, written for phone and server; a test compares them) |
| timer rules | `src/lib/timers.js`, `Timers.java`, the stand-in in `tests/ui.mjs` |
| anything that repeats (a clock, an animation, a check) | `whileVisible()` in `src/lib/calm.js`, the `bk-still` rules in `src/index.css`: out of sight nothing may run |
| a call to Android | `src/lib/native.js`, `BhaktiNativePlugin.java`, the stand-in in `tests/ui.mjs` |
| words on widgets or the notification | `WORDS` in `src/lib/native.js`, `Store.text(...)` in Java |
| a stored field | `store.js` (restore, demo), `firestore.rules`, `public/privacy.html`, `analysis.js` |
| anything sent to the AI, or read from the phone | `public/privacy.html`, `ScreenConsent` in `nativeextras.jsx` |
| an icon for a tag | `src/components/icons.jsx`, which also feeds the widgets |
| `public/sw.js` | the cache name `bk-v4` |

**Setting it up elsewhere.** `src/config.js` and `.firebaserc` in this repository point to the live project. With `PASTE_...` values in `src/config.js` the
app runs as a demo that stores everything in the browser. "Try the demo" on the sign-in page does the same without changing any file.
Full setup from nothing is in [README.md](README.md).
