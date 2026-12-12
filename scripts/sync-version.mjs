#!/usr/bin/env node
/**
 * Syncs the release/changelog version across all project & device targets
 * (root package.json, mobile/package.json, mobile/package-lock.json,
 * Android build.gradle, iOS project.pbxproj, backend.csproj) and generates
 * mobile/src/shared/changelog.ts with the current + previous changelog entries.
 *
 * Usage:
 *   node scripts/sync-version.mjs [X.Y.Z | vX.Y.Z] [--dry-run] [--backfill-tags] [--changelog-only]
 */
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
let dryRun = false;
let backfillTags = false;
let changelogOnly = false;
let explicitVersion = null;

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--dry-run') {
    dryRun = true;
  } else if (arg === '--backfill-tags') {
    backfillTags = true;
  } else if (arg === '--changelog-only') {
    changelogOnly = true;
  } else if (arg === '--version' && args[i + 1]) {
    explicitVersion = args[++i];
  } else if (!arg.startsWith('-') && !explicitVersion) {
    explicitVersion = arg;
  }
}

const SEMVER_RE = /^(\d+)\.(\d+)\.(\d+)$/;

function normalizeVersion(raw) {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/^v/, '');
  return SEMVER_RE.test(cleaned) ? cleaned : null;
}

function readJson(relPath) {
  const full = path.join(ROOT, relPath);
  return JSON.parse(fs.readFileSync(full, 'utf8'));
}

function writeTextIfChanged(relPath, nextContent) {
  const full = path.join(ROOT, relPath);
  const current = fs.existsSync(full) ? fs.readFileSync(full, 'utf8') : '';
  if (current === nextContent) {
    console.log(`unchanged: ${relPath}`);
    return false;
  }
  if (dryRun) {
    console.log(`[dry-run] would update: ${relPath}`);
    return true;
  }
  fs.writeFileSync(full, nextContent, 'utf8');
  console.log(`updated:   ${relPath}`);
  return true;
}

function categorizeHeading(heading) {
  const normalized = heading.trim().toLowerCase();
  if (normalized.includes('added') || normalized.includes('new feature')) {
    return 'newFeatures';
  }
  if (normalized.includes('fixed') || normalized.includes('bug')) {
    return 'bugFixes';
  }
  if (normalized.includes('security')) {
    return 'security';
  }
  if (normalized.includes('performance') || normalized.includes('optimi')) {
    return 'performance';
  }
  return 'improvements';
}

function emptyCategories() {
  return {
    newFeatures: [],
    improvements: [],
    bugFixes: [],
    security: [],
    performance: [],
  };
}

function parseChangelogSections(markdown) {
  const marker = '<!-- release-entries -->';
  const markerIdx = markdown.indexOf(marker);
  const afterMarker =
    markerIdx >= 0 ? markdown.slice(markerIdx + marker.length) : markdown;

  const lines = afterMarker.split(/\r?\n/);
  const sections = [];
  let current = null;
  let activeCategory = 'improvements';

  for (const line of lines) {
    if (line.startsWith('## ')) {
      if (current) sections.push(current);
      const heading = line.slice(3).trim();
      const relMatch = /^\[(\d+\.\d+\.\d+)\](?:\s*-\s*(\d{4}-\d{2}-\d{2}))?/.exec(
        heading,
      );
      current = {
        heading,
        version: relMatch ? relMatch[1] : heading,
        date: relMatch && relMatch[2] ? relMatch[2] : null,
        releaseType: relMatch ? 'beta' : 'foundation',
        highlights: [],
        categories: emptyCategories(),
      };
      activeCategory = 'improvements';
    } else if (current) {
      if (line.startsWith('### ')) {
        activeCategory = categorizeHeading(line.slice(4));
      } else {
        const trimmed = line.trim();
        if (trimmed.startsWith('- ')) {
          const item = trimmed.slice(2).trim();
          current.highlights.push(item);
          current.categories[activeCategory].push(item);
        }
      }
    }
  }
  if (current) sections.push(current);

  const unreleasedMatch =
    /## \[Unreleased\]([\s\S]*?)(?=<!-- release-entries -->|$)/.exec(markdown);
  const unreleasedHighlights = [];
  const unreleasedCategories = emptyCategories();
  let unreleasedBucket = 'improvements';
  if (unreleasedMatch) {
    for (const line of unreleasedMatch[1].split(/\r?\n/)) {
      if (line.startsWith('### ')) {
        unreleasedBucket = categorizeHeading(line.slice(4));
      } else {
        const trimmed = line.trim();
        if (trimmed.startsWith('- ')) {
          const item = trimmed.slice(2).trim();
          unreleasedHighlights.push(item);
          unreleasedCategories[unreleasedBucket].push(item);
        }
      }
    }
  }

  return { unreleasedHighlights, unreleasedCategories, sections };
}

function compareSemver(a, b) {
  const [a1, a2, a3] = a.split('.').map(Number);
  const [b1, b2, b3] = b.split('.').map(Number);
  if (a1 !== b1) return a1 - b1;
  if (a2 !== b2) return a2 - b2;
  return a3 - b3;
}

function backfillMissingGitTags(changelogText) {
  let tagsRaw = '';
  try {
    tagsRaw = execFileSync(
      'git',
      ['tag', '--list', 'v[0-9]*.[0-9]*.[0-9]*', '--sort=-v:refname'],
      { cwd: ROOT, encoding: 'utf8' },
    );
  } catch {
    return changelogText;
  }

  const tags = tagsRaw
    .split(/\r?\n/)
    .map(t => t.trim())
    .filter(Boolean);

  if (tags.length === 0) {
    return changelogText;
  }

  const marker = '<!-- release-entries -->';
  const markerIdx = changelogText.indexOf(marker);
  if (markerIdx < 0) {
    return changelogText;
  }

  // Only backfill tags newer than the top documented SemVer entry so older tags never sit above a newer release.
  const afterMarker = changelogText.slice(markerIdx + marker.length);
  const topExistingMatch = /^## \[(\d+\.\d+\.\d+)\]/m.exec(afterMarker);
  const topExistingVer = topExistingMatch ? topExistingMatch[1] : null;

  const missingBlocks = [];
  for (let i = 0; i < tags.length; i++) {
    const tag = tags[i];
    const ver = tag.replace(/^v/, '');
    if (topExistingVer && compareSemver(ver, topExistingVer) <= 0) {
      continue;
    }
    const escapedVer = ver.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`^## \\[${escapedVer}\\]`, 'm').test(changelogText)) {
      continue;
    }
    const prevTag = tags[i + 1];
    const range = prevTag ? `${prevTag}..${tag}` : tag;
    let dateStr = '';
    let commitsRaw = '';
    try {
      dateStr = execFileSync('git', ['log', '-1', '--format=%cs', tag], {
        cwd: ROOT,
        encoding: 'utf8',
      }).trim();
      commitsRaw = execFileSync(
        'git',
        ['log', '--no-merges', '--format=- %s (%h)', range],
        { cwd: ROOT, encoding: 'utf8' },
      ).trim();
    } catch {
      continue;
    }
    const items = commitsRaw
      ? commitsRaw.split(/\r?\n/).slice(0, 12).join('\n')
      : '- Release snapshot';
    missingBlocks.push(`## [${ver}] - ${dateStr || 'unknown'}\n\n### Changes\n${items}`);
  }

  if (missingBlocks.length === 0) {
    return changelogText;
  }

  const before = changelogText.slice(0, markerIdx + marker.length);
  const after = changelogText.slice(markerIdx + marker.length).replace(/^\r?\n+/, '');
  return `${before}\n\n${missingBlocks.join('\n\n')}\n\n${after}`;
}

function resolveTargetVersion(parsedChangelog) {
  if (explicitVersion) {
    const normalized = normalizeVersion(explicitVersion);
    if (!normalized) {
      throw new Error(`Invalid SemVer version: "${explicitVersion}"`);
    }
    return normalized;
  }

  const semverSections = parsedChangelog.sections.filter(s =>
    SEMVER_RE.test(s.version),
  );
  if (semverSections.length > 0) {
    semverSections.sort((a, b) => compareSemver(b.version, a.version));
    return semverSections[0].version;
  }

  try {
    const latestTag = execFileSync(
      'git',
      ['describe', '--tags', '--match', 'v[0-9]*.[0-9]*.[0-9]*', '--abbrev=0'],
      { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] },
    ).trim();
    const fromTag = normalizeVersion(latestTag);
    if (fromTag) return fromTag;
  } catch {
    // No git tags yet
  }

  const pkg = readJson('package.json');
  return normalizeVersion(pkg.version) ?? '0.1.0';
}

function computeAndroidVersionCode(version, currentBuildGradle) {
  const match = SEMVER_RE.exec(version);
  const [, maj, min, pat] = match.map(Number);
  const semverCode = maj * 10000 + min * 100 + pat;
  const existingMatch = /versionCode\s+(\d+)/.exec(currentBuildGradle);
  const existingCode = existingMatch ? Number(existingMatch[1]) : 1;
  return Math.max(semverCode, existingCode);
}

function escapeTsString(value) {
  return value.replace(/\\/g, '\\\\').replace(/'/g, "\\'");
}

function formatStringArray(items, indent) {
  return items.map(h => `${indent}'${escapeTsString(h)}',`).join('\n');
}

function buildDeviceChangelogTs(version, buildNumber, parsedChangelog) {
  const entries = [];

  if (parsedChangelog.unreleasedHighlights.length > 0) {
    entries.push({
      version: 'Unreleased (Next)',
      date: null,
      releaseType: 'ota',
      highlights: parsedChangelog.unreleasedHighlights.slice(0, 15),
      categories: parsedChangelog.unreleasedCategories,
    });
  }

  for (const sec of parsedChangelog.sections) {
    entries.push({
      version: sec.version,
      date: sec.date,
      releaseType: sec.releaseType ?? 'beta',
      highlights: sec.highlights.slice(0, 18),
      categories: sec.categories ?? emptyCategories(),
    });
  }

  const formattedEntries = entries
    .map(entry => {
      const dateLiteral = entry.date ? `'${escapeTsString(entry.date)}'` : 'null';
      const lines = formatStringArray(entry.highlights, '      ');
      const cats = entry.categories;
      return [
        '  {',
        `    version: '${escapeTsString(entry.version)}',`,
        `    date: ${dateLiteral},`,
        `    releaseType: '${escapeTsString(entry.releaseType)}',`,
        '    highlights: [',
        lines,
        '    ],',
        '    categories: {',
        '      newFeatures: [',
        formatStringArray(cats.newFeatures.slice(0, 8), '        '),
        '      ],',
        '      improvements: [',
        formatStringArray(cats.improvements.slice(0, 8), '        '),
        '      ],',
        '      bugFixes: [',
        formatStringArray(cats.bugFixes.slice(0, 8), '        '),
        '      ],',
        '      security: [',
        formatStringArray(cats.security.slice(0, 6), '        '),
        '      ],',
        '      performance: [',
        formatStringArray(cats.performance.slice(0, 6), '        '),
        '      ],',
        '    },',
        '  },',
      ].join('\n');
    })
    .join('\n');

  return [
    '// Auto-generated by scripts/sync-version.mjs from CHANGELOG.md.',
    'export type ChangelogCategories = {',
    '  newFeatures: ReadonlyArray<string>;',
    '  improvements: ReadonlyArray<string>;',
    '  bugFixes: ReadonlyArray<string>;',
    '  security: ReadonlyArray<string>;',
    '  performance: ReadonlyArray<string>;',
    '};',
    '',
    'export type ChangelogEntry = {',
    '  version: string;',
    '  date: string | null;',
    '  releaseType: string;',
    '  highlights: ReadonlyArray<string>;',
    '  categories: ChangelogCategories;',
    '};',
    '',
    `export const SYNCED_VERSION = '${escapeTsString(version)}';`,
    `export const SYNCED_BUILD_NUMBER = ${buildNumber};`,
    '',
    'export const CHANGELOG_ENTRIES: ReadonlyArray<ChangelogEntry> = [',
    formattedEntries,
    '];',
    '',
  ].join('\n');
}

function main() {
  let changelogText = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
  if (backfillTags) {
    const backfilled = backfillMissingGitTags(changelogText);
    if (backfilled !== changelogText) {
      changelogText = backfilled;
      writeTextIfChanged('CHANGELOG.md', backfilled);
    }
  }

  const parsedChangelog = parseChangelogSections(changelogText);
  const version = resolveTargetVersion(parsedChangelog);

  const gradlePath = path.join(ROOT, 'mobile/android/app/build.gradle');
  const gradleText = fs.readFileSync(gradlePath, 'utf8');
  const buildNumber = computeAndroidVersionCode(version, gradleText);

  console.log(`Syncing Trackify version=${version} (buildCode=${buildNumber})`);

  if (!changelogOnly) {
    // 1. Root package.json
    const rootPkg = readJson('package.json');
    rootPkg.version = version;
    writeTextIfChanged('package.json', `${JSON.stringify(rootPkg, null, 2)}\n`);

    // 2. Mobile package.json
    const mobilePkg = readJson('mobile/package.json');
    mobilePkg.version = version;
    writeTextIfChanged(
      'mobile/package.json',
      `${JSON.stringify(mobilePkg, null, 2)}\n`,
    );

    // 3. Mobile package-lock.json
    const lockPath = 'mobile/package-lock.json';
    if (fs.existsSync(path.join(ROOT, lockPath))) {
      const lockJson = readJson(lockPath);
      lockJson.version = version;
      if (lockJson.packages && lockJson.packages['']) {
        lockJson.packages[''].version = version;
      }
      writeTextIfChanged(lockPath, `${JSON.stringify(lockJson, null, 2)}\n`);
    }

    // 4. Android build.gradle
    const nextGradle = gradleText
      .replace(/versionCode\s+\d+/, `versionCode ${buildNumber}`)
      .replace(/versionName\s+"[^"]+"/, `versionName "${version}"`);
    writeTextIfChanged('mobile/android/app/build.gradle', nextGradle);

    // 5. iOS project.pbxproj
    const pbxRel = 'mobile/ios/MyApp.xcodeproj/project.pbxproj';
    const pbxText = fs.readFileSync(path.join(ROOT, pbxRel), 'utf8');
    const nextPbx = pbxText
      .replace(/CURRENT_PROJECT_VERSION = [^;]+;/g, `CURRENT_PROJECT_VERSION = ${buildNumber};`)
      .replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${version};`);
    writeTextIfChanged(pbxRel, nextPbx);

    // 6. Backend csproj
    const csprojRel = 'backend/backend.csproj';
    const csprojText = fs.readFileSync(path.join(ROOT, csprojRel), 'utf8');
    const nextCsproj = /<Version>[^<]+<\/Version>/.test(csprojText)
      ? csprojText.replace(/<Version>[^<]+<\/Version>/, `<Version>${version}</Version>`)
      : csprojText.replace(
          /<TargetFramework>([^<]+)<\/TargetFramework>/,
          `<TargetFramework>$1</TargetFramework>\n    <Version>${version}</Version>`,
        );
    writeTextIfChanged(csprojRel, nextCsproj);
  }

  // 7. Device-readable changelog & version module (includes current + previous changelogs)
  const tsModule = buildDeviceChangelogTs(version, buildNumber, parsedChangelog);
  writeTextIfChanged('mobile/src/shared/changelog.ts', tsModule);
}

main();
