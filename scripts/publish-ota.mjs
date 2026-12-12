#!/usr/bin/env node
/**
 * Builds and publishes a Trackify compatible Android OTA JS bundle + SHA-256 manifest
 * ready to push to GitHub (`ota-releases/manifest.json`).
 *
 * Usage:
 *   node scripts/publish-ota.mjs --ota-version 1.1.2
 *   node scripts/publish-ota.mjs --ota-version 1.1.2 --skip-bundle
 */
import { execFileSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const MOBILE_DIR = path.join(ROOT, 'mobile');

const GITHUB_RAW_BASE_URL =
  'https://raw.githubusercontent.com/VipulSharma143/Trackify/main/ota-releases';

function parseArgs(argv) {
  const opts = {
    otaVersion: null,
    runtimeVersion: null,
    apkUrl: null,
    baseUrl: GITHUB_RAW_BASE_URL,
    skipBundle: false,
    flatAssets: false,
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--ota-version' && argv[i + 1]) opts.otaVersion = argv[++i];
    else if (a === '--runtime-version' && argv[i + 1]) opts.runtimeVersion = argv[++i];
    else if (a === '--apk-url' && argv[i + 1]) opts.apkUrl = argv[++i];
    else if (a === '--base-url' && argv[i + 1]) opts.baseUrl = argv[++i];
    else if (a === '--skip-bundle') opts.skipBundle = true;
    else if (a === '--flat-assets') opts.flatAssets = true;
  }
  return opts;
}

function readNativeRuntimeVersion() {
  const gradlePath = path.join(MOBILE_DIR, 'android', 'app', 'build.gradle');
  if (!fs.existsSync(gradlePath)) {
    return '1';
  }
  const gradle = fs.readFileSync(gradlePath, 'utf8');
  const match = /OTA_RUNTIME_VERSION\s*,\s*"\\?"([^"\\]+)\\?""/.exec(gradle);
  return match ? match[1] : '1';
}

function readLatestChangelogNotes() {
  const changelogPath = path.join(ROOT, 'CHANGELOG.md');
  if (!fs.existsSync(changelogPath)) {
    return { improvements: ['General improvements and fixes'] };
  }
  const md = fs.readFileSync(changelogPath, 'utf8');
  const markerIdx = md.indexOf('<!-- release-entries -->');
  const after = markerIdx >= 0 ? md.slice(markerIdx) : md;
  const firstRelease = /## \[[^\]]+\][\s\S]*?(?=\n## |$)/.exec(after);
  if (!firstRelease) {
    return { improvements: ['General improvements and fixes'] };
  }
  const result = {
    newFeatures: [],
    improvements: [],
    bugFixes: [],
    security: [],
    performance: [],
  };
  let bucket = 'improvements';
  for (const line of firstRelease[0].split(/\r?\n/)) {
    if (line.startsWith('### ')) {
      const h = line.slice(4).toLowerCase();
      if (h.includes('added') || h.includes('feature')) bucket = 'newFeatures';
      else if (h.includes('fix')) bucket = 'bugFixes';
      else if (h.includes('security')) bucket = 'security';
      else if (h.includes('perf')) bucket = 'performance';
      else bucket = 'improvements';
    } else if (line.trim().startsWith('- ')) {
      result[bucket].push(line.trim().slice(2).trim());
    }
  }
  return result;
}

function bumpPatch(version) {
  const parts = version.split('.').map(n => Number(n) || 0);
  return `${parts[0]}.${parts[1]}.${(parts[2] ?? 0) + 1}`;
}

function main() {
  const opts = parseArgs(process.argv.slice(2));
  const mobilePkg = JSON.parse(
    fs.readFileSync(path.join(MOBILE_DIR, 'package.json'), 'utf8'),
  );
  const nativeAppVersion = mobilePkg.version;
  const otaVersion = opts.otaVersion || bumpPatch(nativeAppVersion);

  const releaseRoot = path.join(ROOT, 'ota-releases');
  const bundleDir = path.join(releaseRoot, 'bundles', otaVersion);
  fs.mkdirSync(bundleDir, { recursive: true });

  const bundleOut = path.join(bundleDir, 'index.android.bundle');

  if (!opts.skipBundle) {
    console.log(`Bundling Android JS for Trackify OTA v${otaVersion}...`);
    const npxCmd = process.platform === 'win32' ? 'npx.cmd' : 'npx';
    execFileSync(
      npxCmd,
      [
        'react-native',
        'bundle',
        '--platform',
        'android',
        '--dev',
        'false',
        '--entry-file',
        'index.js',
        '--bundle-output',
        bundleOut,
        '--assets-dest',
        bundleDir,
      ],
      { cwd: MOBILE_DIR, stdio: 'inherit', shell: process.platform === 'win32' },
    );
  } else if (!fs.existsSync(bundleOut)) {
    fs.writeFileSync(bundleOut, '// Dry-run OTA placeholder bundle\n', 'utf8');
  }

  const bundleBuffer = fs.readFileSync(bundleOut);
  const sha256 = crypto.createHash('sha256').update(bundleBuffer).digest('hex');

  const baseUrl = opts.baseUrl.replace(/\/+$/, '');
  const nativeRuntimeVersion = opts.runtimeVersion || readNativeRuntimeVersion();
  const bundleUrl = opts.flatAssets
    ? `${baseUrl}/index.android.bundle`
    : `${baseUrl}/bundles/${otaVersion}/index.android.bundle`;

  const manifest = {
    otaVersion,
    nativeAppVersion,
    nativeRuntimeVersion,
    updateKind: 'ota',
    releasedAtUtc: new Date().toISOString(),
    bundleUrl,
    ...(opts.apkUrl ? { apkUrl: opts.apkUrl } : {}),
    sha256,
    releaseNotes: readLatestChangelogNotes(),
  };

  const manifestFilename = opts.flatAssets ? 'ota-manifest.json' : 'manifest.json';
  const manifestPath = path.join(releaseRoot, manifestFilename);
  fs.writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
  console.log(`Published GitHub OTA manifest: ${manifestPath}`);
  console.log(`Bundle SHA-256: ${sha256}`);
}

main();
