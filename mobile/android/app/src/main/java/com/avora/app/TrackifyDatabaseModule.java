package com.avora.app;

import android.os.Build;
import com.facebook.react.bridge.Arguments;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import com.facebook.react.bridge.WritableMap;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.StandardCopyOption;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import org.json.JSONObject;

/**
 * Crash-safe atomic file-backed persistent table storage under app-private filesDir/trackify_db
 * with rolling automatic backups under filesDir/trackify_db_backups.
 * Preserves existing user data across all APK and OTA updates.
 */
public class TrackifyDatabaseModule extends ReactContextBaseJavaModule {
  private static final String DB_FOLDER = "trackify_db";
  private static final String BACKUP_FOLDER = "trackify_db_backups";
  private final ExecutorService executor = Executors.newSingleThreadExecutor();

  public TrackifyDatabaseModule(ReactApplicationContext context) {
    super(context);
  }

  @Override
  public String getName() {
    return "TrackifyDatabase";
  }

  private File getDbDir() {
    File dir = new File(getReactApplicationContext().getFilesDir(), DB_FOLDER);
    if (!dir.exists()) {
      //noinspection ResultOfMethodCallIgnored
      dir.mkdirs();
    }
    return dir;
  }

  private File getBackupDir() {
    File dir = new File(getReactApplicationContext().getFilesDir(), BACKUP_FOLDER);
    if (!dir.exists()) {
      //noinspection ResultOfMethodCallIgnored
      dir.mkdirs();
    }
    return dir;
  }

  private static String sanitizeTableName(String tableName) {
    if (tableName == null) {
      throw new IllegalArgumentException("Table name cannot be null");
    }
    String clean = tableName.replaceAll("[^a-zA-Z0-9_-]", "");
    if (clean.isEmpty()) {
      throw new IllegalArgumentException("Invalid table name");
    }
    return clean;
  }

  private static byte[] readFileBytes(File file) throws IOException {
    try (FileInputStream fis = new FileInputStream(file);
         ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
      byte[] buf = new byte[8192];
      int read;
      while ((read = fis.read(buf)) != -1) {
        baos.write(buf, 0, read);
      }
      return baos.toByteArray();
    }
  }

  private static void writeAtomicBytes(File target, byte[] bytes) throws IOException {
    File temp = new File(target.getParentFile(), target.getName() + ".tmp");
    try (FileOutputStream fos = new FileOutputStream(temp, false)) {
      fos.write(bytes);
      fos.getFD().sync();
    }
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      try {
        Files.move(
            temp.toPath(),
            target.toPath(),
            StandardCopyOption.REPLACE_EXISTING,
            StandardCopyOption.ATOMIC_MOVE);
        return;
      } catch (IOException ignored) {
        Files.move(temp.toPath(), target.toPath(), StandardCopyOption.REPLACE_EXISTING);
        return;
      }
    }
    if (!temp.renameTo(target)) {
      try (FileOutputStream fos = new FileOutputStream(target, false)) {
        fos.write(bytes);
        fos.getFD().sync();
      }
      //noinspection ResultOfMethodCallIgnored
      temp.delete();
    }
  }

  @ReactMethod
  public void readTable(String tableName, Promise promise) {
    executor.execute(() -> {
      try {
        String safe = sanitizeTableName(tableName);
        File file = new File(getDbDir(), safe + ".json");
        File backup = new File(getBackupDir(), safe + ".json.bak");

        File source = file;
        if ((!source.exists() || source.length() == 0) && backup.exists() && backup.length() > 0) {
          source = backup;
        }
        if (!source.exists()) {
          promise.resolve(null);
          return;
        }
        byte[] bytes = readFileBytes(source);
        promise.resolve(new String(bytes, StandardCharsets.UTF_8));
      } catch (Exception ex) {
        promise.reject("DB_READ_ERROR", ex.getMessage(), ex);
      }
    });
  }

  @ReactMethod
  public void writeTable(String tableName, String jsonPayload, Promise promise) {
    executor.execute(() -> {
      try {
        String safe = sanitizeTableName(tableName);
        File dir = getDbDir();
        File backupDir = getBackupDir();
        File target = new File(dir, safe + ".json");
        File rollingBackup = new File(backupDir, safe + ".json.bak");

        if (target.exists() && target.length() > 0) {
          try {
            byte[] existingBytes = readFileBytes(target);
            writeAtomicBytes(rollingBackup, existingBytes);
          } catch (Exception ignored) {
            // Best-effort rolling backup; never block primary write.
          }
        }

        byte[] bytes = (jsonPayload == null ? "" : jsonPayload).getBytes(StandardCharsets.UTF_8);
        writeAtomicBytes(target, bytes);
        promise.resolve(true);
      } catch (Exception ex) {
        promise.reject("DB_WRITE_ERROR", ex.getMessage(), ex);
      }
    });
  }

  @ReactMethod
  public void removeTable(String tableName, Promise promise) {
    executor.execute(() -> {
      try {
        String safe = sanitizeTableName(tableName);
        File target = new File(getDbDir(), safe + ".json");
        if (target.exists()) {
          //noinspection ResultOfMethodCallIgnored
          target.delete();
        }
        File rollingBackup = new File(getBackupDir(), safe + ".json.bak");
        if (rollingBackup.exists()) {
          //noinspection ResultOfMethodCallIgnored
          rollingBackup.delete();
        }
        promise.resolve(true);
      } catch (Exception ex) {
        promise.reject("DB_REMOVE_ERROR", ex.getMessage(), ex);
      }
    });
  }

  @ReactMethod
  public void createSafetyBackup(String reason, Promise promise) {
    executor.execute(() -> {
      try {
        File dbDir = getDbDir();
        File snapshotDir = new File(getBackupDir(), "latest_snapshot");
        if (!snapshotDir.exists()) {
          //noinspection ResultOfMethodCallIgnored
          snapshotDir.mkdirs();
        }
        File[] files = dbDir.listFiles();
        int copied = 0;
        if (files != null) {
          for (File f : files) {
            if (f.isFile() && f.getName().endsWith(".json") && f.length() > 0) {
              byte[] bytes = readFileBytes(f);
              writeAtomicBytes(new File(snapshotDir, f.getName()), bytes);
              copied++;
            }
          }
        }
        JSONObject manifest = new JSONObject();
        manifest.put("reason", reason == null ? "manual" : reason);
        manifest.put("fileCount", copied);
        manifest.put("createdAtUtc", System.currentTimeMillis());
        writeAtomicBytes(
            new File(snapshotDir, "_snapshot_manifest.json"),
            manifest.toString().getBytes(StandardCharsets.UTF_8));
        promise.resolve(true);
      } catch (Exception ex) {
        promise.reject("DB_BACKUP_ERROR", ex.getMessage(), ex);
      }
    });
  }

  @ReactMethod
  public void getStorageStats(Promise promise) {
    executor.execute(() -> {
      try {
        File dir = getDbDir();
        File[] files = dir.listFiles();
        long totalBytes = 0;
        int tableCount = 0;
        if (files != null) {
          for (File f : files) {
            if (f.isFile() && f.getName().endsWith(".json")) {
              totalBytes += f.length();
              tableCount++;
            }
          }
        }
        WritableMap map = Arguments.createMap();
        map.putDouble("totalBytes", (double) totalBytes);
        map.putInt("tableCount", tableCount);
        map.putString("engine", "NativeAtomicJsonStore");
        promise.resolve(map);
      } catch (Exception ex) {
        promise.reject("DB_STATS_ERROR", ex.getMessage(), ex);
      }
    });
  }
}
