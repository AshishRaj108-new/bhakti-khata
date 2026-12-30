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
import org.robolectric.shadows.ShadowAlarmManager;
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
        String[][] t = { { "japa", "Japa", "#0e8a83" }, { "shravan", "Hearing", "#0e8a83" }, { "pathan", "Reading", "#0e8a83" }, { "seva", "Service", "#0e8a83" }, { "padhai", "Study / Classes", "#4967cf" }, { "kaam", "Work", "#4967cf" },
            { "kirtan", "Kirtan / Ārati", "#0e8a83" }, { "darshan", "Temple", "#0e8a83" }, { "ghar", "Household", "#4967cf" }, { "travel", "Commute", "#4967cf" }, { "prasad", "Meals", "#9aa3b5" }, { "snan", "Bath / Getting ready", "#9aa3b5" }, { "vyayam", "Exercise", "#9aa3b5" },
            { "neend", "Sleep / Nap", "#9aa3b5" }, { "aaram", "Rest", "#9aa3b5" }, { "phone", "Phone / Social media", "#e0445a" }, { "gossip", "Idle talk", "#e0445a" }, { "tv", "TV / Streaming", "#e0445a" }, { "own1", "Gau seva", "#c99a2e" } };
        for (String[] x : t) tags.put(new JSONObject().put("id", x[0]).put("label", x[1]).put("color", x[2]));
        Store.prefs(c).edit().putBoolean("ready", true).putString("tags", tags.toString()).putString("text", "{\"lost\":\"Time ja raha hai\",\"lostRunning\":\"Time ja raha hai\",\"lostIdle\":\"Kisi cheez ne dhyan kheench liya\",\"since\":\"{t} se\",\"stopSave\":\"Band karke save\",\"askStop\":\"Timer band karun?\",\"save\":\"Save karo\",\"discard\":\"Bina save\",\"keep\":\"Chalne do\",\"ask\":\"Abhi kya kar rahe ho?\"}").commit();
    }

    private void tap(String action, String kind, String act, String id) {
        new TimerReceiver().onReceive(c, new Intent(action).putExtra("kind", kind).putExtra("act", act).putExtra("id", id));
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
    public void swipedAwayItComesBackAndAsks() throws Exception {
        tap("START", "now", "japa", "");
        ServiceController<TimerService> svc = Robolectric.buildService(TimerService.class).create().startCommand(0, 1);
        ShadowService shown = Shadow.extract(svc.get());
        Notification n = shown.getLastForegroundNotification();
        assertTrue((n.flags & Notification.FLAG_ONGOING_EVENT) != 0);
        assertNull(n.extras.get(Notification.EXTRA_MEDIA_SESSION));
        View v = n.bigContentView.apply(c, new FrameLayout(c));
        assertEquals("Japa", ((TextView) v.findViewById(R.id.title)).getText().toString());
        assertEquals(View.GONE, v.findViewById(R.id.ask).getVisibility());

        tap("SWIPED", null, null, null);
        Notification again = shown.getLastForegroundNotification();
        assertNotSame(n, again);
        v = again.bigContentView.apply(c, new FrameLayout(c));
        assertEquals("Timer band karun?", ((TextView) v.findViewById(R.id.title)).getText().toString());
        assertEquals(View.VISIBLE, v.findViewById(R.id.ask).getVisibility());
        assertEquals(1, Store.timers(c).length()); // still running

        // nothing chosen: after half a minute it is the ordinary timer again
        Timers.askUntil = 1;
        svc.get().draw();
        assertEquals(View.GONE, shown.getLastForegroundNotification().bigContentView.apply(c, new FrameLayout(c)).findViewById(R.id.ask).getVisibility());

        tap("DISCARD", null, null, Store.main(c).getString("id"));
        JSONArray q = Store.queue(c);
        assertEquals("cancel", q.getJSONObject(q.length() - 1).getString("type"));
        assertEquals(0, Store.timers(c).length());
        svc.destroy();
    }

    @Test
    public void reminders() throws Exception {
        long now = System.currentTimeMillis();
        JSONObject r = new JSONObject().put("title", "8 am–12 pm ka block poora hua").put("body", "Ye chaar ghante kahan gaye?").put("block", 1).put("date", "2026-12-26").put("tag", "b1");
        JSONArray list = new JSONArray().put(new JSONObject(r.toString()).put("at", now - 60000)).put(new JSONObject(r.toString()).put("tag", "old").put("at", now - 5 * 3600000L))
            .put(new JSONObject(r.toString()).put("tag", "tm").put("kind", "timer").put("at", now - 1000)).put(new JSONObject(r.toString()).put("tag", "b2").put("at", now + 3600000));
        Store.put(c, "reminders", list);
        tap("REMIND", null, null, null);
        ShadowNotificationManager nm = Shadow.extract(c.getSystemService(NotificationManager.class));
        assertEquals(1, nm.size()); // not the old one, and no timer is running
        Notification n = nm.getNotification("b1", Notes.ID + 1);
        assertEquals(2, n.actions.length);
        assertEquals(1, Store.list(c, "reminders").length());
        ShadowAlarmManager am = Shadow.extract(c.getSystemService(android.app.AlarmManager.class));
        assertEquals(now + 3600000, am.peekNextScheduledAlarm().getTriggerAtMs(), 1500);
        Reminders.snooze(c, r.toString());
        assertEquals(0, nm.size());
        assertTrue(am.peekNextScheduledAlarm().getTriggerAtMs() <= now + 31 * 60000);
    }

    @Test
    public void screenTimeCountsOneAppAtATime() {
        int on = 1, off = 2, dark = 16; long m = 60000;
        java.util.List<Object[]> e = new java.util.ArrayList<>();
        Object[][] x = { { on, "yt", 5 * m }, { off, "yt", 15 * m }, { on, "yt", 15 * m }, { on, "wa", 20 * m }, { off, "yt", 20 * m }, { dark, "android", 30 * m }, { on, "wa", 40 * m } };
        for (Object[] o : x) e.add(o);
        java.util.Map<String, Long> r = ScreenTime.add(e, 10 * m, 45 * m);
        assertEquals(10 * m, (long) r.get("yt")); // 10-15 and 15-20
        assertEquals(15 * m, (long) r.get("wa")); // 20-30 and 40-45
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
        android.widget.GridView list = now.findViewById(R.id.tags);
        assertEquals(Store.tags(c).length(), list.getAdapter().getCount()); // every tag, not only the first six
        assertTrue(list.canScrollVertically(1));
        View reading = list.getChildAt(2);
        assertEquals("Reading", ((TextView) reading.findViewById(R.id.title)).getText().toString());
        list.performItemClick(reading, 2, 2);
        org.robolectric.shadows.ShadowLooper.idleMainLooper();
        android.content.Intent sent = ((ShadowApplication) Shadow.extract(c)).getBroadcastIntents().get(0);
        new TimerReceiver().onReceive(c, sent);
        assertEquals("pathan", Store.find(c, false).getString("act"));
        assertEquals(before + 1, Store.queue(c).length());
        // the last tag, after scrolling down in a widget of the same size
        list.setSelection(18); size(now, now.getWidth(), now.getHeight()); show("now-scrolled", now);
        assertEquals("Gau seva", ((TextView) list.getChildAt(list.getChildCount() - 1).findViewById(R.id.title)).getText().toString());
    }

    @Test
    public void olderPhonesGetTheSameTags() {
        android.widget.RemoteViewsService.RemoteViewsFactory f = new TagList() { @Override public Context getApplicationContext() { return c; } }.onGetViewFactory(new Intent());
        f.onDataSetChanged();
        assertEquals(19, f.getCount());
        assertEquals("Gau seva", ((TextView) f.getViewAt(18).apply(c, new FrameLayout(c)).findViewById(R.id.title)).getText().toString());
        Store.prefs(c).edit().putBoolean("ready", false).commit();
        f.onDataSetChanged();
        assertEquals(0, f.getCount()); // signed out
    }

    @Test
    public void picturesOfTheNotification() throws Exception {
        java.io.InputStream in = getClass().getResourceAsStream("/japa.png");
        java.nio.file.Files.copy(in, Store.iconFile(c, "japa").toPath(), java.nio.file.StandardCopyOption.REPLACE_EXISTING);
        JSONObject t = new JSONObject().put("id", "x").put("kind", "now").put("act", "japa").put("label", "Japa").put("color", "#0e8a83").put("start", System.currentTimeMillis() - 1474000);
        draw("note-big", Notes.view(c, t, R.layout.note_big, false), 344, 164); draw("note-ask", Notes.view(c, t, R.layout.note_big, true), 344, 164);
        draw("note-small", Notes.view(c, t, R.layout.note_small, false), 344, 48); draw("note-small-ask", Notes.view(c, t, R.layout.note_small, true), 344, 48);
        draw("note-lost", Notes.view(c, new JSONObject(t.toString()).put("kind", "lost").put("act", "").put("label", "Time ja raha hai").put("color", "#e0445a"), R.layout.note_big, false), 344, 164);
    }

    @Test
    @Config(qualifiers = "w360dp-h800dp-xhdpi") // the size of an ordinary phone
    public void iconWidgetsAndTheList() throws Exception {
        java.nio.file.Files.copy(getClass().getResourceAsStream("/japa.png"), Store.iconFile(c, "japa").toPath(), java.nio.file.StandardCopyOption.REPLACE_EXISTING);
        draw("icon-lost", LostWidget.icon(c), 76, 92); draw("icon-now", NowWidget.icon(c), 76, 92);
        PickActivity idle = Robolectric.buildActivity(PickActivity.class).setup().get();
        save("pick-idle", idle.findViewById(R.id.root));
        android.view.ViewGroup rows = idle.findViewById(R.id.row);
        assertEquals(7, rows.getChildCount()); // all 19, three in a row
        View window = idle.findViewById(R.id.tags);
        assertTrue(window.canScrollVertically(1));
        assertTrue(window.getHeight() < rows.getChildAt(0).getHeight() * 5); // no larger than before
        ((android.view.ViewGroup) rows.getChildAt(0)).getChildAt(0).performClick(); // Japa
        assertTrue(idle.isFinishing());
        assertEquals("japa", Store.find(c, false).getString("act"));
        tap("START", "lost", "", "");
        View lost = draw("icon-lost-on", LostWidget.icon(c), 76, 92); draw("icon-now-on", NowWidget.icon(c), 76, 92);
        assertEquals(View.VISIBLE, lost.findViewById(R.id.clock).getVisibility());
        PickActivity run = Robolectric.buildActivity(PickActivity.class).setup().get();
        save("pick-on", run.findViewById(R.id.root));
        run.findViewById(R.id.stop).performClick();
        assertNull(Store.find(c, false));
        assertNotNull(Store.find(c, true)); // the time-lost clock goes on
    }

    @Test
    public void quickSettingsButtons() throws Exception {
        assertEquals("0 min", Tiles.gone(20000)); assertEquals("59 min", Tiles.gone(59 * 60000L)); assertEquals("1 h 05", Tiles.gone(65 * 60000L));
        Tiles.Lost lost = Robolectric.setupService(Tiles.Lost.class);
        lost.onStartListening();
        assertEquals(android.service.quicksettings.Tile.STATE_INACTIVE, lost.getQsTile().getState());
        lost.onClick();
        assertNotNull(Store.find(c, true));
        assertEquals(android.service.quicksettings.Tile.STATE_ACTIVE, lost.getQsTile().getState());
        assertEquals("0 min", String.valueOf(lost.getQsTile().getSubtitle()));
        lost.onClick();
        assertNull(Store.find(c, true));
        assertEquals(2, Store.queue(c).length()); // the start and the stop wait for the app

        tap("START", "now", "japa", "");
        Tiles.Now now = Robolectric.setupService(Tiles.Now.class);
        now.onStartListening();
        assertEquals(android.service.quicksettings.Tile.STATE_ACTIVE, now.getQsTile().getState());
        assertEquals("Japa", String.valueOf(now.getQsTile().getLabel()));
        // stands in for the panel itself, which the tests do not have
        android.app.PendingIntent[] opened = new android.app.PendingIntent[1];
        Class<?> panel = Class.forName("android.service.quicksettings.IQSService");
        java.lang.reflect.Field f = android.service.quicksettings.TileService.class.getDeclaredField("mService");
        f.setAccessible(true);
        Object fake = java.lang.reflect.Proxy.newProxyInstance(panel.getClassLoader(), new Class<?>[] { panel }, (x, m, args) -> {
            if (args != null) for (Object o : args) if (o instanceof android.app.PendingIntent) opened[0] = (android.app.PendingIntent) o;
            return m.getReturnType() == boolean.class ? (Object) false : null;
        });
        f.set(now, fake); f.set(lost, fake);
        now.onClick();
        assertEquals(PickActivity.class.getName(), ((org.robolectric.shadows.ShadowPendingIntent) Shadow.extract(opened[0])).getSavedIntent().getComponent().getClassName());

        // signed out: a tap starts nothing
        Store.prefs(c).edit().putBoolean("ready", false).putString("timers", "[]").putString("queue", "[]").commit();
        lost.onClick();
        assertNull(Store.find(c, true));
        assertEquals(MainActivity.class.getName(), ((org.robolectric.shadows.ShadowPendingIntent) Shadow.extract(opened[0])).getSavedIntent().getComponent().getClassName());
    }

    private void save(String name, View v) throws Exception {
        int w = View.MeasureSpec.makeMeasureSpec(656, View.MeasureSpec.EXACTLY);
        v.measure(w, View.MeasureSpec.makeMeasureSpec(0, View.MeasureSpec.UNSPECIFIED)); v.layout(0, 0, 656, v.getMeasuredHeight());
        Bitmap b = Bitmap.createBitmap(656, v.getMeasuredHeight(), Bitmap.Config.ARGB_8888); v.draw(new Canvas(b));
        File out = new File("build/widgets/" + name + ".png"); out.getParentFile().mkdirs();
        try (FileOutputStream o = new FileOutputStream(out)) { b.compress(Bitmap.CompressFormat.PNG, 100, o); }
    }

    /** Pictures of the widgets, in app/build/widgets */
    private View draw(String name, RemoteViews r, int w, int h) throws Exception {
        View v = r.apply(c, new android.appwidget.AppWidgetHostView(c)); // Android fills scrolling lists only inside a widget
        float d = c.getResources().getDisplayMetrics().density;
        int pw = Math.round(w * d), ph = Math.round(h * d);
        size(v, pw, ph);
        show(name, v);
        return v;
    }

    private static void size(View v, int w, int h) { v.measure(View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY), View.MeasureSpec.makeMeasureSpec(h, View.MeasureSpec.EXACTLY)); v.layout(0, 0, w, h); }

    private void show(String name, View v) throws Exception {
        Bitmap b = Bitmap.createBitmap(v.getWidth(), v.getHeight(), Bitmap.Config.ARGB_8888); v.draw(new Canvas(b));
        File out = new File("build/widgets/" + name + ".png"); out.getParentFile().mkdirs();
        try (FileOutputStream o = new FileOutputStream(out)) { b.compress(Bitmap.CompressFormat.PNG, 100, o); }
    }
}
