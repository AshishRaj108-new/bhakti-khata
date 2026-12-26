package app.web.bhakti_khata;

import android.Manifest;
import android.appwidget.AppWidgetManager;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.CancellationSignal;
import android.print.PrintAttributes;
import android.print.PrintManager;
import android.util.Base64;
import androidx.core.content.ContextCompat;
import androidx.core.content.FileProvider;
import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialCancellationException;
import androidx.credentials.exceptions.GetCredentialException;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.util.HashSet;
import java.util.Iterator;
import java.util.Set;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** The bridge between the app's screens (src/lib/native.js) and Android. */
@CapacitorPlugin(name = "BhaktiNative", permissions = @Permission(alias = "notify", strings = { Manifest.permission.POST_NOTIFICATIONS }))
public class BhaktiNativePlugin extends Plugin {
    @Override
    public void load() { Timers.listener = () -> notifyListeners("command", new JSObject()); }

    @Override
    protected void handleOnDestroy() { Timers.listener = null; }

    /** The app's timers, tags and words, for the notification and the widgets. */
    @PluginMethod
    public void sync(PluginCall call) {
        Context c = getContext();
        synchronized (Timers.class) {
            // taps not saved yet are newer than what the app knows
            if (Store.queue(c).length() > 0) { call.resolve(new JSObject().put("waiting", true)); return; }
            JSObject icons = call.getObject("icons", new JSObject());
            for (Iterator<String> it = icons.keys(); it.hasNext();) {
                String id = it.next();
                try (FileOutputStream o = new FileOutputStream(Store.iconFile(c, id))) { o.write(Base64.decode(icons.optString(id), Base64.DEFAULT)); }
                catch (IOException | IllegalArgumentException e) { /* the app's own icon is used instead */ }
            }
            Store.prefs(c).edit()
                .putString("timers", call.getArray("timers", new JSArray()).toString())
                .putString("tags", call.getArray("tags", new JSArray()).toString())
                .putString("text", call.getObject("text", new JSObject()).toString())
                .putBoolean("pin", Boolean.TRUE.equals(call.getBoolean("pin", true)))
                .putBoolean("notes", Boolean.TRUE.equals(call.getBoolean("notes", true)))
                .putBoolean("ready", Boolean.TRUE.equals(call.getBoolean("ready", true)))
                .apply();
        }
        Timers.show(c);
        call.resolve(new JSObject().put("waiting", false));
    }

    @PluginMethod
    public void commands(PluginCall call) { call.resolve(new JSObject().put("list", Store.queue(getContext()))); }

    /** The app has saved these taps. */
    @PluginMethod
    public void ack(PluginCall call) {
        Set<String> done = new HashSet<>();
        JSONArray ids = call.getArray("ids", new JSArray());
        for (int i = 0; i < ids.length(); i++) done.add(ids.optString(i));
        synchronized (Timers.class) {
            JSONArray left = new JSONArray(), q = Store.queue(getContext());
            for (int i = 0; i < q.length(); i++) { JSONObject x = q.optJSONObject(i); if (x != null && !done.contains(x.optString("cid"))) left.put(x); }
            Store.put(getContext(), "queue", left);
        }
        call.resolve();
    }

    @PluginMethod
    public void askNotifications(PluginCall call) {
        if (Build.VERSION.SDK_INT < 33 || getPermissionState("notify") == PermissionState.GRANTED) { call.resolve(new JSObject().put("granted", true)); return; }
        requestPermissionForAlias("notify", call, "notifyAnswer");
    }

    @PermissionCallback
    private void notifyAnswer(PluginCall call) {
        call.resolve(new JSObject().put("granted", getPermissionState("notify") == PermissionState.GRANTED));
        Timers.show(getContext());
    }

    /** Asks the home screen to place a widget; the person confirms it there. */
    @PluginMethod
    public void addWidget(PluginCall call) {
        Class<?> w = "lost".equals(call.getString("which")) ? LostWidget.class : NowWidget.class;
        AppWidgetManager m = AppWidgetManager.getInstance(getContext());
        boolean ok = m.isRequestPinAppWidgetSupported() && m.requestPinAppWidget(new ComponentName(getContext(), w), null, null);
        call.resolve(new JSObject().put("ok", ok));
    }

    @PluginMethod
    public void googleIdToken(PluginCall call) {
        String clientId = call.getString("clientId");
        if (clientId == null) { call.reject("clientId is missing"); return; }
        GetCredentialRequest req = new GetCredentialRequest.Builder().addCredentialOption(new GetSignInWithGoogleOption.Builder(clientId).build()).build();
        CredentialManager.create(getContext()).getCredentialAsync(getActivity(), req, new CancellationSignal(), ContextCompat.getMainExecutor(getContext()),
            new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                @Override
                public void onResult(GetCredentialResponse r) {
                    Credential k = r.getCredential();
                    if (k instanceof CustomCredential && GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(k.getType()))
                        call.resolve(new JSObject().put("idToken", GoogleIdTokenCredential.createFrom(k.getData()).getIdToken()));
                    else call.reject("Unexpected sign-in answer");
                }

                @Override
                public void onError(GetCredentialException e) {
                    if (e instanceof GetCredentialCancellationException) call.reject("cancelled", "cancelled");
                    else call.reject(e.getMessage() == null ? e.getType() : e.getMessage(), e.getType());
                }
            });
    }

    /** Android's share sheet, for a file or for text. */
    @PluginMethod
    public void share(PluginCall call) {
        Intent i = new Intent(Intent.ACTION_SEND);
        String data = call.getString("data"), text = call.getString("text");
        if (text != null) i.putExtra(Intent.EXTRA_TEXT, text);
        if (data != null) {
            File dir = new File(getContext().getCacheDir(), "shared");
            dir.mkdirs();
            File f = new File(dir, new File(call.getString("name", "bhakti-khata")).getName());
            try (FileOutputStream o = new FileOutputStream(f)) { o.write(Base64.decode(data, Base64.DEFAULT)); }
            catch (IOException e) { call.reject("Could not prepare the file: " + e.getMessage()); return; }
            Uri u = FileProvider.getUriForFile(getContext(), getContext().getPackageName() + ".fileprovider", f);
            i.setType(call.getString("mime", "application/octet-stream")).putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            i.setClipData(android.content.ClipData.newRawUri("", u));
        } else i.setType("text/plain");
        getActivity().startActivity(Intent.createChooser(i, null));
        call.resolve();
    }

    /** Print or save as PDF. */
    @PluginMethod
    public void print(PluginCall call) {
        getActivity().runOnUiThread(() -> {
            String name = call.getString("name", "Bhakti Khata");
            PrintManager pm = (PrintManager) getActivity().getSystemService(Context.PRINT_SERVICE);
            pm.print(name, getBridge().getWebView().createPrintDocumentAdapter(name), new PrintAttributes.Builder().setMediaSize(PrintAttributes.MediaSize.ISO_A4).build());
            call.resolve();
        });
    }
}
