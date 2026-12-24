/**
 * npm run test:tower [-- --url http://localhost:5173/] [-- --pictures]
 *
 * Does Tumbledown Tower work from the camp to the Great Lantern? It plays itself, at four times the speed:
 *   the big climb with the Blender toys, the same climb with none of them (all drawn in code),
 *   the big climb on Easy, and the Little Climb by taps alone.
 * Each uses the same "random" numbers every time. It fails on any error in the browser, a floor not reached,
 * a save not written, no results card, too much to draw, or graphics memory that keeps growing.
 * Pictures go in test-output/, or with --pictures in docs/screenshots/tower5-*.jpg.
 *
 * Uses the build in dist/ on a home server of its own, or a running app with --url.
 */
import { execFileSync, spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const at = process.argv.indexOf('--url');
const { chromium } = createRequire(join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'x.js'))('playwright');
const out = process.argv.includes('--pictures') ? join(root, 'docs/screenshots') : join(root, 'test-output'); mkdirSync(out, { recursive: true });

let base = at > 0 ? process.argv[at + 1] : '', stop = () => {};
if (!base) {
  const port = await new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
  const data = mkdtempSync(join(tmpdir(), 'brick-tower-'));
  const server = spawn('node', ['server/server.ts'], { cwd: root, env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATA_DIR: data, STATIC_DIR: join(root, 'dist') }, stdio: 'ignore' });
  stop = () => { server.kill(); rmSync(data, { recursive: true, force: true }); };
  base = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 50; i++) { try { if ((await fetch(base)).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 200)); }
}

const save = JSON.parse(readFileSync(join(root, 'tests/fixtures/saves/2026-12.json'), 'utf8'));
for (const p of save.players) p.helpSeen = ['tower', 'tower2'];
let failed = 0;

async function climb(name, who, { little = false, query = '' } = {}) {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const c = await browser.newContext({ viewport: { width: 480, height: 260 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await c.addInitScript((s) => {
    if (!localStorage.getItem('bricktown_v2')) localStorage.setItem('bricktown_v2', s);
    let n = 20261; Math.random = () => { n = (Math.imul(n, 1664525) + 1013904223) >>> 0; return n / 4294967296; };
  }, JSON.stringify({ ...save, activePlayerId: `fixture-${who}`, settings: { ...save.settings, muted: true, music: false } }));
  const p = await c.newPage(), bad = [], began = Date.now(); p.setDefaultTimeout(60000);
  p.on('pageerror', (e) => bad.push(`error: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) bad.push(`console: ${m.text().slice(0, 200)}`); });
  let end = 0, most = { calls: 0, triangles: 0 };
  try {
    await p.goto(`${base}bricktown/?test&hour=12${query}`);
    await p.waitForFunction(() => document.querySelector('.player-tile') && window.__runGame);
    await p.evaluate(() => { window.__runGame('tower'); });
    await p.waitForFunction(() => window.__tower);
    await p.waitForTimeout(800);
    const before = (await p.evaluate(() => window.__tower.state())).save;
    await p.evaluate((little) => { const t = window.__tower; t.start(false, little); Object.assign(t.test, { autopilot: true, god: true, taps: little, speed: 4 }); }, little);
    const floors = new Set(), first = [];
    let last = '', at = Date.now();
    for (;;) {
      await p.waitForTimeout(400);
      const { s, gpu, done } = await p.evaluate(() => ({ s: window.__tower.state(), gpu: window.__tower.gpu(), done: !!document.querySelector('[class*=result]') }));
      if (s.run) floors.add(s.run.floor);
      if (s.run && s.run.floor === 3 && s.state === 'room') first.push(gpu.geometries);
      if (gpu.triangles > most.triangles) most.triangles = gpu.triangles;
      if (gpu.calls > most.calls) most.calls = gpu.calls;
      if (done) { end = s; break; }
      const k = JSON.stringify([s.state, s.run?.floor, s.run?.room, s.boss?.hp, s.baddies, s.wave]);
      if (k !== last) { last = k; at = Date.now(); } else if (Date.now() - at > 30000) { bad.push(`stuck at ${k}`); break; }
    }
    if (end) {
      const want = little ? 3 : 4;
      if (![...Array(want).keys()].every((i) => floors.has(i))) bad.push(`floors reached: ${[...floors]}`);
      if (end.save.runs !== before.runs + 1) bad.push('the climb was not counted');
      if (little ? !(end.save.littleClimbs > (before.littleClimbs ?? 0)) : !end.save.lanternLit) bad.push('the lantern was not saved');
      // The code-made toys are only a stand-in for a missing file, and are heavier
      if (!query && most.triangles > 80000) bad.push(`${most.triangles} triangles in one picture`);
      if (first.length && Math.max(...first) > (query ? 320 : 260)) bad.push(`graphics memory: ${Math.max(...first)} shapes`);
    }
    await p.waitForTimeout(1200);
  } catch (e) { bad.push(String(e.message ?? e).split('\n')[0]); }
  if (bad.length) await p.screenshot({ path: join(root, 'test-output', `tower-autoplay-${name.replace(/\W+/g, '-')}.png`) }).catch(() => {});
  await browser.close();
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${name}: ${Math.round((Date.now() - began) / 1000)} s, at most ${most.calls} draws and ${most.triangles} triangles`);
  for (const x of new Set(bad)) { failed++; console.log(`       ${x}`); }
}
/** One picture of each floor, and the camp. */
async function pictures() {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const c = await browser.newContext({ viewport: { width: 1280, height: 720 }, hasTouch: true, serviceWorkers: 'block' });
  await c.addInitScript((s) => { if (!localStorage.getItem('bricktown_v2')) localStorage.setItem('bricktown_v2', s); }, JSON.stringify({ ...save, activePlayerId: 'fixture-sam', settings: { ...save.settings, muted: true, music: false } }));
  const p = await c.newPage(); p.setDefaultTimeout(60000);
  await p.goto(`${base}bricktown/?test&hour=12`);
  await p.waitForFunction(() => document.querySelector('.player-tile') && window.__runGame);
  await p.evaluate(() => { window.__runGame('tower'); });
  await p.waitForFunction(() => window.__tower);
  const shot = async (n) => { await p.waitForTimeout(6500); await p.screenshot({ path: join(out, `tower5-${n}.jpg`), type: 'jpeg', quality: 80 }); };
  await shot('camp');
  await p.evaluate(() => { window.__tower.start(); window.__tower.test.god = true; }); await p.waitForTimeout(2500);
  for (const [i, n] of ['cellar', 'library', 'greenhouse', 'loft'].entries()) { await p.evaluate((i) => { window.__tower.floor(i); window.__tower.room('fight'); }, i); await shot(n); }
  for (const [i, n] of [[1, 'mop'], [3, 'ticktock']]) { await p.evaluate((i) => { window.__tower.floor(i); window.__tower.room('boss'); }, i); await shot(n); }
  await browser.close();
}
try {
  if (process.argv.includes('--pictures')) await pictures();
  else await Promise.all([climb('big climb', 'sam'), climb('big climb, drawn in code', 'sam', { query: '&nomodels' }), climb('big climb on Easy', 'robin'), climb('little climb by taps', 'robin', { little: true })]);
} finally { stop(); }
process.exit(failed ? 1 : 0);
