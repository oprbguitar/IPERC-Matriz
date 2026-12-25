package solutions.andesnova.sstmovil;

import android.Manifest;
import android.app.Activity;
import android.content.ActivityNotFoundException;
import android.content.ContentValues;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.provider.MediaStore;
import android.util.Base64;
import android.view.View;
import android.view.WindowInsets;
import android.webkit.JavascriptInterface;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import java.io.OutputStream;

/** Abre SST Móvil a pantalla completa y le presta lo que un WebView no trae: cámara, archivos, compartir y descargar. */
public class MainActivity extends Activity {
  private static final String HOST = "sst.andesnova.solutions";
  private static final String START = "https://" + HOST + "/movil";
  private static final int CAMERA = 1;
  private static final int FILE = 2;
  private WebView web;
  private PermissionRequest pendingCamera;
  private ValueCallback<Uri[]> pendingFile;
  private Uri photo;

  private static boolean own(Uri uri) {
    return "https".equals(uri.getScheme()) && HOST.equals(uri.getHost());
  }

  @Override protected void onCreate(Bundle state) {
    super.onCreate(state);
    web = new WebView(this);
    setContentView(web);
    if (Build.VERSION.SDK_INT >= 30) {
      web.setOnApplyWindowInsetsListener((View view, WindowInsets insets) -> {
        android.graphics.Insets bars = insets.getInsets(WindowInsets.Type.systemBars() | WindowInsets.Type.displayCutout() | WindowInsets.Type.ime());
        ((View) view.getParent()).setPadding(bars.left, bars.top, bars.right, bars.bottom);
        return WindowInsets.CONSUMED;
      });
    }
    WebSettings settings = web.getSettings();
    settings.setJavaScriptEnabled(true);
    settings.setDomStorageEnabled(true);
    settings.setMediaPlaybackRequiresUserGesture(false);
    settings.setAllowFileAccess(false);
    settings.setAllowContentAccess(false);
    web.addJavascriptInterface(new Bridge(), "SSTAndroid");
    web.setWebViewClient(new WebViewClient() {
      @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
        // El puente solo existe para el portal: todo lo demás se abre en el navegador.
        if (own(request.getUrl())) return false;
        open(request.getUrl());
        return true;
      }
    });
    web.getSettings().setSupportMultipleWindows(false);
    web.setWebChromeClient(new WebChromeClient() {
      @Override public void onPermissionRequest(PermissionRequest request) {
        boolean video = false;
        for (String resource : request.getResources()) video |= PermissionRequest.RESOURCE_VIDEO_CAPTURE.equals(resource);
        if (!video || !own(request.getOrigin())) { request.deny(); return; }
        if (checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED) grant(request);
        else { pendingCamera = request; requestPermissions(new String[] { Manifest.permission.CAMERA }, CAMERA); }
      }
      @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
        if (pendingFile != null) pendingFile.onReceiveValue(null);
        pendingFile = callback;
        photo = null;
        Intent intent = params.createIntent();
        if (params.isCaptureEnabled() && checkSelfPermission(Manifest.permission.CAMERA) == PackageManager.PERMISSION_GRANTED && Build.VERSION.SDK_INT >= 29) {
          ContentValues values = new ContentValues();
          values.put(MediaStore.Images.Media.DISPLAY_NAME, "sst-" + System.currentTimeMillis() + ".jpg");
          values.put(MediaStore.Images.Media.MIME_TYPE, "image/jpeg");
          photo = getContentResolver().insert(MediaStore.Images.Media.EXTERNAL_CONTENT_URI, values);
          intent = new Intent(MediaStore.ACTION_IMAGE_CAPTURE).putExtra(MediaStore.EXTRA_OUTPUT, photo).addFlags(Intent.FLAG_GRANT_WRITE_URI_PERMISSION);
        }
        try { startActivityForResult(intent, FILE); return true; }
        catch (ActivityNotFoundException error) { pendingFile = null; callback.onReceiveValue(null); return true; }
      }
    });
    if (state == null || web.restoreState(state) == null) web.loadUrl(START + returned(getIntent()));
  }

  /** Boleto que devuelve el navegador tras el permiso de Drive. Solo sirve junto con el verificador que guarda la página. */
  private static String returned(Intent intent) {
    Uri uri = intent == null ? null : intent.getData();
    if (uri == null || !"sstmovil".equals(uri.getScheme()) || !"drive".equals(uri.getHost())) return "";
    String ticket = uri.getLastPathSegment();
    return ticket != null && ticket.matches("[\\w-]{5,60}") ? "#/drive/" + ticket : "";
  }

  @Override protected void onNewIntent(Intent intent) {
    super.onNewIntent(intent);
    String route = returned(intent);
    // Cambia solo la ruta: no recarga la página.
    if (!route.isEmpty()) web.evaluateJavascript("location.hash='" + route + "'", null);
  }

  private void grant(PermissionRequest request) {
    request.grant(new String[] { PermissionRequest.RESOURCE_VIDEO_CAPTURE });
  }

  private void open(Uri uri) {
    if (!"https".equals(uri.getScheme()) && !"http".equals(uri.getScheme())) return;
    try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (ActivityNotFoundException ignored) { }
  }

  @Override public void onRequestPermissionsResult(int code, String[] names, int[] results) {
    if (code != CAMERA || pendingCamera == null) return;
    if (results.length > 0 && results[0] == PackageManager.PERMISSION_GRANTED) grant(pendingCamera); else pendingCamera.deny();
    pendingCamera = null;
  }

  @Override protected void onActivityResult(int code, int result, Intent data) {
    if (code != FILE || pendingFile == null) return;
    Uri[] files = null;
    if (result == RESULT_OK) files = photo != null ? new Uri[] { photo } : WebChromeClient.FileChooserParams.parseResult(result, data);
    else if (photo != null) getContentResolver().delete(photo, null, null);
    pendingFile.onReceiveValue(files);
    pendingFile = null;
    photo = null;
  }

  @Override protected void onSaveInstanceState(Bundle state) { super.onSaveInstanceState(state); web.saveState(state); }
  @Override public void onBackPressed() { if (web.canGoBack()) web.goBack(); else super.onBackPressed(); }

  private class Bridge {
    /** Google no muestra su pantalla de permiso dentro de un WebView: se abre en el navegador. */
    @JavascriptInterface public void connect(String url) {
      Uri uri = Uri.parse(url);
      if (own(uri) && "/api/drive/start".equals(uri.getPath())) runOnUiThread(() -> open(uri));
    }
    @JavascriptInterface public void share(String text) {
      runOnUiThread(() -> startActivity(Intent.createChooser(new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text), "Compartir")));
    }
    @JavascriptInterface public void save(String base64, String name, String mime) {
      String message = "No se pudo guardar el archivo.";
      if (Build.VERSION.SDK_INT >= 29) {
        try {
          ContentValues values = new ContentValues();
          values.put(MediaStore.Downloads.DISPLAY_NAME, name.replaceAll("[^\\w.-]", "_"));
          values.put(MediaStore.Downloads.MIME_TYPE, mime);
          values.put(MediaStore.Downloads.RELATIVE_PATH, Environment.DIRECTORY_DOWNLOADS);
          Uri uri = getContentResolver().insert(MediaStore.Downloads.EXTERNAL_CONTENT_URI, values);
          try (OutputStream out = getContentResolver().openOutputStream(uri)) { out.write(Base64.decode(base64, Base64.DEFAULT)); }
          message = "Guardado en Descargas: " + name;
        } catch (Exception ignored) { }
      }
      String shown = message;
      runOnUiThread(() -> Toast.makeText(MainActivity.this, shown, Toast.LENGTH_LONG).show());
    }
  }
}
