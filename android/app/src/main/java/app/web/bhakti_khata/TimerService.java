package app.web.bhakti_khata;

import android.app.Notification;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.content.pm.ServiceInfo;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.SystemClock;
import org.json.JSONException;
import org.json.JSONObject;

/** Keeps the running timer in the notification panel until it is stopped. Plays no sound. */
public class TimerService extends Service {
    private final Handler handler = new Handler(Looper.getMainLooper());
    private final Runnable tick = this::draw;
    private MediaSession session;
    private BroadcastReceiver screen;

    @Override public IBinder onBind(Intent i) { return null; }

    @Override
    public void onCreate() {
        super.onCreate();
        // the minutes are refreshed the moment the screen comes on
        screen = new BroadcastReceiver() { @Override public void onReceive(Context c, Intent i) { draw(); } };
        registerReceiver(screen, new IntentFilter(Intent.ACTION_SCREEN_ON));
    }

    @Override
    public int onStartCommand(Intent i, int flags, int startId) {
        draw();
        return START_STICKY;
    }

    private void draw() {
        handler.removeCallbacks(tick);
        JSONObject t = Store.main(this);
        boolean none = t == null;
        if (none) {
            // Android requires a started service to show itself once, even if it stops at once
            try { t = new JSONObject().put("label", "Bhakti Khata").put("start", System.currentTimeMillis()); } catch (JSONException e) { stopSelf(); return; }
        }
        boolean card = !none && Build.VERSION.SDK_INT >= 34 && Store.prefs(this).getBoolean("pin", true);
        Notification n = card ? Notes.card(this, t, session(t)) : Notes.plain(this, t);
        if (!card) release();
        if (Build.VERSION.SDK_INT >= 29) startForeground(Notes.ID, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PLAYBACK);
        else startForeground(Notes.ID, n);
        if (none) { stopForeground(STOP_FOREGROUND_REMOVE); stopSelf(); return; }
        if (card) {
            long gone = Math.max(0, System.currentTimeMillis() - t.optLong("start"));
            handler.postDelayed(tick, 60000 - gone % 60000 + 200);
        }
    }

    private MediaSession session(JSONObject t) {
        if (session == null) {
            session = new MediaSession(this, "BhaktiKhata");
            session.setCallback(new MediaSession.Callback() {
                private void stopTimer() { JSONObject m = Store.main(TimerService.this); if (m != null) Timers.stop(TimerService.this, m.optString("id")); }
                @Override public void onPause() { stopTimer(); }
                @Override public void onStop() { stopTimer(); }
                // buttons on earphones must not stop a timer
                @Override public boolean onMediaButtonEvent(Intent i) { return true; }
            });
            session.setSessionActivity(Notes.openApp(this));
        }
        session.setMetadata(new MediaMetadata.Builder()
            .putString(MediaMetadata.METADATA_KEY_TITLE, t.optString("label") + " · " + Notes.minutes(t))
            .putString(MediaMetadata.METADATA_KEY_ARTIST, Notes.since(this, t) + Notes.other(this, t))
            .putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, Notes.disc(this, t, 256))
            .build());
        session.setPlaybackState(new PlaybackState.Builder()
            .setActions(PlaybackState.ACTION_PAUSE | PlaybackState.ACTION_STOP)
            .setState(PlaybackState.STATE_PLAYING, Math.max(0, System.currentTimeMillis() - t.optLong("start")), 1f, SystemClock.elapsedRealtime())
            .build());
        session.setActive(true);
        return session;
    }

    private void release() { if (session != null) { session.setActive(false); session.release(); session = null; } }

    @Override
    public void onDestroy() {
        handler.removeCallbacks(tick);
        unregisterReceiver(screen);
        release();
        super.onDestroy();
    }
}
