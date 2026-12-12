package com.example.myapp;

import android.content.Intent;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableMap;
import com.facebook.react.modules.core.DeviceEventManagerModule;
import java.io.BufferedInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.security.MessageDigest;
import java.util.Locale;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

/**
 * Native Android OTA bundle downloader (supporting GitHub HTTPS redirects),
 * SHA-256 verifier, binary runtime compatibility guard, rollback manager, and app restarter.
 */
public class TrackifyOtaModule extends ReactContextBaseJavaModule {
  private final ExecutorService executor = Executors.newSingleThreadExecutor();

  public TrackifyOtaModule(ReactApplicationContext context) {
    super(context);
  }

  @Override
  public String getName() {
    return "TrackifyOta";
  }

  private void emitProgress(double progress) {
    ReactApplicationContext ctx = getReactApplicationContext();
    if (ctx.hasActiveReactInstance()) {
      WritableMap params = Arguments.createMap();
      params.putDouble("progress", progress);
      ctx.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter.class)
          .emit("TrackifyOtaProgress", params);
    }
  }

  @ReactMethod
  public void addListener(String eventName) {
    // Required for RN NativeEventEmitter
  }

  @ReactMethod
  public void removeListeners(Integer count) {
    // Required for RN NativeEventEmitter
  }

  @ReactMethod
  public void getStatus(Promise promise) {
    try {
      JSONObject meta = TrackifyOtaStore.readMetadata(getReactApplicationContext());
      File current = TrackifyOtaStore.getCurrentBundle(getReactApplicationContext());
      File previous = TrackifyOtaStore.getPreviousBundle(getReactApplicationContext());

      int stagedForBuild = meta.optInt("apkVersionCode", 0);
      boolean activeForThisApk =
          current.exists() && (stagedForBuild == 0 || stagedForBuild >= BuildConfig.VERSION_CODE);

      WritableMap map = Arguments.createMap();
      map.putString("nativeAppVersion", BuildConfig.VERSION_NAME);
      map.putString("nativeRuntimeVersion", BuildConfig.OTA_RUNTIME_VERSION);
      map.putInt("nativeBuildNumber", BuildConfig.VERSION_CODE);
      map.putBoolean("hasOtaBundle", activeForThisApk);
      map.putBoolean("canRollback", previous.exists() || activeForThisApk);
      map.putString("otaVersion", activeForThisApk ? meta.optString("otaVersion", "") : "");
      map.putString("channel", meta.optString("channel", "release"));
      map.putString("installedAtUtc", meta.optString("installedAtUtc", ""));
      map.putString("lastError", meta.optString("lastError", ""));
      promise.resolve(map);
    } catch (Exception ex) {
      promise.reject("OTA_STATUS_ERROR", ex.getMessage(), ex);
    }
  }

  @ReactMethod
  public void markBootConfirmed(Promise promise) {
    try {
      JSONObject meta = TrackifyOtaStore.readMetadata(getReactApplicationContext());
      if (meta.optBoolean("pendingBootConfirm", false)) {
        meta.put("pendingBootConfirm", false);
        meta.put("crashCount", 0);
        TrackifyOtaStore.writeMetadata(getReactApplicationContext(), meta);
      }
      promise.resolve(true);
    } catch (Exception ex) {
      promise.reject("OTA_CONFIRM_ERROR", ex.getMessage(), ex);
    }
  }

  private static HttpURLConnection openFollowingRedirects(String initialUrl) throws Exception {
    String currentUrl = initialUrl;
    for (int hop = 0; hop < 6; hop++) {
      URL url = new URL(currentUrl);
      HttpURLConnection conn = (HttpURLConnection) url.openConnection();
      conn.setConnectTimeout(15000);
      conn.setReadTimeout(30000);
      conn.setInstanceFollowRedirects(false);
      conn.setRequestMethod("GET");
      conn.setRequestProperty("User-Agent", "Avora-Android-OTA");
      int code = conn.getResponseCode();
      if (code == HttpURLConnection.HTTP_MOVED_PERM
          || code == HttpURLConnection.HTTP_MOVED_TEMP
          || code == HttpURLConnection.HTTP_SEE_OTHER
          || code == 307
          || code == 308) {
        String location = conn.getHeaderField("Location");
        conn.disconnect();
        if (location == null || location.trim().isEmpty()) {
          throw new IllegalStateException("Redirect without Location header");
        }
        currentUrl = new URL(url, location).toString();
        continue;
      }
      return conn;
    }
    throw new IllegalStateException("Too many HTTP redirects while downloading update");
  }

  @ReactMethod
  public void downloadAndStageBundle(
      String bundleUrl,
      String otaVersion,
      String nativeRuntimeVersion,
      String channel,
      String expectedSha256,
      Promise promise) {
    executor.execute(() -> {
      HttpURLConnection conn = null;
      try {
        String effectiveRuntime =
            (nativeRuntimeVersion == null || nativeRuntimeVersion.trim().isEmpty())
                ? "1"
                : nativeRuntimeVersion.trim();
        if (!BuildConfig.OTA_RUNTIME_VERSION.equals(effectiveRuntime)) {
          promise.reject(
              "OTA_INCOMPATIBLE",
              "This update requires installing the newer Avora APK release.");
          return;
        }

        File staging = TrackifyOtaStore.getStagingBundle(getReactApplicationContext());
        File stagingDir = staging.getParentFile();
        if (stagingDir != null && !stagingDir.exists()) {
          //noinspection ResultOfMethodCallIgnored
          stagingDir.mkdirs();
        }

        conn = openFollowingRedirects(bundleUrl);
        int code = conn.getResponseCode();
        if (code < 200 || code >= 300) {
          promise.reject("OTA_HTTP_ERROR", "Update server returned HTTP " + code);
          return;
        }

        long contentLength = conn.getContentLengthLong();
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        long downloaded = 0;

        try (InputStream in = new BufferedInputStream(conn.getInputStream());
             FileOutputStream out = new FileOutputStream(staging, false)) {
          byte[] buf = new byte[16384];
          int read;
          while ((read = in.read(buf)) != -1) {
            out.write(buf, 0, read);
            digest.update(buf, 0, read);
            downloaded += read;
            if (contentLength > 0) {
              emitProgress(Math.min(1.0, (double) downloaded / (double) contentLength));
            }
          }
          out.getFD().sync();
        }

        if (downloaded == 0) {
          //noinspection ResultOfMethodCallIgnored
          staging.delete();
          promise.reject("OTA_EMPTY_BUNDLE", "Downloaded update is empty.");
          return;
        }

        byte[] hashBytes = digest.digest();
        StringBuilder hex = new StringBuilder();
        for (byte b : hashBytes) {
          hex.append(String.format(Locale.US, "%02x", b));
        }
        String actualSha = hex.toString();

        if (expectedSha256 != null
            && !expectedSha256.trim().isEmpty()
            && !actualSha.equalsIgnoreCase(expectedSha256.trim())) {
          //noinspection ResultOfMethodCallIgnored
          staging.delete();
          promise.reject("OTA_CHECKSUM_MISMATCH", "Downloaded update integrity verification failed.");
          return;
        }

        File current = TrackifyOtaStore.getCurrentBundle(getReactApplicationContext());
        File previous = TrackifyOtaStore.getPreviousBundle(getReactApplicationContext());
        File currentDir = current.getParentFile();
        File previousDir = previous.getParentFile();
        if (currentDir != null && !currentDir.exists()) {
          //noinspection ResultOfMethodCallIgnored
          currentDir.mkdirs();
        }
        if (previousDir != null && !previousDir.exists()) {
          //noinspection ResultOfMethodCallIgnored
          previousDir.mkdirs();
        }

        if (current.exists()) {
          if (previous.exists()) {
            //noinspection ResultOfMethodCallIgnored
            previous.delete();
          }
          //noinspection ResultOfMethodCallIgnored
          current.renameTo(previous);
        }

        if (!staging.renameTo(current)) {
          promise.reject("OTA_STAGE_ERROR", "Unable to prepare downloaded update.");
          return;
        }

        JSONObject meta = TrackifyOtaStore.readMetadata(getReactApplicationContext());
        String prevVer = meta.optString("otaVersion", "");
        if (!prevVer.isEmpty()) {
          meta.put("previousOtaVersion", prevVer);
        }
        meta.put("otaVersion", otaVersion);
        meta.put("nativeAppVersion", BuildConfig.VERSION_NAME);
        meta.put("nativeRuntimeVersion", effectiveRuntime);
        meta.put("apkVersionCode", BuildConfig.VERSION_CODE);
        meta.put("channel", channel);
        meta.put("sha256", actualSha);
        meta.put("installedAtUtc", String.valueOf(System.currentTimeMillis()));
        meta.put("pendingBootConfirm", false);
        meta.put("crashCount", 0);
        meta.remove("lastError");
        TrackifyOtaStore.writeMetadata(getReactApplicationContext(), meta);

        emitProgress(1.0);
        promise.resolve(actualSha);
      } catch (Exception ex) {
        promise.reject("OTA_DOWNLOAD_ERROR", ex.getMessage(), ex);
      } finally {
        if (conn != null) {
          conn.disconnect();
        }
      }
    });
  }

  @ReactMethod
  public void rollbackToPrevious(Promise promise) {
    try {
      JSONObject meta = TrackifyOtaStore.readMetadata(getReactApplicationContext());
      boolean restoredPrevious = TrackifyOtaStore.rollbackInternal(getReactApplicationContext(), meta);
      promise.resolve(restoredPrevious);
    } catch (Exception ex) {
      promise.reject("OTA_ROLLBACK_ERROR", ex.getMessage(), ex);
    }
  }

  @ReactMethod
  public void restartApp(Promise promise) {
    try {
      ReactApplicationContext ctx = getReactApplicationContext();
      Intent launchIntent = ctx.getPackageManager().getLaunchIntentForPackage(ctx.getPackageName());
      if (launchIntent == null || launchIntent.getComponent() == null) {
        promise.reject("OTA_RESTART_ERROR", "Cannot locate main launcher activity.");
        return;
      }
      Intent restartIntent = Intent.makeRestartActivityTask(launchIntent.getComponent());
      restartIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
      ctx.startActivity(restartIntent);
      promise.resolve(true);
      Runtime.getRuntime().exit(0);
    } catch (Exception ex) {
      promise.reject("OTA_RESTART_ERROR", ex.getMessage(), ex);
    }
  }
}
