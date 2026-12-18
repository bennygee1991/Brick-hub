#!/usr/bin/env node
/**
 * Rebuild the Blender models.
 *
 *   npm run models                 every area
 *   npm run models -- hub          one area (or several: hub turbo)
 *   npm run models -- hub cottage  just these models in that area
 *   npm run models -- hub --render also render preview pictures to art/blender/.renders/
 *
 * Each art/blender/<area>/<name>.py builds one model in Blender and exports a raw .glb to
 * art/blender/.build/. This script then compresses it (meshopt, quantised) with
 * gltf-transform into public/models/<area>/<name>.glb and writes public/models/<area>/models.json.
 *
 * Blender: BLENDER=/path/to/blender, or `blender` on the PATH, or failing that a Python with the
 * bpy module (pip install bpy): BPY_PYTHON=/path/to/python. Developer machines only; the home
 * server just serves the finished files.
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const art = path.join(root, 'art', 'blender');
const args = process.argv.slice(2);
const render = args.includes('--render');
const words = args.filter((a) => !a.startsWith('--'));
const areas = fs.readdirSync(art, { withFileTypes: true }).filter((d) => d.isDirectory() && !['lib'].includes(d.name) && !d.name.startsWith('.')).map((d) => d.name);
const wantAreas = words.filter((w) => areas.includes(w));
const wantNames = words.filter((w) => !areas.includes(w));
const todo = [];
for (const area of wantAreas.length ? wantAreas : areas) {
  for (const f of fs.readdirSync(path.join(art, area)).filter((f) => f.endsWith('.py')).sort()) {
    const name = f.slice(0, -3);
    if (wantNames.length && !wantNames.includes(name)) continue;
    todo.push({ area, name, script: path.join(art, area, f) });
  }
}
if (!todo.length) { console.log('Nothing to build. Areas:', areas.join(', ') || '(none)'); process.exit(0); }

function findBlender() {
  if (process.env.BLENDER) return { cmd: process.env.BLENDER, pre: ['-b', '--factory-startup', '-noaudio', '-P'] };
  const which = spawnSync(os.platform() === 'win32' ? 'where' : 'which', ['blender'], { encoding: 'utf8' });
  if (which.status === 0 && which.stdout.trim()) return { cmd: which.stdout.trim().split('\n')[0], pre: ['-b', '--factory-startup', '-noaudio', '-P'] };
  const py = process.env.BPY_PYTHON || [path.join(art, '.bpy', 'bin', 'python')].find((p) => fs.existsSync(p));
  if (py) return { cmd: py, pre: [] };
  console.error('No Blender found. Set BLENDER=/path/to/blender, put blender on the PATH, or set BPY_PYTHON to a Python with `pip install bpy`.');
  process.exit(1);
}
const blender = findBlender();
console.log(`Building ${todo.length} model(s) with ${path.basename(blender.cmd)}${render ? ' (and previews)' : ''}`);

function build(job) {
  const raw = path.join(art, '.build', job.area, `${job.name}.glb`);
  const pic = path.join(art, '.renders', job.area, `${job.name}.png`);
  const argv = [...blender.pre, job.script, '--', '--out', raw, ...(render ? ['--render', pic] : [])];
  return new Promise((resolve) => {
    const t0 = Date.now();
    const p = spawn(blender.cmd, argv, { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (out += d));
    p.on('close', (code) => {
      const line = out.split('\n').find((l) => l.startsWith('TOYBRICK_STATS '));
      if (code !== 0 || !line) { console.error(`\n${job.area}/${job.name} FAILED (exit ${code})\n${out.split('\n').filter((l) => /Error|Traceback|File "|^\s+\w/.test(l)).slice(-25).join('\n')}`); resolve(null); return; }
      resolve({ ...job, raw, stats: JSON.parse(line.slice(15)), secs: Math.round((Date.now() - t0) / 1000) });
    });
  });
}

await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });

async function compress(r) {
  const doc = await io.read(r.raw);
  await doc.transform(dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8, quantizeTexcoord: 12 }));
  const dir = path.join(root, 'public', 'models', r.area);
  fs.mkdirSync(dir, { recursive: true });
  const out = path.join(dir, `${r.name}.glb`);
  await io.write(out, doc);
  return { raw: fs.statSync(r.raw).size, bytes: fs.statSync(out).size };
}

// Cycles uses every core for the occlusion bake, so two at a time is plenty
const jobs = [...todo];
const done = [];
let failed = 0;
async function worker() {
  for (let job = jobs.shift(); job; job = jobs.shift()) {
    const r = await build(job);
    if (!r) { failed++; continue; }
    const size = await compress(r);
    done.push({ ...r, ...size });
    console.log(`  ${r.area}/${r.name.padEnd(16)} lod0 ${String(r.stats.tris.lod0).padStart(6)} tris  lod1 ${String(r.stats.tris.lod1 ?? '-').padStart(6)}  ${(size.bytes / 1024).toFixed(0).padStart(4)} KB (raw ${(size.raw / 1024).toFixed(0)} KB)  ${r.secs}s`);
  }
}
await Promise.all([worker(), worker()]);

// Each area's list of models (the game preloads from it)
for (const area of new Set(done.map((d) => d.area))) {
  const file = path.join(root, 'public', 'models', area, 'models.json');
  const list = fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : {};
  for (const d of done.filter((x) => x.area === area)) list[d.name] = { bytes: d.bytes, tris: d.stats.tris };
  const sorted = Object.fromEntries(Object.keys(list).sort().filter((n) => fs.existsSync(path.join(art, area, `${n}.py`))).map((k) => [k, list[k]]));
  fs.writeFileSync(file, JSON.stringify(sorted, null, 1) + '\n');
}
if (failed) { console.error(`${failed} model(s) failed`); process.exit(1); }
console.log('Done.');
