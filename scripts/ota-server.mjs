#!/usr/bin/env node
/**
 * Lightweight local OTA update server for Trackify development/testing.
 * Serves files from `<repo>/ota-releases/` at `/ota/...`.
 *
 * Usage:
 *   node scripts/ota-server.mjs
 *   OTA_PORT=4173 node scripts/ota-server.mjs
 */
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const ROOT = path.resolve(__dirname, '..');
const OTA_ROOT = path.join(ROOT, 'ota-releases');
const PORT = Number(process.env.OTA_PORT || 4173);

const server = http.createServer((req, res) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Cache-Control', 'no-store');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const reqPath = (req.url || '/').split('?')[0];
  if (reqPath === '/health') {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ status: 'ok', otaRoot: OTA_ROOT }));
    return;
  }

  if (!reqPath.startsWith('/ota/')) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not found' }));
    return;
  }

  const rel = reqPath.slice('/ota/'.length);
  const safePath = path.normalize(rel).replace(/^(\.\.(\/|\\|$))+/, '');
  const fullPath = path.join(OTA_ROOT, safePath);

  if (!fullPath.startsWith(OTA_ROOT) || !fs.existsSync(fullPath)) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'OTA asset not found' }));
    return;
  }

  const stat = fs.statSync(fullPath);
  if (!stat.isFile()) {
    res.writeHead(404, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Not a file' }));
    return;
  }

  const ext = path.extname(fullPath).toLowerCase();
  const contentType =
    ext === '.json'
      ? 'application/json; charset=utf-8'
      : 'application/javascript; charset=utf-8';

  res.writeHead(200, {
    'Content-Type': contentType,
    'Content-Length': stat.size,
  });
  fs.createReadStream(fullPath).pipe(res);
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`Trackify local OTA server running on http://localhost:${PORT}`);
  console.log(`Android emulator URL: http://10.0.2.2:${PORT}/ota/development/manifest.json`);
  console.log(`Serving directory: ${OTA_ROOT}`);
});
