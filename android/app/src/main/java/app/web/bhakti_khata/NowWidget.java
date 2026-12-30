package app.web.bhakti_khata;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.widget.RemoteViews;
import org.json.JSONArray;
import org.json.JSONObject;

/** "What are you doing now?": every tag to choose from, in a list that scrolls, and the running one with its clock. */
public class NowWidget extends AppWidgetProvider {
    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { refresh(c); }
    @Override public void onAppWidgetOptionsChanged(Context c, AppWidgetManager m, int id, Bundle o) { refresh(c); }

    static void refresh(Context c) {
        AppWidgetManager m = AppWidgetManager.getInstance(c);
        for (int id : m.getAppWidgetIds(new ComponentName(c, NowWidget.class))) {
            int[] s = LostWidget.size(m, id);
            boolean small = s[0] < 200 || s[1] < 110;
            m.updateAppWidget(id, small ? icon(c) : view(c));
            if (!small && Build.VERSION.SDK_INT < 31) m.notifyAppWidgetViewDataChanged(id, R.id.tags);
        }
    }

    /** One tap opens a small list of tags over the home screen. */
    static RemoteViews icon(Context c) {
        JSONObject t = Store.find(c, false);
        RemoteViews v = LostWidget.iconView(c, t, t != null ? Notes.color(t) : 0xff2b3f97, Store.text(c, "nowShort", "Doing now"));
        android.graphics.Bitmap icon = t == null ? null : Store.icon(c, t);
        if (icon != null) v.setImageViewBitmap(R.id.icon, icon); else v.setImageViewResource(R.id.icon, R.drawable.ic_now);
        Intent pick = new Intent(c, PickActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_CLEAR_TASK);
        v.setOnClickPendingIntent(R.id.root, !Store.prefs(c).getBoolean("ready", false) ? Notes.openApp(c)
            : PendingIntent.getActivity(c, 3, pick, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE));
        return v;
    }

    static RemoteViews view(Context c) {
        JSONObject t = Store.find(c, false);
        boolean ready = Store.prefs(c).getBoolean("ready", false);
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_now);
        v.setTextViewText(R.id.title, !ready ? Store.text(c, "open", "Open the app once to begin") : t != null ? t.optString("label") : Store.text(c, "ask", "What are you doing now?"));
        v.setViewVisibility(R.id.clock, t != null ? View.VISIBLE : View.GONE);
        v.setViewVisibility(R.id.stop, t != null ? View.VISIBLE : View.GONE);
        LostWidget.clock(v, R.id.clock, t);
        if (t != null) v.setOnClickPendingIntent(R.id.stop, Notes.broadcast(c, "STOP", "", "", t.optString("id")));
        v.setOnClickPendingIntent(R.id.head, Notes.openApp(c));
        // one intent for all tags; each cell adds which one it is, so the phone must be allowed to complete it
        Intent start = new Intent(c, TimerReceiver.class).setAction("START").putExtra("kind", "now");
        v.setPendingIntentTemplate(R.id.tags, PendingIntent.getBroadcast(c, 4, start, PendingIntent.FLAG_UPDATE_CURRENT | (Build.VERSION.SDK_INT >= 31 ? PendingIntent.FLAG_MUTABLE : 0)));
        if (Build.VERSION.SDK_INT < 31) v.setRemoteAdapter(R.id.tags, new Intent(c, TagList.class));
        else {
            JSONArray tags = tags(c);
            RemoteViews.RemoteCollectionItems.Builder all = new RemoteViews.RemoteCollectionItems.Builder().setViewTypeCount(1);
            for (int i = 0; i < tags.length(); i++) all.addItem(i, cell(c, tags.optJSONObject(i)));
            v.setRemoteAdapter(R.id.tags, all.build());
        }
        return v;
    }

    /** Signed out: none. */
    static JSONArray tags(Context c) { return Store.prefs(c).getBoolean("ready", false) ? Store.tags(c) : new JSONArray(); }

    static RemoteViews cell(Context c, JSONObject tag) {
        JSONObject t = Store.find(c, false);
        boolean on = t != null && t.optString("act").equals(tag.optString("id"));
        int color = Notes.color(tag);
        RemoteViews v = new RemoteViews(c.getPackageName(), R.layout.widget_tag);
        v.setTextViewText(R.id.title, tag.optString("label"));
        v.setTextColor(R.id.title, on ? Color.WHITE : 0xff141a33);
        v.setInt(R.id.bg, "setColorFilter", on ? color : tint(color));
        v.setOnClickFillInIntent(R.id.cell, new Intent().putExtra("act", tag.optString("id")));
        return v;
    }

    /** The tag's colour at 15% on white. */
    static int tint(int c) {
        return Color.rgb(255 - (255 - Color.red(c)) * 15 / 100, 255 - (255 - Color.green(c)) * 15 / 100, 255 - (255 - Color.blue(c)) * 15 / 100);
    }
}
