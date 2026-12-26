package app.web.bhakti_khata;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.os.SystemClock;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONObject;

/** "Something pulled me away": one tap starts the time-lost clock, one tap stops it. */
public class LostWidget extends AppWidgetProvider {
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { refresh(c); }

    static void refresh(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        ComponentName me = new ComponentName(c, LostWidget.class);
        if (m.getAppWidgetIds(me).length > 0) m.updateAppWidget(me, view(c));
    }

    static RemoteViews view(Context c) {
        JSONObject t = Store.find(c, true);
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_lost);
        v.setInt(R.id.root, "setBackgroundResource", t != null ? R.drawable.w_lost_on : R.drawable.w_lost_off);
        v.setImageViewResource(R.id.icon, t != null ? R.drawable.ic_stop : R.drawable.ic_timer);
        v.setTextViewText(R.id.title, t != null ? Store.text(c, "lostRunning", "Time is being lost") : Store.text(c, "lostIdle", "Something pulled me away"));
        v.setViewVisibility(R.id.clock, t != null ? View.VISIBLE : View.GONE);
        clock(v, R.id.clock, t);
        boolean ready = Store.prefs(c).getBoolean("ready", false);
        PendingIntent tap = !ready ? Notes.openApp(c) : t != null ? Notes.broadcast(c, "STOP", "", "", t.optString("id")) : Notes.broadcast(c, "START", "lost", "", "");
        v.setOnClickPendingIntent(R.id.root, tap);
        return v;
    }

    static void clock(RemoteViews v, int id, JSONObject t) {
        long gone = t == null ? 0 : Math.max(0, System.currentTimeMillis() - t.optLong("start"));
        v.setChronometer(id, SystemClock.elapsedRealtime() - gone, null, t != null);
    }
}
