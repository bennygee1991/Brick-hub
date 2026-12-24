/**
 * npm run french-autoplay [-- --url http://localhost:5173/] [-- --pictures]
 *
 * Does French Town work from end to end? As a made-up child in Reception (844 x 390, by touch) and one in
 * Year 3 (1280 x 800): walk to the first errand, do all three, then open every place, every activity,
 * the passport and the sticker album. Any error in the browser fails it, and so does any button smaller
 * than 56 px (72 px in Reception). Pictures go in test-output/, or with --pictures in docs/screenshots/ft2-*.jpg.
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
  const data = mkdtempSync(join(tmpdir(), 'brick-french-'));
  const server = spawn('node', ['server/server.ts'], { cwd: root, env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATA_DIR: data, STATIC_DIR: join(root, 'dist') }, stdio: 'ignore' });
  stop = () => { server.kill(); rmSync(data, { recursive: true, force: true }); };
  base = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 50; i++) { try { if ((await fetch(base)).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 200)); }
}

const save = JSON.parse(readFileSync(join(root, 'tests/fixtures/saves/2026-12.json'), 'utf8'));
for (const p of save.players) p.helpSeen = ['french'];
const family = { children: [
  { key: 'ezra', displayName: 'Robin', yearGroup: 'R', animal: 'frog', colour: '#7BC74D', pid: 'child-smoke1', track: 'rocket' },
  { key: 'ebony', displayName: 'Sam', yearGroup: '3', animal: 'penguin', colour: '#3BA7E8', pid: 'child-smoke2', track: 'quest' }], settings: {}, pin: null, updatedAt: '2026-12-20T10:00:00.000Z' };
const PLACES = ['ecole', 'boulangerie', 'marche', 'parc', 'gare', 'maison'];
let failed = 0;

async function play(who, tag, width, height, min) {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const c = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await c.addInitScript(([s, f]) => { if (localStorage.getItem('bricktown_v2')) return; localStorage.setItem('bricktown_v2', s); localStorage.setItem('learnplay_family_v1', f); },
    [JSON.stringify({ ...save, activePlayerId: who === 'ezra' ? 'fixture-robin' : 'fixture-sam', settings: { ...save.settings, muted: true, music: false } }), JSON.stringify({ family })]);
  const p = await c.newPage(), bad = [], began = Date.now(); p.setDefaultTimeout(30000);
  p.on('pageerror', (e) => bad.push(`error: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) bad.push(`console: ${m.text().slice(0, 200)}`); });
  const wait = (ms) => p.waitForTimeout(ms);
  const shot = (name) => p.screenshot({ path: join(out, `ft2-${tag}-${name}.jpg`), type: 'jpeg', quality: 80 });
  /** Buttons that can be pressed and are too small. */
  const small = async (where) => { for (const x of await p.evaluate((min) => [...document.querySelectorAll('.ft button')].flatMap((e) => {
    const r = e.getBoundingClientRect(), top = r.width && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return top && (e === top || e.contains(top)) && (r.width < min - 0.5 || r.height < min - 0.5) ? [`${e.getAttribute('aria-label') || e.textContent} ${Math.round(r.width)}x${Math.round(r.height)}`] : [];
  }), min)) bad.push(`small button in ${where}: ${x}`); };
  try {
    await p.goto(`${base}homework/?test&child=${who}`);
    await p.waitForFunction(() => window.__classroom);
    await p.evaluate(() => window.__classroom.open('french'));
    await p.waitForFunction(() => window.__town && !document.querySelector('.ft-cover'));
    await wait(1200); await shot('town'); await small('the square');
    // The first errand on foot, by tapping; the others straight through their doors
    await p.tap('.ft-errand'); await wait(500); await p.tap('.ft-liste-go');
    for (let k = 0; k < 3; k++) {
      if (k) { const id = await p.evaluate((n) => window.__town.errands().list[n].place, k); await p.evaluate((i) => window.__town.goIn(i), id); }
      await p.waitForSelector('.ft-job', { timeout: 60000 }); await wait(500);
      if (!k) { await shot('errand'); await small('an errand'); }
      const n = await p.evaluate(() => Number(document.querySelector('.ft-basket')?.dataset.n ?? 0));
      for (let i = 0; i < Math.max(1, n); i++) { await p.evaluate(() => document.querySelector('.ft-job [data-right="true"]').click()); await wait(120); }
      if (n) await p.evaluate(() => document.querySelector('.ft-job .btn.green').click());
      await p.waitForSelector('.ft-ticked'); await wait(400);
      await p.evaluate(() => document.querySelector('.hw-end .btn.blue').click()); await wait(500);
    }
    await p.waitForSelector('.ft-post'); await shot('postcard'); await small('the postcard');
    await p.evaluate(() => document.querySelector('.ft-post .btn.green').click()); await wait(300);
    // Every place, and everything there is to do in it
    for (const id of PLACES) {
      await p.evaluate((i) => window.__town.goIn(i), id); await wait(700); await shot(id); await small(id);
      for (const act of who === 'ezra' ? ['learn', 'listen', 'job'] : ['learn', 'listen', 'read', 'build', 'job', 'hard']) {
        await p.evaluate((a) => window.__place[a](), act); await wait(450); await small(`${id}, ${act}`);
        if (act === 'job') await shot(`${id}-job`);
      }
      await p.evaluate(() => window.__place.close()); await wait(150);
    }
    await p.tap('.ft-pass-btn'); await p.waitForSelector('.ft-passport'); await wait(400); await shot('passport'); await small('the passport');
    await p.keyboard.press('Escape'); await wait(300);
    await p.tap('.ft-book-btn'); await p.waitForSelector('.ft-carnet'); await wait(400); await shot('carnet'); await small('the sticker album');
  } catch (e) { bad.push(String(e.message ?? e).split('\n')[0]); await p.screenshot({ path: join(root, 'test-output', `french-autoplay-${tag}.png`) }).catch(() => {}); }
  await browser.close();
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${who === 'ezra' ? 'Reception' : 'Year 3'} ${Math.round((Date.now() - began) / 1000)} s`);
  for (const x of new Set(bad)) { failed++; console.log(`       ${x}`); }
}
try { await Promise.all([play('ezra', 'ezra', 844, 390, 72), play('ebony', 'ebony', 1280, 800, 56)]); } finally { stop(); }
process.exit(failed ? 1 : 0);
