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

export function isNativeOtaSupported(): boolean {
  return false;
}

export async function confirmBootSuccess(): Promise<void> {
  // No-op on web preview
}

export async function getNativeOtaStatus(): Promise<NativeOtaStatus> {
  return {
    nativeAppVersion: APP_VERSION,
    hasOtaBundle: false,
    otaVersion: '',
    lastError: '',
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
        ? `Avora v${manifest.otaVersion} is available for Android.`
        : verdict.reason ?? "You're up to date.",
    };
  } finally {
    clearTimeout(timeout);
  }
}

export async function downloadAndStageOtaUpdate(_params: {
  manifest: OtaManifest;
  onProgress?: (progress: number) => void;
}): Promise<void> {
  throw new Error('Refresh the browser to load the latest web version.');
}

export async function applyStagedOtaUpdate(): Promise<void> {
  if (typeof window !== 'undefined' && window.location) {
    window.location.reload();
  }
}
