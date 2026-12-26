package app.web.bhakti_khata;

import android.content.Intent;
import android.os.Bundle;
import android.webkit.WebView;
import androidx.activity.EdgeToEdge;
import androidx.activity.OnBackPressedCallback;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
    /** Also called once when the app starts: remembers which reminder was tapped, for the app to open. */
    @Override
    protected void onNewIntent(Intent i) {
        super.onNewIntent(i);
        String r = i == null ? null : i.getStringExtra("bk_open");
        if (r == null) return;
        i.removeExtra("bk_open");
        Store.prefs(this).edit().putString("opened", r).apply();
        Timers.Listener l = Timers.listener;
        if (l != null) l.onCommand();
    }

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        registerPlugin(BhaktiNativePlugin.class);
        super.onCreate(savedInstanceState);
        EdgeToEdge.enable(this);
        // Back closes a popup or goes to the previous page; on the first page it leaves the app running
        getOnBackPressedDispatcher().addCallback(this, new OnBackPressedCallback(true) {
            @Override
            public void handleOnBackPressed() {
                WebView w = getBridge() == null ? null : getBridge().getWebView();
                if (w != null && w.canGoBack()) w.goBack(); else moveTaskToBack(true);
            }
        });
    }
}
