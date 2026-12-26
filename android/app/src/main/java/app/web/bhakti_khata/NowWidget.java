package app.web.bhakti_khata;

import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.graphics.Color;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

/** "What are you doing now?": six tags to choose from, and the running one with its clock. */
public class NowWidget extends AppWidgetProvider {
    private static final int[] BOX = { R.id.t0, R.id.t1, R.id.t2, R.id.t3, R.id.t4, R.id.t5 };
    private static final int[] BG = { R.id.b0, R.id.b1, R.id.b2, R.id.b3, R.id.b4, R.id.b5 };
    private static final int[] NAME = { R.id.n0, R.id.n1, R.id.n2, R.id.n3, R.id.n4, R.id.n5 };

    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { refresh(c); }

    static void refresh(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        ComponentName me = new ComponentName(c, NowWidget.class);
        if (m.getAppWidgetIds(me).length > 0) m.updateAppWidget(me, view(c));
    }

    static RemoteViews view(Context c) {
        JSONObject t = Store.find(c, false);
        JSONArray tags = Store.tags(c);
        boolean ready = Store.prefs(c).getBoolean("ready", false);
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_now);
        v.setTextViewText(R.id.title, !ready ? Store.text(c, "open", "Open the app once to begin") : t != null ? t.optString("label") : Store.text(c, "ask", "What are you doing now?"));
        v.setViewVisibility(R.id.clock, t != null ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.stop, t != null ? View.VISIBLE : View.GONE);
        LostWidget.clock(v, R.id.clock, t);
        if (t != null) v.setOnClickPendingIntent(R.id.stop, Notes.broadcast(c, "STOP", "", "", t.optString("id")));
        v.setOnClickPendingIntent(R.id.head, Notes.openApp(c));
        for (int i = 0; i < BOX.length; i++) {
            JSONObject tag = ready && i < tags.length() ? tags.optJSONObject(i) : null;
            v.setViewVisibility(BOX[i], tag == null ? View.INVISIBLE : View.VISIBLE);
            if (tag == null) continue;
            boolean on = t != null && t.optString("act").equals(tag.optString("id"));
            int color = Notes.color(tag);
            v.setTextViewText(NAME[i], tag.optString("label"));
            v.setTextColor(NAME[i], on ? Color.WHITE : 0xff141a33);
            v.setInt(BG[i], "setColorFilter", on ? color : tint(color));
            v.setOnClickPendingIntent(BOX[i], Notes.broadcast(c, "START", "now", tag.optString("id"), ""));
        }
        return v;
    }

    /** The tag's colour at 15% on white. */
    private static int tint(int c) {
        return Color.rgb(255 - (255 - Color.red(c)) * 15 / 100, 255 - (255 - Color.green(c)) * 15 / 100, 255 - (255 - Color.blue(c)) * 15 / 100);
    }
}
