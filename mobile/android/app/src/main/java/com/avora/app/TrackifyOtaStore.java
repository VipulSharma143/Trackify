package com.avora.app;

import android.content.Context;
import android.os.Build;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import org.json.JSONObject;

/**
 * Manages OTA JS bundle files and crash-safe rollback metadata under filesDir/trackify_ota.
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

  public static File getStagingPartialBundle(Context context) {
    return new File(new File(getRootDir(context), "staging"), BUNDLE_NAME + ".part");
  }

  public static void cleanupPartialDownloads(Context context) {
    File partial = getStagingPartialBundle(context);
    if (partial.exists()) {
      //noinspection ResultOfMethodCallIgnored
      partial.delete();
    }
  }

  public static boolean moveFileSafe(File src, File dst) {
    File parent = dst.getParentFile();
    if (parent != null && !parent.exists()) {
      //noinspection ResultOfMethodCallIgnored
      parent.mkdirs();
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      try {
        Files.move(
            src.toPath(),
            dst.toPath(),
            StandardCopyOption.REPLACE_EXISTING,
            StandardCopyOption.ATOMIC_MOVE);
        return true;
      } catch (IOException ignored) {
        try {
          Files.move(src.toPath(), dst.toPath(), StandardCopyOption.REPLACE_EXISTING);
          return true;
        } catch (IOException ignoredFallback) {
          // Fall through to stream copy below.
        }
      }
    }
    if (src.renameTo(dst)) {
      return true;
    }
    try (FileInputStream fis = new FileInputStream(src);
         FileOutputStream fos = new FileOutputStream(dst, false)) {
      byte[] buf = new byte[16384];
      int read;
      while ((read = fis.read(buf)) != -1) {
        fos.write(buf, 0, read);
      }
      fos.getFD().sync();
      //noinspection ResultOfMethodCallIgnored
      src.delete();
      return true;
    } catch (Exception ignored) {
      return false;
    }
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
    File tmp = new File(getRootDir(context), META_FILE + ".tmp");
    try (FileOutputStream fos = new FileOutputStream(tmp, false)) {
      fos.write(json.toString().getBytes(StandardCharsets.UTF_8));
      fos.getFD().sync();
    } catch (Exception ignored) {
      return;
    }
    moveFileSafe(tmp, meta);
  }

  /**
   * Resolves an active, binary-compatible OTA bundle path for MainApplication.
   * Cleans up outdated OTA bundles after an APK upgrade and rolls back on boot crash.
   */
  public static String resolveActiveBundlePath(
      Context context,
      String nativeAppVersion,
      String runtimeVersion,
      int nativeBuildCode) {
    cleanupPartialDownloads(context);
    File current = getCurrentBundle(context);
    if (!current.exists() || current.length() == 0) {
      return null;
    }

    JSONObject meta = readMetadata(context);
    int stagedForBuild = meta.optInt("apkVersionCode", 0);
    String targetRuntime = meta.optString("nativeRuntimeVersion", "");
    String targetNative = meta.optString("nativeAppVersion", "");
    boolean runtimeCompatible = !targetRuntime.isEmpty()
        ? targetRuntime.equals(runtimeVersion)
        : targetNative.equals(nativeAppVersion);

    if ((stagedForBuild > 0 && nativeBuildCode > stagedForBuild) || !runtimeCompatible) {
      // A newer native APK was installed; retire the older APK's OTA bundle cleanly.
      //noinspection ResultOfMethodCallIgnored
      current.delete();
      File previous = getPreviousBundle(context);
      if (previous.exists()) {
        //noinspection ResultOfMethodCallIgnored
        previous.delete();
      }
      meta.remove("otaVersion");
      meta.remove("previousOtaVersion");
      meta.remove("sha256");
      meta.remove("lastError");
      meta.remove("installedAtUtc");
      try {
        meta.put("pendingBootConfirm", false);
        meta.put("crashCount", 0);
        meta.put("apkVersionCode", nativeBuildCode);
      } catch (Exception ignored) {
        // Safe ignore
      }
      writeMetadata(context, meta);
      return null;
    }

    boolean pendingConfirm = meta.optBoolean("pendingBootConfirm", false);
    if (pendingConfirm) {
      // Previous launch crashed before JS confirmed boot; roll back safely.
      try {
        int crashes = meta.optInt("crashCount", 0) + 1;
        meta.put("crashCount", crashes);
        meta.put("lastError", "Recovered safely to previous version after update startup issue.");
      } catch (Exception ignored) {
        // Ignore JSON metadata formatting failures during emergency rollback.
      }
      rollbackInternal(context, meta);
      File rolledBack = getCurrentBundle(context);
      return rolledBack.exists() && rolledBack.length() > 0
          ? rolledBack.getAbsolutePath()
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
    if (previous.exists() && previous.length() > 0) {
      restoredPrevious = moveFileSafe(previous, current);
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
