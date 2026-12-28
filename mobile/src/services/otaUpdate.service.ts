import {
  Linking,
  NativeEventEmitter,
  NativeModules,
  Platform,
} from 'react-native';
import {
  checkGitHubUpdateSources,
  type CheckOtaResult,
  DEFAULT_NATIVE_RUNTIME_VERSION,
} from '../constants/otaConfig';
import { APP_VERSION } from '../shared/appInfo';
import { tableStorage } from '../storage/tableStorage';
import type { OtaManifest } from '../types/life.types';

export type { CheckOtaResult };

export type NativeOtaStatus = {
  nativeAppVersion: string;
  nativeRuntimeVersion: string;
  hasOtaBundle: boolean;
  otaVersion: string;
  lastError: string;
};

export type DownloadUpdateOutcome =
  | 'ota_staged'
  | 'installer_launched'
  | 'permission_required'
  | 'external_browser';

type NativeTrackifyOta = {
  getStatus(): Promise<{
    nativeAppVersion: string;
    nativeRuntimeVersion?: string;
    hasOtaBundle: boolean;
    otaVersion: string;
    lastError: string;
  }>;
  markBootConfirmed(): Promise<boolean>;
  downloadAndStageBundle(
    bundleUrl: string,
    otaVersion: string,
    nativeRuntimeVersion: string,
    channel: string,
    expectedSha256: string,
  ): Promise<string>;
  downloadAndInstallApk?(
    apkUrl: string,
    expectedSha256: string,
  ): Promise<string>;
  installDownloadedApk?(): Promise<string>;
  restartApp(): Promise<boolean>;
};

const nativeOta = NativeModules.TrackifyOta as NativeTrackifyOta | undefined;

export function isNativeOtaSupported(): boolean {
  return (
    Platform.OS === 'android' &&
    Boolean(nativeOta) &&
    typeof nativeOta?.getStatus === 'function'
  );
}

export async function confirmBootSuccess(): Promise<void> {
  if (!isNativeOtaSupported() || !nativeOta) {
    return;
  }
  try {
    await nativeOta.markBootConfirmed();
  } catch {
    // Non-fatal
  }
}

export async function getNativeOtaStatus(): Promise<NativeOtaStatus> {
  if (!isNativeOtaSupported() || !nativeOta) {
    return {
      nativeAppVersion: APP_VERSION,
      nativeRuntimeVersion: DEFAULT_NATIVE_RUNTIME_VERSION,
      hasOtaBundle: false,
      otaVersion: '',
      lastError: '',
    };
  }
  const status = await nativeOta.getStatus();
  return {
    nativeAppVersion: status.nativeAppVersion || APP_VERSION,
    nativeRuntimeVersion:
      status.nativeRuntimeVersion || DEFAULT_NATIVE_RUNTIME_VERSION,
    hasOtaBundle: Boolean(status.hasOtaBundle),
    otaVersion: status.otaVersion || '',
    lastError: status.lastError || '',
  };
}

export async function checkForOtaUpdate(params: {
  nativeAppVersion: string;
  nativeRuntimeVersion?: string;
  installedOtaVersion: string | null;
}): Promise<CheckOtaResult> {
  return checkGitHubUpdateSources({
    nativeAppVersion: params.nativeAppVersion,
    nativeRuntimeVersion:
      params.nativeRuntimeVersion || DEFAULT_NATIVE_RUNTIME_VERSION,
    installedOtaVersion: params.installedOtaVersion,
  });
}

export async function downloadAndStageOtaUpdate(params: {
  manifest: OtaManifest;
  onProgress?: (progress: number) => void;
}): Promise<DownloadUpdateOutcome> {
  // Always snapshot local tables before staging any app/OTA update so user data is protected.
  try {
    await tableStorage.createSafetyBackup(
      `pre_update_v${params.manifest.otaVersion}`,
    );
  } catch {
    // Best-effort safety snapshot; do not block update delivery.
  }

  if (params.manifest.updateKind === 'apk') {
    if (!params.manifest.apkUrl) {
      throw new Error('APK download link is missing for this release.');
    }
    if (
      isNativeOtaSupported() &&
      nativeOta &&
      typeof nativeOta.downloadAndInstallApk === 'function'
    ) {
      const emitter = new NativeEventEmitter(
        NativeModules.TrackifyOta as never,
      );
      const sub = emitter.addListener(
        'TrackifyOtaProgress',
        (event: { progress?: number }) => {
          if (typeof event?.progress === 'number' && params.onProgress) {
            params.onProgress(Math.max(0, Math.min(1, event.progress)));
          }
        },
      );
      try {
        const outcome = await nativeOta.downloadAndInstallApk(
          params.manifest.apkUrl,
          params.manifest.sha256 || '',
        );
        params.onProgress?.(1);
        return outcome === 'permission_required'
          ? 'permission_required'
          : 'installer_launched';
      } finally {
        sub.remove();
      }
    }
    await Linking.openURL(params.manifest.apkUrl);
    return 'external_browser';
  }

  if (!isNativeOtaSupported() || !nativeOta) {
    throw new Error('Updates install automatically in the Android app.');
  }
  const emitter = new NativeEventEmitter(NativeModules.TrackifyOta as never);
  const sub = emitter.addListener(
    'TrackifyOtaProgress',
    (event: { progress?: number }) => {
      if (typeof event?.progress === 'number' && params.onProgress) {
        params.onProgress(Math.max(0, Math.min(1, event.progress)));
      }
    },
  );
  try {
    await nativeOta.downloadAndStageBundle(
      params.manifest.bundleUrl,
      params.manifest.otaVersion,
      params.manifest.nativeRuntimeVersion,
      'release',
      params.manifest.sha256,
    );
    params.onProgress?.(1);
    return 'ota_staged';
  } finally {
    sub.remove();
  }
}

export async function applyStagedOtaUpdate(
  manifest?: OtaManifest | null,
): Promise<void> {
  if (!isNativeOtaSupported() || !nativeOta) {
    return;
  }
  if (
    manifest?.updateKind === 'apk' &&
    typeof nativeOta.installDownloadedApk === 'function'
  ) {
    await nativeOta.installDownloadedApk();
    return;
  }
  await nativeOta.restartApp();
}
