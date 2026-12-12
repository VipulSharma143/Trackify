import { PermissionsAndroid, Platform, Vibration } from 'react-native';

const VIBRATE_PERMISSION = 'android.permission.VIBRATE';

let cachedVibratePermission: boolean | null = null;
let pendingPermissionCheck: Promise<boolean> | null = null;

/**
 * Checks whether the installed APK declares `android.permission.VIBRATE`.
 * Prevents Bridgeless `VibrationModule` native `SecurityException` crashes
 * if an OTA JS bundle runs on an APK built without the permission.
 */
async function hasVibratePermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return false;
  }
  if (cachedVibratePermission !== null) {
    return cachedVibratePermission;
  }
  if (!pendingPermissionCheck) {
    pendingPermissionCheck = (async () => {
      try {
        if (typeof PermissionsAndroid?.check !== 'function') {
          cachedVibratePermission = false;
          return false;
        }
        const granted = await PermissionsAndroid.check(
          VIBRATE_PERMISSION as unknown as (typeof PermissionsAndroid.PERMISSIONS)[keyof typeof PermissionsAndroid.PERMISSIONS],
        );
        cachedVibratePermission = Boolean(granted);
        return cachedVibratePermission;
      } catch {
        cachedVibratePermission = false;
        return false;
      }
    })();
  }
  return pendingPermissionCheck;
}

export function __resetHapticsPermissionCacheForTest(): void {
  cachedVibratePermission = null;
  pendingPermissionCheck = null;
}

async function safeVibrate(durationMs: number): Promise<void> {
  try {
    const allowed = await hasVibratePermission();
    if (!allowed) {
      return;
    }
    Vibration.vibrate(durationMs);
  } catch {
    // Non-fatal
  }
}

export function triggerSelectionHaptic(): void {
  if (Platform.OS !== 'android') {
    return;
  }
  safeVibrate(10).catch(() => undefined);
}

export function triggerSuccessHaptic(): void {
  if (Platform.OS !== 'android') {
    return;
  }
  safeVibrate(18).catch(() => undefined);
}
