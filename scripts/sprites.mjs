#!/usr/bin/env node
/**
 * Render the sprites from Blender and pack them for the 2D games. See art/blender/SPRITES.md.
 *
 *   npm run sprites -- dragon                   every sprite script of an area
 *   npm run sprites -- dragon --only test_cube  just one script
 *   npm run sprites -- dragon --pack            pack the last pictures again, without Blender
 *   npm run sprites -- shared --sheet           also a contact sheet of the finished groups
 *
 * Each art/blender/<area>/sprites/<script>.py makes one or more groups. Each group becomes
 * public/assets/sprites/<area>/<group>@2x.webp, <group>@1x.webp (half size) and <group>.json.
 * Blender is found the same way as for npm run models.
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { contactSheet, errorLines, findBlender, inPairs, pick, runBlender } from './lib/art.mjs';
import { hashOf } from './lib/hash.mjs';
import { pack } from './lib/pack.mjs';

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const art = path.join(root, 'art', 'blender');
const args = process.argv.slice(2);
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const words = args.filter((a, i) => !a.startsWith('--') && args[i - 1] !== '--only');
const { jobs, unknown } = pick(art, only ? [...words, only] : words, { sub: 'sprites' });
if (unknown.length) { console.error(`No sprites are called ${unknown.join(', ')}.`); process.exitCode = 1; }
if (!jobs.length) { console.log('Nothing to render.'); process.exit(); }

const EXTRUDE = 1, PAD = 2;
const even = (n) => Math.ceil(n / 2) * 2;

/** One whole picture (a room, or a sheet of things in equal squares): no list of frames, and where its named places are. */
async function packPhoto(area, dir, list) {
  const out = path.join(root, 'public', 'assets', 'sprites', area), name = `${list.photo}_${list.group}`;
  fs.mkdirSync(out, { recursive: true });
  const file = path.join(out, `${name}.webp`), pic = sharp(path.join(dir, `${list.group}.png`));
  await (list.clear ? pic : pic.flatten({ background: '#ffffff' })).webp({ quality: 80, alphaQuality: 95, effort: 6, smartSubsample: true }).toFile(file);
  const index = path.join(out, 'pictures.json');
  const all = fs.existsSync(index) ? JSON.parse(fs.readFileSync(index, 'utf8')) : {};
  all[name] = { hash: hashOf(file), ...(list.anchors ? { at: list.anchors } : {}) };
  fs.writeFileSync(index, JSON.stringify(Object.fromEntries(Object.entries(all).sort(([a], [b]) => (a < b ? -1 : 1)))) + '\n');
  console.log(`  ${area}/${name}.webp  ${(fs.statSync(file).size / 1024).toFixed(0)} KB`);
}

/** Trim, pack and write one group. */
async function packGroup(area, dir) {
  const list = JSON.parse(fs.readFileSync(path.join(dir, 'group.json'), 'utf8'));
  const names = Object.keys(list.frames);
  if (list.photo) return packPhoto(area, dir, list);
  const cut = await Promise.all(names.map(async (n) => {
    const { data, info } = await sharp(path.join(dir, `${n}.png`)).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let x0 = info.width, y0 = info.height, x1 = -1, y1 = -1;
    for (let y = 0; y < info.height; y++) for (let x = 0; x < info.width; x++) if (data[(y * info.width + x) * 4 + 3] > 2) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    if (x1 < 0) throw new Error(`${area}/${list.group}: ${n} is empty`);
    if (!list.cropped && (x0 === 0 || y0 === 0 || x1 === info.width - 1 || y1 === info.height - 1)) console.warn(`  WARNING ${n} touches the edge of its frame: it may be cut off`);
    // Even sizes at even places, so the half-size picture lines up exactly
    const w = even(x1 - x0 + 1), h = even(y1 - y0 + 1);
    const png = await sharp({ create: { width: w, height: h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite([{ input: await sharp(data, { raw: { width: info.width, height: info.height, channels: 4 } }).extract({ left: x0, top: y0, width: x1 - x0 + 1, height: y1 - y0 + 1 }).png().toBuffer(), left: 0, top: 0 }]).png().toBuffer();
    const at = list.frames[n];
    return { n, w, h, places: at.at, ox: Math.round((at.ox - x0) * 100) / 100, oy: Math.round((at.oy - y0) * 100) / 100, png: await sharp(png).extend({ top: EXTRUDE, bottom: EXTRUDE, left: EXTRUDE, right: EXTRUDE, extendWith: 'copy' }).png().toBuffer() };
  }));
  const sheet = pack(cut.map((c) => ({ w: c.w + EXTRUDE * 2, h: c.h + EXTRUDE * 2 })), { max: 2048, pad: PAD });
  const frames = {}, layers = cut.map((c, i) => {
    frames[c.n] = { x: sheet.at[i].x + EXTRUDE, y: sheet.at[i].y + EXTRUDE, w: c.w, h: c.h, ox: c.ox, oy: c.oy, ...(c.places ? { at: c.places } : {}) };
    return { input: c.png, left: sheet.at[i].x, top: sheet.at[i].y };
  });
  const out = path.join(root, 'public', 'assets', 'sprites', area);
  fs.mkdirSync(out, { recursive: true });
  const big = await sharp({ create: { width: sheet.w, height: sheet.h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } }).composite(layers).png().toBuffer();
  const file = (s) => path.join(out, `${list.group}${s}`);
  await sharp(big).webp({ quality: 84, alphaQuality: 95, effort: 6, smartSubsample: true }).toFile(file('@2x.webp'));
  await sharp(big).resize(sheet.w / 2, sheet.h / 2, { kernel: 'lanczos3' }).webp({ quality: 84, alphaQuality: 95, effort: 6, smartSubsample: true }).toFile(file('@1x.webp'));
  fs.writeFileSync(file('.json'), JSON.stringify({ frames, anims: list.anims, hash: { '1x': hashOf(file('@1x.webp')), '2x': hashOf(file('@2x.webp')) } }) + '\n');
  const kb = (s) => (fs.statSync(file(s)).size / 1024).toFixed(0);
  console.log(`  ${area}/${list.group.padEnd(14)} ${String(names.length).padStart(3)} frames  ${sheet.w} x ${sheet.h}  ${kb('@2x.webp')} KB (@1x ${kb('@1x.webp')} KB)`);
}

if (args.includes('--pack')) {   // pack what was rendered last time, without Blender
  for (const area of new Set(jobs.map((j) => j.area))) {
    const dir = path.join(art, '.build', 'sprites', area);
    for (const g of fs.readdirSync(dir).sort()) if (fs.existsSync(path.join(dir, g, 'group.json'))) await packGroup(area, path.join(dir, g));
  }
  process.exit();
}
const blender = findBlender(art);
console.log(`Rendering ${jobs.length} sprite script(s) with ${path.basename(blender.cmd)}`);
let failed = 0;
await inPairs(jobs, async (job) => {
  const build = path.join(art, '.build', 'sprites', job.area);
  const r = await runBlender(blender, job.file, ['--outdir', build], root);
  const groups = r.out.split('\n').filter((l) => l.startsWith('SPRITE_GROUP ')).map((l) => JSON.parse(l.slice(13)).group);
  if (r.code !== 0 || !groups.length) { failed++; console.error(`\n${job.area}/sprites/${job.script} FAILED (exit ${r.code})\n${errorLines(r.out)}`); return; }
  for (const g of groups) await packGroup(job.area, path.join(build, g));
  console.log(`  (${job.script}: ${r.secs}s)`);
});

if (args.includes('--sheet')) for (const area of new Set(jobs.map((j) => j.area))) {
  const dir = path.join(art, '.build', 'sprites', area);
  const pics = fs.readdirSync(dir).sort().flatMap((g) => fs.readdirSync(path.join(dir, g)).filter((f) => f.endsWith('.png')).sort().map((f) => ({ file: path.join(dir, g, f), label: f.slice(0, -4) })));
  const out = path.join(art, '.renders', area, '_sprites.png');
  await contactSheet(pics, out, { cols: 6, w: 200, h: 200 });
  console.log(`  contact sheet: ${path.relative(root, out)}`);
}
if (failed) { console.error(`${failed} script(s) failed`); process.exit(1); }
console.log('Done.');
