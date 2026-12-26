package app.web.bhakti_khata;

import android.app.AlarmManager;
import android.app.Notification;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.drawable.Icon;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * Block reminders, kept on the phone. The app hands over a list for the coming days
 * (src/lib/reminders.js); one alarm waits for the next of them, so nothing runs in between.
 */
final class Reminders {
    private Reminders() {}
    private static final String CHANNEL = "reminders";
    private static final long LATE = 2 * 3600 * 1000L; // older than this (phone was off): not worth showing

    static void schedule(Context c) {
        JSONArray all = Store.list(c, "reminders");
        long next = Long.MAX_VALUE, now = System.currentTimeMillis();
        for (int i = 0; i < all.length(); i++) next = Math.min(next, Math.max(now + 1000, all.optJSONObject(i).optLong("at")));
        AlarmManager am = c.getSystemService(AlarmManager.class);
        PendingIntent p = Notes.broadcast(c, "REMIND", "", "", "");
        if (next == Long.MAX_VALUE) am.cancel(p); else am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, next, p);
    }

    static synchronized void due(Context c) {
        JSONArray all = Store.list(c, "reminders"), left = new JSONArray();
        long now = System.currentTimeMillis();
        for (int i = 0; i < all.length(); i++) {
            JSONObject r = all.optJSONObject(i);
            if (r.optLong("at") > now) { left.put(r); continue; }
            if (now - r.optLong("at") > LATE) continue;
            if (r.optString("kind").equals("timer") && Store.main(c) == null) continue; // only if one is still running
            post(c, r);
        }
        Store.put(c, "reminders", left);
        schedule(c);
    }

    static synchronized void snooze(Context c, String reminder) {
        try {
            JSONObject r = new JSONObject(reminder);
            c.getSystemService(NotificationManager.class).cancel(r.optString("tag"), Notes.ID + 1);
            JSONArray all = Store.list(c, "reminders");
            all.put(r.put("at", System.currentTimeMillis() + 30 * 60000));
            Store.put(c, "reminders", all);
            schedule(c);
        } catch (JSONException e) { /* an old notification */ }
    }

    static void post(Context c, JSONObject r) {
        Notes.channel(c, CHANNEL, "Block reminders", NotificationManager.IMPORTANCE_HIGH);
        String tag = r.optString("tag", "bk");
        Intent open = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP).setData(new android.net.Uri.Builder().scheme("bk").authority("open").appendPath(tag).appendPath("" + r.optLong("at")).build()).putExtra("bk_open", r.toString());
        PendingIntent tap = PendingIntent.getActivity(c, 2, open, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = new Notification.Builder(c, CHANNEL)
            .setSmallIcon(R.drawable.ic_stat).setColor(0xff1b2a6b)
            .setContentTitle(r.optString("title")).setContentText(r.optString("body"))
            .setStyle(new Notification.BigTextStyle().bigText(r.optString("body")))
            .setCategory(Notification.CATEGORY_REMINDER).setContentIntent(tap).setAutoCancel(true);
        if (r.has("block")) {
            b.addAction(new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.ic_stat), Store.text(c, "logNow", "Log now"), tap).build());
            b.addAction(new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.ic_timer), Store.text(c, "later", "In 30 min"), Notes.broadcast(c, "SNOOZE", "", tag, r.toString())).build());
        }
        c.getSystemService(NotificationManager.class).notify(tag, Notes.ID + 1, b.build());
    }
}
