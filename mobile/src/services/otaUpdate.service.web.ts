import {
  checkGitHubUpdateSources,
  type CheckOtaResult,
  DEFAULT_NATIVE_RUNTIME_VERSION,
} from '../constants/otaConfig';
import { APP_VERSION } from '../shared/appInfo';
import type { OtaManifest } from '../types/life.types';

import type { DownloadUpdateOutcome } from './otaUpdate.service';

export type { CheckOtaResult, DownloadUpdateOutcome };

export type NativeOtaStatus = {
  nativeAppVersion: string;
  nativeRuntimeVersion: string;
  hasOtaBundle: boolean;
  otaVersion: string;
  lastError: string;
};

export function isNativeOtaSupported(): boolean {
  return false;
}

export async function confirmBootSuccess(): Promise<void> {
  // No-op on web preview
}

export async function getNativeOtaStatus(): Promise<NativeOtaStatus> {
  return {
    nativeAppVersion: APP_VERSION,
    nativeRuntimeVersion: DEFAULT_NATIVE_RUNTIME_VERSION,
    hasOtaBundle: false,
    otaVersion: '',
    lastError: '',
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
  if (
    params.manifest.updateKind === 'apk' &&
    params.manifest.apkUrl &&
    typeof window !== 'undefined'
  ) {
    window.open(params.manifest.apkUrl, '_blank', 'noopener,noreferrer');
    return 'external_browser';
  }
  throw new Error('Refresh the browser to load the latest web version.');
}

export async function applyStagedOtaUpdate(
  _manifest?: OtaManifest | null,
): Promise<void> {
  if (typeof window !== 'undefined' && window.location) {
    window.location.reload();
  }
}
