package com.example.myapp;

import android.app.Activity;
import android.app.KeyguardManager;
import android.content.Context;
import android.content.Intent;
import com.facebook.react.bridge.ActivityEventListener;
import com.facebook.react.bridge.BaseActivityEventListener;
import com.facebook.react.bridge.Promise;
import com.facebook.react.bridge.ReactApplicationContext;
import com.facebook.react.bridge.ReactContextBaseJavaModule;
import com.facebook.react.bridge.ReactMethod;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Locale;

/**
 * Local device security helper for App Lock using Android KeyguardManager & SHA-256 PIN hashing.
 */
public class TrackifySecurityModule extends ReactContextBaseJavaModule {
  private static final int REQUEST_CONFIRM_CREDENTIAL = 4921;
  private Promise pendingAuthPromise;

  private final ActivityEventListener activityEventListener =
      new BaseActivityEventListener() {
        @Override
        public void onActivityResult(
            Activity activity, int requestCode, int resultCode, Intent data) {
          if (requestCode == REQUEST_CONFIRM_CREDENTIAL && pendingAuthPromise != null) {
            Promise promise = pendingAuthPromise;
            pendingAuthPromise = null;
            promise.resolve(resultCode == Activity.RESULT_OK);
          }
        }
      };

  public TrackifySecurityModule(ReactApplicationContext context) {
    super(context);
    context.addActivityEventListener(activityEventListener);
  }

  @Override
  public String getName() {
    return "TrackifySecurity";
  }

  @ReactMethod
  public void isDeviceAuthAvailable(Promise promise) {
    try {
      KeyguardManager km =
          (KeyguardManager) getReactApplicationContext().getSystemService(Context.KEYGUARD_SERVICE);
      promise.resolve(km != null && km.isDeviceSecure());
    } catch (Exception ex) {
      promise.resolve(false);
    }
  }

  @ReactMethod
  public void authenticateWithDevice(String title, String description, Promise promise) {
    try {
      Activity activity = getReactApplicationContext().getCurrentActivity();
      if (activity == null) {
        promise.resolve(false);
        return;
      }
      KeyguardManager km =
          (KeyguardManager) getReactApplicationContext().getSystemService(Context.KEYGUARD_SERVICE);
      if (km == null || !km.isDeviceSecure()) {
        promise.resolve(false);
        return;
      }
      Intent intent = km.createConfirmDeviceCredentialIntent(title, description);
      if (intent == null) {
        promise.resolve(false);
        return;
      }
      pendingAuthPromise = promise;
      activity.startActivityForResult(intent, REQUEST_CONFIRM_CREDENTIAL);
    } catch (Exception ex) {
      pendingAuthPromise = null;
      promise.reject("SECURITY_AUTH_ERROR", ex.getMessage(), ex);
    }
  }

  @ReactMethod
  public void hashPin(String pin, String salt, Promise promise) {
    try {
      MessageDigest md = MessageDigest.getInstance("SHA-256");
      byte[] digest =
          md.digest(((salt == null ? "" : salt) + ":" + (pin == null ? "" : pin))
              .getBytes(StandardCharsets.UTF_8));
      StringBuilder sb = new StringBuilder();
      for (byte b : digest) {
        sb.append(String.format(Locale.US, "%02x", b));
      }
      promise.resolve(sb.toString());
    } catch (Exception ex) {
      promise.reject("SECURITY_HASH_ERROR", ex.getMessage(), ex);
    }
  }
}
