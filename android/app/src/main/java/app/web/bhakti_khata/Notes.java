package app.web.bhakti_khata;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.graphics.drawable.Icon;
import android.net.Uri;
import android.os.Build;
import android.text.format.DateFormat;
import android.view.View;
import android.widget.RemoteViews;
import java.util.Date;
import org.json.JSONObject;

/** How the timer looks in the notification panel. */
final class Notes {
    private Notes() {}

    static final int ID = 108;
    private static final String CHANNEL = "timer";

    static int color(JSONObject t) {
        try { return Color.parseColor(t.optString("color", "#1b2a6b")); } catch (IllegalArgumentException e) { return 0xff1b2a6b; }
    }

    static String since(Context c, JSONObject t) {
        return Store.text(c, "since", "Since {t}").replace("{t}", DateFormat.getTimeFormat(c).format(new Date(t.optLong("start"))));
    }

    static String minutes(JSONObject t) {
        long m = Math.max(0, System.currentTimeMillis() - t.optLong("start")) / 60000;
        return m < 60 ? m + " min" : (m / 60) + "h " + (m % 60) + "m";
    }

    static PendingIntent broadcast(Context c, String action, String kind, String act, String id) {
        // the address makes each button's intent distinct
        Uri u = new Uri.Builder().scheme("bk").authority(action).appendPath("" + kind).appendPath("" + act).appendPath("" + id).build();
        Intent i = new Intent(c, TimerReceiver.class).setAction(action).setData(u).putExtra("kind", kind).putExtra("act", act).putExtra("id", id);
        return PendingIntent.getBroadcast(c, 0, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static PendingIntent openApp(Context c) {
        Intent i = new Intent(c, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_ACTIVITY_SINGLE_TOP);
        return PendingIntent.getActivity(c, 1, i, PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }

    static void channel(Context c, String id, String name, int importance) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm.getNotificationChannel(id) != null) return;
        NotificationChannel ch = new NotificationChannel(id, name, importance);
        ch.setShowBadge(false);
        nm.createNotificationChannel(ch);
    }

    /**
     * The running timer, like the phone's own clock: the tag's colour and icon, and a ticking clock.
     * Swiped away, it comes back at once with `ask`: save, discard or keep running.
     */
    static Notification timer(Context c, JSONObject t, boolean ask) {
        channel(c, CHANNEL, "Running timer", NotificationManager.IMPORTANCE_LOW);
        Bitmap icon = Store.icon(c, t);
        Notification.Builder b = new Notification.Builder(c, CHANNEL)
            .setSmallIcon(icon != null ? Icon.createWithBitmap(icon) : Icon.createWithResource(c, R.drawable.ic_stat))
            .setColor(color(t))
            // read by watches and by phones that show their own layout
            .setContentTitle(t.optString("label")).setContentText(since(c, t) + other(c, t))
            .setWhen(t.optLong("start")).setShowWhen(true).setUsesChronometer(true)
            .setStyle(new Notification.DecoratedCustomViewStyle())
            .setCustomContentView(view(c, t, R.layout.note_small, ask))
            .setCustomBigContentView(view(c, t, R.layout.note_big, ask))
            .setContentIntent(openApp(c))
            .setCategory(Notification.CATEGORY_PROGRESS)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            .setDeleteIntent(broadcast(c, "SWIPED", "", "", ""));
        if (Build.VERSION.SDK_INT >= 31) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        return b.build();
    }

    static RemoteViews view(Context c, JSONObject t, int layout, boolean ask) {
        boolean big = layout == R.layout.note_big;
        String id = t.optString("id");
        Bitmap icon = Store.icon(c, t);
        RemoteViews v = new RemoteViews(c.getPackageName(), layout);
        v.setInt(R.id.bg, "setColorFilter", color(t));
        if (icon != null) v.setImageViewBitmap(R.id.icon, icon); else v.setImageViewResource(R.id.icon, R.drawable.ic_timer);
        v.setTextViewText(R.id.title, ask && big ? Store.text(c, "askStop", "Stop the timer?") : t.optString("label"));
        v.setTextViewText(R.id.sub, ask && big ? t.optString("label") + " · " + since(c, t) : since(c, t) + other(c, t));
        LostWidget.clock(v, R.id.clock, t);
        v.setViewVisibility(R.id.row, ask ? View.GONE : View.VISIBLE);
        v.setViewVisibility(R.id.ask, ask ? View.VISIBLE : View.GONE);
        if (big) v.setTextViewText(R.id.stop, Store.text(c, "stopSave", "Stop and save"));
        v.setTextViewText(R.id.save, Store.text(c, "save", "Save"));
        v.setTextViewText(R.id.drop, Store.text(c, "discard", "Discard"));
        v.setTextViewText(R.id.keep, Store.text(c, "keep", "Keep running"));
        v.setOnClickPendingIntent(R.id.stop, broadcast(c, "STOP", "", "", id));
        v.setOnClickPendingIntent(R.id.save, broadcast(c, "STOP", "", "", id));
        v.setOnClickPendingIntent(R.id.drop, broadcast(c, "DISCARD", "", "", id));
        v.setOnClickPendingIntent(R.id.keep, broadcast(c, "KEEP", "", "", id));
        return v;
    }

    /** While time is being lost, an activity may be running too. */
    static String other(Context c, JSONObject t) {
        if (!t.optString("kind").equals("lost")) return "";
        JSONObject a = Store.find(c, false);
        return a == null ? "" : " · " + a.optString("label") + " " + minutes(a);
    }
}
