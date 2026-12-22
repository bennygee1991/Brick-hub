/**
 * node scripts/turbo-little.mjs [phone|tablet] [--url http://localhost:5173/]
 *
 * Can a child who can't read play Turbo Town? As the made-up Little Driver (Robin), tablet and
 * phone size, by touch: hear the cars and choose one, look through the guide, drive onto a gate,
 * race, finish and get back to town. Every card must have a speaker button that says something,
 * and every card must speak by itself. Pictures go into test-output/.
 *
 * Uses the build in dist/ on a home server of its own, or a running app with --url. The car is
 * put close to the gate and near the end of its last lap, because a machine without a graphics
 * chip is too slow to drive it all.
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
  const data = mkdtempSync(join(tmpdir(), 'brick-little-'));
  const server = spawn('node', ['server/server.ts'], { cwd: root, env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATA_DIR: data, STATIC_DIR: join(root, 'dist') }, stdio: 'ignore' });
  stop = () => { server.kill(); rmSync(data, { recursive: true, force: true }); };
  base = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 50; i++) { try { if ((await fetch(base)).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 200)); }
}

let failed = 0;
async function play(name, width, height) {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const c = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  const save = JSON.parse(readFileSync(join(root, 'tests/fixtures/saves/2026-12.json'), 'utf8'));
  const robin = save.players[0]; robin.id += `-little-${name}-${Date.now()}`; robin.helpSeen = ['turbo'];
  save.activePlayerId = robin.id; save.settings = { ...save.settings, muted: false };
  await c.addInitScript((s) => {
    if (!localStorage.getItem('bricktown_v2')) localStorage.setItem('bricktown_v2', s);
    // There is no voice here, so write down what would be said
    window.__said = [];
    const fake = { getVoices: () => [], cancel() {}, pause() {}, resume() {}, addEventListener() {}, removeEventListener() {}, speaking: false, pending: false, paused: false,
      speak(u) { window.__said.push(u.text); setTimeout(() => u.onstart?.({}), 0); setTimeout(() => u.onend?.({}), 300); } };
    Object.defineProperty(window, 'speechSynthesis', { value: fake, configurable: true });
  }, JSON.stringify(save));
  const p = await c.newPage(); p.setDefaultTimeout(20000);
  const bad = [], began = Date.now();
  p.on('pageerror', (e) => bad.push(`error: ${e.message}`));
  const said = () => p.evaluate(() => window.__said.splice(0));
  const pic = (n) => p.screenshot({ path: join(out, `little-${n}-${name}.png`) });
  const must = (ok, what) => { if (!ok) bad.push(what); };
  /** A card must have spoken by itself, and its speaker must say something too. */
  const speaks = async (what) => {
    await p.waitForTimeout(400);
    const alone = await said(); must(alone.length, `${what}: did not speak by itself`);
    const b = p.locator('.panel .tt-say').last(); must(await b.count(), `${what}: no speaker button`);
    if (await b.count()) { const r = await b.boundingBox(); must(r.width >= 56 && r.y >= 0 && r.x + r.width <= width, `${what}: speaker button too small or off the screen`); await b.tap(); await p.waitForTimeout(400); }
    const asked = await said(); must(asked.length, `${what}: speaker button said nothing`);
    console.log(`  ${name} ${what}: "${asked[0]}"`);
  };
  /** Story cards, if any come: each must speak by itself and have a speaker, then OK goes on. */
  let stories = 0;
  const hear = async (wait) => {
    for (;;) {
      const card = await p.waitForSelector('.tt-story', { timeout: wait }).catch(() => null);
      if (!card) return;
      await p.waitForTimeout(300); await speaks('story'); await pic('story'); stories++; wait = 1500;
      await p.locator('.tt-story').getByRole('button', { name: 'OK' }).tap(); await p.waitForTimeout(150);
    }
  };
  try {
    await p.goto(`${base}bricktown/?test&hour=12`);
    await p.waitForFunction(() => document.querySelector('.player-tile') && window.__runGame);
    await p.evaluate(() => window.__runGame('turbo'));
    await p.waitForSelector('.tt-place .tt-car', { timeout: 40000 });
    await speaks('first car'); await pic('starter');
    await p.locator('.tt-place .tt-car[data-car="pebble"]').tap(); await p.waitForTimeout(300);
    must((await said()).some((x) => x.startsWith('Pebble')), 'tapping a car did not say its name');
    await p.getByRole('button', { name: 'Choose Pebble' }).tap();
    await hear(20000); must(stories > 0, 'nobody said welcome to Cup Week');
    await p.waitForSelector('.tt-guide'); await speaks('guide'); await pic('guide');
    must(await p.locator('.tt-dots i').count() === 4, 'the guide should have 4 pages');
    for (let i = 0; i < 4; i++) { await p.locator('.tt-place .btn.orange').tap(); await p.waitForTimeout(350); if (i < 3) must((await said()).length, `guide page ${i + 2} did not speak`); }
    must(!await p.locator('.tt-place').count(), 'the guide did not close');
    await hear(2500);

    for (const place of ['showroom', 'garage', 'paint', 'cups', 'practice']) {
      await said(); await p.evaluate((id) => { window.__town.bank.wallet.coins = 400; window.__town.openPlace(id); }, place); // (enough for a cheap car, to see both kinds of price)
      await speaks(place); await pic(place);
      await p.getByRole('button', { name: 'Back to driving' }).tap(); await p.waitForTimeout(200);
    }

    // Drive onto Sunny Speedway's gate
    await said();
    await p.evaluate(() => {
      const t = window.__town, pad = t.world.pads.find((x) => x.track === 'sunny' || x.id === 'sunny');
      const h = Math.atan2(pad.x, pad.z); t.kart.place(pad.x - Math.sin(h) * 14, pad.z - Math.cos(h) * 14, h, t.sense);
    });
    const go = p.locator('.tt-drive button[aria-label="Go"]').first(), r = await go.boundingBox();
    const cdp = await c.newCDPSession(p), touch = { x: r.x + r.width / 2, y: r.y + r.height / 2 };
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [touch] });
    await p.waitForSelector('.tt-littlegate', { timeout: 40000 });
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await speaks('gate'); await pic('gate');
    const words = await p.locator('.tt-place').innerText(); must(!/\d/.test(words), `the gate shows numbers: ${words.replace(/\s+/g, ' ')}`);
    const box = await p.locator('.tt-racebig').boundingBox(); must(box.height >= 96 && box.y + box.height <= height, 'Race! must be 96 px tall and on the screen');
    await p.getByRole('button', { name: 'A short road' }).tap(); await p.waitForTimeout(300); must((await said()).length, 'the road pictures say nothing');
    await p.locator('.tt-racebig').tap();

    await p.waitForFunction(() => window.__drive?.phase === 'racing', null, { timeout: 60000 });
    await p.waitForTimeout(500);
    for (const b of await p.locator('.tt-drive button:visible').all()) { const r = await b.boundingBox(); must(r.width >= 95 && r.height >= 95, `${await b.getAttribute('aria-label')} is only ${Math.round(r.width)} x ${Math.round(r.height)} px`); }
    const start = await said(); must(['Three!', 'Two!', 'One!', 'Go!'].every((x) => start.includes(x)), `start calls were: ${start.join(' ')}`);
    await pic('race');
    await p.evaluate(() => { const L = window.__drive.laps; L.laps = 1; L.progress = L.best = window.__drive.sense.total - 3; });
    await p.waitForSelector('.tt-resultcard', { timeout: 40000 });
    await speaks('finish'); await pic('finish');
    must(!/\d:\d\d/.test(await p.locator('.tt-resultcard').innerText()), 'the finish card shows times');
    await p.getByRole('button', { name: 'Back to town' }).tap();
    await p.waitForFunction(() => window.__town && !document.querySelector('.tt-resultcard'), null, { timeout: 40000 });
    await hear(5000);
  } catch (e) { bad.push(String(e.message ?? e).split('\n')[0]); await pic('problem').catch(() => {}); }
  await browser.close();
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${name} ${Math.round((Date.now() - began) / 1000)} s`);
  for (const x of bad) { failed++; console.log(`       ${x}`); }
}
const only = process.argv.find((a) => a === 'tablet' || a === 'phone');
await Promise.all([['tablet', 1180, 820], ['phone', 844, 390]].filter(([n]) => !only || n === only).map((x) => play(...x)));
stop();
process.exit(failed ? 1 : 0);
