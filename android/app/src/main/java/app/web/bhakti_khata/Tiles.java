package app.web.bhakti_khata;

import android.annotation.SuppressLint;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.drawable.Icon;
import android.os.Build;
import android.service.quicksettings.Tile;
import android.service.quicksettings.TileService;
import org.json.JSONObject;

/** The two buttons for the quick settings panel, next to Wi-Fi. They do what the two widgets do. */
final class Tiles {
    private Tiles() {}

    /** One tap starts the time-lost clock, one tap stops and saves it. */
    public static class Lost extends TileService {
        @Override public void onStartListening() { draw(this, true); }
        @Override public void onClick() {
            if (!ready(this)) { open(this, app(this)); return; }
            JSONObject t = Store.find(this, true);
            if (t != null) Timers.stop(this, t.optString("id")); else Timers.start(this, "lost", "");
            draw(this, true);
        }
    }

    /** Opens the small list of tags, where the running timer can be stopped too. */
    public static class Now extends TileService {
        @Override public void onStartListening() { draw(this, false); }
        @Override public void onClick() {
            Intent i = ready(this) ? new Intent(this, PickActivity.class) : app(this);
            if (isLocked()) unlockAndRun(() -> open(this, i)); else open(this, i);
        }
    }

    static boolean ready(Context c) { return Store.prefs(c).getBoolean("ready", false); }
    private static Intent app(Context c) { return new Intent(c, MainActivity.class); }

    @SuppressLint("StartActivityAndCollapseDeprecated")
    private static void open(TileService s, Intent i) {
        i.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TOP);
        if (Build.VERSION.SDK_INT >= 34) s.startActivityAndCollapse(PendingIntent.getActivity(s, 4, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        else s.startActivityAndCollapse(i);
    }

    static void draw(TileService s, boolean lost) {
        Tile tile = s.getQsTile();
        if (tile == null) return;
        JSONObject t = Store.find(s, lost);
        String name = lost ? Store.text(s, "lostShort", s.getString(R.string.widget_lost)) : Store.text(s, "nowShort", s.getString(R.string.widget_now));
        Bitmap own = t == null || lost ? null : Store.icon(s, t);
        tile.setIcon(own != null ? Icon.createWithBitmap(own) : Icon.createWithResource(s, t != null && lost ? R.drawable.ic_stop : lost ? R.drawable.ic_timer : R.drawable.ic_now));
        tile.setLabel(t != null && !lost ? t.optString("label", name) : name);
        tile.setState(t != null ? Tile.STATE_ACTIVE : Tile.STATE_INACTIVE);
        if (Build.VERSION.SDK_INT >= 29) tile.setSubtitle(t == null ? null : gone(System.currentTimeMillis() - t.optLong("start")));
        tile.updateTile();
    }

    /** As the panel shows it when it is opened: "25 min", "1 h 05". */
    static String gone(long ms) {
        long m = Math.max(0, ms) / 60000;
        return m < 60 ? m + " min" : m / 60 + " h " + (m % 60 < 10 ? "0" : "") + m % 60;
    }
}
