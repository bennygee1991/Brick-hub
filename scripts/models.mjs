#!/usr/bin/env node
/**
 * Rebuild the Blender models.
 *
 *   npm run models                      every area
 *   npm run models -- hub               one area (or several: hub turbo)
 *   npm run models -- hub cottage       just this script, or just this one model of a script
 *   npm run models -- hub --render      also render three-quarter, front and side pictures
 *   npm run models -- hub --sheet       put every preview of the area on one contact sheet
 *                                       (art/blender/.renders/<area>/_sheet.png)
 *
 * Each art/blender/<area>/<script>.py builds one model (toybrick.run) or several
 * (toybrick.run_many) and exports raw .glb files to art/blender/.build/. This script then
 * compresses each (meshopt, quantised) into public/models/<area>/<name>.glb and lists them
 * in public/models/<area>/models.json. Files starting with _ are helpers, not models.
 *
 * Blender: BLENDER=/path/to/blender, or `blender` on the PATH, or failing that a Python with
 * the bpy module (pip install bpy): BPY_PYTHON=/path/to/python. Developer machines only; the
 * home server just serves the finished files.
 */
import fs from 'node:fs';
import path from 'node:path';
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, meshopt, prune } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { contactSheet, errorLines, findBlender, inPairs, listScripts, pick, runBlender, updateList } from './lib/art.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const art = path.join(root, 'art', 'blender');
const args = process.argv.slice(2);
const render = args.includes('--render'), sheet = args.includes('--sheet');
const words = args.filter((a) => !a.startsWith('--'));
const listFile = (area) => path.join(root, 'public', 'models', area, 'models.json');
const readList = (area) => (fs.existsSync(listFile(area)) ? JSON.parse(fs.readFileSync(listFile(area), 'utf8')) : {});
const made = (area) => Object.fromEntries(Object.entries(readList(area)).map(([n, e]) => [n, e.script ?? n]));

const { jobs, unknown } = pick(art, words, { made });
if (unknown.length) { console.error(`Nothing is called ${unknown.join(', ')}.`); process.exitCode = 1; }
if (!jobs.length) { console.log('Nothing to build.'); process.exit(); }

const blender = findBlender(art);
console.log(`Running ${jobs.length} script(s) with ${path.basename(blender.cmd)}${render ? ' (and previews)' : ''}`);
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });

async function compress(area, name, raw) {
  const doc = await io.read(raw);
  await doc.transform(dedup(), prune(), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8, quantizeTexcoord: 12 }));
  const out = path.join(root, 'public', 'models', area, `${name}.glb`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await io.write(out, doc);
  return { raw: fs.statSync(raw).size, bytes: fs.statSync(out).size };
}

const done = [];
let failed = 0;
await inPairs(jobs, async (job) => {
  const build = path.join(art, '.build', job.area), pics = path.join(art, '.renders', job.area);
  const r = await runBlender(blender, job.file, ['--outdir', build, ...(render ? ['--renderdir', pics] : []), ...(job.only ? ['--only', job.only.join(',')] : [])], root);
  const stats = r.out.split('\n').filter((l) => l.startsWith('TOYBRICK_STATS ')).map((l) => JSON.parse(l.slice(15)));
  if (r.code !== 0 || !stats.length) { failed++; console.error(`\n${job.area}/${job.script} FAILED (exit ${r.code})\n${errorLines(r.out)}`); return; }
  for (const s of stats) {
    const size = await compress(job.area, s.name, path.join(build, `${s.name}.glb`));
    done.push({ ...job, name: s.name, tris: s.tris, ...size });
    console.log(`  ${job.area}/${s.name.padEnd(16)} lod0 ${String(s.tris.lod0).padStart(6)} tris  lod1 ${String(s.tris.lod1 ?? '-').padStart(6)}  ${(size.bytes / 1024).toFixed(0).padStart(4)} KB (raw ${(size.raw / 1024).toFixed(0)} KB)  ${r.secs}s`);
    if (s.budget && s.tris.lod0 > s.budget) console.warn(`  WARNING ${s.name} is over its budget of ${s.budget} triangles by ${Math.round((s.tris.lod0 / s.budget - 1) * 100)}%`);
  }
});

// Each area's list of models (the game preloads from it)
for (const area of new Set(done.map((d) => d.area))) {
  const list = updateList(readList(area), done.filter((d) => d.area === area), listScripts(art, area).map((s) => s.script));
  fs.writeFileSync(listFile(area), JSON.stringify(list, null, 1) + '\n');
}
if (sheet) for (const area of new Set(jobs.map((j) => j.area))) {
  const dir = path.join(art, '.renders', area);
  const pics = Object.keys(readList(area)).map((n) => ({ file: path.join(dir, `${n}.png`), label: n })).filter((p) => fs.existsSync(p.file));
  if (!pics.length) { console.log(`No previews for ${area} yet: add --render`); continue; }
  await contactSheet(pics, path.join(dir, '_sheet.png'));
  console.log(`  contact sheet: art/blender/.renders/${area}/_sheet.png (${pics.length} models)`);
}
if (failed) { console.error(`${failed} script(s) failed`); process.exit(1); }
console.log('Done.');
