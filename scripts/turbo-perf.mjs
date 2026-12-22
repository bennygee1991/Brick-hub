/**
 * npm run turbo-perf [-- sunny dunes town] [--url http://localhost:5173/]
 *
 * Is Turbo Town light enough for a phone? Opens the town and every circuit (a race against five
 * computer drivers in that circuit's heaviest weather) at phone size with Battery saver on, waits
 * for things to settle, and counts what is drawn each frame. Fails if anywhere is over its budget.
 * It counts work, not speed: this is not a real phone.
 *
 * Starts the development app for itself (the two pages it opens are test pages, not in the build), or
 * uses one that is running, with --url. --why lists the heaviest things in each place.
 */
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { createServer } from 'node:net';
import { join, resolve } from 'node:path';

const BUDGET = { town: { calls: 330, triangles: 550_000 }, race: { calls: 260, triangles: 400_000 }, textureMB: 48 };
/** Each circuit's heaviest weather to draw. */
const PLACES = { town: null, sunny: 'cloudy', harbour: 'rain', pinewood: 'rain', dunes: 'wind', frosty: 'snow', volcano: 'fog', brickcity: 'rain', jungle: 'heavyrain', meadows: 'wind', starlight: 'space' };

const root = resolve(import.meta.dirname, '..'), args = process.argv.slice(2), at = args.indexOf('--url');
let base = at >= 0 ? args.splice(at, 2)[1] : '', stop = () => {};
const why = args.includes('--why'), only = args.filter((a) => a in PLACES), todo = only.length ? only : Object.keys(PLACES);
const { chromium } = createRequire(join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'x.js'))('playwright');
if (!base) {
  const port = await new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
  const app = spawn(process.execPath, ['node_modules/vite/bin/vite.js', '--port', String(port), '--strictPort', '--host', '127.0.0.1'], { cwd: root, stdio: 'ignore' });
  stop = () => app.kill();
  base = `http://127.0.0.1:${port}/`;
  for (let i = 0; i < 50; i++) {
    if (app.exitCode !== null) { console.error('The development app would not start. If npm run dev is already running, add --url with its address.'); process.exit(1); }
    try { if ((await fetch(base)).ok) break; } catch { /* not up yet */ } await new Promise((r) => setTimeout(r, 200));
  }
}

/** Runs in the page: the busiest of the next frames (only some draw the shadows), and an estimate of the pictures' memory. */
const count = (why) => new Promise((ok) => {
  const r = globalThis.__renderer, scene = globalThis.__scene, best = { calls: 0, triangles: 0 }, frames = [];
  const draw = r.render; let n = 0;
  r.render = function (...a) {
    draw.apply(r, a);
    // (pictures for the cards are drawn with the same renderer; only the scene counts)
    if (a[0] !== scene) return;
    frames.push(r.info.render.calls);
    best.calls = Math.max(best.calls, r.info.render.calls); best.triangles = Math.max(best.triangles, r.info.render.triangles);
    if (++n < 14) return;
    r.render = draw;
    const seen = new Set(); let bytes = 0;
    scene.traverse((o) => { for (const m of [o.material].flat()) if (m) for (const t of Object.values(m)) if (t?.isTexture && !seen.has(t)) { seen.add(t); const i = t.image; bytes += (i?.width ?? 0) * (i?.height ?? 0) * 4 * (t.generateMipmaps ? 4 / 3 : 1); } if (o.shadow?.map) bytes += o.shadow.mapSize.x * o.shadow.mapSize.y * 4; });
    const parts = [];
    if (why) for (const o of [...scene.children]) if (o.visible) { const cam = globalThis.__camera; o.visible = false; r.shadowMap.needsUpdate = true; draw.call(r, scene, cam); const less = [r.info.render.calls, r.info.render.triangles]; o.visible = true; r.shadowMap.needsUpdate = true; draw.call(r, scene, cam); const c = r.info.render.calls - less[0]; if (c > 2) parts.push([c, r.info.render.triangles - less[1], o.type, o.name, o.children.length]); }
    ok({ ...best, textureMB: bytes / 1048576, parts, frames });
  };
});

async function measure(place) {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  try {
    const c = await browser.newContext({ viewport: { width: 667, height: 375 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    const save = JSON.parse(readFileSync(join(root, 'tests/fixtures/saves/2026-12.json'), 'utf8')), me = save.players[0];
    me.id += `-perf-${place}`; save.activePlayerId = me.id; save.settings = { ...save.settings, saver: true, muted: true };
    // A made-up driver who has a car and has heard every story, so no card holds the town still
    const wallet = { coins: 0, starter: 'zoomer', current: 'zoomer', cars: { zoomer: { tune: { engine: 0, tyres: 0, steering: 0 } } }, best: {}, today: 0, day: '', races: 1, cups: {}, wins: 0, stars: {}, finishes: {}, story: ['welcome', 'doughnuts'], chases: {} };
    await c.addInitScript(([s, id, w]) => { localStorage.setItem('bricktown_v2', s); localStorage.setItem(`turbo_wallet_${id}`, w); localStorage.setItem(`turbo_guide_${id}`, '1'); }, [JSON.stringify(save), me.id, JSON.stringify(wallet)]);
    const p = await c.newPage(), wx = PLACES[place];
    await p.goto(`${base}${place === 'town' ? 'turbo-town.html?test=1' : `turbo-drive.html?test=1&track=${place}&layout=standard&mode=race&weather=${wx}`}`);
    await p.waitForFunction(() => globalThis.__ready && globalThis.__renderer, null, { timeout: 60_000 });
    if (place === 'town') await p.waitForFunction(() => globalThis.__town, null, { timeout: 20_000 });
    await p.waitForTimeout(5000);
    // A machine without a graphics chip runs slowly: wait for the race itself, when every car is in view
    if (place !== 'town') await p.waitForFunction(() => globalThis.__drive.phase === 'racing', null, { timeout: 60_000 });
    if (process.env.SHOTS && place !== 'town') await p.screenshot({ path: `${process.env.SHOTS}/${place}.png` });
    if (place !== 'town') return { place, wx, ...await p.evaluate(count, why) };
    // The town is measured from its busiest spots, down the avenues from each side and from out of town; the worst one counts
    let worst = null;
    for (const [x, z, h] of [[0, 34, Math.PI], [0, 95, Math.PI], [0, -95, 0], [95, 0, -Math.PI / 2], [-95, 0, Math.PI / 2], [0, 170, Math.PI], [170, 0, -Math.PI / 2]]) {
      await p.evaluate(([a, b, c2]) => { const t = globalThis.__town; t.kart.place(a, b, c2, t.sense); }, [x, z, h]);
      await p.waitForTimeout(1500);
      if (await p.evaluate(([a, b]) => { const c2 = globalThis.__camera.position; return Math.hypot(c2.x - a, c2.z - b) > 14; }, [x, z])) throw new Error('the camera did not follow the car round town');
      const m = await p.evaluate(count, why);
      if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/town_${x}_${z}.png` });
      worst = worst ? { ...(m.calls > worst.calls ? m : worst), calls: Math.max(m.calls, worst.calls), triangles: Math.max(m.triangles, worst.triangles) } : m;
    }
    return { place, wx, ...worst };
  } finally { await browser.close(); }
}

const rows = [], queue = [...todo];
const work = async () => { for (let p = queue.shift(); p; p = queue.shift()) rows.push(await measure(p).catch((e) => ({ place: p, error: String(e.message ?? e).split('\n')[0] }))); };
try { await Promise.all([work(), work(), work()]); } finally { stop(); }
rows.sort((a, b) => todo.indexOf(a.place) - todo.indexOf(b.place));

let over = 0;
console.log('| Place | Weather | Draw calls | Triangles | Pictures | |\n|---|---|---|---|---|---|');
for (const r of rows) {
  if (r.error) { over++; console.log(`| ${r.place} | | | | | could not measure: ${r.error} |`); continue; }
  const b = r.place === 'town' ? BUDGET.town : BUDGET.race;
  const bad = [r.calls > b.calls && `over ${b.calls} draw calls`, r.triangles > b.triangles && `over ${b.triangles.toLocaleString('en-GB')} triangles`, r.textureMB > BUDGET.textureMB && `over ${BUDGET.textureMB} MB of pictures`].filter(Boolean);
  if (bad.length) over++;
  console.log(`| ${r.place} | ${r.wx ?? ''} | ${r.calls} | ${r.triangles.toLocaleString('en-GB')} | ${r.textureMB.toFixed(1)} MB | ${bad.join(', ') || 'ok'} |`);
  if (why) for (const q of r.parts.sort((a, b2) => b2[0] - a[0]).slice(0, 9)) console.log('    ', ...q);
}
console.log(over ? `${over} over budget` : 'Everywhere is inside its budget.');
process.exitCode = over ? 1 : 0;
