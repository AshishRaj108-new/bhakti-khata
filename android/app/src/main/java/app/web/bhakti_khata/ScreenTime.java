package app.web.bhakti_khata;

import android.app.AppOpsManager;
import android.app.usage.UsageEvents;
import android.app.usage.UsageStatsManager;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.content.pm.ResolveInfo;
import android.os.Process;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Time spent in each app, from Android's own usage records. Read only after the person allows it. */
final class ScreenTime {
    private ScreenTime() {}

    static boolean allowed(Context c) {
        AppOpsManager ops = c.getSystemService(AppOpsManager.class);
        int m = android.os.Build.VERSION.SDK_INT >= 29 ? ops.unsafeCheckOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), c.getPackageName())
            : ops.checkOpNoThrow(AppOpsManager.OPSTR_GET_USAGE_STATS, Process.myUid(), c.getPackageName());
        return m == AppOpsManager.MODE_ALLOWED;
    }

    /** { total, apps: [{ name, min }] } between two moments. */
    static JSONObject between(Context c, long from, long to) throws JSONException {
        UsageEvents ev = c.getSystemService(UsageStatsManager.class).queryEvents(from - 3 * 3600 * 1000L, to);
        List<Object[]> list = new ArrayList<>();
        UsageEvents.Event e = new UsageEvents.Event();
        while (ev != null && ev.getNextEvent(e)) list.add(new Object[] { e.getEventType(), e.getPackageName(), e.getTimeStamp() });
        Map<String, Long> ms = add(list, from, Math.min(to, System.currentTimeMillis()));
        PackageManager pm = c.getPackageManager();
        ResolveInfo home = pm.resolveActivity(new Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME), PackageManager.MATCH_DEFAULT_ONLY);
        if (home != null && home.activityInfo != null) ms.remove(home.activityInfo.packageName);
        ms.remove("com.android.systemui");
        long total = 0;
        List<Map.Entry<String, Long>> top = new ArrayList<>(ms.entrySet());
        top.sort((x, y) -> Long.compare(y.getValue(), x.getValue()));
        JSONArray apps = new JSONArray();
        for (Map.Entry<String, Long> x : top) {
            total += x.getValue();
            long min = Math.round(x.getValue() / 60000.0);
            if (min < 1 || apps.length() >= 8) continue;
            String name = x.getKey();
            try { name = pm.getApplicationLabel(pm.getApplicationInfo(name, 0)).toString(); } catch (PackageManager.NameNotFoundException gone) { name = name.substring(name.lastIndexOf('.') + 1); }
            apps.put(new JSONObject().put("name", name).put("min", min));
        }
        return new JSONObject().put("total", Math.round(total / 60000.0)).put("apps", apps);
    }

    /** One app is in front at a time; the clock stops when it is left or the screen goes off. */
    static Map<String, Long> add(List<Object[]> events, long from, long to) {
        Map<String, Long> out = new HashMap<>();
        String cur = null;
        long since = 0;
        for (Object[] e : events) {
            int type = (Integer) e[0];
            String pkg = (String) e[1];
            long at = (Long) e[2];
            boolean opens = type == UsageEvents.Event.MOVE_TO_FOREGROUND;
            boolean leaves = type == UsageEvents.Event.MOVE_TO_BACKGROUND && pkg.equals(cur);
            boolean off = type == 16 || type == 17 || type == 26; // screen off, locked, phone shut down
            if (cur != null && (leaves || off || opens && !pkg.equals(cur))) { count(out, cur, since, at, from, to); cur = null; }
            if (opens && cur == null) { cur = pkg; since = at; }
        }
        if (cur != null) count(out, cur, since, to, from, to);
        return out;
    }

    private static void count(Map<String, Long> out, String pkg, long a, long z, long from, long to) {
        long ms = Math.min(z, to) - Math.max(a, from);
        if (ms > 0) out.merge(pkg, ms, Long::sum);
    }
}
