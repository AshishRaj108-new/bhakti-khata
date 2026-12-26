package app.web.bhakti_khata;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Taps on the widgets and the notification, and the phone starting up. */
public class TimerReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        String a = i.getAction();
        if ("START".equals(a)) Timers.start(c, i.getStringExtra("kind"), i.getStringExtra("act"));
        else if ("STOP".equals(a)) Timers.stop(c, i.getStringExtra("id"));
        else Timers.show(c); // swiped away, phone restarted or app updated: show what is running
    }
}
