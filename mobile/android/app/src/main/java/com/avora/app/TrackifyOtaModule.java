package com.avora.app;

import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageInfo;
import android.content.pm.PackageManager;
import android.content.pm.Signature;
import android.net.Uri;
import android.os.Build;
import android.provider.Settings;
import androidx.core.content.FileProvider;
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
import java.util.HashSet;
import java.util.Locale;
import java.util.Set;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

/**
 * Native Android OTA & in-app APK updater supporting GitHub redirects,
 * truncated/interrupted download guards, SHA-256 verification, atomic rollback,
 * signing-key preservation checks, and seamless in-place FileProvider upgrades.
 */
public class TrackifyOtaModule extends ReactContextBaseJavaModule {
  private static final String APK_DIR = "apk_updates";
  private static final String APK_FILE = "avora-update.apk";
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
          current.exists()
              && current.length() > 0
              && (stagedForBuild == 0 || stagedForBuild >= BuildConfig.VERSION_CODE);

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
    for (int hop = 0; hop < 8; hop++) {
      URL url = new URL(currentUrl);
      if (!"https".equalsIgnoreCase(url.getProtocol())) {
        throw new SecurityException("Updates must download over HTTPS.");
      }
      HttpURLConnection conn = (HttpURLConnection) url.openConnection();
      conn.setConnectTimeout(15000);
      conn.setReadTimeout(45000);
      conn.setInstanceFollowRedirects(false);
      conn.setRequestMethod("GET");
      conn.setRequestProperty("User-Agent", "Avora-Android-Updater");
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

  private static String bytesToHex(byte[] bytes) {
    StringBuilder hex = new StringBuilder();
    for (byte b : bytes) {
      hex.append(String.format(Locale.US, "%02x", b));
    }
    return hex.toString();
  }

  @SuppressWarnings("deprecation")
  private static Set<String> extractSigningCertHashes(PackageInfo info) throws Exception {
    Set<String> hashes = new HashSet<>();
    if (info == null) return hashes;
    Signature[] sigs = null;
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.P && info.signingInfo != null) {
      sigs = info.signingInfo.hasMultipleSigners()
          ? info.signingInfo.getApkContentsSigners()
          : info.signingInfo.getSigningCertificateHistory();
    } else if (info.signatures != null) {
      sigs = info.signatures;
    }
    if (sigs != null) {
      MessageDigest md = MessageDigest.getInstance("SHA-256");
      for (Signature sig : sigs) {
        md.reset();
        hashes.add(bytesToHex(md.digest(sig.toByteArray())));
      }
    }
    return hashes;
  }

  @SuppressWarnings("deprecation")
  private boolean checkApkCompatibility(Context ctx, File apkFile) throws Exception {
    PackageManager pm = ctx.getPackageManager();
    int flags = Build.VERSION.SDK_INT >= Build.VERSION_CODES.P
        ? PackageManager.GET_SIGNING_CERTIFICATES
        : PackageManager.GET_SIGNATURES;
    PackageInfo archiveInfo = pm.getPackageArchiveInfo(apkFile.getAbsolutePath(), flags);
    if (archiveInfo == null) {
      throw new IllegalStateException("Downloaded APK package appears damaged or incomplete.");
    }
    if (!ctx.getPackageName().equals(archiveInfo.packageName)) {
      throw new SecurityException("Downloaded APK package identifier does not match Avora.");
    }
    PackageInfo installedInfo = pm.getPackageInfo(ctx.getPackageName(), flags);
    Set<String> archiveHashes = extractSigningCertHashes(archiveInfo);
    Set<String> installedHashes = extractSigningCertHashes(installedInfo);
    if (!archiveHashes.isEmpty() && !installedHashes.isEmpty()) {
      for (String h : archiveHashes) {
        if (installedHashes.contains(h)) {
          return true;
        }
      }
      return false;
    }
    return true;
  }

  private void launchApkInstallIntent(ReactApplicationContext ctx, File apkFile) {
    Uri contentUri = FileProvider.getUriForFile(
        ctx, ctx.getPackageName() + ".fileprovider", apkFile);
    Intent installIntent = new Intent(Intent.ACTION_VIEW);
    installIntent.setDataAndType(contentUri, "application/vnd.android.package-archive");
    installIntent.addFlags(
        Intent.FLAG_ACTIVITY_NEW_TASK | Intent.FLAG_GRANT_READ_URI_PERMISSION);
    ctx.startActivity(installIntent);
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
      File partial = TrackifyOtaStore.getStagingPartialBundle(getReactApplicationContext());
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

        TrackifyOtaStore.cleanupPartialDownloads(getReactApplicationContext());
        File stagingDir = partial.getParentFile();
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

        String contentType = conn.getContentType();
        if (contentType != null && contentType.toLowerCase(Locale.US).contains("text/html")) {
          promise.reject("OTA_INVALID_PAYLOAD", "Update URL returned a web page instead of an update bundle.");
          return;
        }

        long contentLength = conn.getContentLengthLong();
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        long downloaded = 0;
        byte[] headProbe = new byte[16];
        int headLen = 0;

        try (InputStream in = new BufferedInputStream(conn.getInputStream());
             FileOutputStream out = new FileOutputStream(partial, false)) {
          byte[] buf = new byte[16384];
          int read;
          while ((read = in.read(buf)) != -1) {
            if (headLen < headProbe.length) {
              int copy = Math.min(headProbe.length - headLen, read);
              System.arraycopy(buf, 0, headProbe, headLen, copy);
              headLen += copy;
            }
            out.write(buf, 0, read);
            digest.update(buf, 0, read);
            downloaded += read;
            if (contentLength > 0) {
              emitProgress(Math.min(1.0, (double) downloaded / (double) contentLength));
            }
          }
          out.getFD().sync();
        }

        if (downloaded < 256 || (contentLength > 0 && downloaded != contentLength)) {
          //noinspection ResultOfMethodCallIgnored
          partial.delete();
          promise.reject(
              "OTA_INTERRUPTED",
              "Update download was interrupted before completion. Please try again.");
          return;
        }

        String headStr = new String(headProbe, 0, headLen, java.nio.charset.StandardCharsets.UTF_8)
            .trim()
            .toLowerCase(Locale.US);
        if (headStr.startsWith("<!doctype") || headStr.startsWith("<html")) {
          //noinspection ResultOfMethodCallIgnored
          partial.delete();
          promise.reject("OTA_INVALID_PAYLOAD", "Update file validation failed.");
          return;
        }

        String actualSha = bytesToHex(digest.digest());
        if (expectedSha256 != null
            && !expectedSha256.trim().isEmpty()
            && !actualSha.equalsIgnoreCase(expectedSha256.trim())) {
          //noinspection ResultOfMethodCallIgnored
          partial.delete();
          promise.reject("OTA_CHECKSUM_MISMATCH", "Downloaded update integrity verification failed.");
          return;
        }

        File staging = TrackifyOtaStore.getStagingBundle(getReactApplicationContext());
        if (!TrackifyOtaStore.moveFileSafe(partial, staging)) {
          promise.reject("OTA_STAGE_ERROR", "Unable to stage downloaded update.");
          return;
        }

        File current = TrackifyOtaStore.getCurrentBundle(getReactApplicationContext());
        File previous = TrackifyOtaStore.getPreviousBundle(getReactApplicationContext());
        boolean hadPreviousCurrent = current.exists() && current.length() > 0;
        if (hadPreviousCurrent && !TrackifyOtaStore.moveFileSafe(current, previous)) {
          promise.reject("OTA_STAGE_ERROR", "Unable to preserve previous update snapshot.");
          return;
        }

        if (!TrackifyOtaStore.moveFileSafe(staging, current)) {
          if (hadPreviousCurrent && previous.exists()) {
            TrackifyOtaStore.moveFileSafe(previous, current);
          }
          promise.reject("OTA_STAGE_ERROR", "Unable to activate downloaded update.");
          return;
        }

        JSONObject meta = TrackifyOtaStore.readMetadata(getReactApplicationContext());
        String prevVer = meta.optString("otaVersion", "");
        if (!prevVer.isEmpty() && !prevVer.equals(otaVersion)) {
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
        TrackifyOtaStore.cleanupPartialDownloads(getReactApplicationContext());
        promise.reject("OTA_DOWNLOAD_ERROR", ex.getMessage(), ex);
      } finally {
        if (conn != null) {
          conn.disconnect();
        }
      }
    });
  }

  @ReactMethod
  public void downloadAndInstallApk(
      String apkUrl,
      String expectedSha256,
      Promise promise) {
    executor.execute(() -> {
      HttpURLConnection conn = null;
      ReactApplicationContext ctx = getReactApplicationContext();
      File dir = new File(ctx.getCacheDir(), APK_DIR);
      if (!dir.exists()) {
        //noinspection ResultOfMethodCallIgnored
        dir.mkdirs();
      }
      File apkFile = new File(dir, APK_FILE);
      File partialFile = new File(dir, APK_FILE + ".part");
      try {
        if (partialFile.exists()) {
          //noinspection ResultOfMethodCallIgnored
          partialFile.delete();
        }

        conn = openFollowingRedirects(apkUrl);
        int code = conn.getResponseCode();
        if (code < 200 || code >= 300) {
          promise.reject("OTA_HTTP_ERROR", "Update server returned HTTP " + code);
          return;
        }

        long contentLength = conn.getContentLengthLong();
        MessageDigest digest = MessageDigest.getInstance("SHA-256");
        long downloaded = 0;
        byte[] magic = new byte[4];
        int magicLen = 0;

        try (InputStream in = new BufferedInputStream(conn.getInputStream());
             FileOutputStream out = new FileOutputStream(partialFile, false)) {
          byte[] buf = new byte[32768];
          int read;
          while ((read = in.read(buf)) != -1) {
            if (magicLen < magic.length) {
              int copy = Math.min(magic.length - magicLen, read);
              System.arraycopy(buf, 0, magic, magicLen, copy);
              magicLen += copy;
            }
            out.write(buf, 0, read);
            digest.update(buf, 0, read);
            downloaded += read;
            if (contentLength > 0) {
              emitProgress(Math.min(1.0, (double) downloaded / (double) contentLength));
            }
          }
          out.getFD().sync();
        }

        boolean validZipMagic =
            magicLen >= 4 && magic[0] == 0x50 && magic[1] == 0x4B && magic[2] == 0x03 && magic[3] == 0x04;
        if (!validZipMagic || downloaded < 1024 || (contentLength > 0 && downloaded != contentLength)) {
          //noinspection ResultOfMethodCallIgnored
          partialFile.delete();
          promise.reject(
              "OTA_INTERRUPTED",
              "APK download was interrupted or corrupted. Please try again.");
          return;
        }

        String actualSha = bytesToHex(digest.digest());
        if (expectedSha256 != null
            && !expectedSha256.trim().isEmpty()
            && !actualSha.equalsIgnoreCase(expectedSha256.trim())) {
          //noinspection ResultOfMethodCallIgnored
          partialFile.delete();
          promise.reject("OTA_CHECKSUM_MISMATCH", "Downloaded APK failed integrity check.");
          return;
        }

        if (!TrackifyOtaStore.moveFileSafe(partialFile, apkFile)) {
          promise.reject("OTA_STAGE_ERROR", "Unable to prepare downloaded APK.");
          return;
        }

        if (!checkApkCompatibility(ctx, apkFile)) {
          //noinspection ResultOfMethodCallIgnored
          apkFile.delete();
          promise.reject(
              "OTA_SIGNATURE_MISMATCH",
              "This release APK has a different signing certificate than your installed app. Back up your data in Settings -> Data Backup & Restore before installing manually.");
          return;
        }

        emitProgress(1.0);
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
            && !ctx.getPackageManager().canRequestPackageInstalls()) {
          Intent permIntent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES);
          permIntent.setData(Uri.parse("package:" + ctx.getPackageName()));
          permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
          ctx.startActivity(permIntent);
          promise.resolve("permission_required");
          return;
        }

        launchApkInstallIntent(ctx, apkFile);
        promise.resolve("installer_launched");
      } catch (Exception ex) {
        if (partialFile.exists()) {
          //noinspection ResultOfMethodCallIgnored
          partialFile.delete();
        }
        promise.reject("OTA_APK_ERROR", ex.getMessage(), ex);
      } finally {
        if (conn != null) {
          conn.disconnect();
        }
      }
    });
  }

  @ReactMethod
  public void installDownloadedApk(Promise promise) {
    try {
      ReactApplicationContext ctx = getReactApplicationContext();
      File apkFile = new File(new File(ctx.getCacheDir(), APK_DIR), APK_FILE);
      if (!apkFile.exists() || apkFile.length() < 1024) {
        promise.reject("OTA_APK_MISSING", "No verified APK update is ready on disk.");
        return;
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O
          && !ctx.getPackageManager().canRequestPackageInstalls()) {
        Intent permIntent = new Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES);
        permIntent.setData(Uri.parse("package:" + ctx.getPackageName()));
        permIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);
        ctx.startActivity(permIntent);
        promise.resolve("permission_required");
        return;
      }
      launchApkInstallIntent(ctx, apkFile);
      promise.resolve("installer_launched");
    } catch (Exception ex) {
      promise.reject("OTA_APK_ERROR", ex.getMessage(), ex);
    }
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
