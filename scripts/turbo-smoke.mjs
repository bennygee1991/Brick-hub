/**
 * npm run turbo-smoke [-- shops|gates|race] [--url http://localhost:5173/]
 *
 * Does Turbo Town work from end to end? As the made-up Sam (Year 3), by keyboard: drive onto every
 * drive-in pad in town and see its card open; and start a short race, finish it and get back to town.
 * Any error in the browser fails it. `--nomodels` plays it with the code-made art.
 *
 * Uses the build in dist/ on a home server of its own, or a running app with --url. The car is put
 * close to each pad, and near the end of its last lap, because a machine without a graphics chip is
 * too slow to drive it all.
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
const out = join(root, 'test-output'); mkdirSync(out, { recursive: true });

let base = at > 0 ? process.argv[at + 1] : '', stop = () => {};
if (!base) {
  const port = await new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
  const data = mkdtempSync(join(tmpdir(), 'brick-turbo-'));
  const server = spawn('node', ['server/server.ts'], { cwd: root, env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATA_DIR: data, STATIC_DIR: join(root, 'dist') }, stdio: 'ignore' });
  stop = () => { server.kill(); rmSync(data, { recursive: true, force: true }); };
  base = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 50; i++) { try { if ((await fetch(base)).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 200)); }
}

let failed = 0;
const sam = JSON.parse(readFileSync(join(root, 'tests/fixtures/saves/2026-12.json'), 'utf8'));
async function run(name, go) {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const c = await browser.newContext({ viewport: { width: 760, height: 430 }, deviceScaleFactor: 0.5, serviceWorkers: 'block' });
  const save = structuredClone(sam), me = save.players[1]; me.id += `-smoke-${name}-${Date.now()}`; me.helpSeen = ['turbo'];
  save.activePlayerId = me.id; save.settings = { ...save.settings, muted: true };
  await c.addInitScript(([s, id]) => { if (!localStorage.getItem('bricktown_v2')) { localStorage.setItem('bricktown_v2', s); localStorage.setItem(`turbo_guide_${id}`, '1'); } }, [JSON.stringify(save), me.id]);
  const p = await c.newPage(), bad = [], began = Date.now(); p.setDefaultTimeout(20000);
  p.on('pageerror', (e) => bad.push(`error: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) bad.push(`console: ${m.text().slice(0, 200)}`); });
  try {
    await p.goto(`${base}bricktown/?test&hour=12${process.argv.includes('--nomodels') ? '&nomodels' : ''}`);
    await p.waitForFunction(() => document.querySelector('.player-tile') && window.__runGame);
    await p.evaluate(() => window.__runGame('turbo'));
    await p.waitForSelector('.tt-place .tt-car', { timeout: 40000 });
    await p.locator('.tt-place .tt-car[data-car="pebble"]').click();
    await p.getByRole('button', { name: 'Choose Pebble' }).click();
    // The story cards come first
    for (let wait = 15000; await p.waitForSelector('.tt-story', { timeout: wait }).catch(() => null); wait = 1200) { await p.locator('.tt-story').getByRole('button', { name: 'OK' }).click(); await p.waitForTimeout(150); }
    await go(p, bad);
  } catch (e) { bad.push(String(e.message ?? e).split('\n')[0]); await p.screenshot({ path: join(out, `turbo-smoke-${name}.png`) }).catch(() => {}); }
  await browser.close();
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${name} ${Math.round((Date.now() - began) / 1000)} s`);
  for (const x of bad) { failed++; console.log(`       ${x}`); }
}
/** Put the car just short of a pad and hold the up arrow until its card opens. */
async function driveOnto(p, id) {
  await p.evaluate((id) => {
    const t = window.__town, pad = t.world.pads.find((x) => x.id === id), back = Math.max(pad.w, pad.d) / 2 + 5;
    t.kart.place(pad.x - Math.sin(pad.h) * back, pad.z - Math.cos(pad.h) * back, pad.h, t.sense);
  }, id);
  await p.keyboard.down('ArrowUp');
  try { await p.waitForSelector('.tt-place, .tt-story', { timeout: 15000 }); } catch { throw new Error(`${id}: driving onto its pad opened nothing`); } finally { await p.keyboard.up('ArrowUp'); }
}
async function pads(p, kind) {
    const ids = await p.evaluate((k) => window.__town.world.pads.filter((x) => x.kind === k).map((x) => x.id), kind);
    for (const id of ids) {
      await driveOnto(p, id);
      for (let i = 0; i < 6 && await p.locator('.tt-place, .tt-story').count(); i++) { const back = p.getByRole('button', { name: /Back to driving|Close|Not now/ }); if (await back.count()) await back.first().click(); await p.waitForTimeout(250); if (await p.locator('.tt-story').count()) await p.locator('.tt-story').getByRole('button', { name: 'OK' }).click(); }
      if (await p.locator('.tt-place').count()) throw new Error(`${id}: its card did not close`);
    }
    console.log(`     ${ids.length} pads: ${ids.join(' ')}`);
}
const PARTS = {
  shops: (p) => pads(p, 'place'),
  gates: (p) => pads(p, 'gate'),
  race: async (p) => {
    await driveOnto(p, 'sunny');
    await p.getByRole('button', { name: /Short|short road/ }).first().click();
    await p.getByRole('button', { name: 'Race five computer drivers' }).click();
    await p.waitForFunction(() => window.__drive?.phase === 'racing', null, { timeout: 60000 });
    await p.evaluate(() => { const L = window.__drive.laps; L.laps = 1; L.progress = L.best = window.__drive.sense.total - 3; });
    await p.keyboard.down('ArrowUp');
    await p.waitForSelector('.tt-resultcard', { timeout: 40000 }); await p.keyboard.up('ArrowUp');
    await p.getByRole('button', { name: 'Back to town' }).click();
    await p.waitForFunction(() => window.__town && !document.querySelector('.tt-resultcard'), null, { timeout: 40000 });
  },
};
const only = Object.keys(PARTS).find((k) => process.argv.includes(k));
await Promise.all(Object.keys(PARTS).filter((k) => !only || k === only).map((k) => run(k, PARTS[k])));
stop();
process.exit(failed ? 1 : 0);
