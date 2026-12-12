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
import type { OtaManifest } from '../types/life.types';

export type { CheckOtaResult };

export type NativeOtaStatus = {
  nativeAppVersion: string;
  nativeRuntimeVersion: string;
  hasOtaBundle: boolean;
  otaVersion: string;
  lastError: string;
};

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
}): Promise<void> {
  if (params.manifest.updateKind === 'apk' && params.manifest.apkUrl) {
    await Linking.openURL(params.manifest.apkUrl);
    return;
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
