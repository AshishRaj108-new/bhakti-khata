# Bhakti Khata: store listing

Copy these into the PhonePe Appstore developer portal.

**App name:** Bhakti Khata

**Package ID (use the same everywhere, it can never change):** `app.web.bhakti_khata.twa`

**Category:** Lifestyle (or Productivity)

**Short description (max 80 characters):**
Japa and time tracker: timer widgets, reminders and a daily sādhana ledger.

**Full description:**

Bhakti Khata helps you see honestly where your day goes, and offer more of it to Kṛṣṇa.

Made for your Android phone:
• Home screen widgets: start and stop a timer without opening the app.
• Buttons in the quick settings panel, next to Wi-Fi.
• The running timer stays in your notifications with a ticking clock and a Stop button.
• Reminders after every block of the day, kept on the phone, so they come without internet.
• Screen time: see how much of the day went to the phone. Only if you allow it.
• Voice typing: say what you did and it is written into your day.

Your day, honestly:
• Five 4-hour blocks from the moment you wake up, inspired by the Ekādaśī self-check taught by Amarendra Dāsa.
• Japa mala: your rounds against your vow, and how attentive you were.
• A 24-hour dial that shows every minute in its colour. One moment is never counted twice.
• Time-lost stopwatch for calls, visitors and scrolling.
• Lectures heard, one key learning, a daily śloka and a to-do list.

Every month and every Ekādaśī:
• Graphs of devotion, time lost, wake-up time and japa, and your month as a story.
• An AI review, written like a kind mentor, only when you ask for it.
• Vaiṣṇava calendar for your city with Ekādaśī and festivals.

English, Hindi and Hinglish. Free, no ads, no tracking. Your data stays in your own account.

**Note to the reviewer (use it where the form has a place for one):**

The first submission was a web wrapper. This version replaces it with a real Android app. Its screens are inside the app and it does what a website cannot:
1. Two home screen widgets: long-press the home screen > Widgets > Bhakti Khata.
2. Two quick settings buttons: Profile > Notifications in the app, or edit the quick settings panel.
3. A foreground service that shows the running timer in the notification panel with a Stop button: on Today, tap an activity under "Doing now".
4. Reminders scheduled on the phone, also after a restart.
5. Screen time through Usage Access, after a consent screen.
No account is needed to try it: choose "Try the demo" on the first screen.

**Privacy policy URL:** https://bhakti-khata.web.app/privacy.html

**Website:** https://bhakti-khata.web.app

**Support / contact:** https://github.com/AshishRaj108-new/bhakti-khata/issues

**Graphics (in `public/store/`):**
- App icon 512×512: `public/icon-512.png`
- Feature graphic 1024×500: `public/store/feature-graphic.png`
- Phone screenshots: first three taken on a real phone (home screen with the widgets, notification panel with a running timer,
  the list that the "Doing now" icon opens), then `public/store/screen-1.png` … `screen-4.png` (1080×1920). The first three show at once that this is not a website.
