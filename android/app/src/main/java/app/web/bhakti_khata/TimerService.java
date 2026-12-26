package app.web.bhakti_khata;

import android.app.Notification;
import android.app.Service;
import android.content.Intent;
import android.content.pm.ServiceInfo;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import org.json.JSONException;
import org.json.JSONObject;

/** Keeps the running timer in the notification panel until it is stopped. */
public class TimerService extends Service {
    static volatile TimerService running;
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable again = this::draw;

    @Override public IBinder onBind(Intent i) { return null; }
    @Override public void onCreate() { super.onCreate(); running = this; }

    @Override
    public int onStartCommand(Intent i, int flags, int startId) {
        draw();
        return START_STICKY;
    }

    void draw() {
        handler.removeCallbacks(again);
        JSONObject t = Store.main(this);
        boolean none = t == null;
        if (none) {
            // Android requires a started service to show itself once, even if it stops at once
            try { t = new JSONObject().put("label", "Bhakti Khata").put("start", System.currentTimeMillis()); } catch (JSONException e) { stopSelf(); return; }
        }
        Notification n = Notes.timer(this, t, Timers.asking());
        if (Build.VERSION.SDK_INT >= 34) startForeground(Notes.ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE);
        else startForeground(Notes.ID, n);
        if (none) { stopForeground(STOP_FOREGROUND_REMOVE); stopSelf(); return; }
        // the clock ticks by itself; drawn again when the question is over, or for the second timer's minutes
        if (Timers.asking()) handler.postDelayed(again, Timers.askUntil - System.currentTimeMillis() + 50);
        else if (!Notes.other(this, t).isEmpty()) handler.postDelayed(again, 60000);
    }

    @Override
    public void onDestroy() {
        running = null;
        handler.removeCallbacks(again);
        super.onDestroy();
    }
}
