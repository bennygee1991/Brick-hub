/**
 * node scripts/dream-smoke.mjs [address]
 * Plays Dream House as somebody who has never opened it, with one finger, on a phone and a tablet: the cards, a walk
 * upstairs, a piece pulled in on a slant, undo, a visitor's wish and the results card. Start `npm run dev` first (the
 * address is http://localhost:5173 unless you give another). About a minute. Pictures go to docs/screenshots/dream-*.png.
 * The family is the made-up one in tests/fixtures/saves.
 */
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join } from 'node:path';

const base = process.argv[2] ?? 'http://localhost:5173', root = join(import.meta.dirname, '..');
const { chromium } = createRequire(join(execFileSync('npm', ['root', '-g'], { encoding: 'utf8' }).trim(), 'x.js'))('playwright');
const save = JSON.parse(readFileSync(join(root, 'tests/fixtures/saves/2026-12.json'), 'utf8'));
let bad = 0;

async function play(browser, name, width, height, who) {
  const mine = structuredClone(save), me = mine.players.find((p) => p.id === `fixture-${who}`);
  mine.activePlayerId = me.id; delete me.games.dream; me.helpSeen = []; if (me.saveV) delete me.saveV.dream;
  const c = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
  await c.addInitScript((s) => { if (!localStorage.getItem('bricktown_v2')) localStorage.setItem('bricktown_v2', s); }, JSON.stringify(mine));
  const p = await c.newPage(), cdp = await c.newCDPSession(p);
  const check = (what, ok) => { if (!ok) bad++; console.log(`${ok ? 'ok ' : 'BAD'} ${name}: ${what}`); };
  p.on('pageerror', (e) => check(`no errors (${e.message})`, false));
  const st = () => p.evaluate(() => window.__dream.state), wait = (ms) => p.waitForTimeout(ms);
  const until = (what, f, arg) => p.waitForFunction(f, arg, { timeout: 30000, polling: 100 }).then(() => check(what, true), () => check(what, false));
  const picture = (n) => p.screenshot({ path: join(root, `docs/screenshots/dream-${name}-${n}.png`) });
  const middle = (sel, n = 0) => p.evaluate(([q, i]) => { const r = document.querySelectorAll(q)[i].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, [sel, n]);
  const tap = async (sel, n = 0) => { const [x, y] = await middle(sel, n); await p.touchscreen.tap(x, y); await wait(300); };
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x, y }] });

  await p.goto(`${base}/bricktown/?test&hour=12`);
  await p.waitForFunction(() => document.querySelector('.player-tile') && window.__runGame, null, { timeout: 45000 });
  await p.evaluate(() => { window.__runGame('dream'); });
  await p.waitForFunction(() => window.__dream && document.querySelector('.tut .btn.green'), null, { timeout: 45000 });
  for (let i = 0; i < 12 && await p.locator('.tut .btn.green').count(); i++) { await tap('.tut .btn.green'); await wait(300); }
  await until('starts in the hall', () => window.__dream.state.space === 'hall' && window.__dream.state.zoom === 'walk');
  await wait(1500); await picture('hall');
  await tap('.dream-tab', 0);
  await until('walks up to the bedroom, and is offered the paintbrush', () => window.__dream.state.offer && window.__dream.state.space === 'bedroom');
  check('nobody has rung yet', !(await st()).items.some(Boolean) && !(await p.locator('.dream-ask').count()));
  await tap('.dream-offer'); await wait(900);
  const [x, y] = await middle('.dream-thing', 1);
  await touch('touchStart', x, y); for (let i = 1; i <= 12; i++) { await touch('touchMove', x + (width * 0.55 - x) * i / 12, y + (height * 0.5 - y) * i / 12); await wait(16); } await touch('touchEnd');
  await until('a slanting pull puts a piece in', () => window.__dream.state.items[0] === 1);
  await tap('.dream-thing', 0); check('a tap puts one in', (await st()).items[0] === 2);
  await p.evaluate(() => window.__dream.undo()); check('undo takes it back', (await st()).items[0] === 1);
  await picture('decorate');
  await tap('.dream-done.deco-only');
  await until('then the first visitor comes', () => document.querySelector('.dream-ask'));
  await wait(600); await picture('visitor');
  await tap('.dream-ask .row .btn'); await wait(300);
  await p.evaluate(() => window.__dream.ready());
  await until('who says thank you', () => document.querySelector('.results h2')?.textContent);
  await wait(1200); await picture('results');
  check('at least one star', (await p.evaluate(() => window.__dream.guests?.hearts ?? 0)) >= 1);
  check('it was saved', await p.evaluate(() => { const v = JSON.parse(localStorage.getItem('bricktown_v2')), q = v.players.find((o) => o.id === v.activePlayerId); return q.games.dream.rooms[0].items.length === 1 && q.games.dream.hearts >= 1; }));
  await c.close();
}

const browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
try { await Promise.all([play(browser, 'phone', 844, 390, 'robin'), play(browser, 'tablet', 1180, 820, 'sam')]); } catch (e) { bad++; console.error(e.message); }
await browser.close();
console.log(bad ? `${bad} thing(s) wrong` : 'All fine');
process.exit(bad ? 1 : 0);
