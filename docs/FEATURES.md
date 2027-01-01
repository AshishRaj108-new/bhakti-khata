# What already exists

Search here before building. "Web" means the website, "App" the Android app. Files are in `src/` unless a path is given;
Java files are in `android/app/src/main/java/app/web/bhakti_khata/`.

## Logging the day

| Feature | Where people find it | Files | Web | App |
|---|---|---|---|---|
| Five time blocks from wake-up, with tags, ±5 min, from–to, notes and a rating | Today | `Today.jsx`, `sheets.jsx`, `ledger.js`, `time.js` | ✓ | ✓ |
| Doing now: one tap on a tag starts its clock; another tag switches | Today | `now.jsx`, `timers.js`, `timers.jsx` | ✓ | ✓ |
| Time-lost stopwatch with a reason | Today | `timers.jsx`, `timers.js`, `sheets.jsx` | ✓ | ✓ |
| Fix-it card when several clocks ran at once | Today | `timers.jsx` | ✓ | ✓ |
| Good night and I'm up: the day's own bed and wake time, also given later or for a past day; an earlier activity begins the day by itself | Today | `Today.jsx`, `SleepSheet` in `sheets.jsx`, `sleep.js`, `blocksFor` in `time.js` | ✓ | ✓ |
| All days are read from the server once, not at each opening of Analysis or Calendar | by itself | `daycache.js`, `store.js` | ✓ | ✓ |
| Offers the widget and the panel button until the first widget is placed or the card is closed | Today | `PhoneTools` in `nativeextras.jsx` | | ✓ |
| Saves the battery: nothing ticks out of sight, the background rests | everywhere | `calm.js`, `store.js`, `index.css` | ✓ | ✓ |
| Japa: rounds, finish time in stars, quality, mala ring | Today | `sheets.jsx`, `daydial.jsx`, `catalog.js` | ✓ | ✓ |
| Japa check: minutes per round after a japa clock | after stopping Japa | `japacheck.jsx`, `catalog.js` | ✓ | ✓ |
| Lectures: speaker, title, minutes, key learning | Today | `sheets.jsx` | ✓ | ✓ |
| Reflection, day name, "stones or fruit", "I wish I had" | Today | `sheets.jsx` | ✓ | ✓ |
| To-dos, daily routine, suggestions behind a button with an off switch | Today | `todos.jsx` | ✓ | ✓ |
| Screen time: by hand, or read from a screenshot by the AI | Today | `screen.jsx`, `ai.js` | ✓ | ✓ |
| Screen time by itself, after a clear yes | Profile → Reminders | `screentime.js`, `nativeextras.jsx`, `ScreenTime.java` | – | ✓ |
| AI fill: say or write the day in one line | Today → AI | `now.jsx`, `aifill.js`, `ai.js` | ✓ | ✓ |
| Own tags, hidden tags, tag colours | Profile → Activity tags, or inside a block | `Settings.jsx`, `sheets.jsx`, `catalog.js` | ✓ | ✓ |

## Seeing the day and the month

| Feature | Where | Files | Web | App |
|---|---|---|---|---|
| 24-hour dial: zoom, spin, details, unlogged time, a small moon at midnight and sun at noon | Today → Your day | `daydial.jsx` | ✓ | ✓ |
| Analysis by fortnight, month and all time; anchor block, triggers, findings with a next step | Analysis | `Analysis.jsx`, `analysis.js`, `charts.jsx` | ✓ | ✓ |
| AI review, free or by copy and paste; saved, and used by the next one | Analysis | `Analysis.jsx`, `ai.js`, `worker/src/index.js` | ✓ | ✓ |
| Resolutions for the next fortnight | Analysis → Fortnight | `Analysis.jsx` | ✓ | ✓ |
| Reports like a bank statement: picture, PDF, text | Profile → Reports, Analysis, Your day | `report.jsx`, `cards.js` | ✓ | ✓ |
| The month as a story, with music; nine pages at most, each shareable except time lost | Analysis → Month, Profile → Reports | `story.jsx`, `story.js`, `song.js` | ✓ | ✓ |
| Calendar of days, Ekādaśīs, festivals and ācāryas' days, for your city | Calendar | `History.jsx`, `vcal.js`, `vcalc.js` (the calculation), `vcal.worker.js`, `useCalendar.js` | ✓ | ✓ |
| Verse of the day, own quotes | Today, Profile | `Today.jsx`, `catalog.js` | ✓ | ✓ |
| Mentor: reads, never edits | Profile → Mentor | `Mentor.jsx`, `firestore.rules` | ✓ | ✓ |

## Reminders, and what works outside the app

| Feature | Where | Files | Web | App |
|---|---|---|---|---|
| Block, bedtime and Ekādaśī reminders from the server | Profile → Reminders | `notify.js`, `worker/src/logic.js`, `public/sw.js` | ✓ | – |
| The same reminders planned on the phone, without internet; 30-minute snooze; test button | Profile → Reminders | `reminders.js`, `Reminders.java`, `nativeextras.jsx` | – | ✓ |
| Ordinary notification for a running clock; comes back when swiped | by itself | `notify.js`, `public/sw.js` | ✓ | – |
| Clock-style notification with the tag's icon; a swipe asks Save, Discard or Keep running | by itself | `Notes.java`, `TimerService.java`, `TimerReceiver.java`, `Timers.java` | – | ✓ |
| Two home-screen widgets the size of an app icon, larger when stretched; every tag to choose from, scrolling inside the same size | Profile → Reminders | `LostWidget.java`, `NowWidget.java`, `TagList.java`, `PickActivity.java`, `Store.java` | – | ✓ |
| Two buttons in the quick settings panel | Profile → Reminders | `Tiles.java` | – | ✓ |
| Shortcuts on a long press of the icon | home screen | `public/manifest.webmanifest`, `App.jsx` | ✓ | – |
| News of a newer test APK | by itself | `nativeextras.jsx`, `native.js` | – | ✓ |

## Account and the rest

| Feature | Files |
|---|---|
| Sign-in with Google or email, password reset, onboarding | `Auth.jsx`, `store.js`; in the app also `BhaktiNativePlugin.java`, `MainActivity.java` |
| Demo without an account, for reviewers and visitors | `demo.js`, `store.js`, `Landing.jsx` |
| English, Hindi, Hinglish | `i18n.js` |
| Light and dark, smooth mode for older phones | `theme.js`, `Background.jsx`, `fx.jsx` |
| Guide, spotlight tour, help | `guide.jsx` |
| Photos with crop, zoom and rotate | `Photo.jsx`, `Cropper.jsx` |
| Backup and restore, delete account, feedback, share, what's new, saved/saving/offline sign | `account.jsx`, `store.js`, `version.js` |
| Error reports to the developer, without logs | `errors.js` |
| Settings in pages, delete kept apart in a danger zone; "Get the Android app" button | `Settings.jsx`, `version.js` |

## Shared parts, so nothing is written twice

| Need | Use |
|---|---|
| Buttons, cards, sheets, toasts, back button closes a popup | `ui.jsx` |
| Icons by name, and the feather | `icons.jsx` |
| Times and dates | `time.js` |
| What a block contains | `ledger.js` |
| Figures for any stretch of days | `analyze()` in `analysis.js` |
| Drawing and sharing a picture | `cards.js` |
| Anything about Android | `native.js` |
| Start of the app, keys | `main.jsx`, `App.jsx`, `config.js` |

## What guards it

| Guard | Covers |
|---|---|
| `scripts/check.mjs` | secrets, app ⇄ Android calls, three languages, decisions, this record, unused and doubled code |
| `tests/core.test.mjs` | no minute counted twice, timers, queued taps, AI answers, blocks and reminders equal on phone and server, Ekādaśī dates, story figures |
| `tests/ui.mjs` | every page in three languages, story, music, widgets' taps, screen-time consent, reminders |
| `worker/test/logic.test.mjs` | when the server reminds |
| `android/app/src/test/java/app/web/bhakti_khata/TimersTest.java` | notification, swipe, reminders, widgets, tiles, screen-time counting, on a simulated Android 14 |
