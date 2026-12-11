import type { OtaManifest } from '../types/life.types';

/**
 * Single automatic GitHub-hosted OTA manifest URL for all Trackify users.
 */
export const GITHUB_OTA_MANIFEST_URL =
  'https://raw.githubusercontent.com/VipulSharma143/Trackify/main/ota-releases/manifest.json';

export function compareSemverStrings(a: string, b: string): number {
  const parse = (raw: string): [number, number, number] => {
    const cleaned = raw.trim().replace(/^v/, '').split('-')[0];
    const parts = cleaned.split('.').map(n => Number(n) || 0);
    return [parts[0] ?? 0, parts[1] ?? 0, parts[2] ?? 0];
  };
  const [aMaj, aMin, aPat] = parse(a);
  const [bMaj, bMin, bPat] = parse(b);
  if (aMaj !== bMaj) return aMaj - bMaj;
  if (aMin !== bMin) return aMin - bMin;
  return aPat - bPat;
}

export function validateOtaManifest(raw: unknown): OtaManifest | null {
  if (!raw || typeof raw !== 'object') {
    return null;
  }
  const obj = raw as Record<string, unknown>;
  if (
    typeof obj.otaVersion !== 'string' ||
    typeof obj.nativeAppVersion !== 'string' ||
    typeof obj.bundleUrl !== 'string' ||
    typeof obj.releasedAtUtc !== 'string'
  ) {
    return null;
  }
  if (!obj.bundleUrl.startsWith('https://')) {
    return null;
  }
  const rawNotes =
    obj.releaseNotes && typeof obj.releaseNotes === 'object'
      ? (obj.releaseNotes as Record<string, unknown>)
      : {};
  const toList = (val: unknown): string[] | undefined =>
    Array.isArray(val)
      ? val.filter((v): v is string => typeof v === 'string')
      : undefined;

  return {
    otaVersion: obj.otaVersion.trim(),
    nativeAppVersion: obj.nativeAppVersion.trim(),
    releasedAtUtc: obj.releasedAtUtc,
    bundleUrl: obj.bundleUrl.trim(),
    sha256: typeof obj.sha256 === 'string' ? obj.sha256.trim() : '',
    releaseNotes: {
      newFeatures: toList(rawNotes.newFeatures),
      improvements: toList(rawNotes.improvements),
      bugFixes: toList(rawNotes.bugFixes),
      security: toList(rawNotes.security),
      performance: toList(rawNotes.performance),
    },
  };
}

export function isManifestApplicable(params: {
  manifest: OtaManifest;
  nativeAppVersion: string;
  installedOtaVersion: string | null;
}): { applicable: boolean; reason?: string } {
  const { manifest, nativeAppVersion, installedOtaVersion } = params;
  if (manifest.nativeAppVersion !== nativeAppVersion) {
    return {
      applicable: false,
      reason: `Version ${manifest.otaVersion} requires the newer APK release from GitHub.`,
    };
  }
  const currentBaseline = installedOtaVersion ?? nativeAppVersion;
  if (compareSemverStrings(manifest.otaVersion, currentBaseline) <= 0) {
    return {
      applicable: false,
      reason: "You're up to date.",
    };
  }
  return { applicable: true };
}
