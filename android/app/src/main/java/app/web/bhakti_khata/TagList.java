package app.web.bhakti_khata;

import android.content.Context;
import android.content.Intent;
import android.widget.RemoteViews;
import android.widget.RemoteViewsService;
import org.json.JSONArray;

/** Hands the tags to the widget's scrolling list on Android 11 and older; newer phones get them with the widget. */
public class TagList extends RemoteViewsService {
    @Override
    public RemoteViewsFactory onGetViewFactory(Intent i) {
        Context c = getApplicationContext();
        return new RemoteViewsFactory() {
            private JSONArray tags = new JSONArray();
            @Override public void onCreate() { }
            @Override public void onDataSetChanged() { tags = NowWidget.tags(c); }
            @Override public void onDestroy() { }
            @Override public int getCount() { return tags.length(); }
            @Override public RemoteViews getViewAt(int n) { return n < tags.length() ? NowWidget.cell(c, tags.optJSONObject(n)) : null; }
            @Override public RemoteViews getLoadingView() { return null; }
            @Override public int getViewTypeCount() { return 1; }
            @Override public long getItemId(int n) { return n; }
            @Override public boolean hasStableIds() { return false; }
        };
    }
}
