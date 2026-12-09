#!/usr/bin/env node
/**
 * Removes old release changelog entries from CHANGELOG.md while preserving
 * the header, [Unreleased] section, and <!-- release-entries --> marker.
 *
 * Usage:
 *   node scripts/prune-changelog.mjs [--remove 2] [--keep-min 2] [--file CHANGELOG.md] [--dry-run]
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');

const args = process.argv.slice(2);
let removeCount = 2;
let keepMin = 2;
let targetFile = 'CHANGELOG.md';
let dryRun = false;

for (let i = 0; i < args.length; i++) {
  const arg = args[i];
  if (arg === '--remove' && args[i + 1]) {
    removeCount = Math.max(0, Number.parseInt(args[++i], 10) || 0);
  } else if (arg === '--keep-min' && args[i + 1]) {
    keepMin = Math.max(0, Number.parseInt(args[++i], 10) || 0);
  } else if (arg === '--file' && args[i + 1]) {
    targetFile = args[++i];
  } else if (arg === '--dry-run') {
    dryRun = true;
  }
}

const fullPath = path.isAbsolute(targetFile)
  ? targetFile
  : path.join(ROOT, targetFile);
const content = fs.readFileSync(fullPath, 'utf8');
const marker = '<!-- release-entries -->';
const markerIdx = content.indexOf(marker);

if (markerIdx < 0) {
  console.error(`ERROR: ${targetFile} is missing "${marker}" marker.`);
  process.exit(1);
}

const prefix = content.slice(0, markerIdx + marker.length);
const tail = content.slice(markerIdx + marker.length);
const lines = tail.split(/\r?\n/);

const sections = [];
let current = null;

for (const line of lines) {
  if (line.startsWith('## ')) {
    if (current) sections.push(current);
    current = { title: line.slice(3).trim(), lines: [line] };
  } else if (current) {
    current.lines.push(line);
  }
}
if (current) sections.push(current);

const maxRemovable = Math.max(0, sections.length - keepMin);
const actualRemove = Math.min(removeCount, maxRemovable);

if (actualRemove === 0) {
  console.log(
    `No old changelog entries removed (${sections.length} section(s) found; keep-min=${keepMin}).`,
  );
  process.exit(0);
}

const kept = sections.slice(0, sections.length - actualRemove);
const removed = sections.slice(sections.length - actualRemove);

for (const sec of removed) {
  console.log(`Removing old changelog section: ${sec.title}`);
}

const rebuiltBody = kept
  .map(sec => sec.lines.join('\n').trimEnd())
  .join('\n\n');
const nextContent = `${prefix.trimEnd()}\n\n${rebuiltBody}\n`;

if (dryRun) {
  console.log(`[dry-run] Would remove ${actualRemove} old section(s) from ${targetFile}.`);
  process.exit(0);
}

fs.writeFileSync(fullPath, nextContent, 'utf8');
console.log(
  `Removed ${actualRemove} old changelog section(s) from ${targetFile}; kept ${kept.length} section(s).`,
);
