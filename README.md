# Bhakti Khata

A daily sādhana ledger, reviewed every Ekādaśī. Based on Amarendra Prabhu’s class *“Where Is Your Time Going? An Ekādaśī Self-Check”* and the teachings of Śrīla Prabhupāda.

> **Working on this project, or asking an AI to?** Start with [AGENTS.md](AGENTS.md). It leads to the list of everything that exists
> ([docs/FEATURES.md](docs/FEATURES.md)), why it is so ([docs/DECISIONS.md](docs/DECISIONS.md)), how it was made
> ([docs/HISTORY.md](docs/HISTORY.md)) and what comes next ([docs/NEXT.md](docs/NEXT.md)).

## Features

The main ones; the full list is in [docs/FEATURES.md](docs/FEATURES.md).


- **Five time blocks a day.** The day is split into four-hour blocks from your wake-up time, plus a final block until bedtime. **A push notification arrives as each block ends.** Tapping it opens that block, and logging takes about 30 seconds. You can also snooze it for 30 minutes.
- **Activity logging** in four categories: Devotion (japa, hearing, reading, service, kirtan, temple), Duties, Body care and Time lost. **Add your own tags or remove ones you don’t use** (in a block, tap *Edit tags*, or go to Profile → Activity tags). Time adjusts in **±5-minute steps**, and you can also type the minutes.
- **Lectures**: log every class you heard, with speaker (Śrīla Prabhupāda or any other speaker), title, scripture reference, minutes and one key learning.
- **Name the day** (optional): a short title for each day, shown in the calendar and used in reviews.
- **Vaiṣṇava calendar for your location** (Roorkee by default, or any city / GPS): tithi, pakṣa and Gauḍīya month every day, sunrise time, **Ekādaśī** (with its name, Dvādaśī rules and break-fast date) and major **festivals** such as Gaura Pūrṇimā, Janmāṣṭamī, Rādhāṣṭamī, Śrīla Prabhupāda’s appearance and disappearance, Govardhana Pūjā and Gītā Jayantī. The calculation was checked against ISKCON’s published 2025 calendar. Dates you add yourself always count too.
- **Verse of the day**: a Sanskrit verse from Śrīla Prabhupāda’s books with its meaning in brief, and a link to his full translation and purport on vedabase.io.
- **Log time lost**: record a trigger (friends, phone, dwelling on the past, money talk, anger, laziness, overeating) the moment you notice it.
- **Japa**: rounds, finish time (5★ before 7 am, 4★ before 10 am …) and quality of attention.
- **Daily reflection**: a journal entry, how you responded to harshness (“stones or fruit”), and “I wish I had…”.
- **Analysis**
  - **Fortnight (Ekādaśī to Ekādaśī)**: a heatmap of days × blocks, your **anchor** block, top triggers, *what’s going well* and *where to improve* with a concrete next step, a check of last fortnight’s resolutions, and new resolutions.
  - **Month**: the full report for a month, with changes against the previous month.
  - **All time**: month-by-month trends for devotion, time lost, wake-up time, rounds and 5★ japa days.
  - **AI review, two ways**: *Free AI review* (Google Gemini free tier, through your own worker) or *Copy prompt* for Claude or any assistant, then paste the answer back. **Every review is saved with your data**, and the next review automatically includes your last two, so the feedback builds on itself over time.
- **Photos**: Śrīla Prabhupāda’s photo on the home screen and your own profile photo. You upload both; they are saved to your account.
- **Design**: Kṛṣṇa-inspired theme (śyāma blue, peacock teal, Vṛndāvana gold, an original peacock-feather illustration) with smooth animations throughout. Animations respect the phone’s “reduce motion” setting.
- **Mentor access**: a mentor signs in with their email and can view your logs and reviews (read-only).
- **Sign in anywhere**: Google sign-in, or email and password with *forgot password*. Open the app link on any phone or computer and your data is there.
- **History**: a calendar of every day with Ekādaśī and festival markers. Data is kept permanently, syncs across devices, works offline, and can be exported as JSON.
- Installable on Android and iPhone (PWA).

## Cost: ₹0 per month

| Purpose | Service | Plan |
|---|---|---|
| Sign-in (email and Google) | Firebase Authentication | Spark (free) |
| Database | Cloud Firestore | Spark (free): 1 GB, 50k reads and 20k writes per day |
| Hosting | Firebase Hosting | Spark (free) |
| Push notifications | Firebase Cloud Messaging | Free |
| Reminder scheduler (every 15 min) | Cloudflare Workers + Cron Triggers | Free: 100k requests per day |
| Free AI review | Google Gemini API, free tier | Free (no card); Google may use free-tier requests to improve its products |

You don’t need the Blaze plan or a credit card. A custom domain (e.g. `bhaktikhata.in`) is optional.

## Try it locally (demo mode)

```bash
npm install
npm run dev
```

Until `src/config.js` is filled in, the app runs in **demo mode** and stores data only in the browser. On the sign-in page choose **Try the demo** to see every chart populated.

---

## Deployment (about 30–40 minutes, one time)

### 0. Prerequisites
- **Node.js LTS** from https://nodejs.org
- A Google account (for Firebase) and a free Cloudflare account (https://dash.cloudflare.com/sign-up)
- Run `npm install` in this folder.

### 1. Create the Firebase project
1. Go to https://console.firebase.google.com and choose **Add project**. Analytics is optional.
2. Click the **Web (`</>`)** icon, name the app, and choose **Register app**.
3. Copy the values of `firebaseConfig` into **`src/config.js`**.
4. Put your project ID into **`.firebaserc`**.

### 2. Enable sign-in
Go to **Build → Authentication → Sign-in method** and enable **Email/Password** and **Google**.

### 3. Create the database
Go to **Build → Firestore Database → Create database**, choose location **asia-south1 (Mumbai)**, then **Start in production mode**. The security rules in this repository are deployed in step 5.

### 4. Push notification key
Go to **Project settings → Cloud Messaging → Web Push certificates → Generate key pair**. Paste the key into `VAPID_KEY` in `src/config.js`.

### 5. Deploy the app
```bash
npm install -g firebase-tools
firebase login
npm run build
firebase deploy
```
The app is now live at `https://<project-id>.web.app`.

### 6. Deploy the reminder service (Cloudflare Worker)
1. In Firebase, go to **Project settings → Service accounts → Generate new private key**. Save the file as `worker/service-account.json`.
   **Keep this file secret.** Never commit it or put it in the app. It is already excluded by `.gitignore`.
2. Set `FIREBASE_PROJECT_ID` in `worker/wrangler.toml`.
3. Run:
   ```bash
   cd worker
   npx wrangler login
   npx wrangler secret put SERVICE_ACCOUNT < service-account.json
   npx wrangler deploy
   ```
   Wrangler prints the worker URL, e.g. `https://bhakti-khata-reminders.<you>.workers.dev`.
4. **(Optional) Free AI review.** Create a free API key at https://aistudio.google.com/apikey, then run `npx wrangler secret put GEMINI_API_KEY` and paste it. If Google retires the default model, copy a current model ID from AI Studio into `GEMINI_MODEL` in `wrangler.toml`. Each user can request up to 15 AI reviews a day.
5. Put the worker URL in two places:
   - `worker/wrangler.toml` → `SELF_URL`, then run `npx wrangler deploy` again
   - `src/config.js` → `WORKER_URL`
6. Rebuild and redeploy the app: `cd .. && npm run build && firebase deploy`.
7. Open the worker URL in a browser. It should say *“reminder service is running”*.

### 7. On your phone
- **Android**: open the app URL in Chrome, then choose **⋮ → Install app**.
- **iPhone (iOS 16.4+)**: open the URL in Safari, choose **Share → Add to Home Screen**, then open the app from the home-screen icon. Push notifications only work this way on iOS.
- In the app, open **Profile** and:
  1. Choose **Enable reminders**, then **Send test**.
  2. Choose your **Location** (Roorkee is the default). Ekādaśī and festivals are then calculated automatically. You can also add your temple’s dates.
  3. Upload **Śrīla Prabhupāda’s photo** and **your own photo**.
  4. Optionally add your **mentor’s email**.

---

## Reminder schedule (example: wake 4:00 am, bed 9:30 pm)

| Time | Reminder |
|---|---|
| 8:00 am | Log 4–8 am |
| 12:00 pm | Log 8 am–12 pm |
| 4:00 pm | Log 12–4 pm |
| 8:00 pm | Log 4–8 pm |
| 9:10 pm | Night block, japa and reflection |
| Ekādaśī, 30 min after wake-up | Open the fortnight review |

- No reminder is sent if the block is already logged.
- Open earlier blocks are mentioned in the next reminder.
- Changing your wake-up time or bedtime shifts all reminders automatically.

## Mentor access
1. The devotee enters the mentor’s email in **Profile → Mentor**.
2. The mentor signs in with that email (Google sign-in, or a verified email address), then opens **Profile → Mentor**.

## Troubleshooting
- **No notifications**: use **Profile → Reminders → Send test**. On iPhone the app must be opened from the home-screen icon. On Android, allow Chrome in the battery-saver settings.
- **“permission-denied”**: run `firebase deploy` again so that the Firestore rules are deployed.
- **Google sign-in popup closes**: check **Authentication → Settings → Authorized domains**.
- **Worker logs**: `cd worker && npx wrangler tail`
- **Worker tests**: `cd worker && npm test`

## Project structure

See "How it is built" in [AGENTS.md](AGENTS.md), and [docs/FEATURES.md](docs/FEATURES.md) for the file behind each feature.

## Copyright note
Śrīla Prabhupāda’s books and photographs are © The Bhaktivedanta Book Trust. The app therefore contains the original Sanskrit verses (public domain) with short summaries in its own words, and links to vedabase.io for Śrīla Prabhupāda’s translations and purports. Users upload their own photos.

## Calendar note
Ekādaśī and festival dates are calculated from sunrise and tithi at your location, following the Vaiṣṇava rule for Daśamī at aruṇodaya. They were checked against ISKCON Bengaluru’s published 2025 calendar. Rare edge cases (such as some Mahādvādaśīs) can differ, so the app asks you to confirm with your local temple calendar. Dates you add manually always apply.

## Automatic deploy (GitHub Actions)

Every push to `main` runs the worker logic tests, builds the app and publishes it to Firebase Hosting
(`.github/workflows/deploy.yml`). If a test or the build fails, nothing is published and GitHub emails you.

One-time setup:
1. Google Cloud console → IAM & Admin → Service accounts (project `bhakti-khata`) → Create service account,
   name `github-deploy`, role **Firebase Hosting Admin** (also add **API Keys Viewer** and **Service Account User**).
2. Open it → Keys → Add key → JSON. A file downloads. Never commit it.
3. GitHub repo → Settings → Secrets and variables → Actions → New repository secret:
   name `FIREBASE_SERVICE_ACCOUNT`, value: the whole JSON file's text. Then delete the file from your computer.

Firestore rules and the Cloudflare worker are still deployed by hand (`firebase deploy --only firestore`, `cd worker && npx wrangler deploy`).

## Feedback and error reports

Feedback from Profile and automatic error reports are written to the `feedback` and `errorReports`
collections. The app can only create them; read them in the Firebase console → Firestore.

## Android app (test version)

The folder `android/` wraps the same screens in a real Android app and adds what a website cannot: a timer
notification, widgets, quick settings buttons, reminders without internet and screen time.
Every push to `main` that changes the app builds it on GitHub (`.github/workflows/android.yml`). The newest APK is always at
`https://github.com/AshishRaj108-new/bhakti-khata/releases/download/beta/Bhakti-Khata-Beta.apk`.

One-time setup, in Settings > Secrets and variables > Actions:

- `ANDROID_KEYSTORE_BASE64`: the signing key as text
- `ANDROID_KEYSTORE_PASSWORD`: its password

Never commit the key or its password. Without the same key, phones refuse to update an installed app.
Google sign-in also needs the key's SHA-1 in Firebase (Project settings > Your apps > Android).

### Store version

The same app with the store's package name, `app.web.bhakti_khata.twa`, and the store's own key. It is built only by hand:
Actions > **Store app** > Run workflow. The file is then at
`https://github.com/AshishRaj108-new/bhakti-khata/releases/download/store/Bhakti-Khata-Store.apk`.
Three more secrets, from `android-package/` on the owner's computer (never in the repository): `STORE_KEYSTORE_BASE64` (the file
`signing.keystore` as text), `STORE_KEYSTORE_PASSWORD` and `STORE_KEY_PASSWORD` (both in `signing-key-info.txt`).
In Firebase, add an Android app with that package name and the SHA-1 of the store key, `FB:CC:7C:D9:85:28:EB:0C:F3:11:64:1C:E2:A9:82:30:EB:69:2C:DC`.
