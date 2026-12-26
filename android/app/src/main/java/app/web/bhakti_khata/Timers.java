package app.web.bhakti_khata;

import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.util.Log;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Starting and stopping from the widget or the notification, even when the app is closed. */
final class Timers {
    private Timers() {}

    interface Listener { void onCommand(); }
    static volatile Listener listener; // the open app, if any

    static synchronized void start(Context c, String kind, String act) {
        boolean lost = "lost".equals(kind);
        JSONArray next = new JSONArray(), all = Store.timers(c);
        for (int i = 0; i < all.length(); i++) {
            JSONObject t = all.optJSONObject(i);
            if (t == null) continue;
            boolean tLost = t.optString("kind").equals("lost");
            if (lost && tLost) return; // already running
            if (!lost && !tLost) {
                if (t.optString("act").equals(act)) return; // already running
                continue; // one activity at a time: the app closes and saves the earlier one
            }
            next.put(t);
        }
        long now = System.currentTimeMillis();
        String id = "n" + Long.toString(now, 36);
        try {
            next.put(new JSONObject().put("id", id).put("kind", lost ? "lost" : "now").put("act", lost ? "" : act).put("start", now)
                .put("label", lost ? Store.text(c, "lost", "Time lost") : Store.tag(c, act).optString("label", act))
                .put("color", lost ? "#e0445a" : Store.tag(c, act).optString("color", "#1b2a6b")));
            queue(c, new JSONObject().put("type", "start").put("kind", lost ? "lost" : "now").put("act", lost ? "" : act).put("id", id).put("at", now));
        } catch (JSONException e) { return; }
        Store.put(c, "timers", next);
        show(c);
        tell();
    }

    /** Until when the notification asks "save, discard or keep running?" after it was swiped away. */
    static volatile long askUntil;

    static void swiped(Context c) { askUntil = System.currentTimeMillis() + 30000; show(c); }
    static void keep(Context c) { askUntil = 0; show(c); }
    static boolean asking() { return askUntil > System.currentTimeMillis(); }

    static void stop(Context c, String id) { end(c, id, "stop"); }
    /** Ends the timer without saving its time. */
    static void discard(Context c, String id) { end(c, id, "cancel"); }

    private static synchronized void end(Context c, String id, String how) {
        JSONArray next = new JSONArray(), all = Store.timers(c);
        JSONObject gone = null;
        for (int i = 0; i < all.length(); i++) {
            JSONObject t = all.optJSONObject(i);
            if (t == null) continue;
            if (t.optString("id").equals(id)) gone = t; else next.put(t);
        }
        if (gone == null) return;
        askUntil = 0;
        try {
            queue(c, new JSONObject().put("type", how).put("id", id).put("kind", gone.optString("kind")).put("at", System.currentTimeMillis()));
        } catch (JSONException e) { return; }
        Store.put(c, "timers", next);
        show(c);
        tell();
    }

    private static void queue(Context c, JSONObject cmd) throws JSONException {
        JSONArray q = Store.queue(c);
        cmd.put("cid", Long.toString(System.nanoTime(), 36));
        q.put(cmd);
        // written at once: a tap must survive the phone closing the app right after it
        Store.prefs(c).edit().putString("queue", q.toString()).commit();
    }

    private static void tell() { Listener l = listener; if (l != null) l.onCommand(); }

    /** Bring the notification and the widgets in line with the running timers. */
    static void show(Context c) {
        LostWidget.refresh(c);
        NowWidget.refresh(c);
        JSONObject t = Store.main(c);
        boolean on = Store.prefs(c).getBoolean("notes", true);
        Intent service = new Intent(c, TimerService.class);
        if (t == null || !on) {
            c.stopService(service);
            c.getSystemService(NotificationManager.class).cancel(Notes.ID);
            return;
        }
        if (TimerService.running != null) { TimerService.running.draw(); return; }
        try { c.startForegroundService(service); }
        catch (RuntimeException e) {
            // Android does not allow it at this moment (for example right after a restart)
            Log.w("BhaktiKhata", "service not allowed now, plain notification used", e);
            c.getSystemService(NotificationManager.class).notify(Notes.ID, Notes.timer(c, t, asking()));
        }
    }
}
