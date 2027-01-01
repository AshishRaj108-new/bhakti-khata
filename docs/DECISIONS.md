# Why it is the way it is

## Decided, and still in force

| Decision | Why |
|---|---|
| Free for ever, about ₹0 a month, ₹300 at the very most | the owner's budget; so Firebase Spark, Cloudflare Free, Gemini free tier |
| PhonePe Appstore, not Google Play | the Play registration fee |
| One code base for website and app, through Capacitor | every screen stays the same, and one push updates both |
| GitHub builds the APK | the owner's laptop does not need several GB of Android tools |
| A test app beside the store app (`.beta`) | nobody's installed app is put at risk; both can be on one phone |
| The Android app reminds from the phone itself | works offline, and does not load the free server |
| Icon-size widgets (1×1) | the first ones were too large on the home screen |
| A swiped timer comes back and asks | since Android 14 an app cannot fully prevent the swipe; ending the clock silently would lose time |
| Screen time only after an explanation and a yes | store policy asks for consent before personal data leaves the phone; it also reaches the mentor and the AI review, which people should know |
| The story's time-lost page has no share button | it is for the person, not for show |
| Story music through Web Audio | an `<audio>` element makes Android show a song card |
| Danger zone apart from Sign out | deleting an account must not be one slip away |
| Suggestions behind a button, with an off switch | the Today page had become crowded |
| The app speaks professional English by default, with Hindi and Hinglish | the owner's wish; most users are in India |
| The 24-hour dial keeps its look: thick ring, gold hand, list beside it | the owner compared it with eight other designs on 26 December 2026 and kept it |
| An activity before the wake time begins the day | whoever logged something was awake; leaving it out lost two hours of japa on 29 December 2026 |
| The calendar is calculated in a worker, and only when the city is known | on the page it froze a slow phone for more than a second, at every start for anyone with an own city |
| The background moves only for 15 seconds after a touch, and not while a timer runs | it drew the screen 60 times a second and emptied the battery |
| Verses in Sanskrit, meaning in our own words, link to vedabase.io | BBT owns the translations and photographs |

## Tried and dropped: do not bring back without a new reason

| What | When | Why it went |
|---|---|---|
| Timer on Android's media card, which cannot be swiped | 26 Dec 2026 | it looked like a song playing |
| Tilak on the opening screen | 13 Dec 2026 | the owner prefers the peacock feather there; the tilak stays as the app icon |
| Blur behind moving parts | 24 Dec 2026 | it made older phones stutter |
| Large widgets as the default size | 26 Dec 2026 | took too much of the home screen; still there when stretched |
| Dīpāvalī in the festival list | 26 Dec 2026 | our calculation gave it a day late |
| Several activity clocks at once | 13 Dec 2026 | the same hour was counted more than once |
| Web wrapper (TWA) as the final app | 26 Dec 2026 | it cannot offer widgets, tiles or a proper timer notification; PhonePe rejected it on 1 January 2027 for being a website |

## Traps already fallen into

| Trap | What to do |
|---|---|
| Version number inside a `.gradle` file | GitHub's download cache is thrown away on each change; keep it in `android/version.txt` |
| Maven answers "429 Too Many Requests" | wait and retry; `--refresh-dependencies` makes it worse. The test library now retries by itself |
| Capacitor's command-line tool needs Node 24 | not needed: `scripts/android-web.mjs` does its work |
| Gemini retires model names | the worker tries a list in order, then Cloudflare's own AI |
| A Gemini key pasted with quotes or spaces | the worker trims it |
| Buttons that wait for the server look stuck on a weak connection | `quick()` in `store.js` |
| Two popups in a row closed each other through the back button | `useBackClose` in `ui.jsx` checks whose turn it is |
| Notepad adds `.txt` to new files | check with `dir` |
| A phone shows the old website after an update | close it fully and open it again |
| Live Updates (the clock in Android 16's status bar) refuse custom layouts | it would need a second, plain notification style |
| A running timer keeps the Android app alive in the background, with everything that repeats in its web page | repeat only through `whileVisible()` in `calm.js`; the server line rests by itself in `store.js` |
| Android's `shadowOf` in Robolectric fails with compileSdk 37 | use `Shadow.extract` |
