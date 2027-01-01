# Known gaps and what comes next

As of 26 December 2026. When something is done, move it to `HISTORY.md`.

## Needs the owner's decision

1. **Age and the free AI.** Google's terms for the Gemini API ([effective 23 March 2026](https://ai.google.dev/gemini-api/terms)) do not allow it in apps aimed at,
   or likely to be used by, people under 18, and ask for the paid service when users are in the EEA, Switzerland or the UK. The free
   service may also use what is sent to improve Google's products, and asks that no personal information be sent; our review sends reflections.
   Options: ask for 18+ before the first AI use; leave reflections out of the prompt; or use only Cloudflare's AI. Not legal advice.
2. **PhonePe review.** The web wrapper was rejected on 1 January 2027 ("Your website is converted into an app"). The real app is to be sent in its
   place: README, Store version, and `STORE_LISTING.md`. When it is live, change `ANDROID_APP` in `src/lib/version.js`.

## Will break as the app grows

3. **Website reminders above roughly 15 to 45 people.** Cloudflare's free plan allows
   [50 outside requests per run](https://developers.cloudflare.com/workers/platform/limits/). One run makes about 2, plus 1 for each person with reminders on, plus at least 2 more for
   each one who is due. People with the same wake time are due together, so about 16 of them fill one run. Calculated from the code, not measured.
   Ways out: move people to the Android app, spread users over several runs, or keep each day's wake and bed time on the profile so the day need not be read.
4. **Firestore's free 50,000 reads a day.** The same job reads each account 96 times a day. Analysis and Calendar read every day ever logged, once in ten minutes.
5. **AI limit** of 15 a day for each person, but the free Gemini quota is shared by everyone.

## Known, small

6. Analysis, the server's reminders and some sheets are still in English only.
7. A person with reminders on in both the website and the app gets each one twice. They must switch one off by hand.
8. A mentor can read the whole profile document, including the key used for "snooze". It allows only a snooze or a test message.
9. `public/sw.js` keeps old files of the website in its cache until the cache name changes.
10. GitHub warns that `actions/checkout@v4`, `setup-node@v4` and `setup-java@v4` are getting old. Raise them together, in both workflows.
11. `firestore.rules` and `worker/` need a hand deploy, and nothing shows whether the live ones match this repository.
12. Feedback and error reports are not removed with an account. The privacy page says so.
13. Getting up more than 90 minutes before the usual wake time in Profile still counts as yesterday, because the day turns over then (`logicalNow`).

## Built, but not yet confirmed

- On the owner's phone (26 December 2026): timer notification, widgets, reminders, screen time, Google sign-in, quick settings buttons and the story work.
- Not confirmed: phones of other makers, Android 13 and older, iPhone, tablets, story music on a real phone, starting a clock from the quick settings
  panel after the app was force-stopped, and all of it over several days.
- Battery use on a real phone after 3.3.0: measured only in a browser (drawing, timers), not as battery percent.
- The worker's latest changes (an activity before the wake time begins the day; one account's error no longer stops the others; AI works without a Gemini key) need `npx wrangler deploy`.

## Ideas, in the order suggested

| Idea | Note |
|---|---|
| App limit alert ("YouTube 30 minutes, japa still waiting") | screen-time access is already there |
| Do Not Disturb while the japa clock runs | needs a permission, so an explanation screen |
| Fingerprint lock | no permission dialog |
| Sleep and wake time suggested from when the phone was last and first used | from screen-time access; the person confirms |
| Clock in the status bar | Android 16 QPR1 and later; plain look only, so behind a switch |
| Story on Android as a short video with the music | larger work |
| Group for a bhakti-vṛkṣa | needs care with privacy and with point 4 |
| Merging the older Sadhna Card app | mentioned in the first plan, never started |

Rule from the first plan: add a feature after using the app for two or three weeks and feeling the need for it.
