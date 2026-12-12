package com.example.myapp;

import android.content.Context;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

/**
 * Manages OTA JS bundle files and crash-safe rollback metadata under filesDir/trackify_outta.
 */
public final class TrackifyOtaStore {
  public static final String OTA_DIR = "trackify_ota";
  public static final String BUNDLE_NAME = "index.android.bundle";
  private static final String META_FILE = "metadata.json";

  private TrackifyOtaStore() {}

  public static File getRootDir(Context context) {
    File dir = new File(context.getFilesDir(), OTA_DIR);
    if (!dir.exists()) {
      //noinspection ResultOfMethodCallIgnored
      dir.mkdirs();
    }
    return dir;
  }

  public static File getCurrentBundle(Context context) {
    return new File(new File(getRootDir(context), "current"), BUNDLE_NAME);
  }

  public static File getPreviousBundle(Context context) {
    return new File(new File(getRootDir(context), "previous"), BUNDLE_NAME);
  }

  public static File getStagingBundle(Context context) {
    return new File(new File(getRootDir(context), "staging"), BUNDLE_NAME);
  }

  public static JSONObject readMetadata(Context context) {
    File meta = new File(getRootDir(context), META_FILE);
    if (!meta.exists()) {
      return new JSONObject();
    }
    try (FileInputStream fis = new FileInputStream(meta);
         ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
      byte[] buf = new byte[4096];
      int read;
      while ((read = fis.read(buf)) != -1) {
        baos.write(buf, 0, read);
      }
      return new JSONObject(baos.toString(StandardCharsets.UTF_8));
    } catch (Exception ignored) {
      return new JSONObject();
    }
  }

  public static void writeMetadata(Context context, JSONObject json) {
    File meta = new File(getRootDir(context), META_FILE);
    try (FileOutputStream fos = new FileOutputStream(meta, false)) {
      fos.write(json.toString().getBytes(StandardCharsets.UTF_8));
      fos.getFD().sync();
    } catch (Exception ignored) {
      // Metadata write failure falls back safely to factory bundle on next boot.
    }
  }

  /**
   * Resolves an active, binary-compatible OTA bundle path for MainApplication.
   * Ignores OTA bundles staged for an older APK buildCode or incompatible native runtime.
   * Automatically rolls back if the previous OTA boot did not confirm healthy startup.
   */
  public static String resolveActiveBundlePath(
      Context context,
      String nativeAppVersion,
      String runtimeVersion,
      int nativeBuildCode) {
    File current = getCurrentBundle(context);
    if (!current.exists()) {
      return null;
    }

    JSONObject meta = readMetadata(context);
    int stagedForBuild = meta.optInt("apkVersionCode", 0);
    if (stagedForBuild > 0 && nativeBuildCode > stagedForBuild) {
      // A newer native APK was installed; do not override it with an older OTA bundle.
      return null;
    }

    String targetRuntime = meta.optString("nativeRuntimeVersion", "");
    String targetNative = meta.optString("nativeAppVersion", "");
    boolean runtimeCompatible = !targetRuntime.isEmpty()
        ? targetRuntime.equals(runtimeVersion)
        : targetNative.equals(nativeAppVersion);
    if (!runtimeCompatible) {
      return null;
    }

    boolean pendingConfirm = meta.optBoolean("pendingBootConfirm", false);
    if (pendingConfirm) {
      // Previous launch crashed before JS confirmed boot; roll back safely.
      try {
        int crashes = meta.optInt("crashCount", 0) + 1;
        meta.put("crashCount", crashes);
        meta.put("lastError", "Auto-rolled back after unconfirmed OTA startup.");
      } catch (Exception ignored) {
        // Ignore JSON metadata formatting failures during emergency rollback.
      }
      rollbackInternal(context, meta);
      return getCurrentBundle(context).exists()
          ? getCurrentBundle(context).getAbsolutePath()
          : null;
    }

    try {
      meta.put("pendingBootConfirm", true);
      writeMetadata(context, meta);
    } catch (Exception ignored) {
      return null;
    }
    return current.getAbsolutePath();
  }

  public static boolean rollbackInternal(Context context, JSONObject meta) {
    File current = getCurrentBundle(context);
    File previous = getPreviousBundle(context);
    if (current.exists()) {
      //noinspection ResultOfMethodCallIgnored
      current.delete();
    }
    boolean restoredPrevious = false;
    if (previous.exists()) {
      File currentDir = current.getParentFile();
      if (currentDir != null && !currentDir.exists()) {
        //noinspection ResultOfMethodCallIgnored
        currentDir.mkdirs();
      }
      restoredPrevious = previous.renameTo(current);
    }
    try {
      meta.put("pendingBootConfirm", false);
      if (!restoredPrevious) {
        meta.remove("otaVersion");
        meta.remove("sha256");
      } else {
        String prevVer = meta.optString("previousOtaVersion", "");
        if (!prevVer.isEmpty()) {
          meta.put("otaVersion", prevVer);
        }
      }
      writeMetadata(context, meta);
    } catch (Exception ignored) {
      // Safe fallback
    }
    return restoredPrevious;
  }
}
