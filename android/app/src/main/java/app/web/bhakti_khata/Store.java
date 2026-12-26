package app.web.bhakti_khata;

import android.content.Context;
import android.content.SharedPreferences;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import java.io.File;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/**
 * What the widgets and the notification need while the app itself is closed: the running timers,
 * the tags to offer, and a queue of taps the app has not saved yet. The account's data stays in
 * the web part of the app; nothing here is sent anywhere.
 */
final class Store {
    private Store() {}

    static SharedPreferences prefs(Context c) {
        return c.getApplicationContext().getSharedPreferences("bk", Context.MODE_PRIVATE);
    }

    static JSONArray list(Context c, String key) {
        try { return new JSONArray(prefs(c).getString(key, "[]")); } catch (JSONException e) { return new JSONArray(); }
    }

    static void put(Context c, String key, JSONArray v) { prefs(c).edit().putString(key, v.toString()).apply(); }

    static JSONArray timers(Context c) { return list(c, "timers"); }
    static JSONArray tags(Context c) { return list(c, "tags"); }
    static JSONArray queue(Context c) { return list(c, "queue"); }

    /** Text in the language chosen in the app, with an English fallback. */
    static String text(Context c, String key, String fallback) {
        try { return new JSONObject(prefs(c).getString("text", "{}")).optString(key, fallback); } catch (JSONException e) { return fallback; }
    }

    static JSONObject tag(Context c, String act) {
        JSONArray all = tags(c);
        for (int i = 0; i < all.length(); i++) {
            JSONObject t = all.optJSONObject(i);
            if (t != null && t.optString("id").equals(act)) return t;
        }
        return new JSONObject();
    }

    /** The timer to show first: time being lost, otherwise the current activity. */
    static JSONObject main(Context c) {
        JSONObject lost = find(c, true);
        return lost != null ? lost : find(c, false);
    }

    static JSONObject find(Context c, boolean lost) {
        JSONArray all = timers(c);
        for (int i = 0; i < all.length(); i++) {
            JSONObject t = all.optJSONObject(i);
            if (t != null && t.optString("kind").equals("lost") == lost) return t;
        }
        return null;
    }

    static File iconFile(Context c, String id) {
        File dir = new File(c.getFilesDir(), "tagicons");
        if (!dir.exists()) dir.mkdirs();
        return new File(dir, id.replaceAll("[^A-Za-z0-9_-]", "_") + ".png");
    }

    static Bitmap icon(Context c, JSONObject timer) {
        File f = iconFile(c, timer.optString("kind").equals("lost") ? "_lost" : timer.optString("act"));
        return f.exists() ? BitmapFactory.decodeFile(f.getPath()) : null;
    }
}
