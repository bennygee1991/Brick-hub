/**
 * npm run smoke            builds, then opens every game and every Homework Hub area, tablet
 *                          size (1180 x 820) and phone size (844 x 390), with touch
 * npm run smoke -- bolt    just one (or a few: bolt tables)
 * A game takes about 40 seconds and everything about 6 minutes: a machine without a graphics
 * chip draws slowly.
 *   --no-build             uses the build that is already in dist/
 *   --record               saves the drawing numbers in docs/phone-performance.md as the ones to beat
 *
 * For each: waits until it is on the screen, presses its main button, takes a picture into
 * test-output/, and leaves again. Any error in the console fails it. The family is the made-up
 * one in tests/fixtures/saves, on a home server of its own with an empty folder: nothing of the
 * real family's is ever read.
 *
 * Needs Playwright with Chromium. It is not in package.json, because the home server installs
 * from there and never needs a browser: `npm install -g playwright` where you run this.
 */
import { execFileSync, spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { createRequire } from 'node:module';
import { availableParallelism, tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '..');
const args = process.argv.slice(2);
const flag = (f) => args.includes(f);
const want = args.filter((a) => !a.startsWith('--'));

/** What to open, and as which made-up child. `main`: the button to press, where it isn't plain. */
const GAMES = ['bolt', 'turbo', 'tower', 'hollow', 'comet', 'clickety', 'blocks', 'dream', 'dragon', 'bobbin'].map((id, i) => ({ id, kind: 'game', who: i % 2 ? 'sam' : 'robin' }));
const AREAS = [['rocket', 'robin'], ['tables', 'sam'], ['maths3', 'sam'], ['spell', 'robin'], ['tricky', 'sam'], ['french', 'sam'], ['discover', 'robin'], ['arcade', 'sam']].map(([id, who]) => ({ id, kind: 'area', who }));
const PLACES = [{ id: 'town', kind: 'town', who: 'sam' }, { id: 'bible', kind: 'page', who: 'robin' }];
const ALL = [...PLACES, ...GAMES, ...AREAS];
/** How long to wait for a screen. Slow only because the drawing is done without a graphics chip here. */
const WAIT = 25000;
const SIZES = [{ name: 'tablet', width: 1180, height: 820 }, { name: 'phone', width: 844, height: 390 }];
/** Buttons that are the main thing to press, best first. */
const MAIN = ['.tut .btn.green', '.toybtn.main', '.btn.big.green', '.btn.green', '[data-main]', '.btn.big', '.panel button', 'button'];
/** Not the main button, whatever it looks like. */
const NOT = 'back|pause|menu|leave|home|close|sound|say|hear|again|grown|settings|help|how to';

const unknown = want.filter((w) => !ALL.some((t) => t.id === w));
if (unknown.length) { console.error(`No game or area called ${unknown.join(', ')}. There are: ${ALL.map((t) => t.id).join(' ')}`); process.exit(2); }
const targets = ALL.filter((t) => !want.length || want.includes(t.id));

function playwright() {
  const from = [import.meta.url];
  try { from.push(join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'x.js')); } catch { /* no npm */ }
  for (const f of from) try { return createRequire(f)('playwright'); } catch { /* try the next */ }
  console.error('The smoke test needs Playwright: npm install -g playwright, then npx playwright install chromium');
  process.exit(2);
}
const { chromium } = playwright();

if (!flag('--no-build')) {
  console.log('Building...');
  const b = spawnSync('npm', ['run', '-s', 'build'], { cwd: root, encoding: 'utf8' });
  if (b.status) { console.error(b.stdout.slice(-3000) + b.stderr.slice(-3000)); process.exit(1); }
}

const port = await new Promise((ok) => { const s = createServer().listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => ok(p)); }); });
const data = mkdtempSync(join(tmpdir(), 'brick-smoke-'));
const server = spawn('node', ['server/server.ts'], { cwd: root, env: { ...process.env, PORT: String(port), HOST: '127.0.0.1', DATA_DIR: data, STATIC_DIR: join(root, 'dist') }, stdio: 'ignore' });
const base = `http://127.0.0.1:${port}/`;
for (let i = 0; ; i++) {
  try { if ((await fetch(base)).ok) break; } catch { /* not up yet */ }
  if (i > 50) { console.error('The home server did not start'); server.kill(); process.exit(1); }
  await new Promise((r) => setTimeout(r, 200));
}

// The made-up family: the two fixture players, and the Hub's two children under made-up names
const save = JSON.parse(readFileSync(join(root, 'tests/fixtures/saves/2026-12.json'), 'utf8'));
for (const p of save.players) p.helpSeen = [...GAMES.map((g) => g.id)];
const CHILD = { robin: 'ezra', sam: 'ebony' };
const FAMILY = JSON.stringify({ family: { children: [
  { key: 'ezra', displayName: 'Robin', yearGroup: 'R', animal: 'frog', colour: '#7BC74D', pid: 'child-smoke1', track: 'rocket' },
  { key: 'ebony', displayName: 'Sam', yearGroup: '3', animal: 'penguin', colour: '#3BA7E8', pid: 'child-smoke2', track: 'quest' },
], settings: {}, pin: null, updatedAt: '2026-12-20T10:00:00.000Z' } });
// A player each for the two sizes, or they would be one child on two tablets at once
const seed = (who, size) => JSON.stringify({ ...save, players: save.players.map((p) => ({ ...p, id: `${p.id}-${size}` })), activePlayerId: `fixture-${who}-${size}`, settings: { ...save.settings, muted: false, music: false } });

const out = join(root, 'test-output');
mkdirSync(out, { recursive: true });
const results = [];

async function open(browser, size, who) {
  const c = await browser.newContext({ viewport: { width: size.width, height: size.height }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await c.addInitScript(([s, f]) => {
    if (localStorage.getItem('bricktown_v2')) return;
    localStorage.setItem('bricktown_v2', s);
    localStorage.setItem('learnplay_family_v1', f);
  }, [seed(who, size.name), FAMILY]);
  return c;
}

/** Taps the first of these buttons that can be seen and isn't under something. Returns what it says. */
async function tapOne(page, sels, { not, only }) {
  const spot = await page.evaluate(([sels, not, only]) => {
    for (const sel of sels) for (const b of document.querySelectorAll(sel)) {
      const r = b.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2;
      if (r.width < 8 || x < 0 || y < 0 || x > innerWidth || y > innerHeight || b.disabled) continue;
      const says = (b.getAttribute('aria-label') || b.textContent || '').replace(/\s+/g, ' ').trim();
      if ((not && new RegExp(not, 'i').test(says)) || (only && !new RegExp(only, 'i').test(says))) continue;
      const top = document.elementFromPoint(x, y);
      if (top && (b === top || b.contains(top))) return { x, y, says: (says || sel).slice(0, 30) };
    }
    return null;
  }, [sels, not, only]);
  if (spot) await page.touchscreen.tap(spot.x, spot.y);
  return spot?.says ?? null;
}

/**
 * Once the still scenery has been merged (or 20 s have gone by), the busiest of a few readings:
 * some frames skip the shadows.
 */
async function drawing(page) {
  if (!await page.evaluate(() => !!globalThis.__renderer)) return null;
  await page.waitForFunction(() => globalThis.__perf?.baked?.settled, null, { timeout: 20000 }).catch(() => {});
  let best = null;
  for (let i = 0; i < 4; i++) {
    const p = await page.evaluate(() => { const x = globalThis.__perf; return x ? { calls: x.calls, triangles: x.triangles } : null; });
    if (p) best = { calls: Math.max(best?.calls ?? 0, p.calls), triangles: Math.max(best?.triangles ?? 0, p.triangles) };
    await page.waitForTimeout(600);
  }
  return best;
}
/** Two pictures of the screen in a row that aren't blank: something is really there. */
const drawn = (page) => page.waitForFunction(() => new Promise((ok) => requestAnimationFrame(() => requestAnimationFrame(() => ok(!document.querySelector('.toybox-loading') && document.body.innerText.length + document.querySelectorAll('canvas, svg').length > 0)))), null, { timeout: WAIT });

async function run(browser, t, size) {
  const errors = [], started = Date.now();
  rmSync(join(out, `${t.id}-${size.name}-problem.png`), { force: true });
  const r = { id: t.id, size: size.name, pressed: null, perf: null, errors };
  const c = await open(browser, size, t.who);
  const page = await c.newPage();
  page.on('pageerror', (e) => errors.push(`error: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()} ${m.location().url ?? ''}`.trim()); });
  try {
    if (t.kind === 'game') {
      await page.goto(`${base}bricktown/?test&hour=12`);
      // Straight into the game: drawing the whole town first, for every game, takes most of the time here
      await page.waitForFunction(() => document.querySelector('.player-tile') && window.__runGame, null, { timeout: WAIT });
      await page.evaluate((id) => { globalThis.__perf = globalThis.__renderer = null; window.__runGame(id); }, t.id);
      await page.waitForFunction((id) => window.__game?.id === id && document.querySelector('.screen.game')?.childElementCount, t.id, { timeout: WAIT });
    } else if (t.kind === 'area') {
      await page.goto(`${base}homework/?test&child=${CHILD[t.who]}`);
      await page.waitForFunction(() => window.__classroom, null, { timeout: WAIT });
      const tables = await page.evaluate(() => window.__classroom.state().tables);
      if (!tables.includes(t.id)) throw new Error(`the classroom has no table for ${t.id} (it has ${tables.join(' ')})`);
      await page.waitForTimeout(500);
      await page.evaluate((id) => { globalThis.__perf = globalThis.__renderer = null; window.__classroom.open(id); }, t.id);
      await page.waitForFunction(() => window.__classroom.state().busy && document.querySelector('.hw-round, .hw-busy > *'), null, { timeout: WAIT });
    } else if (t.kind === 'town') {
      await page.goto(`${base}bricktown/?test&hour=12`);
      await page.locator('.player-tile', { hasText: 'Sam' }).tap({ timeout: WAIT });
      await page.waitForFunction(() => window.__village, null, { timeout: 2 * WAIT });
    } else await page.goto(`${base}${t.id}/?test&child=${CHILD[t.who]}`);
    await drawn(page);
    await page.waitForTimeout(1500);
    r.pressed = await tapOne(page, MAIN, { not: NOT });
    if (!r.pressed) errors.push('no button to press');
    await page.waitForTimeout(1500);
    r.perf = await drawing(page);
    await page.screenshot({ path: join(out, `${t.id}-${size.name}.png`) });
    // Leave
    if (t.kind === 'game') {
      // Its main button may have finished it: then the way back is on the results card
      await page.evaluate(() => { if (!document.querySelector('.results')) window.__game.menu(); });
      await page.waitForTimeout(800);
      if (!await tapOne(page, ['.pause-sheet button', '.results button'], { only: 'back to' })) errors.push('no way back to town');
      await page.waitForFunction(() => !document.querySelector('.screen.game'), null, { timeout: WAIT });
    } else if (t.kind === 'area') {
      // Back through as many screens as it takes, as a child would
      for (let i = 0; i < 8 && await page.evaluate(() => window.__classroom.state().busy); i++) {
        await tapOne(page, ['button'], { only: '^(back|close|leave|finish|home|done|ok)\\b|back to' });
        await page.waitForTimeout(700);
      }
      if (await page.evaluate(() => window.__classroom.state().busy)) errors.push('could not get back to the classroom');
    }
  } catch (e) {
    errors.push(String(e.message ?? e).split('\n')[0]);
    await page.screenshot({ path: join(out, `${t.id}-${size.name}-problem.png`) }).catch(() => {});
  }
  await c.close();
  r.secs = Math.round((Date.now() - started) / 1000);
  results.push(r);
  console.log(`${errors.length ? 'FAIL' : 'ok  '} ${t.id.padEnd(9)} ${size.name.padEnd(6)} ${String(r.secs).padStart(3)} s  ${r.perf ? `${String(r.perf.calls).padStart(4)} calls ${r.perf.triangles.toLocaleString('en-GB').padStart(9)} triangles` : 'no 3D'.padEnd(29)}  pressed "${r.pressed ?? '-'}"`);
  for (const e of new Set(errors.map((x) => x.replace(/blob:\S+/g, 'blob:...').slice(0, 260)))) console.log(`       ${e}`);
}

const queue = targets.flatMap((t) => SIZES.map((s) => [t, s]));
// A browser each: pages in one browser take turns with its drawing
await Promise.all(Array.from({ length: Math.min(4, Math.max(2, availableParallelism())) }, async () => {
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  for (let j; (j = queue.shift());) await run(browser, ...j);
  await browser.close();
}));
server.kill();
rmSync(data, { recursive: true, force: true });

// ---------------------------------------------------------------- the drawing numbers, beside the recorded ones
const doc = join(root, 'docs/phone-performance.md');
const START = '<!-- smoke -->', END = '<!-- /smoke -->';
const text = readFileSync(doc, 'utf8');
const rows = Object.fromEntries((text.split(START)[1]?.split(END)[0] ?? '').split('\n').map((l) => l.split('|').map((x) => x.trim())).filter((l) => l.length === 5 && /^\w+ \w+$/.test(l[1]) && /\d/.test(l[2]))
  .map((l) => [l[1], { calls: +l[2].replace(/,/g, ''), triangles: +l[3].replace(/,/g, '') }]));
const worse = [];
for (const r of results) {
  const was = rows[`${r.id} ${r.size}`];
  if (!r.perf || !was) continue;
  for (const k of ['calls', 'triangles']) if (r.perf[k] > was[k] * 1.1) worse.push(`${r.id} ${r.size}: ${r.perf[k].toLocaleString('en-GB')} ${k === 'calls' ? 'draw calls' : k}, was ${was[k].toLocaleString('en-GB')}`);
}
if (worse.length) console.log(`\nWARNING: more than 10% heavier than recorded\n  ${worse.join('\n  ')}`);
if (flag('--record') && text.includes(START)) {
  for (const r of results) if (r.perf && !r.errors.length) rows[`${r.id} ${r.size}`] = r.perf;
  const order = ALL.flatMap((t) => SIZES.map((s) => `${t.id} ${s.name}`)).filter((k) => rows[k]);
  const table = `\n| Smoke test | Draw calls | Triangles |\n|---|---|---|\n${order.map((k) => `| ${k} | ${rows[k].calls} | ${rows[k].triangles.toLocaleString('en-GB')} |`).join('\n')}\n`;
  writeFileSync(doc, text.split(START)[0] + START + table + END + text.split(END)[1]);
  console.log('\nRecorded in docs/phone-performance.md');
}
const bad = results.filter((r) => r.errors.length);
console.log(`\n${results.length - bad.length} of ${results.length} passed. Pictures are in test-output/`);
process.exit(bad.length ? 1 : 0);
