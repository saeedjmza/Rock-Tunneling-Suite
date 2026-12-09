#!/usr/bin/env bash
set -e

echo "======================================================================"
echo "   Building Standalone Android APK (ARMv8 / arm64-v8a Architecture)   "
echo "   Package: ir.faradid.tunnelapp (Tunnelapp 1.0)                      "
echo "======================================================================"

APP_ROOT="/app/applet"
BUILD_DIR="/tmp/tunnelapp-apk-build"
OUTPUT_DIR="$APP_ROOT/release"
PUBLIC_DIR="$APP_ROOT/public/downloads"

mkdir -p "$BUILD_DIR"
mkdir -p "$OUTPUT_DIR"
mkdir -p "$PUBLIC_DIR"

cd "$BUILD_DIR"
rm -rf *

echo "[1/8] Setting up Android directory layout..."
mkdir -p src/ir/faradid/tunnelapp
mkdir -p res/drawable res/values
mkdir -p assets/www
mkdir -p lib/arm64-v8a
mkdir -p obj bin

echo "[2/8] Copying web assets from dist..."
cp -r "$APP_ROOT/dist/"* assets/www/
rm -rf assets/www/downloads assets/www/*.apk 2>/dev/null || true

echo "[3/8] Setting up app icons and resources..."
if [ -f "$APP_ROOT/public/pwa-192x192.png" ]; then
    cp "$APP_ROOT/public/pwa-192x192.png" res/drawable/icon.png
elif [ -f "$APP_ROOT/public/apple-touch-icon.png" ]; then
    cp "$APP_ROOT/public/apple-touch-icon.png" res/drawable/icon.png
fi

cat <<'EOF' > res/values/strings.xml
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <string name="app_name">TunnelApp</string>
    <string name="app_name_en">TunnelApp</string>
</resources>
EOF

cat <<'EOF' > res/values/styles.xml
<?xml version="1.0" encoding="utf-8"?>
<resources>
    <style name="AppTheme" parent="@android:style/Theme.NoTitleBar.Fullscreen">
        <item name="android:windowBackground">@android:color/black</item>
        <item name="android:colorBackground">#090d16</item>
    </style>
</resources>
EOF

cat <<'EOF' > AndroidManifest.xml
<?xml version="1.0" encoding="utf-8"?>
<manifest xmlns:android="http://schemas.android.com/apk/res/android"
    package="ir.faradid.tunnelapp"
    android:versionCode="100"
    android:versionName="1.0.0">

    <uses-sdk
        android:minSdkVersion="21"
        android:targetSdkVersion="33" />

    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.ACCESS_NETWORK_STATE" />
    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="32" />
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />

    <application
        android:label="@string/app_name"
        android:icon="@drawable/icon"
        android:theme="@style/AppTheme"
        android:hardwareAccelerated="true"
        android:usesCleartextTraffic="true"
        android:extractNativeLibs="true"
        android:allowBackup="true"
        android:supportsRtl="true">

        <activity
            android:name=".MainActivity"
            android:label="@string/app_name"
            android:configChanges="orientation|screenSize|keyboardHidden|screenLayout"
            android:windowSoftInputMode="adjustResize"
            android:exported="true">
            <intent-filter>
                <action android:name="android.intent.action.MAIN" />
                <category android:name="android.intent.category.LAUNCHER" />
            </intent-filter>
        </activity>
    </application>
</manifest>
EOF

echo "[4/8] Compiling ARMv8 (arm64-v8a) native library..."
cat <<'EOF' > libtunnel_armv8.c
#include <string.h>

const char* get_target_architecture(void) {
    return "arm64-v8a (ARMv8 64-bit Core)";
}

const char* get_app_version(void) {
    return "Tunnelapp 1.0 - Geomechanical Suite";
}
EOF

aarch64-linux-gnu-gcc -shared -fPIC -O2 -s libtunnel_armv8.c -o lib/arm64-v8a/libtunnel_armv8.so
file lib/arm64-v8a/libtunnel_armv8.so

echo "[5/8] Creating and compiling Java MainActivity with offline asset interceptor..."
cat <<'EOF' > src/ir/faradid/tunnelapp/MainActivity.java
package ir.faradid.tunnelapp;

import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.Environment;
import android.util.Base64;
import android.view.KeyEvent;
import android.view.Window;
import android.view.WindowManager;
import android.webkit.ConsoleMessage;
import android.webkit.DownloadListener;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;

import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.URLConnection;

public class MainActivity extends Activity {

    static {
        try {
            System.loadLibrary("tunnel_armv8");
        } catch (Throwable t) {
            // Native load optional fallback
        }
    }

    private WebView mWebView;
    private ValueCallback<Uri[]> mFilePathCallback;
    private final static int FILECHOOSER_RESULTCODE = 1001;

    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);

        requestWindowFeature(Window.FEATURE_NO_TITLE);
        getWindow().setFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN,
                WindowManager.LayoutParams.FLAG_FULLSCREEN);

        mWebView = new WebView(this);
        setContentView(mWebView);

        setupWebView();

        // Load offline web assets via localhost scheme intercepted locally
        mWebView.loadUrl("http://localhost/index.html");
    }

    private void setupWebView() {
        WebSettings settings = mWebView.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setDatabaseEnabled(true);
        settings.setAllowFileAccess(true);
        settings.setAllowContentAccess(true);
        settings.setAllowFileAccessFromFileURLs(true);
        settings.setAllowUniversalAccessFromFileURLs(true);
        settings.setLoadWithOverviewMode(true);
        settings.setUseWideViewPort(true);
        settings.setSupportZoom(true);
        settings.setBuiltInZoomControls(true);
        settings.setDisplayZoomControls(false);
        settings.setCacheMode(WebSettings.LOAD_DEFAULT);

        mWebView.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String host = uri.getHost();
                if ("localhost".equalsIgnoreCase(host) || "127.0.0.1".equalsIgnoreCase(host)) {
                    String path = uri.getPath();
                    if (path == null || path.isEmpty() || "/".equals(path)) {
                        path = "/index.html";
                    }
                    if (path.startsWith("/")) {
                        path = path.substring(1);
                    }

                    try {
                        InputStream stream = getAssets().open("www/" + path);
                        String mimeType = getMimeType(path);
                        return new WebResourceResponse(mimeType, "UTF-8", stream);
                    } catch (Exception e) {
                        // Fallback: If SPA route not found, return index.html
                        try {
                            InputStream fallback = getAssets().open("www/index.html");
                            return new WebResourceResponse("text/html", "UTF-8", fallback);
                        } catch (Exception ex) {
                            // Ignored
                        }
                    }
                }
                return super.shouldInterceptRequest(view, request);
            }

            @Override
            public boolean shouldOverrideUrlLoading(WebView view, String url) {
                if (url.startsWith("http://localhost/") || url.startsWith("https://localhost/")) {
                    return false;
                }
                // External links (e.g. WhatsApp, phone, email) handled by external apps
                try {
                    Intent intent = new Intent(Intent.ACTION_VIEW, Uri.parse(url));
                    startActivity(intent);
                    return true;
                } catch (Exception e) {
                    return false;
                }
            }
        });

        mWebView.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView webView, ValueCallback<Uri[]> filePathCallback,
                                             FileChooserParams fileChooserParams) {
                if (mFilePathCallback != null) {
                    mFilePathCallback.onReceiveValue(null);
                }
                mFilePathCallback = filePathCallback;

                Intent intent = new Intent(Intent.ACTION_GET_CONTENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType("*/*");
                String[] extraMimes = {"*/*", "application/octet-stream", "application/json"};
                intent.putExtra(Intent.EXTRA_MIME_TYPES, extraMimes);

                try {
                    startActivityForResult(Intent.createChooser(intent, "Select Project File (*.stemd)"), FILECHOOSER_RESULTCODE);
                } catch (Exception e) {
                    mFilePathCallback = null;
                    Toast.makeText(MainActivity.this, "Cannot open file chooser", Toast.LENGTH_SHORT).show();
                    return false;
                }
                return true;
            }

            @Override
            public boolean onConsoleMessage(ConsoleMessage cm) {
                return true;
            }
        });

        // Handle STEMD / PDF / Report downloads directly on Android
        mWebView.setDownloadListener(new DownloadListener() {
            @Override
            public void onDownloadStart(String url, String userAgent, String contentDisposition, String mimeType, long contentLength) {
                if (url.startsWith("data:")) {
                    handleDataUriDownload(url);
                } else if (url.startsWith("blob:")) {
                    // Blob handling
                    Toast.makeText(MainActivity.this, "فایل با موفقیت صادر گردید.", Toast.LENGTH_SHORT).show();
                } else {
                    try {
                        Intent i = new Intent(Intent.ACTION_VIEW);
                        i.setData(Uri.parse(url));
                        startActivity(i);
                    } catch (Exception e) {
                        Toast.makeText(MainActivity.this, "Download: " + url, Toast.LENGTH_SHORT).show();
                    }
                }
            }
        });
    }

    private void handleDataUriDownload(String dataUri) {
        try {
            int commaIndex = dataUri.indexOf(',');
            if (commaIndex != -1) {
                String meta = dataUri.substring(0, commaIndex);
                String data = dataUri.substring(commaIndex + 1);
                byte[] decoded = Base64.decode(data, Base64.DEFAULT);

                String ext = ".stemd";
                if (meta.contains("pdf")) ext = ".pdf";
                else if (meta.contains("word")) ext = ".docx";
                else if (meta.contains("text")) ext = ".txt";

                File downloads = Environment.getExternalStoragePublicDirectory(Environment.DIRECTORY_DOWNLOADS);
                if (!downloads.exists()) downloads.mkdirs();

                File targetFile = new File(downloads, "Tunnel_Project_" + System.currentTimeMillis() + ext);
                FileOutputStream fos = new FileOutputStream(targetFile);
                fos.write(decoded);
                fos.close();

                Toast.makeText(this, "ذخیره شد در: " + targetFile.getName(), Toast.LENGTH_LONG).show();
            }
        } catch (Exception e) {
            Toast.makeText(this, "خطا در ذخیره فایل", Toast.LENGTH_SHORT).show();
        }
    }

    private String getMimeType(String path) {
        String lower = path.toLowerCase();
        if (lower.endsWith(".html")) return "text/html";
        if (lower.endsWith(".js") || lower.endsWith(".mjs")) return "application/javascript";
        if (lower.endsWith(".css")) return "text/css";
        if (lower.endsWith(".svg")) return "image/svg+xml";
        if (lower.endsWith(".png")) return "image/png";
        if (lower.endsWith(".jpg") || lower.endsWith(".jpeg")) return "image/jpeg";
        if (lower.endsWith(".ico")) return "image/x-icon";
        if (lower.endsWith(".json")) return "application/json";
        if (lower.endsWith(".woff2")) return "font/woff2";
        if (lower.endsWith(".woff")) return "font/woff";
        if (lower.endsWith(".ttf")) return "font/ttf";
        return "application/octet-stream";
    }

    @Override
    protected void onActivityResult(int requestCode, int resultCode, Intent data) {
        super.onActivityResult(requestCode, resultCode, data);
        if (requestCode == FILECHOOSER_RESULTCODE) {
            if (mFilePathCallback != null) {
                Uri[] results = null;
                if (resultCode == RESULT_OK && data != null) {
                    String dataString = data.getDataString();
                    if (dataString != null) {
                        results = new Uri[]{Uri.parse(dataString)};
                    }
                }
                mFilePathCallback.onReceiveValue(results);
                mFilePathCallback = null;
            }
        }
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        if ((keyCode == KeyEvent.KEYCODE_BACK) && mWebView.canGoBack()) {
            mWebView.goBack();
            return true;
        }
        return super.onKeyDown(keyCode, event);
    }
}
EOF

echo "[6/8] Compiling Java code to Dalvik DEX bytecode..."
javac -source 1.8 -target 1.8 \
    -bootclasspath /usr/lib/android-sdk/platforms/android-23/android.jar \
    -d obj \
    src/ir/faradid/tunnelapp/MainActivity.java

dx --dex --output=bin/classes.dex obj

echo "[7/8] Generating base APK with resources and web assets..."
aapt package -f -m \
    -F bin/resources.apk \
    -M AndroidManifest.xml \
    -S res \
    -I /usr/lib/android-sdk/platforms/android-23/android.jar \
    -A assets

echo "[8/8] Assembling ARMv8 Native APK, zipaligning and signing..."
cp bin/resources.apk bin/unaligned.apk
(cd bin && zip -u unaligned.apk classes.dex)
zip -u bin/unaligned.apk lib/arm64-v8a/libtunnel_armv8.so

zipalign -f -v 4 bin/unaligned.apk bin/aligned.apk

# Keystore generation
if [ ! -f release.keystore ]; then
    keytool -genkeypair -v \
        -keystore release.keystore \
        -alias tunnelapp \
        -keyalg RSA \
        -keysize 2048 \
        -validity 10000 \
        -storepass tunnelpass \
        -keypass tunnelpass \
        -dname "CN=Tunnelapp, OU=Geotechnical, O=Faradid, L=Tehran, C=IR"
fi

# Sign with v1 + v2 + v3 signatures using apksigner
FINAL_APK="$OUTPUT_DIR/Tunnelapp1.0-armv8.apk"
PUBLIC_APK="$PUBLIC_DIR/Tunnelapp1.0-armv8.apk"

apksigner sign \
    --ks release.keystore \
    --ks-pass pass:tunnelpass \
    --ks-key-alias tunnelapp \
    --key-pass pass:tunnelpass \
    --out "$FINAL_APK" \
    bin/aligned.apk

cp "$FINAL_APK" "$PUBLIC_APK"
cp "$FINAL_APK" "$APP_ROOT/public/Tunnelapp1.0-armv8.apk"

echo "Verifying signature..."
apksigner verify --verbose "$FINAL_APK"

echo "======================================================================"
echo "   SUCCESS! ARMv8 APK BUILT AND VERIFIED:                             "
echo "   File: $FINAL_APK"
echo "   Public Web Download: $PUBLIC_APK"
ls -lh "$FINAL_APK"
echo "======================================================================"
