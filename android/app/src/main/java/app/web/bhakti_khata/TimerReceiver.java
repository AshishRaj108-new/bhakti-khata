package app.web.bhakti_khata;

import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;

/** Taps on the widgets and the notification, reminders that are due, and the phone starting up. */
public class TimerReceiver extends BroadcastReceiver {
    @Override
    public void onReceive(Context c, Intent i) {
        String a = "" + i.getAction(), id = i.getStringExtra("id");
        switch (a) {
            case "START": Timers.start(c, i.getStringExtra("kind"), i.getStringExtra("act")); break;
            case "STOP": Timers.stop(c, id); break;
            case "DISCARD": Timers.discard(c, id); break;
            case "KEEP": Timers.keep(c); break;
            case "SWIPED": Timers.swiped(c); break;
            case "REMIND": Reminders.due(c); break;
            case "SNOOZE": Reminders.snooze(c, id); break;
            default: Timers.show(c); Reminders.schedule(c); // phone restarted or app updated
        }
    }
}
