package app.web.bhakti_khata;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.drawable.Icon;
import android.media.session.MediaSession;
import android.net.Uri;
import android.os.Build;
import android.text.format.DateFormat;
import java.util.Date;
import org.json.JSONObject;

/** The timer's notification, in two forms. */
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

    /** The tag's white icon on a disc of its colour. */
    static Bitmap disc(Context c, JSONObject t, int size) {
        Bitmap out = Bitmap.createBitmap(size, size, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(out);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
        p.setColor(color(t));
        cv.drawCircle(size / 2f, size / 2f, size / 2f, p);
        Bitmap icon = Store.icon(c, t);
        float m = size * 0.24f;
        if (icon != null) cv.drawBitmap(icon, null, new RectF(m, m, size - m, size - m), p);
        return out;
    }

    private static Notification.Builder base(Context c, JSONObject t) {
        NotificationManager nm = c.getSystemService(NotificationManager.class);
        if (nm.getNotificationChannel(CHANNEL) == null) {
            NotificationChannel ch = new NotificationChannel(CHANNEL, "Running timer", NotificationManager.IMPORTANCE_LOW);
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
        Bitmap icon = Store.icon(c, t);
        Notification.Builder b = new Notification.Builder(c, CHANNEL)
            .setSmallIcon(icon != null ? Icon.createWithBitmap(icon) : Icon.createWithResource(c, R.drawable.ic_stat))
            .setLargeIcon(disc(c, t, 192))
            .setColor(color(t))
            .setContentIntent(openApp(c))
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setVisibility(Notification.VISIBILITY_PUBLIC)
            // if Android still lets it be swiped, it is shown again at once
            .setDeleteIntent(broadcast(c, "REPOST", "", "", ""));
        if (Build.VERSION.SDK_INT >= 31) b.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE);
        b.addAction(new Notification.Action.Builder(Icon.createWithResource(c, R.drawable.ic_stop), Store.text(c, "stop", "Stop"),
            broadcast(c, "STOP", "", "", t.optString("id"))).build());
        return b;
    }

    /** With a ticking clock. Android 13 and older never let it be swiped away. */
    static Notification plain(Context c, JSONObject t) {
        String other = other(c, t);
        return base(c, t)
            .setContentTitle(t.optString("label"))
            .setContentText(since(c, t) + other)
            .setWhen(t.optLong("start")).setShowWhen(true).setUsesChronometer(true)
            .build();
    }

    /** As a media card: the one kind that Android 14 and newer keep until it is stopped. */
    static Notification card(Context c, JSONObject t, MediaSession session) {
        return base(c, t)
            .setContentTitle(t.optString("label") + " · " + minutes(t))
            .setContentText(since(c, t) + other(c, t))
            .setShowWhen(false)
            .setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken()).setShowActionsInCompactView(0))
            .build();
    }

    /** While time is being lost, an activity may be running too. */
    static String other(Context c, JSONObject t) {
        if (!t.optString("kind").equals("lost")) return "";
        JSONObject a = Store.find(c, false);
        return a == null ? "" : " · " + a.optString("label") + " " + minutes(a);
    }
}
