package app.web.bhakti_khata;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONObject;

/** "Something pulled me away": one tap starts the time-lost clock, one tap stops it. */
public class LostWidget extends AppWidgetProvider {
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { refresh(c); }
    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { refresh(c); }

    static void refresh(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (int id : m.getAppWidgetIds(new ComponentName(c, LostWidget.class))) m.updateAppWidget(id, size(m, id)[0] < 140 ? icon(c) : view(c));
    }

    /** Width and height in dp; as small as an app icon unless it was stretched. */
    static int[] size(AppWidgetManager m, int id) {
        Bundle o = m.getAppWidgetOptions(id);
        return new int[] { o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_WIDTH), o.getInt(AppWidgetManager.OPTION_APPWIDGET_MIN_HEIGHT) };
    }

    static PendingIntent tap(Context c, JSONObject t) {
        if (!Store.prefs(c).getBoolean("ready", false)) return Notes.openApp(c);
        return t != null ? Notes.broadcast(c, "STOP", "", "", t.optString("id")) : Notes.broadcast(c, "START", "lost", "", "");
    }

    static RemoteViews icon(Context c) {
        JSONObject t = Store.find(c, true);
        RemoteViews v = iconView(c, t, t != null ? 0xffe0445a : 0xff7a2e45, Store.text(c, "lostShort", "Time lost"));
        v.setImageViewResource(R.id.icon, t != null ? R.drawable.ic_stop : R.drawable.ic_timer);
        v.setOnClickPendingIntent(R.id.root, tap(c, t));
        return v;
    }

    /** The app-icon look: a coloured tile, and under it the name or, while a timer runs, its clock. */
    static RemoteViews iconView(Context c, JSONObject t, int color, String name) {
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_icon);
        v.setInt(R.id.bg, "setColorFilter", color);
        v.setTextViewText(R.id.title, name);
        v.setViewVisibility(R.id.title, t == null ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.clock, t == null ? View.GONE : View.VISIBLE);
        clock(v, R.id.clock, t);
        return v;
    }

    static RemoteViews view(Context c) {
        JSONObject t = Store.find(c, true);
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_lost);
        v.setInt(R.id.root, "setBackgroundResource", t != null ? R.drawable.w_lost_on : R.drawable.w_lost_off);
        v.setImageViewResource(R.id.icon, t != null ? R.drawable.ic_stop : R.drawable.ic_timer);
        v.setTextViewText(R.id.title, t != null ? Store.text(c, "lostRunning", "Time is being lost") : Store.text(c, "lostIdle", "Something pulled me away"));
        v.setViewVisibility(R.id.clock, t != null ? View.VISIBLE : View.GONE);
        clock(v, R.id.clock, t);
        v.setOnClickPendingIntent(R.id.root, tap(c, t));
        return v;
    }

    static void clock(RemoteViews v, int id, JSONObject t) {
        long gone = t == null ? 0 : Math.max(0, System.currentTimeMillis() - t.optLong("start"));
        v.setChronometer(id, SystemClock.elapsedRealtime() - gone, null, t != null);
    }
}
