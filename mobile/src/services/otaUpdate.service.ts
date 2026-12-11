import { NativeEventEmitter, NativeModules, Platform } from 'react-native';
import {
  GITHUB_OTA_MANIFEST_URL,
  isManifestApplicable,
  validateOtaManifest,
} from '../constants/otaConfig';
import { APP_VERSION } from '../shared/appInfo';
import type { OtaManifest } from '../types/life.types';

export type NativeOtaStatus = {
  nativeAppVersion: string;
  hasOtaBundle: boolean;
  otaVersion: string;
  lastError: string;
};

type NativeTrackifyOta = {
  getStatus(): Promise<{
    nativeAppVersion: string;
    hasOtaBundle: boolean;
    otaVersion: string;
    lastError: string;
  }>;
  markBootConfirmed(): Promise<boolean>;
  downloadAndStageBundle(
    bundleUrl: string,
    otaVersion: string,
    nativeAppVersion: string,
    channel: string,
    expectedSha256: string,
  ): Promise<string>;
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
      hasOtaBundle: false,
      otaVersion: '',
      lastError: '',
    };
  }
  const status = await nativeOta.getStatus();
  return {
    nativeAppVersion: status.nativeAppVersion || APP_VERSION,
    hasOtaBundle: Boolean(status.hasOtaBundle),
    otaVersion: status.otaVersion || '',
    lastError: status.lastError || '',
  };
}

export type CheckOtaResult = {
  manifest: OtaManifest | null;
  isUpdateAvailable: boolean;
  message: string;
};

export async function checkForOtaUpdate(params: {
  nativeAppVersion: string;
  installedOtaVersion: string | null;
}): Promise<CheckOtaResult> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch(GITHUB_OTA_MANIFEST_URL, {
      method: 'GET',
      headers: { Accept: 'application/json', 'Cache-Control': 'no-cache' },
      signal: controller.signal,
    });
    if (!response.ok) {
      if (response.status === 404) {
        return {
          manifest: null,
          isUpdateAvailable: false,
          message: "You're already on the latest version.",
        };
      }
      throw new Error(
        'Could not check for updates right now. Please try again later.',
      );
    }
    const json: unknown = await response.json();
    const manifest = validateOtaManifest(json);
    if (!manifest) {
      throw new Error('Update details are temporarily unavailable.');
    }
    const verdict = isManifestApplicable({
      manifest,
      nativeAppVersion: params.nativeAppVersion,
      installedOtaVersion: params.installedOtaVersion,
    });
    return {
      manifest,
      isUpdateAvailable: verdict.applicable,
      message: verdict.applicable
        ? `Avora v${manifest.otaVersion} is ready to install.`
        : verdict.reason ?? "You're up to date.",
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function downloadAndStageOtaUpdate(params: {
  manifest: OtaManifest;
  onProgress?: (progress: number) => void;
}): Promise<void> {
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
      params.manifest.nativeAppVersion,
      'release',
      params.manifest.sha256,
    );
    params.onProgress?.(1);
  } finally {
    sub.remove();
  }
}

export async function applyStagedOtaUpdate(): Promise<void> {
  if (!isNativeOtaSupported() || !nativeOta) {
    return;
  }
  await nativeOta.restartApp();
}
