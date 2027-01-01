# How it was made, step by step

Times are Indian time, taken from git: when the step was finished. "Asked" is what the owner wanted or what had gone wrong.
Add new rows at the end of the last table. The build checks that the newest versions are named here.

## 10 December 2026: the first version

| Time | Asked, or the problem | What was done |
|---|---|---|
| 15:17 | Only a small Sadhna Card app existed. Wanted: see the whole day in 4-hour blocks, a reminder after each block instead of filling everything at night, Śrīla Prabhupāda at the centre, records kept for years, a professional look, almost no cost | **v1**: five blocks from wake-up, own tags, japa, lectures, time lost with triggers, reflection, analysis by fortnight, month and all time, AI review, Vaiṣṇava calendar by city, mentor, sign-in, offline use. Firebase for data, a Cloudflare Worker for reminders |
| 16:15 | Photos could not be placed well; the screens felt plain | Photo editor (move, zoom, rotate); moving Kṛṣṇa-themed background on every screen |
| 17:02 | The code was to be public | MIT licence, public repository |

## 12 and 13 December: exact time

| Time | Asked, or the problem | What was done |
|---|---|---|
| 12 Dec 22:00 | Wake-up time differs each day; the same hour could be logged twice; phone calls and visitors take time unseen; the AI model name had been retired | **v2**: blocks follow the real wake-up time, from–to entries that cannot overlap (`ledger.js`), timers, time-lost stopwatch, to-dos, screen time from a screenshot, AI tries several models |
| 22:34 | A running timer was forgotten once the app was closed | A notification for each running timer |
| 22:46 | Starting a timer took too many taps; filling the day was slow | "Doing now" with one tap; AI fill from one line of Hindi, English or Hinglish; late entries count in the last block |
| 22:48 | The AI key was refused without a clear reason | The worker cleans the key and explains errors |
| 23:05 | The free AI failed whenever Gemini did | Cloudflare's own AI as a backup, no key needed |
| 23:24 | Wanted livelier screens | Animations: text, cards, counters, celebration |
| 23:34 | Wanted to see the day at a glance | Sky that follows the time of day, japa mala ring, 24-hour dial |
| 23:36 | The app needed its own mark | Tilak logo as icon |
| 13 Dec 00:02 | The feather was wanted back on the opening screen | Feather returns there; the tilak stays as the icon |
| 10:37 | Typed minutes and timers could describe the same hour; two devices could show different states | Exact time wins and typed minutes give way; live sync between devices; a time-lost log is saved only once |
| 13:07 | Several clocks ran together; buttons looked stuck on a slow connection | One activity clock at a time, a card to repair old extra clocks, saves no longer wait for the server, failed saves are shown |

## 24 and 25 December: ready for other people

| Time | Asked, or the problem | What was done |
|---|---|---|
| 24 Dec 21:37 | The dial was small and could not be explored; tags could not be edited where they are used | Dial with zoom and spin, details of each slice, unlogged time; tags edited inside the block; tag colours |
| 22:01 | Colours were hard to find | Tag colours in Profile |
| 22:07 to 22:17 | To be listed in a store without paying Google Play | Privacy policy, store pictures and text, link between site and store app (package `app.web.bhakti_khata.twa`) for PhonePe Appstore |
| 23:11 | It stuttered on phones | No blur behind moving parts; other tabs load later |
| 23:17 | Older phones still struggled | Smooth mode |
| 23:40 | It should feel like a product of a real company | **v2.4**: English, Hindi and Hinglish, first-run guide and tour, help, landing page, dark mode, saved/offline sign, restore, delete account, feedback, error reports; GitHub publishes the website by itself |
| 25 Dec 00:23 | Store reviewers must not be given a real password | "Try the demo", with sample data and no account |

## 26 December: a real Android app

| Time | Asked, or the problem | What was done |
|---|---|---|
| 15:40 | Delete account sat too close to other settings; the dial's popup scrolled badly; was the japa too fast; wanted statement-like reports, suggestions, sharing and quick start | **v2.5**: settings in pages with a danger zone, japa pace check, reports as picture, PDF and text, to-do suggestions, verse card for sharing, shortcuts on the icon, popups close with the back button |
| 16:01 | Today had become crowded; ācāryas' days were missing; a swiped timer notification was gone | **v2.5.1**: calmer order on Today with jump buttons, suggestions behind a button with an off switch, ācāryas' days, a swiped notification returns |
| 16:05 | It must not be possible to swipe it at all | Timer on Android's media card (removed the same day, see 17:39) |
| 16:17 | A website cannot give widgets or a proper timer: "why not a real app?" | **Android test app**: the same screens in Capacitor, a Java timer service, notification, two widgets, Google sign-in, share and print |
| 17:05 | It had to be checked without a phone | Tests on a simulated Android |
| 17:15 | The owner's laptop should not need the Android tools | GitHub builds, signs and publishes the APK |
| 17:39 | The media card looked like a song; block reminders, screen time and voice typing were missing in the app | Clock-style notification: a swipe brings it back and asks Save, Discard or Keep running. Reminders planned on the phone, screen time by itself, microphone, news of updates. Media card removed from the website too. "Get the Android app" in Profile |
| 17:44 | The widgets were too large | **3.1.1**: the size of an app icon, with a list of tags over the home screen |
| 17:52 | Would screen time be a problem in the store? The app opened the phone's settings without explaining | **3.1.2**: first a page that says what is read, what is not, where it goes, who sees it and how to stop. Nothing is read without a yes |
| 18:01 | The build of 17:54 failed on GitHub at the tests: most likely the library server was too busy (429); the same answer was seen when trying it again elsewhere | The build waits and retries, keeps the file, and writes the reason of a failure on the run's page. The version number moved to `android/version.txt`, so the cache survives |
| 18:31 | "What do large companies' apps have?" | **v2.7.0, Android 3.2.0**: the month as a story with pages to share; two buttons in the quick settings panel |
| 18:48 | A soothing sound with the story | **Android 3.2.1**: our own music of tanpura, bansuri and bells, with a sound button |
| 18:59 | The knowledge lived only in one chat. Wanted: a record that any AI, account or device can use, and that looks for repeated work and mistakes by itself | **Android 3.2.2**: `AGENTS.md` and `docs/`; `npm run check` before every build; logic and screen tests moved into the project. Found and repaired on the way: the privacy page now says that Google may use what is sent to its free AI and that sent feedback stays; one account's error no longer stops everyone's server reminders; the AI works without a Gemini key; unused code removed |
| 21:26 | Other designs for the 24-hour dial were tried on paper: a thin ring, a strip, three lines, ten-minute cells, a dark card and others. The owner prefers his own dial | **Android 3.2.3**: the dial stays as it is, with a small moon at midnight and a small sun at noon |

## 29 December: forgotten buttons, and the battery

| Time | Asked, or the problem | What was done |
|---|---|---|
| 20:50 | Up at 4, everything forgotten, two hours of japa from the widget; "I'm up" pressed only afterwards. The day then began at that later moment, and the japa before it was in no block, so it was missing from the count | **v2.8.0, Android 3.3.0**: an activity logged before the wake time begins the day, in old days too; the same for one begun after Good night. Wake and bed times can be given later: "I got up earlier", a question on Today when something was forgotten, and the pencil under Time blocks on any day. A night's bed time is kept the same in both days. An app left open overnight turns to the new day |
| 20:50 | The battery ran down, most of all while a timer ran | Found by measuring: with a timer running the screen was drawn 60 times a second for the moving background, and three clocks redrew whole cards each second, also out of sight. In the Android app the timer's notification keeps the app alive, so this and the open line to the server went on in the background. Now nothing ticks out of sight, the line is let go after a minute, and the background rests while a timer runs or 15 seconds after the last touch |
| 30 Dec 21:08 | The "Doing now" widget offered only six tags, and its list over the home screen twelve | **Android 3.3.1**: both offer every tag, the time-lost ones and one's own too, in the order of the app; the size is the same and the inside scrolls |
| 31 Dec 21:03 | "Optimize": what makes the app slow | **v2.8.1, Android 3.3.2**, each found by measuring. The Vaiṣṇava calendar was calculated on the page before the profile was read, so for the default city first and then again for the person's own, at every start; now once a month, beside the page, with the same result in all 28 cities. The tags' pictures were drawn anew at every start; now once. Analysis and Calendar fetched all days at every opening; now once in ten minutes. The sign-in and database code loads side by side |

## 1 January 2027: the store says no to the wrapper

| Time | Asked, or the problem | What was done |
|---|---|---|
| 05:07 | PhonePe Appstore rejected the first submission: "Your website is converted into an app" | It was the old web wrapper. **Android 3.4.0**: the real app can now be built with the store's package name and key (`store.yml`), a new person is offered the widget and the panel button on Today, and the store text begins with what only an Android app can do |
