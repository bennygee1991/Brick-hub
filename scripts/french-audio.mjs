/**
 * Recorded French for French Town.
 *
 *   npm run french-audio              lists the lines with no recording yet
 *   npm run french-audio -- --make    records them (needs Piper; see below)
 *   npm run french-audio -- --make --all    records every line again
 *
 * The voice is Piper's fr_FR "siwis" (medium), a computer voice, run on this
 * machine: nothing is sent anywhere. Set FRENCH_PYTHON to a Python that has
 * piper-tts, and FRENCH_MODEL to fr_FR-siwis-medium.onnx. FRENCH_EARS (a
 * faster-whisper model folder) is optional: it listens to each take and keeps
 * the clearest. The home server never needs any of this; it serves the files.
 *
 * To put a word right by hand, drop an .mp3 with the same name into
 * public/assets/audio/french/ and run this again (no flags): it is noticed and kept.
 */
import { createHash } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dir = join(root, 'public/assets/audio/french');
const flag = (f) => process.argv.includes(f);
const sha = (x, n) => createHash('sha256').update(x).digest('hex').slice(0, n);

const vite = await createServer({ root, server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom', logLevel: 'error', optimizeDeps: { noDiscovery: true, include: [] } });
const { frenchLines } = await vite.ssrLoadModule('/src/homework/french/lines.ts');
const { lineKey } = await vite.ssrLoadModule('/src/core/frenchClips.ts');
await vite.close();

mkdirSync(dir, { recursive: true });
const lines = frenchLines().map((text) => ({ text, key: lineKey(text), file: `${sha(lineKey(text), 12)}.mp3` }));
let need = lines.filter((l) => flag('--all') || !existsSync(join(dir, l.file)));

if (flag('--make') && need.length) {
  const py = process.env.FRENCH_PYTHON ?? 'python3', model = process.env.FRENCH_MODEL;
  if (!model) { console.error('Set FRENCH_MODEL to fr_FR-siwis-medium.onnx (see the top of this file).'); process.exit(1); }
  const jobs = join(mkdtempSync(join(tmpdir(), 'french-')), 'jobs.json');
  writeFileSync(jobs, JSON.stringify(need.map((l) => ({ text: l.text, out: join(dir, l.file) }))));
  const r = spawnSync(py, [join(root, 'scripts/french_audio.py'), jobs, model, ...(process.env.FRENCH_EARS ? [process.env.FRENCH_EARS] : [])], { stdio: 'inherit' });
  if (r.status) process.exit(r.status);
  need = lines.filter((l) => !existsSync(join(dir, l.file)));
}

// file?v=<what's in it>, so a line put right is fetched again and the rest are kept
const list = {};
for (const l of lines) if (existsSync(join(dir, l.file))) list[l.key] = `${l.file}?v=${sha(readFileSync(join(dir, l.file)), 8)}`;
writeFileSync(join(dir, 'manifest.json'), `${JSON.stringify(list, null, 0).replaceAll('","', '",\n"')}\n`);
const mine = new Set(lines.map((l) => l.file));
const spare = readdirSync(dir).filter((f) => f.endsWith('.mp3') && !mine.has(f));
const kb = readdirSync(dir).reduce((n, f) => n + statSync(join(dir, f)).size, 0) / 1024;
console.log(`${Object.keys(list).length} of ${lines.length} lines recorded, ${Math.round(kb)} KB`);
for (const l of need) console.log(`  missing: ${l.text}  (${l.file})`);
if (spare.length) console.log(`  no longer said: ${spare.join(' ')}`);
