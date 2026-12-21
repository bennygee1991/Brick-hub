#!/usr/bin/env node
/**
 * Count the colours in src/ that are not in the shared palette (src/core/palette.ts).
 *
 *   npm run palette              a count for each folder, against the recorded count
 *   npm run palette -- bolt      list every off-palette colour in folders matching a word
 *   npm run palette -- --record  write today's counts down (only ever let them go down)
 *
 * scripts/palette-allow.json holds the allowed exceptions, each with its reason, and the
 * recorded counts. A folder with more than its recorded count fails, so nothing gets worse
 * while each game's own palette change brings its folder to zero.
 */
import fs from 'node:fs';
import path from 'node:path';

const args = process.argv.slice(2);
const at = args.find((a) => a.startsWith('--root='))?.slice(7);
const home = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const root = at ? path.resolve(at) : home;
const words = args.filter((a) => !a.startsWith('--')).map((w) => (w === 'bolt' ? 'platformer' : w === 'clickety' ? 'clickety-junction' : w));
const allowFile = path.join(home, 'scripts', 'palette-allow.json');
const allow = JSON.parse(fs.readFileSync(allowFile, 'utf8'));
const pal = new Set([...fs.readFileSync(path.join(home, 'src/core/palette.ts'), 'utf8').matchAll(/: '(#[0-9A-F]{6})'/g)].map((m) => m[1]));

/** '#abc' and '#RRGGBBAA' count as their six-figure colour. */
function full(h) {
  const x = h.slice(1).toUpperCase();
  return '#' + (x.length <= 4 ? [...x.slice(0, 3)].map((c) => c + c).join('') : x.slice(0, 6));
}
/** src/games/bolt/x.ts counts for src/games/bolt; src/core/x.ts for src/core. */
function folderOf(rel) {
  const p = rel.split('/');
  const deep = (p[1] === 'games' || p[1] === 'homework') && p.length > 3;
  return p.slice(0, deep ? 3 : p.length > 2 ? 2 : 1).join('/');
}
const files = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory() ? files(path.join(dir, d.name)) : /\.(ts|css|html|json)$/.test(d.name) ? [path.join(dir, d.name)] : []));

const counts = {}, found = {};
for (const f of files(path.join(root, 'src')).sort()) {
  const rel = path.relative(root, f).split(path.sep).join('/');
  const folder = folderOf(rel);
  counts[folder] ??= 0;
  const here = Object.entries(allow.folders).filter(([k]) => rel === k || rel.startsWith(k + '/')).map(([, v]) => v);
  if (here.some((v) => v['*'])) continue;
  fs.readFileSync(f, 'utf8').split('\n').forEach((line, i) => {
    for (const m of line.matchAll(/#(?:[0-9A-Fa-f]{8}|[0-9A-Fa-f]{6}|[0-9A-Fa-f]{3,4})(?![0-9A-Za-z_-])/g)) {
      if (line[m.index - 1] === '&') continue; // an HTML code such as &#128;
      const h = full(m[0]);
      if (pal.has(h) || allow.everywhere[h] || here.some((v) => v[h])) continue;
      counts[folder]++;
      (found[folder] ??= []).push(`${rel}:${i + 1} ${m[0]}`);
    }
  });
}

if (args.includes('--record')) {
  allow.counts = counts;
  fs.writeFileSync(allowFile, JSON.stringify(allow, null, 1) + '\n');
}
let worse = 0;
const total = (o) => Object.values(o).reduce((a, b) => a + b, 0);
for (const [f, n] of Object.entries(counts).sort((a, b) => b[1] - a[1])) {
  const was = allow.counts[f] ?? 0;
  if (n > was) worse++;
  console.log(`${String(n).padStart(5)}  ${f.padEnd(30)}${n > was ? `WORSE, was ${was}` : n < was ? `better, was ${was}` : ''}`);
  if (words.some((w) => f.includes(w))) for (const l of found[f] ?? []) console.log('         ' + l);
}
console.log(`${String(total(counts)).padStart(5)}  in all (recorded: ${total(allow.counts)})`);
if (worse) { console.error(`${worse} folder(s) have more off-palette colours than before. Use src/core/palette.ts.`); process.exit(1); }
