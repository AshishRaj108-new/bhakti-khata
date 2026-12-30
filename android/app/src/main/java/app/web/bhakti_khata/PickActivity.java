package app.web.bhakti_khata;

import android.app.Activity;
import android.graphics.Color;
import android.graphics.Typeface;
import android.graphics.drawable.GradientDrawable;
import android.graphics.drawable.RippleDrawable;
import android.content.res.ColorStateList;
import android.os.Bundle;
import android.os.SystemClock;
import android.view.Gravity;
import android.view.View;
import android.widget.Chronometer;
import android.widget.FrameLayout;
import android.widget.ImageView;
import android.widget.LinearLayout;
import android.widget.ScrollView;
import android.widget.TextView;
import org.json.JSONArray;
import org.json.JSONObject;

/** The small list that the "Doing now" icon opens over the home screen: choose a tag, or stop. */
public class PickActivity extends Activity {
    private int dp(float v) { return Math.round(v * getResources().getDisplayMetrics().density); }

    private GradientDrawable shape(int color, float radius) {
        GradientDrawable g = new GradientDrawable();
        g.setColor(color);
        g.setCornerRadius(dp(radius));
        return g;
    }

    private TextView text(String s, float size, int color, boolean bold) {
        TextView v = new TextView(this);
        v.setText(s); v.setTextSize(size); v.setTextColor(color);
        if (bold) v.setTypeface(Typeface.DEFAULT_BOLD);
        return v;
    }

    private void press(View v, int color, float radius, Runnable r) {
        v.setBackground(new RippleDrawable(ColorStateList.valueOf(0x22000000), shape(color, radius), null));
        v.setOnClickListener(x -> { r.run(); finish(); });
    }

    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        JSONObject t = Store.find(this, false);
        FrameLayout screen = new FrameLayout(this);
        screen.setOnClickListener(v -> finish());
        LinearLayout card = new LinearLayout(this);
        card.setId(R.id.root);
        card.setOrientation(LinearLayout.VERTICAL);
        card.setPadding(dp(16), dp(16), dp(16), dp(12));
        card.setBackground(shape(Color.WHITE, 26));
        card.setClickable(true); // a tap between the buttons must not close it

        LinearLayout head = new LinearLayout(this);
        head.setGravity(Gravity.CENTER_VERTICAL);
        TextView title = text(t != null ? t.optString("label") : Store.text(this, "ask", "What are you doing now?"), 16, 0xff141a33, true);
        title.setId(R.id.title);
        head.addView(title, new LinearLayout.LayoutParams(0, -2, 1));
        if (t != null) {
            Chronometer clock = new Chronometer(this);
            clock.setBase(SystemClock.elapsedRealtime() - Math.max(0, System.currentTimeMillis() - t.optLong("start")));
            clock.setTextSize(20); clock.setTextColor(Notes.color(t)); clock.setTypeface(Typeface.DEFAULT_BOLD); clock.start();
            head.addView(clock);
        }
        card.addView(head);
        if (t != null) {
            TextView stop = text(Store.text(this, "stopSave", "Stop and save"), 15, Color.WHITE, true);
            stop.setId(R.id.stop);
            stop.setGravity(Gravity.CENTER);
            press(stop, Notes.color(t), 16, () -> Timers.stop(this, t.optString("id")));
            LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(-1, dp(46)); p.topMargin = dp(12);
            card.addView(stop, p);
        }

        LinearLayout rows = new LinearLayout(this);
        rows.setId(R.id.row);
        rows.setOrientation(LinearLayout.VERTICAL);
        JSONArray tags = Store.tags(this);
        LinearLayout row = null;
        for (int i = 0; i < tags.length(); i++) {
            JSONObject tag = tags.optJSONObject(i);
            if (i % 3 == 0) { row = new LinearLayout(this); rows.addView(row, new LinearLayout.LayoutParams(-1, -2)); }
            boolean on = t != null && t.optString("act").equals(tag.optString("id"));
            int color = Notes.color(tag);
            LinearLayout cell = new LinearLayout(this);
            cell.setOrientation(LinearLayout.VERTICAL);
            cell.setGravity(Gravity.CENTER);
            cell.setPadding(dp(4), dp(10), dp(4), dp(10));
            ImageView icon = new ImageView(this);
            android.graphics.Bitmap bmp = Store.icon(this, tag(tag));
            if (bmp != null) icon.setImageBitmap(bmp); else icon.setImageResource(R.drawable.ic_now);
            icon.setColorFilter(on ? Color.WHITE : color);
            cell.addView(icon, new LinearLayout.LayoutParams(dp(24), dp(24)));
            TextView name = text(tag.optString("label"), 12, on ? Color.WHITE : 0xff141a33, true);
            name.setGravity(Gravity.CENTER); name.setMaxLines(1); name.setEllipsize(android.text.TextUtils.TruncateAt.END);
            LinearLayout.LayoutParams np = new LinearLayout.LayoutParams(-2, -2); np.topMargin = dp(5);
            cell.addView(name, np);
            press(cell, on ? color : NowWidget.tint(color), 16, () -> Timers.start(this, "now", tag.optString("id")));
            LinearLayout.LayoutParams p = new LinearLayout.LayoutParams(0, -2, 1); p.setMargins(dp(3), dp(3), dp(3), dp(3));
            row.addView(cell, p);
        }
        for (int i = tags.length(); row != null && i % 3 != 0; i++) row.addView(new View(this), new LinearLayout.LayoutParams(0, 1, 1));
        ScrollView scroll = new ScrollView(this);
        scroll.setId(R.id.tags);
        scroll.addView(rows);
        // the window stays as large as four rows; a part of the fifth shows that there is more to scroll to
        int height = -2, inside = Math.min(dp(360), getResources().getDisplayMetrics().widthPixels - dp(32)) - dp(32);
        if (rows.getChildCount() > 4) {
            rows.measure(View.MeasureSpec.makeMeasureSpec(inside, View.MeasureSpec.EXACTLY), View.MeasureSpec.UNSPECIFIED);
            height = Math.min(Math.round(rows.getChildAt(0).getMeasuredHeight() * 4.4f), getResources().getDisplayMetrics().heightPixels - dp(240));
            scroll.setScrollbarFadingEnabled(false); scroll.setScrollBarStyle(View.SCROLLBARS_OUTSIDE_OVERLAY); scroll.setPadding(0, 0, dp(5), 0);
            scroll.setVerticalFadingEdgeEnabled(true); scroll.setFadingEdgeLength(dp(20));
        }
        LinearLayout.LayoutParams sp = new LinearLayout.LayoutParams(-1, height); sp.topMargin = dp(10);
        card.addView(scroll, sp);

        FrameLayout.LayoutParams cp = new FrameLayout.LayoutParams(Math.min(dp(360), getResources().getDisplayMetrics().widthPixels - dp(32)), -2, Gravity.CENTER);
        cp.topMargin = cp.bottomMargin = dp(40);
        screen.addView(card, cp);
        setContentView(screen);
    }

    private static JSONObject tag(JSONObject tag) {
        try { return new JSONObject().put("kind", "now").put("act", tag.optString("id")); } catch (org.json.JSONException e) { return new JSONObject(); }
    }
}
