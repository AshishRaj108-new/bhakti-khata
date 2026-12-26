package app.web.bhakti_khata;

import static org.junit.Assert.*;

import android.app.Application;
import android.app.Notification;
import android.app.NotificationManager;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.view.View;
import android.widget.FrameLayout;
import android.widget.RemoteViews;
import android.widget.TextView;
import androidx.test.core.app.ApplicationProvider;
import java.io.File;
import java.io.FileOutputStream;
import org.json.JSONArray;
import org.json.JSONObject;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.Robolectric;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.android.controller.ServiceController;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.GraphicsMode;
import org.robolectric.shadow.api.Shadow;
import org.robolectric.shadows.ShadowApplication;
import org.robolectric.shadows.ShadowNotificationManager;
import org.robolectric.shadows.ShadowService;

@RunWith(RobolectricTestRunner.class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = 34, application = Application.class, qualifiers = "xhdpi")
public class TimersTest {
    private final Context c = ApplicationProvider.getApplicationContext();

    @Before
    public void account() throws Exception {
        JSONArray tags = new JSONArray();
        String[][] t = { { "japa", "Japa", "#0e8a83" }, { "shravan", "Hearing", "#0e8a83" }, { "pathan", "Reading", "#0e8a83" }, { "seva", "Service", "#0e8a83" }, { "padhai", "Study / Classes", "#4967cf" }, { "kaam", "Work", "#4967cf" } };
        for (String[] x : t) tags.put(new JSONObject().put("id", x[0]).put("label", x[1]).put("color", x[2]));
        Store.prefs(c).edit().putBoolean("ready", true).putString("tags", tags.toString()).putString("text", "{\"lost\":\"Time ja raha hai\",\"lostRunning\":\"Time ja raha hai\",\"lostIdle\":\"Kisi cheez ne dhyan kheench liya\",\"since\":\"{t} se\",\"stop\":\"Band karo\",\"ask\":\"Abhi kya kar rahe ho?\"}").commit();
    }

    private void tap(String action, String kind, String act, String id) {
        new TimerReceiver().onReceive(c, new Intent(action).putExtra("kind", kind).putExtra("act", act).putExtra("id", id));
    }

    private Notification shown() {
        Intent s = ((ShadowApplication) Shadow.extract(c)).peekNextStartedService();
        assertEquals(TimerService.class.getName(), s.getComponent().getClassName());
        ServiceController<TimerService> svc = Robolectric.buildService(TimerService.class, s).create().startCommand(0, 1);
        return ((ShadowService) Shadow.extract(svc.get())).getLastForegroundNotification();
    }

    @Test
    public void oneActivityAtATimeAndEveryTapIsQueued() throws Exception {
        tap("START", "now", "japa", "");
        tap("START", "now", "japa", ""); // again: nothing new
        tap("START", "now", "pathan", "");
        tap("START", "lost", "", "");
        assertEquals(2, Store.timers(c).length());
        assertEquals("pathan", Store.find(c, false).getString("act"));
        assertEquals("lost", Store.main(c).getString("kind"));
        tap("STOP", null, null, Store.main(c).getString("id"));
        assertEquals("pathan", Store.main(c).getString("act"));
        JSONArray q = Store.queue(c);
        assertEquals(4, q.length());
        assertEquals("stop", q.getJSONObject(3).getString("type"));
        assertEquals(q.getJSONObject(2).getString("id"), q.getJSONObject(3).getString("id"));
    }

    @Test
    public void theNotificationStaysWhileTheTimerRuns() {
        tap("START", "now", "japa", "");
        Notification n = shown();
        assertTrue((n.flags & Notification.FLAG_ONGOING_EVENT) != 0);
        assertNotNull(n.deleteIntent);
        assertEquals("Band karo", n.actions[0].title.toString());
        boolean card = android.os.Build.VERSION.SDK_INT >= 34;
        assertEquals(card, n.extras.get(Notification.EXTRA_MEDIA_SESSION) != null);
        assertEquals(!card, n.extras.getBoolean(Notification.EXTRA_SHOW_CHRONOMETER));
        assertTrue(n.extras.getString(Notification.EXTRA_TITLE).startsWith("Japa"));
    }

    @Test
    public void theServiceEndsWithTheTimer() throws Exception {
        tap("START", "now", "japa", "");
        ServiceController<TimerService> svc = Robolectric.buildService(TimerService.class).create().startCommand(0, 1);
        tap("STOP", null, null, Store.main(c).getString("id"));
        svc.startCommand(0, 2);
        assertTrue(((ShadowService) Shadow.extract(svc.get())).isStoppedBySelf());
        assertEquals(0, ((ShadowNotificationManager) Shadow.extract(c.getSystemService(NotificationManager.class))).size());
        svc.destroy();
    }

    @Test
    public void widgets() throws Exception {
        draw("lost-idle", LostWidget.view(c), 250, 70); draw("now-idle", NowWidget.view(c), 330, 180);
        tap("START", "lost", "", ""); tap("START", "now", "japa", "");
        View now = draw("now-on", NowWidget.view(c), 330, 180), lost = draw("lost-on", LostWidget.view(c), 250, 70);
        assertEquals("Japa", ((TextView) now.findViewById(R.id.title)).getText().toString());
        assertEquals(View.VISIBLE, lost.findViewById(R.id.clock).getVisibility());
        int before = Store.queue(c).length();
        now.findViewById(R.id.t2).performClick(); // Reading
        org.robolectric.shadows.ShadowLooper.idleMainLooper();
        android.content.Intent sent = ((ShadowApplication) Shadow.extract(c)).getBroadcastIntents().get(0);
        new TimerReceiver().onReceive(c, sent);
        assertEquals("pathan", Store.find(c, false).getString("act"));
        assertEquals(before + 1, Store.queue(c).length());
    }

    /** Pictures of the widgets, in app/build/widgets */
    private View draw(String name, RemoteViews r, int w, int h) throws Exception {
        View v = r.apply(c, new FrameLayout(c));
        float d = c.getResources().getDisplayMetrics().density;
        int pw = Math.round(w * d), ph = Math.round(h * d);
        v.measure(View.MeasureSpec.makeMeasureSpec(pw, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(ph, View.MeasureSpec.EXACTLY)); v.layout(0, 0, pw, ph);
        Bitmap b = Bitmap.createBitmap(pw, ph, Bitmap.Config.ARGB_8888); v.draw(new Canvas(b));
        File out = new File("build/widgets/" + name + ".png"); out.getParentFile().mkdirs();
        try (FileOutputStream o = new FileOutputStream(out)) { b.compress(Bitmap.CompressFormat.PNG, 100, o); }
        return v;
    }
}
