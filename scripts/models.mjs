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
 *   npm run models -- --file=x.py --to=folder    build one script from anywhere (the tests' sample model)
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
import { dedup, meshopt, prune, resample } from '@gltf-transform/functions';
import { MeshoptEncoder } from 'meshoptimizer';
import { hashOf } from './lib/hash.mjs';
import { contactSheet, errorLines, findBlender, inPairs, listScripts, pick, runBlender, updateList } from './lib/art.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const art = path.join(root, 'art', 'blender');
const args = process.argv.slice(2);
const render = args.includes('--render'), sheet = args.includes('--sheet');
const words = args.filter((a) => !a.startsWith('--'));
const listFile = (area) => path.join(root, 'public', 'models', area, 'models.json');
const readList = (area) => (fs.existsSync(listFile(area)) ? JSON.parse(fs.readFileSync(listFile(area), 'utf8')) : {});
const made = (area) => Object.fromEntries(Object.entries(readList(area)).map(([n, e]) => [n, e.script ?? n]));

const oneFile = args.find((a) => a.startsWith('--file='))?.slice(7), to = args.find((a) => a.startsWith('--to='))?.slice(5);
const { jobs, unknown } = oneFile
  ? { jobs: [{ area: '_file', script: path.basename(oneFile, '.py'), file: path.resolve(oneFile), only: null, to: path.resolve(to ?? '.') }], unknown: [] }
  : pick(art, words, { made });
if (unknown.length) { console.error(`Nothing is called ${unknown.join(', ')}.`); process.exitCode = 1; }
if (!jobs.length) { console.log('Nothing to build.'); process.exit(); }

const blender = findBlender(art);
console.log(`Running ${jobs.length} script(s) with ${path.basename(blender.cmd)}${render ? ' (and previews)' : ''}`);
await MeshoptEncoder.ready;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });

/**
 * Compression squeezes each mesh into a small box and puts the difference in its node, which
 * would move the pivot of a door or a wheel to the middle of its shape. So every named part
 * keeps its own node at its pivot, with the mesh inside it. (Skinned parts follow their bones.)
 */
function keepPivots(doc) {
  const inside = new Map();
  for (const n of doc.getRoot().listNodes()) {
    if (!n.getMesh() || n.getSkin() || /^body(_l1)?$/.test(n.getName())) continue;
    const mesh = doc.createNode(n.getName().replace(/(_l1)?$/, '_mesh$1')).setMesh(n.getMesh());
    n.setMesh(null).addChild(mesh);
    inside.set(n, mesh);
  }
  for (const a of doc.getRoot().listAnimations()) for (const c of a.listChannels()) {
    if (c.getTargetPath() === 'weights' && inside.has(c.getTargetNode())) c.setTargetNode(inside.get(c.getTargetNode()));
  }
}
/** Where every named part and marker is, to check that nothing is lost or moved. */
const places = (doc) => Object.fromEntries(doc.getRoot().listNodes().filter((n) => n.getName() && !n.getSkin() && !/^body(_l1)?$|_mesh(_l1)?$/.test(n.getName()))
  .map((n) => [n.getName(), n.getWorldTranslation().map((v) => v.toFixed(3)).join(' ')]));

async function compress(area, name, raw, { to: folder, actions = {} } = {}) {
  const doc = await io.read(raw);
  const clips = () => doc.getRoot().listAnimations().map((a) => a.getName()).sort().join(', ');
  const before = clips();
  // Whether each movement repeats travels in the file (core/animate reads it)
  for (const a of doc.getRoot().listAnimations()) a.setExtras({ loop: actions[a.getName()]?.loop ?? true });
  keepPivots(doc);
  const was = places(doc);
  await doc.transform(dedup(), prune({ keepLeaves: true }), ...(before ? [resample()] : []), meshopt({ encoder: MeshoptEncoder, level: 'high', quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8, quantizeTexcoord: 12 }));
  if (clips() !== before || before !== Object.keys(actions).sort().join(', ')) throw new Error(`${area}/${name}: movements were lost (script: ${Object.keys(actions)}; Blender: ${before}; file: ${clips()})`);
  const now = places(doc);
  for (const [n, at] of Object.entries(was)) if (now[n] !== at) throw new Error(`${area}/${name}: ${n} was at ${at}, and is ${now[n] ? `now at ${now[n]}` : 'gone'}`);
  const out = path.join(folder ?? path.join(root, 'public', 'models', area), `${name}.glb`);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await io.write(out, doc);
  return { raw: fs.statSync(raw).size, bytes: fs.statSync(out).size, hash: hashOf(out) };
}

const done = [];
let failed = 0;
await inPairs(jobs, async (job) => {
  const build = path.join(art, '.build', job.area), pics = path.join(art, '.renders', job.area);
  const r = await runBlender(blender, job.file, ['--outdir', build, ...(render ? ['--renderdir', pics] : []), ...(job.only ? ['--only', job.only.join(',')] : [])], root);
  const stats = r.out.split('\n').filter((l) => l.startsWith('TOYBRICK_STATS ')).map((l) => JSON.parse(l.slice(15)));
  if (r.code !== 0 || !stats.length) { failed++; console.error(`\n${job.area}/${job.script} FAILED (exit ${r.code})\n${errorLines(r.out)}`); return; }
  for (const s of stats) {
    const size = await compress(job.area, s.name, path.join(build, `${s.name}.glb`), { to: job.to, actions: s.actions });
    if (!job.to) done.push({ ...job, name: s.name, tris: s.tris, ...size });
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
