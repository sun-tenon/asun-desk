// Regenerate the client's bundled offline snapshot from the fictional examples.
// Usage: npm run sync-fallback   (or: node scripts/sync-fallback.mjs)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const mod = await import(pathToFileURL(path.join(root, 'index.js')).href);
const snap = await mod.snapshot();
const p = path.join(root, 'client.js');
let lines = fs.readFileSync(p, 'utf8').split(/\r?\n/);
const i = lines.findIndex(l => l.trim().startsWith('const FALLBACK = '));
if (i < 0) throw Error('client.js: FALLBACK line not found');
lines[i] = '    const FALLBACK = ' + JSON.stringify(snap) + ';';
fs.writeFileSync(p, lines.join('\n'), 'utf8');
console.log(JSON.stringify(snap, null, 2));
