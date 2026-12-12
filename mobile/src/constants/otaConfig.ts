import type { OtaCategorizedNotes, OtaManifest } from '../types/life.types';

/**
 * Primary GitHub Release asset manifest for automatic in-app OTA updates.
 */
export const GITHUB_OTA_MANIFEST_URL =
  'https://github.com/VipulSharma143/Trackify/releases/latest/download/ota-manifest.json';

/**
 * Secondary raw repo manifest URL if published directly under ota-releases/manifest.json.
 */
export const GITHUB_REPO_MANIFEST_URL =
  'https://raw.githubusercontent.com/VipulSharma143/Trackify/main/ota-releases/manifest.json';

/**
 * Public GitHub Releases API fallback for full APK updates or releases without an OTA manifest.
 */
export const GITHUB_RELEASES_LATEST_API =
  'https://api.github.com/repos/VipulSharma143/Trackify/releases/latest';

export const DEFAULT_NATIVE_RUNTIME_VERSION = '1';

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
    updateKind: 'ota',
    otaVersion: obj.otaVersion.trim(),
    nativeAppVersion: obj.nativeAppVersion.trim(),
    nativeRuntimeVersion:
      typeof obj.nativeRuntimeVersion === 'string' &&
      obj.nativeRuntimeVersion.trim()
        ? obj.nativeRuntimeVersion.trim()
        : DEFAULT_NATIVE_RUNTIME_VERSION,
    releasedAtUtc: obj.releasedAtUtc,
    bundleUrl: obj.bundleUrl.trim(),
    apkUrl:
      typeof obj.apkUrl === 'string' && obj.apkUrl.startsWith('https://')
        ? obj.apkUrl.trim()
        : undefined,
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

export function parseReleaseMarkdownNotes(body: string): OtaCategorizedNotes {
  const notes: OtaCategorizedNotes = {
    newFeatures: [],
    improvements: [],
    bugFixes: [],
    security: [],
    performance: [],
  };
  let bucket: keyof OtaCategorizedNotes = 'improvements';
  for (const line of body.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (trimmed.startsWith('### ')) {
      const h = trimmed.slice(4).toLowerCase();
      if (h.includes('added') || h.includes('feature')) bucket = 'newFeatures';
      else if (h.includes('fix')) bucket = 'bugFixes';
      else if (h.includes('security')) bucket = 'security';
      else if (h.includes('perf')) bucket = 'performance';
      else bucket = 'improvements';
    } else if (trimmed.startsWith('- ')) {
      const clean = trimmed.slice(2).trim();
      if (clean && (notes[bucket]?.length ?? 0) < 8) {
        notes[bucket]?.push(clean);
      }
    }
  }
  return notes;
}

export function isManifestApplicable(params: {
  manifest: OtaManifest;
  nativeAppVersion: string;
  nativeRuntimeVersion: string;
  installedOtaVersion: string | null;
}): { applicable: boolean; reason?: string } {
  const {
    manifest,
    nativeAppVersion,
    nativeRuntimeVersion,
    installedOtaVersion,
  } = params;
  const currentBaseline = installedOtaVersion ?? nativeAppVersion;
  if (compareSemverStrings(manifest.otaVersion, currentBaseline) <= 0) {
    return {
      applicable: false,
      reason: "You're up to date.",
    };
  }
  if (manifest.nativeRuntimeVersion !== nativeRuntimeVersion) {
    return {
      applicable: false,
      reason: `Version ${manifest.otaVersion} requires the newer APK release from GitHub.`,
    };
  }
  return { applicable: true };
}

export type CheckOtaResult = {
  manifest: OtaManifest | null;
  isUpdateAvailable: boolean;
  message: string;
};

async function fetchJsonWithTimeout(
  url: string,
  timeoutMs = 8000,
): Promise<{ status: number; ok: boolean; json: unknown | null }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        Accept: 'application/json',
        'Cache-Control': 'no-cache',
      },
      signal: controller.signal,
    });
    if (!response.ok) {
      return { status: response.status, ok: false, json: null };
    }
    const json: unknown = await response.json();
    return { status: response.status, ok: true, json };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Checks GitHub Release OTA manifest first; if absent or runtime-incompatible,
 * falls back to checking the latest GitHub Release APK cleanly.
 */
export async function checkGitHubUpdateSources(params: {
  nativeAppVersion: string;
  nativeRuntimeVersion: string;
  installedOtaVersion: string | null;
}): Promise<CheckOtaResult> {
  const baseline = params.installedOtaVersion ?? params.nativeAppVersion;

  // 1. Check OTA manifests (latest release asset first, then main branch path)
  for (const manifestUrl of [
    GITHUB_OTA_MANIFEST_URL,
    GITHUB_REPO_MANIFEST_URL,
  ]) {
    try {
      const res = await fetchJsonWithTimeout(manifestUrl);
      if (!res.ok) continue;
      const manifest = validateOtaManifest(res.json);
      if (!manifest) continue;

      const verdict = isManifestApplicable({
        manifest,
        nativeAppVersion: params.nativeAppVersion,
        nativeRuntimeVersion: params.nativeRuntimeVersion,
        installedOtaVersion: params.installedOtaVersion,
      });
      if (verdict.applicable) {
        return {
          manifest,
          isUpdateAvailable: true,
          message: `Avora v${manifest.otaVersion} is ready to install.`,
        };
      }
      if (
        compareSemverStrings(manifest.otaVersion, baseline) > 0 &&
        manifest.apkUrl
      ) {
        return {
          manifest: { ...manifest, updateKind: 'apk' },
          isUpdateAvailable: true,
          message: `Avora v${manifest.otaVersion} requires downloading the latest APK.`,
        };
      }
      if (compareSemverStrings(manifest.otaVersion, baseline) <= 0) {
        return {
          manifest,
          isUpdateAvailable: false,
          message: "You're already on the latest version.",
        };
      }
    } catch {
      // Try secondary source or Releases API fallback
    }
  }

  // 2. Fallback to GitHub Releases API (detects full APK releases & older releases without ota-manifest.json)
  const relRes = await fetchJsonWithTimeout(GITHUB_RELEASES_LATEST_API, 10000);
  if (!relRes.ok || !relRes.json || typeof relRes.json !== 'object') {
    if (relRes.status === 404) {
      return {
        manifest: null,
        isUpdateAvailable: false,
        message: "You're already on the latest version.",
      };
    }
    throw new Error(
      'Could not check GitHub updates right now. Please try again later.',
    );
  }

  const relObj = relRes.json as Record<string, unknown>;
  const rawTag =
    typeof relObj.tag_name === 'string' ? relObj.tag_name.trim() : '';
  const releaseVersion = rawTag.replace(/^v/i, '');
  if (!/^\d+\.\d+\.\d+$/.test(releaseVersion)) {
    return {
      manifest: null,
      isUpdateAvailable: false,
      message: "You're already on the latest version.",
    };
  }

  if (compareSemverStrings(releaseVersion, baseline) <= 0) {
    return {
      manifest: null,
      isUpdateAvailable: false,
      message: "You're already on the latest version.",
    };
  }

  const assets = Array.isArray(relObj.assets) ? relObj.assets : [];
  const apkAsset = assets.find(
    (a): a is Record<string, unknown> =>
      Boolean(a) &&
      typeof a === 'object' &&
      typeof (a as Record<string, unknown>).name === 'string' &&
      String((a as Record<string, unknown>).name)
        .toLowerCase()
        .endsWith('.apk') &&
      typeof (a as Record<string, unknown>).browser_download_url === 'string',
  );
  const apkUrl =
    (apkAsset?.browser_download_url as string | undefined) ||
    (typeof relObj.html_url === 'string' ? relObj.html_url : undefined);

  const body = typeof relObj.body === 'string' ? relObj.body : '';
  const releasedAt =
    typeof relObj.published_at === 'string'
      ? relObj.published_at
      : new Date().toISOString();

  return {
    manifest: {
      updateKind: 'apk',
      otaVersion: releaseVersion,
      nativeAppVersion: releaseVersion,
      nativeRuntimeVersion: params.nativeRuntimeVersion,
      releasedAtUtc: releasedAt,
      bundleUrl: '',
      apkUrl,
      sha256: '',
      releaseNotes: parseReleaseMarkdownNotes(body),
    },
    isUpdateAvailable: true,
    message: `Avora v${releaseVersion} is available to download.`,
  };
}
