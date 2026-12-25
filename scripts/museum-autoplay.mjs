/**
 * npm run museum-autoplay [-- --url http://localhost:5173/] [-- --pictures] [-- --only ezra-3d-rooms1]
 *
 * Does the Discovery Museum work from end to end? As a made-up child in Reception (844 x 390, by touch) and
 * one in Year 3 (1280 x 800, with the keyboard), each in the 3D museum and on the flat map: into every
 * gallery, one exhibit through all six stages, a Mystery Crate, a mini game, the passport and My Museum.
 * Any error in the browser fails it, and so does any button smaller than 56 px (72 px in Reception), and
 * any 3D room that draws more than 120,000 triangles or takes more than 100 drawings.
 * Pictures go in test-output/; with --pictures the ones in docs/discovery-museum.md are taken again too.
 *
 * The 3D museum is played in three parts, the rooms (twice) and a visit, because it is slow to draw without a
 * graphics card.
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
const arg = (n) => { const k = process.argv.indexOf(n); return k > 0 ? process.argv[k + 1] : ''; };
const { chromium } = createRequire(join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'x.js'))('playwright');
const pictures = process.argv.includes('--pictures');
/** The pictures kept in docs/discovery-museum.md; the rest are only for looking at. */
const KEPT = ['hall-tablet-3d', 'animals-tablet-3d', 'earth-tablet-3d', 'plants-phone-3d', 'hall-phone-map', 'investigate-phone-map', 'experiment-tablet-map', 'crate-phone-map', 'planet-hop-tablet-map', 'passport-tablet-map', 'my-museum-tablet-map', 'sticker-phone-map'];
const MOST_TRIANGLES = 120_000, MOST_CALLS = 100;

let base = arg('--url'), stop = () => {};
if (!base) {
  const port = await new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
  const data = mkdtempSync(join(tmpdir(), 'brick-museum-'));
  const server = spawn('node', ['server/server.ts'], { cwd: root, env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATA_DIR: data, STATIC_DIR: join(root, 'dist') }, stdio: 'ignore' });
  stop = () => { server.kill(); rmSync(data, { recursive: true, force: true }); };
  base = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 50; i++) { try { if ((await fetch(base)).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 200)); }
}

const save = JSON.parse(readFileSync(join(root, 'tests/fixtures/saves/2026-12.json'), 'utf8'));
for (const p of save.players) p.helpSeen = ['discover'];
const family = { children: [
  { key: 'ezra', displayName: 'Robin', yearGroup: 'R', animal: 'frog', colour: '#7BC74D', pid: 'child-smoke1', track: 'rocket' },
  { key: 'ebony', displayName: 'Sam', yearGroup: '3', animal: 'penguin', colour: '#3BA7E8', pid: 'child-smoke2', track: 'quest' }], settings: {}, pin: null, updatedAt: '2026-12-20T10:00:00.000Z' };
const GALLERIES = ['plants', 'animals', 'body', 'space', 'science', 'earth', 'past'];
/** The tigers, finished long ago, so that a crate is waiting. */
const FINISHED = { skills: {}, days: {}, bests: {}, words: {}, tricky: [], updatedAt: '2026-01-05T10:00:00.000Z',
  discovery: { tigers: { best: 4, passed: '2026-01-05', nextReview: '2026-01-08', reviewStep: 0 } } };
let failed = 0;

async function play(who, flat, part = '') {
  const touch = who === 'ezra', [width, height, min] = touch ? [844, 390, 72] : [1280, 800, 56];
  const tag = `${who}-${flat ? 'map' : '3d'}${part && `-${part}`}`, pic = `${touch ? 'phone' : 'tablet'}-${flat ? 'map' : '3d'}`;
  if (arg('--only') && arg('--only') !== tag) return;
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const c = await browser.newContext({ viewport: { width, height }, hasTouch: touch, isMobile: touch, serviceWorkers: 'block' });
  await c.addInitScript(([s, f]) => { if (localStorage.getItem('bricktown_v2')) return; localStorage.setItem('bricktown_v2', s); localStorage.setItem('learnplay_family_v1', f); },
    [JSON.stringify({ ...save, activePlayerId: touch ? 'fixture-robin' : 'fixture-sam', settings: { ...save.settings, muted: true, music: false } }), JSON.stringify({ family, progress: { [who]: FINISHED } })]);
  const p = await c.newPage(), bad = [], rooms = [], began = Date.now(); p.setDefaultTimeout(30000);
  let where = 'the start';
  p.on('pageerror', (e) => bad.push(`error: ${e.message}`));
  p.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) bad.push(`console: ${m.text().slice(0, 200)}`); });
  const wait = (ms) => p.waitForTimeout(ms);
  const see = (sel, ms = 30000) => p.waitForSelector(sel, { timeout: ms });
  const has = (sel) => p.evaluate((q) => !!document.querySelector(q), sel);
  const shot = (name) => p.screenshot({ path: join(root, pictures && KEPT.includes(`${name}-${pic}`) ? 'docs/screenshots' : 'test-output', `mu2-${name}-${pic}.jpg`), type: 'jpeg', quality: 78 });
  /** One press, as this child does it: a finger, or the Enter key. */
  const press = async (sel) => {
    const b = p.locator(sel).first();
    await b.waitFor({ state: 'visible' });
    if (touch) { await b.scrollIntoViewIfNeeded(); await b.dispatchEvent('pointerdown'); await b.click({ force: true }); } else { await b.focus(); await p.keyboard.press('Enter'); }
    await wait(120);
  };
  /** Buttons that can be pressed and are too small. */
  const small = async (at) => { for (const x of await p.evaluate((min) => [...document.querySelectorAll('.discovery button, .mu3 button')].flatMap((e) => {
    const r = e.getBoundingClientRect(), top = r.width && document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return top && (e === top || e.contains(top)) && (r.width < min - 0.5 || r.height < min - 0.5) ? [`${e.getAttribute('aria-label') || e.textContent} ${Math.round(r.width)}x${Math.round(r.height)}`] : [];
  }), min)) bad.push(`small button in ${at}: ${x}`); };
  const room = (id) => p.waitForFunction((r) => window.__mu3.state().room === r && !window.__mu3.state().path, id, { timeout: 60000 });
  const measure = async (id) => {
    const s = await p.evaluate(() => window.__mu3.stats());
    rooms.push(`${id} ${Math.round(s.triangles / 1000)}k/${s.calls}`);
    if (s.triangles > MOST_TRIANGLES || s.calls > MOST_CALLS) bad.push(`${id} is too much to draw: ${s.triangles} triangles, ${s.calls} drawings`);
  };
  const open = async () => {
    await p.goto(`${base}homework/?test&child=${who}${flat ? '&flatmuseum' : ''}`);
    await p.waitForFunction(() => window.__classroom);
    await p.evaluate(() => window.__classroom.open('discover'));
    await p.waitForFunction((f) => window.__disc && (f ? document.querySelector('.mu-map') : window.__mu3), flat);
    await wait(900);
  };
  try {
    await open();
    where = 'the hall';
    await shot('hall'); await small('the hall');
    // Into every gallery, on foot
    if (!flat) await measure('atrium');
    for (const id of GALLERIES.filter((_, k) => !part || part === `rooms${k < 4 ? 1 : 2}`)) {
      where = `the ${id} gallery`;
      if (flat) { await press(`.mu-room-btn[data-room="${id}"]`); await see('.mu-room .mu-case'); await wait(450); }
      else { await press(`.mu3-dock-btn[data-to="${id}"]`); await room(id); await wait(1500); await measure(id); }
      if (['plants', 'animals', 'earth'].includes(id)) await shot(id);
      await small(where);
      if (flat) { await press('.mu-map-foot .btn'); await see('.mu-room-btn'); }
      else if (id === 'past') { await press('.mu3-dock-btn[data-to="atrium"]'); await room('atrium'); } else await p.evaluate(() => window.__mu3.room('atrium'));
    }

    if (!part.startsWith('rooms')) {
    // One exhibit from its case to My Museum, all six stages
    where = 'the way to the sunflowers';
    if (flat) { await press('.mu-room-btn[data-room="plants"]'); await press('.mu-case[data-pack="sunflowers"]'); }
    else { await press('.mu3-dock-btn[data-to="plants"]'); await room('plants'); await press('.mu3-dock-btn[data-to="sunflowers"]'); }
    await see('.mu-exhibit', 60000); await wait(400); await shot('exhibit'); await small('an exhibit');
    where = 'Meet'; await press('[data-stage="meet"]'); await small(where); await press('.mu-meet .btn.green');
    where = 'Explore'; await press('[data-stage="explore"]'); await small(where);
    for (let k = 0; k < 12 && !(await has('.mu-exhibit')); k++) await press('.disc-words .btn.green');
    where = 'Investigate'; await press('[data-stage="investigate"]'); await wait(300); await shot('investigate'); await small(where);
    for (let k = 0; k < 9 && !(await has('.mu-predict')); k++) {
      const n = await p.evaluate(() => { const t = document.querySelector('.mu-ask').textContent; return [...document.querySelectorAll('.mu-spot')].findIndex((b) => t.includes(b.getAttribute('aria-label'))); });
      const was = await p.evaluate(() => document.querySelector('.mu-ask').textContent);
      await press(`.mu-spot >> nth=${n}`);
      await p.waitForFunction((t) => document.querySelector('.mu-predict') || document.querySelector('.mu-ask')?.textContent !== t, was);
    }
    await small('a prediction'); await press('.mu-predict-opt[data-right="true"]'); await press('.mu-result .btn');
    where = 'Experiment'; await press('[data-stage="experiment"]'); await wait(200); await small(where);
    const ready = () => p.evaluate(() => { const b = document.querySelector('.mu-exp-foot .btn'); return !!b && !b.hidden; });
    for (let k = 0; k < 12 && !(await ready()); k++) {
      await press(`.mu-lab .mu-opt >> nth=${k % (await p.locator('.mu-lab .mu-opt').count())}`);
      for (let n = 0; n < 3 && (await has('.mu-lab .btn.green:not([disabled])')); n++) await press('.mu-lab .btn.green');
    }
    await wait(500); await shot('experiment'); await press('.mu-exp-foot .btn'); await press('.mu-found .btn');
    where = 'Create'; await press('[data-stage="create"]'); await small(where);
    for (let k = 0; await has(`.mu-tile[data-step="${k}"]`); k++) await press(`.mu-tile[data-step="${k}"]`);
    await press('.mu-made .btn');
    where = 'Discover'; await press('[data-stage="discover"]'); await small(where);
    for (let k = 0; k < 40 && !(await has('.hw-end')); k++) {
      if (await has('.fr-choice[data-right="true"]:not(.good):not([disabled])')) await press('.fr-choice[data-right="true"]:not(.good):not([disabled])').catch(() => {});
      await wait(300);
    }
    await see('.disc-sticker'); await wait(300); await shot('sticker'); await small('the end card');

    where = 'the Mystery Crate';
    await p.evaluate(() => window.__disc.hall());
    if (flat) await press('.mu-crate-btn');
    else {
      await p.evaluate(() => { if (window.__mu3.state().room !== 'atrium') window.__mu3.room('atrium'); });
      await wait(500);
      if (!(await p.evaluate(() => window.__mu3.state().crates))) bad.push('no crate on the dock');
      await p.evaluate(() => window.__mu3.to('crate'));
    }
    await see('.mu-crate-play', 60000); await wait(300); await shot('crate'); await small(where);
    for (let k = 0; k < 40 && !(await has('.mu-crate-end')); k++) {
      if (await has('.mu-crate-area [data-right="true"]:not(.good):not(.found)')) await press('.mu-crate-area [data-right="true"]:not(.good):not(.found)').catch(() => {});
      await wait(300);
    }
    await see('.mu-crate-end'); await small('the open crate');

    where = 'Planet Hop';
    await p.evaluate(() => window.__disc.game('planets', 'planet-hop')); await see('.ph-planet'); await wait(300); await shot('planet-hop'); await small(where);
    // (A tap can land on the train ticket message first, and put that away)
    for (let k = 0; k < 14 && (await has('.ph-planet[data-right="true"]:not([disabled])')); k++) await press('.ph-planet[data-right="true"]:not([disabled])');
    await see('.hw-end');

    where = 'the passport';
    await p.evaluate(() => window.__disc.passport('sunflowers')); await see('.mu-stamp.on'); await wait(900); await shot('passport'); await small(where);
    where = 'My Museum';
    await p.evaluate(() => window.__disc.mine()); await see('.mu-frame'); await wait(300); await shot('my-museum'); await small(where);
    const kept = await p.evaluate((k) => JSON.parse(localStorage.getItem('learnplay_family_v1')).progress[k].discovery.sunflowers, who);
    if (Object.keys(kept?.stages ?? {}).length !== 6 || !kept.passed) bad.push('the finished exhibit was not saved');
    }
  } catch (e) { bad.push(`in ${where}: ${String(e.message ?? e).split('\n')[0]}`); await p.screenshot({ path: join(root, 'test-output', `museum-autoplay-${tag}.png`) }).catch(() => {}); }
  await browser.close();
  console.log(`${bad.length ? 'FAIL' : 'ok  '} ${tag} ${Math.round((Date.now() - began) / 1000)} s${rooms.length ? ` (triangles/drawings: ${rooms.join(', ')})` : ''}`);
  for (const x of new Set(bad)) { failed++; console.log(`       ${x}`); }
}
mkdirSync(join(root, 'test-output'), { recursive: true });
// Three at a time: more than that, and each is so slow that nothing it says about waiting is true
const jobs = ['ezra', 'ebony'].flatMap((who) => [[who, false, 'visit'], [who, false, 'rooms1'], [who, false, 'rooms2'], [who, true]]);
const worker = async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await play(...j); };
try { await Promise.all([worker(), worker(), worker()]); } finally { stop(); }
process.exit(failed ? 1 : 0);
