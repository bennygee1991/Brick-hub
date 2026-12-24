#!/usr/bin/env node
/**
 * Checks the art in public/ (part of `npm run build`): every file is there and has the right
 * fingerprint, and nobody has to download too much. Prints a table.
 *
 *   node scripts/art-check.mjs          check
 *   node scripts/art-check.mjs --fix    write the fingerprints again
 */
import fs from 'node:fs';
import path from 'node:path';
import { artFiles } from './lib/artList.mjs';
import { hashOf } from './lib/hash.mjs';

const MB = 1024 * 1024;
/** An area's models are all loaded before its first screen, so both limits count them. */
const FIRST = 3 * MB, WHOLE = 12 * MB, SHARED = 2 * MB;
/** The town is one big screen with every building in it, so it has a limit of its own. */
const TOWN = 4 * MB;

const pub = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', 'public');
const fix = process.argv.includes('--fix');
const bad = [];
const sum = {};
for (const a of artFiles(pub)) {
  if (a.bytes === null) { bad.push(`${a.file} is in ${a.list} but is not there`); continue; }
  const now = hashOf(path.join(pub, a.file));
  if (now !== a.hash) {
    if (fix) {
      const f = path.join(pub, a.list), j = JSON.parse(fs.readFileSync(f, 'utf8'));
      if (a.list.startsWith('models/') || a.list.endsWith('/pictures.json')) j[a.key].hash = now; else (j.hash ??= {})[a.key] = now;
      fs.writeFileSync(f, JSON.stringify(j, null, a.list.startsWith('models/') ? 1 : 0) + '\n');
    } else bad.push(`${a.file} has changed but its fingerprint has not (run node scripts/art-check.mjs --fix)`);
  }
  const s = (sum[a.area] ??= { models: 0, sprites: 0 });
  // A device downloads one size of each sprite: count the big one
  if (a.file.startsWith('models/')) s.models += a.bytes; else if (a.key !== '1x') s.sprites += a.bytes;
}
const mb = (n) => (n / MB).toFixed(2).padStart(6);
console.log('Art to download (MB)   models sprites  whole  limit');
for (const [area, s] of Object.entries(sum).sort()) {
  const whole = s.models + s.sprites;
  const limit = area === 'shared' ? SHARED : area === 'hub' ? TOWN : WHOLE;
  console.log(`  ${area.padEnd(20)} ${mb(s.models)} ${mb(s.sprites)} ${mb(whole)} ${mb(limit)}`);
  if (whole > limit) bad.push(`${area} is ${mb(whole).trim()} MB, over its limit of ${mb(limit).trim()} MB`);
  if (area !== 'shared' && area !== 'hub' && s.models > FIRST) bad.push(`${area}'s first screen is ${mb(s.models).trim()} MB of models, over ${mb(FIRST).trim()} MB`);
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
