package com.example.myapp;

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
import java.nio.charset.StandardCharsets;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/**
 * Atomic file-backed persistent table storage under app-private filesDir/trackify_db.
 * Separates structured record tables from lightweight AsyncStorage preferences.
 */
public class TrackifyDatabaseModule extends ReactContextBaseJavaModule {
  private static final String DB_FOLDER = "trackify_db";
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

  @ReactMethod
  public void readTable(String tableName, Promise promise) {
    executor.execute(() -> {
      try {
        String safe = sanitizeTableName(tableName);
        File file = new File(getDbDir(), safe + ".json");
        if (!file.exists()) {
          promise.resolve(null);
          return;
        }
        try (FileInputStream fis = new FileInputStream(file);
             ByteArrayOutputStream baos = new ByteArrayOutputStream()) {
          byte[] buf = new byte[8192];
          int read;
          while ((read = fis.read(buf)) != -1) {
            baos.write(buf, 0, read);
          }
          promise.resolve(new String(baos.toByteArray(), StandardCharsets.UTF_8));
        }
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
        File target = new File(dir, safe + ".json");
        File temp = new File(dir, safe + ".json.tmp");

        byte[] bytes = (jsonPayload == null ? "" : jsonPayload).getBytes(StandardCharsets.UTF_8);
        try (FileOutputStream fos = new FileOutputStream(temp, false)) {
          fos.write(bytes);
          fos.getFD().sync();
        }
        if (target.exists() && !target.delete()) {
          // On some filesystems renameTo overwrites; ignore pre-delete failure if rename succeeds.
        }
        if (!temp.renameTo(target)) {
          try (FileOutputStream fos = new FileOutputStream(target, false)) {
            fos.write(bytes);
            fos.getFD().sync();
          }
          //noinspection ResultOfMethodCallIgnored
          temp.delete();
        }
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
        promise.resolve(true);
      } catch (Exception ex) {
        promise.reject("DB_REMOVE_ERROR", ex.getMessage(), ex);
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
