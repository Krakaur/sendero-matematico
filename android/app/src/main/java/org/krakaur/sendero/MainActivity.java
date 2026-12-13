package org.krakaur.sendero;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.AlertDialog;
import android.content.ActivityNotFoundException;
import android.content.Intent;
import android.net.ConnectivityManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.JavascriptInterface;
import android.webkit.RenderProcessGoneDetail;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.widget.Toast;
import androidx.webkit.WebViewAssetLoader;
import java.io.ByteArrayInputStream;
import java.io.OutputStream;
import java.nio.charset.StandardCharsets;

public class MainActivity extends Activity {
    private static final String START = "https://appassets.androidplatform.net/assets/index.html";
    private static final int OPEN = 41, SAVE = 42;
    // La web usa structuredClone y Object.hasOwn: por debajo de Chromium 98 no arranca.
    static final int MIN_WEBVIEW = 98;
    private static final int CREAM = 0xfffaf8f0, FOREST = 0xff163e35;
    private final android.graphics.Rect bars = new android.graphics.Rect();
    private WebView web;
    private ValueCallback<Uri[]> fileCallback;
    private byte[] pendingExport;
    private boolean ready;
    private final android.os.Handler handler = new android.os.Handler(android.os.Looper.getMainLooper());

    @Override @SuppressLint("SetJavaScriptEnabled")
    public void onCreate(Bundle state) {
        super.onCreate(state);
        FrameLayout frame = new FrameLayout(this);
        frame.setBackgroundColor(CREAM);
        setContentView(frame);
        // Hasta Android 14 el tema pinta las barras del sistema (verde bosque, iconos claros).
        // API 35+ enforces edge-to-edge; keep all game controls outside system bars and paint
        // the strips under them ourselves, so every Android version shows the same frame.
        if (Build.VERSION.SDK_INT >= 29) getWindow().setNavigationBarContrastEnforced(false);
        if (Build.VERSION.SDK_INT >= 35) {
            frame.setBackground(new android.graphics.drawable.Drawable() {
                private final android.graphics.Paint paint = new android.graphics.Paint();
                @Override public void draw(android.graphics.Canvas canvas) {
                    android.graphics.Rect b = getBounds();
                    canvas.drawColor(CREAM);
                    paint.setColor(FOREST);
                    canvas.drawRect(b.left, b.top, b.right, b.top + bars.top, paint);
                    canvas.drawRect(b.left, b.bottom - bars.bottom, b.right, b.bottom, paint);
                    canvas.drawRect(b.left, b.top, b.left + bars.left, b.bottom, paint);
                    canvas.drawRect(b.right - bars.right, b.top, b.right, b.bottom, paint);
                }
                @Override public void setAlpha(int alpha) { }
                @Override public void setColorFilter(android.graphics.ColorFilter filter) { }
                @Override public int getOpacity() { return android.graphics.PixelFormat.OPAQUE; }
            });
            frame.setOnApplyWindowInsetsListener((v, insets) -> {
                android.graphics.Insets in = insets.getInsets(
                    android.view.WindowInsets.Type.systemBars() | android.view.WindowInsets.Type.displayCutout());
                bars.set(in.left, in.top, in.right, in.bottom);
                v.setPadding(in.left, in.top, in.right, in.bottom);
                v.invalidate();
                return insets;
            });
        }
        try { web = new WebView(this); }
        catch (RuntimeException error) { showUnavailable(); return; }
        frame.addView(web, new FrameLayout.LayoutParams(-1, -1));
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(true); // User-selected documents only, via system picker.
        settings.setAllowFileAccessFromFileURLs(false);
        settings.setAllowUniversalAccessFromFileURLs(false);
        settings.setMixedContentMode(BuildConfig.LOCAL_CLASSROOM
            ? WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE : WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        if (BuildConfig.LOCAL_CLASSROOM) WebView.setWebContentsDebuggingEnabled(true);
        settings.setMediaPlaybackRequiresUserGesture(true);
        int engine = webViewMajor(settings.getUserAgentString());
        if (engine > 0 && engine < MIN_WEBVIEW) { showOutdated(engine); return; }
        settings.setUserAgentString(settings.getUserAgentString() + " SenderoAndroid/1");
        android.webkit.CookieManager.getInstance().setAcceptCookie(false);
        web.setBackgroundColor(0xfffaf8f0);
        web.addJavascriptInterface(new LocalBridge(), "SenderoAndroid");
        WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (isGameUrl(uri) && "/assets/".equals(uri.getEncodedPath())) {
                    uri = uri.buildUpon().path("/assets/index.html").build();
                }
                WebResourceResponse local = loader.shouldInterceptRequest(uri);
                if (local != null) return local;
                if (ClassroomNetwork.allows(request, BuildConfig.LOCAL_CLASSROOM)) return null;
                return new WebResourceResponse("text/plain", "UTF-8", 403,
                    "Blocked", java.util.Collections.emptyMap(), new ByteArrayInputStream(new byte[0]));
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                return !isGameUrl(request.getUrl());
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, String url) {
                return !isGameUrl(Uri.parse(url));
            }
            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                ((android.view.ViewGroup) view.getParent()).removeView(view);
                view.destroy(); web = null; showUnavailable(); return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileCallback != null) fileCallback.onReceiveValue(null);
                fileCallback = callback;
                Intent intent = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType("*/*").putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"application/json", "text/plain", "application/octet-stream"})
                    .putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try { startActivityForResult(intent, OPEN); }
                catch (ActivityNotFoundException error) { fileCallback.onReceiveValue(null); fileCallback = null; toast("No hay selector de archivos disponible."); }
                return true;
            }
        });
        web.loadUrl(START);
        if (Build.VERSION.SDK_INT >= 33) getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
            android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::navigateBack);
        handler.postDelayed(() -> { if (!ready && !isFinishing()) showUnavailable(); }, 20000);
    }

    private static boolean isGameUrl(Uri uri) {
        if (!"https".equals(uri.getScheme()) || !"appassets.androidplatform.net".equals(uri.getHost())
                || uri.getPort() != -1 || uri.getEncodedUserInfo() != null) return false;
        String path = uri.getEncodedPath();
        return "/assets/".equals(path) || "/assets/index.html".equals(path) ||
            "/assets/juntos.html".equals(path) || "/assets/terminos.html".equals(path) ||
            "/assets/docentes.html".equals(path) || "/assets/investigacion.html".equals(path) ||
            "/assets/hojas.html".equals(path);
    }
    /** Versión mayor del motor (Chromium) que anuncia el WebView; 0 si no se reconoce. */
    static int webViewMajor(String userAgent) {
        java.util.regex.Matcher m = java.util.regex.Pattern.compile("Chrome/(\\d+)\\.").matcher(userAgent == null ? "" : userAgent);
        return m.find() ? Integer.parseInt(m.group(1)) : 0;
    }
    private void showOutdated(int engine) {
        new AlertDialog.Builder(this).setTitle("Falta actualizar una pieza de Android")
            .setMessage("Para una persona adulta: Sendero necesita el componente «Android System WebView» en la versión " + MIN_WEBVIEW
                + " o posterior, y este teléfono tiene la " + engine + ". Con conexión, abre la tienda del teléfono, busca «Android System WebView» (en Android 7 a 9, «Google Chrome») y actualízalo. Después vuelve a abrir Sendero. Tus datos guardados no se borran.")
            .setPositiveButton("Cerrar", (dialog, which) -> finish()).setCancelable(false).show();
    }
    private void toast(String text) { Toast.makeText(this, text, Toast.LENGTH_LONG).show(); }
    private void showUnavailable() {
        new AlertDialog.Builder(this).setTitle("No se pudo abrir Sendero")
            .setMessage("El componente Android System WebView puede necesitar una actualización o el teléfono puede tener poca memoria. Cierra otras aplicaciones y vuelve a intentarlo. Actualiza WebView en un punto con conexión. Tus datos guardados no se borran.")
            .setPositiveButton("Cerrar", (dialog, which) -> finish()).setCancelable(false).show();
    }

    public final class LocalBridge {
        @JavascriptInterface public boolean hasActiveNetwork() {
            ConnectivityManager connectivity = getSystemService(ConnectivityManager.class);
            return connectivity != null && connectivity.getActiveNetwork() != null;
        }

        private final DeliveryJournal deliveries = new DeliveryJournal(getNoBackupFilesDir());
        @JavascriptInterface public boolean writeDelivery(String profile, String kind, String id, String payload) {
            return deliveries.write(profile,kind,id,payload);
        }
        @JavascriptInterface public String listDeliveries(String profile) { return deliveries.list(profile); }
        @JavascriptInterface public String readDelivery(String profile, String kind, String id) {
            return deliveries.read(profile,kind,id);
        }
        @JavascriptInterface public boolean removeDelivery(String profile, String kind, String id) {
            return deliveries.remove(profile,kind,id);
        }
        @JavascriptInterface public void ready() { runOnUiThread(() -> ready = true); }
        @JavascriptInterface public void saveFile(String name, String content, String mime) {
            if (name == null || content == null || !name.matches("sendero-[A-Za-z0-9-]+\\.(json|csv)")
                || content.length() > 10 * 1024 * 1024) return;
            final String safeMime = name.endsWith(".json") ? "application/json" : "text/csv";
            runOnUiThread(() -> {
                if (pendingExport != null) { toast("Termina de guardar el archivo anterior."); return; }
                pendingExport = content.getBytes(StandardCharsets.UTF_8);
                Intent intent = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE)
                    .setType(safeMime).putExtra(Intent.EXTRA_TITLE, name);
                try { startActivityForResult(intent, SAVE); }
                catch (ActivityNotFoundException error) { pendingExport = null; toast("No hay selector para guardar archivos."); }
            });
        }
        @JavascriptInterface public void openExternal(String url) {
            if (url == null) return;
            Uri uri = Uri.parse(url);
            if (!"https".equals(uri.getScheme()) || !"github.com".equals(uri.getHost())
                || uri.getPort() != -1 || uri.getUserInfo() != null || uri.getPath() == null
                || !(uri.getPath().equals("/Krakaur/sendero-matematico") || uri.getPath().startsWith("/Krakaur/sendero-matematico/"))) return;
            runOnUiThread(() -> new AlertDialog.Builder(MainActivity.this).setTitle("Para una persona adulta")
                .setMessage("Vas a abrir la documentación o las descargas en el navegador. Ese sitio necesita conexión y aplica su propia política de privacidad.")
                .setNegativeButton("Volver al juego", null).setPositiveButton("Abrir navegador", (dialog, which) -> {
                    try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); }
                    catch (ActivityNotFoundException error) { toast("No hay navegador disponible."); }
                }).show());
        }
    }

    @Override public void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == OPEN && fileCallback != null) {
            Uri[] uris = null;
            if (result == RESULT_OK && data != null) {
                if (data.getClipData() != null) {
                    int count = Math.min(data.getClipData().getItemCount(), 100);
                    uris = new Uri[count];
                    for (int i = 0; i < count; i++) uris[i] = data.getClipData().getItemAt(i).getUri();
                } else if (data.getData() != null) uris = new Uri[]{data.getData()};
            }
            fileCallback.onReceiveValue(uris); fileCallback = null;
        }
        if (request == SAVE) {
            byte[] bytes = pendingExport; pendingExport = null;
            if (result == RESULT_OK && data != null && data.getData() != null && bytes != null) {
                Uri destination = data.getData();
                new Thread(() -> {
                    boolean success = false;
                    try (OutputStream output = getContentResolver().openOutputStream(destination, "wt")) {
                        if (output == null) throw new java.io.IOException();
                        output.write(bytes); success = true;
                    } catch (Exception error) { /* No student data in logs. */ }
                    final boolean saved = success;
                    runOnUiThread(() -> {
                        toast(saved ? "Informe guardado. Entrégalo a tu docente." : "No se pudo guardar el informe. Inténtalo de nuevo.");
                        if (web != null) web.evaluateJavascript("window.dispatchEvent(new CustomEvent('sendero-export-result',{detail:" + saved + "}))", null);
                    });
                }, "sendero-export").start();
            }
        }
    }

    // API 33+ uses the explicitly registered OnBackInvokedCallback above.
    @Override @SuppressLint("GestureBackNavigation") public void onBackPressed() {
        if (Build.VERSION.SDK_INT < 33) navigateBack();
        else super.onBackPressed();
    }
    private void navigateBack() {
        if (web != null && web.getUrl() != null) {
            Uri current = Uri.parse(web.getUrl());
            if (isGameUrl(current) && !"/assets/index.html".equals(current.getEncodedPath()) && !"/assets/".equals(current.getEncodedPath())) {
                web.loadUrl(START + "#explorar");
                return;
            }
        }
        if (web != null) web.evaluateJavascript("location.hash === '#explorar' || !location.hash", atHome -> {
            if ("true".equals(atHome)) finish(); else web.evaluateJavascript("location.hash='#explorar'", null);
        });
        else finish();
    }
    @Override protected void onPause() {
        super.onPause();
        if (web != null) {
            web.evaluateJavascript("window.dispatchEvent(new Event('sendero-pause'))", null);
            web.onPause();
        }
    }
    @Override protected void onResume() { super.onResume(); if (web != null) web.onResume(); }
    @Override protected void onDestroy() {
        handler.removeCallbacksAndMessages(null);
        if (fileCallback != null) { fileCallback.onReceiveValue(null); fileCallback = null; }
        if (web != null) { web.removeJavascriptInterface("SenderoAndroid"); web.destroy(); web = null; }
        super.onDestroy();
    }
}
