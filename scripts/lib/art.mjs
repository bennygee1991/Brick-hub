/**
 * Shared by scripts/models.mjs and scripts/sprites.mjs: which Blender scripts there are,
 * which ones to run, and how to find Blender.
 */
import { spawn, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import sharp from 'sharp';

/** Folders in art/blender that are not areas. */
const NOT_AREAS = new Set(['lib', 'tools']);
const pyFiles = (dir) => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }) : [])
  // _rig.py and friends are helpers that other scripts import
  .filter((d) => d.isFile() && d.name.endsWith('.py') && !d.name.startsWith('_'))
  .map((d) => d.name.slice(0, -3)).sort();

export const listAreas = (art) => fs.readdirSync(art, { withFileTypes: true })
  .filter((d) => d.isDirectory() && !NOT_AREAS.has(d.name) && !d.name.startsWith('.') && !d.name.startsWith('_')).map((d) => d.name).sort();

/** Every script in an area ('' for models, 'sprites' for its sprite scripts). */
export const listScripts = (art, area, sub = '') => pyFiles(path.join(art, area, sub))
  .map((script) => ({ area, script, file: path.join(art, area, sub, `${script}.py`) }));

/**
 * What the words on the command line ask for. A word is an area, a script, or one of the
 * things a script makes: `made(area)` says which script made each (from the last build),
 * and a script that has never been built is searched for the quoted name.
 * Returns jobs of { area, script, file, only: null | names[] }, and the words nothing matched.
 */
export function pick(art, words, { sub = '', made = () => ({}) } = {}) {
  const areas = listAreas(art);
  const wantAreas = words.filter((w) => areas.includes(w));
  const names = words.filter((w) => !areas.includes(w));
  const all = (wantAreas.length ? wantAreas : areas).flatMap((a) => listScripts(art, a, sub));
  if (!names.length) return { jobs: all.map((s) => ({ ...s, only: null })), unknown: [] };
  const jobs = new Map(), used = new Set();
  const add = (s, only) => {
    const k = `${s.area}/${s.script}`, have = jobs.get(k);
    if (!have) jobs.set(k, { ...s, only: only ? [only] : null });
    else if (!only) have.only = null;
    else if (have.only && !have.only.includes(only)) have.only.push(only);
  };
  for (const s of all) for (const n of names) {
    if (s.script === n) { add(s, null); used.add(n); } else if (made(s.area)[n] === s.script) { add(s, n); used.add(n); }
  }
  for (const n of names.filter((x) => !used.has(x))) for (const s of all) {
    if (new RegExp(`['"]${n.replace(/\W/g, '\\$&')}['"]`).test(fs.readFileSync(s.file, 'utf8'))) { add(s, n); used.add(n); }
  }
  return { jobs: [...jobs.values()], unknown: names.filter((n) => !used.has(n)) };
}

/**
 * An area's models.json after a build: the new entries go in, a model whose script has gone
 * comes out, and so does one its script no longer makes (when the whole script was built).
 */
export function updateList(list, done, scripts) {
  const out = { ...list };
  const whole = new Set(done.filter((d) => !d.only).map((d) => d.script));
  for (const [n, e] of Object.entries(out)) {
    const from = e.script ?? n;
    if (!scripts.includes(from) || whole.has(from)) delete out[n];
  }
  for (const d of done) out[d.name] = { bytes: d.bytes, tris: d.tris, script: d.script, hash: d.hash };
  return Object.fromEntries(Object.keys(out).sort().map((k) => [k, out[k]]));
}

/** Blender: BLENDER=/path, or `blender` on the PATH, or a Python with the bpy module (BPY_PYTHON). */
export function findBlender(art) {
  const pre = ['-b', '--factory-startup', '-noaudio', '--python-exit-code', '1', '-P'];
  if (process.env.BLENDER) return { cmd: process.env.BLENDER, pre };
  const which = spawnSync(os.platform() === 'win32' ? 'where' : 'which', ['blender'], { encoding: 'utf8' });
  if (which.status === 0 && which.stdout.trim()) return { cmd: which.stdout.trim().split('\n')[0], pre };
  const py = process.env.BPY_PYTHON || [path.join(art, '.bpy', 'bin', 'python')].find((p) => fs.existsSync(p));
  if (py) return { cmd: py, pre: [] };
  console.error('No Blender found. Set BLENDER=/path/to/blender, put blender on the PATH, or set BPY_PYTHON to a Python with `pip install bpy`.');
  process.exit(1);
}

/** Run one script. Resolves to { code, out, secs }. */
export function runBlender(blender, file, args, cwd) {
  return new Promise((resolve) => {
    const t0 = Date.now();
    const p = spawn(blender.cmd, [...blender.pre, file, '--', ...args], { cwd, stdio: ['ignore', 'pipe', 'pipe'] });
    let out = '';
    p.stdout.on('data', (d) => (out += d));
    p.stderr.on('data', (d) => (out += d));
    p.on('error', (e) => resolve({ code: 1, out: String(e), secs: 0 }));
    p.on('close', (code) => resolve({ code, out, secs: Math.round((Date.now() - t0) / 1000) }));
  });
}
export const errorLines = (out) => out.split('\n').filter((l) => /Error|Traceback|File "|OVER BUDGET|^\s+\w/.test(l)).slice(-25).join('\n');

/** Two at a time is plenty: Blender's shading bake uses every core. */
export async function inPairs(jobs, one) {
  const left = [...jobs];
  const worker = async () => { for (let j = left.shift(); j; j = left.shift()) await one(j); };
  await Promise.all([worker(), worker()]);
}

/** Lay pictures out on one contact sheet with their names underneath. */
export async function contactSheet(pics, out, { cols = 4, w = 400, h = 225, bg = '#EAF4FB' } = {}) {
  const row = h + 30, rows = Math.ceil(pics.length / cols);
  const parts = await Promise.all(pics.map(async ({ file, label }, i) => {
    const x = (i % cols) * w, y = Math.floor(i / cols) * row;
    const text = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="30"><text x="${w / 2}" y="20" font-family="sans-serif" font-size="16" text-anchor="middle" fill="#23324A">${label.replace(/[<&]/g, '')}</text></svg>`);
    return [{ input: await sharp(file).resize(w, h, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer(), left: x, top: y }, { input: text, left: x, top: y + h }];
  }));
  fs.mkdirSync(path.dirname(out), { recursive: true });
  await sharp({ create: { width: cols * w, height: rows * row, channels: 3, background: bg } }).composite(parts.flat()).png().toFile(out);
}
