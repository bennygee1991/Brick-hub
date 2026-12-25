// @vitest-environment jsdom
/** Biscuit, the window box, the ticket printer, and what learning brings to Brick Town. */
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const said = vi.hoisted(() => [] as string[]);
vi.mock('../src/homework/speech', async (real) => ({ ...(await real<object>()), speak: (t: string) => { said.push(t); return Promise.resolve(); }, hush: () => {} }));
/** The room with nothing drawing it: the test turns the handle. */
const stage = vi.hoisted(() => ({ frame: null as null | ((dt: number, t: number) => void), canvas: null as unknown as HTMLCanvasElement }));
vi.mock('../src/core/engine', async (real) => {
  const T = await import('three');
  return { ...(await real<object>()), createStage: () => {
    stage.canvas = document.createElement('canvas');
    return { scene: new T.Scene(), camera: new T.PerspectiveCamera(45, 1.5, 0.1, 100), sun: new T.DirectionalLight(), renderer: { domElement: stage.canvas, info: { render: { calls: 0, triangles: 0 } } }, onFrame: (f: typeof stage.frame) => { stage.frame = f; }, start() {}, stop() {}, dispose() {} };
  } };
});

import { newProfile } from '../src/core/save';
import { getSave, initState } from '../src/core/state';
import { addTicketForTest } from './classroomHelp';
import { dayKey, fam, progressFor, settingsFor, today, useFamilyStorage, type Child } from '../src/family/family';
import { mergeDays } from '../src/family/merge';
import { gardenPlot } from '../src/hub/gardenPlot';
import { bedtime, besideTable, biscuitMind, biscuitModel, feed, hasCarrot, HOME, HUTCH, hutch } from '../src/homework/biscuit';
import { classroom } from '../src/homework/classroom';
import { flowerBox, flowersFor, BIG_BED } from '../src/homework/flowerBox';
import { PRINT, printStep, ticketPrinter } from '../src/homework/printer';
import { layoutFor, ROOM, standAt } from '../src/homework/room';
import { PAGE_COINS, pagesFor, payPages } from '../src/homework/stickerBook';
import { award } from '../src/homework/stickers';
import { gardenStatues } from '../src/homework/trophies';

let c: Child;
beforeEach(() => {
  useFamilyStorage({ getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 } as Storage);
  localStorage.clear(); initState(null); said.length = 0;
  c = fam().family.children[0];
  // A pad of paper that says yes to everything
  const pen: any = new Proxy({}, { get: (_, k) => (k === 'measureText' ? () => ({ width: 10 }) : /Gradient|Pattern/.test(String(k)) ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
  HTMLCanvasElement.prototype.getContext = (() => pen) as never;
});
afterEach(() => { vi.useRealTimers(); document.body.innerHTML = ''; });

const noon = () => new Date(2026, 4, 12, 12), late = () => new Date(2026, 4, 12, 20);

describe('Biscuit', () => {
  const run = (m: ReturnType<typeof biscuitMind>, secs: number, at = { x: 0, z: 0 }, table: { x: number; z: number } | null = null) => { for (let i = 0; i < secs * 30; i++) m.update(1 / 30, at, table); };
  it('waddles to stand beside the child at every table, and never into one', () => {
    const tables = layoutFor(c), m = biscuitMind(tables, noon);
    for (const t of tables) {
      const at = standAt(t), want = besideTable(at, t, tables);
      run(m, 14, at, want);
      expect(Math.hypot(m.pos.x - want.x, m.pos.z - want.z), t.id).toBeLessThan(0.3);
      expect(Math.hypot(m.pos.x - at.x, m.pos.z - at.z), t.id).toBeGreaterThan(0.6);
      for (const o of tables) expect(Math.hypot(m.pos.x - o.x, m.pos.z - o.z), `${t.id} ${o.id}`).toBeGreaterThan(1.3);
      expect(m.mood).toBe('idle');
    }
    run(m, 14);
    expect(Math.hypot(m.pos.x - HOME.x, m.pos.z - HOME.z)).toBeLessThan(0.3);
  });
  it('hops when something lovely happens, then carries on', () => {
    const m = biscuitMind([], noon);
    m.cheer(); expect(m.mood).toBe('popcorn');
    run(m, 3); expect(m.mood).toBe('idle');
  });
  it('goes to bed at seven, wakes for a tap, and goes back to bed', () => {
    expect([18, 19, 23, 5, 6].map((hour) => bedtime(new Date(2026, 4, 12, hour)))).toEqual([false, true, true, true, false]);
    let now = noon();
    const m = biscuitMind([], () => now);
    run(m, 1); now = late(); run(m, 3);
    expect([m.mood, m.pos.x, m.pos.z]).toEqual(['sleep', HUTCH.x, HUTCH.z]);
    m.cheer(); expect(m.mood).toBe('sleep');
    expect(m.tap()).toBe('sneeze');
    run(m, 5); expect(m.mood).toBe('sleep');
    now = noon(); run(m, 1); expect(m.mood).toBe('idle');
  });
  it('does something different for each tap, but not more than one every two seconds', () => {
    const m = biscuitMind([], noon), got: (string | null)[] = [];
    for (let i = 0; i < 3; i++) { got.push(m.tap(), m.tap()); run(m, 2.1); }
    expect(got).toEqual(['sneeze', null, 'roll', null, 'show', null]);
  });
  it('has a carrot a day, after the first ticket, and nothing bad happens without it', () => {
    const now = noon();
    expect([hasCarrot(c, now), feed(c, now)]).toEqual([false, false]);
    today(c.key, now).ticket = true;
    expect([hasCarrot(c, now), feed(c, now), feed(c, now), hasCarrot(c, now)]).toEqual([true, true, false, false]);
    // Fed on one tablet is fed on both
    expect(mergeDays({ a: { fed: true, rounds: 1 } }, { a: { rounds: 2 } }).a).toMatchObject({ fed: true, rounds: 2 });
  });
  it('is drawn standing on the floor in every mood, and stays a small toy', () => {
    const toy = biscuitModel();
    let tris = 0; toy.group.traverse((o) => { const g = (o as THREE.Mesh).geometry; if (g) tris += (g.index?.count ?? g.attributes.position.count) / 3; });
    expect(tris).toBeLessThan(14000);
    for (const mood of ['idle', 'follow', 'popcorn', 'sleep', 'sneeze', 'roll', 'show', 'eat'] as const) for (const part of [0, 0.5, 0.95]) {
      toy.pose({ pos: { x: 0, z: 0 }, mood, facing: 0, walking: false, part }, 0.1, 1.3, false);
      toy.group.updateMatrixWorld(true);
      const b = new THREE.Box3().setFromObject(toy.group);
      expect(b.min.y, mood).toBeGreaterThan(-0.25); expect(b.max.y, mood).toBeLessThan(2.4);
    }
    expect(new THREE.Box3().setFromObject(hutch()).min.y).toBeGreaterThanOrEqual(-0.01);
  });
});

describe('the window box', () => {
  const now = noon(), day = (ago: number) => dayKey(new Date(2026, 4, 12 - ago, 9));
  const withDays = (ago: number[]) => ({ days: Object.fromEntries(ago.map((a) => [day(a), { correct: 5, wrong: 0, seconds: 60, rounds: 1, ticket: false, bonus: false }])) });
  it('has a flower for each day with a round, in the right places, and just soil for the others', () => {
    const f = flowersFor(withDays([0, 1, 3, 5, 6]), now);
    expect(f.days.map(Number)).toEqual([0, 0, 0, 0, 0, 0, 0, 1, 1, 0, 1, 0, 1, 1]);
    expect(f.total).toBe(5);
    const box = flowerBox(f);
    expect([box.count, box.butterfly, box.big]).toEqual([5, false, false]);
  });
  it('a day that was opened but not played grows nothing', () => {
    const p = withDays([0]); p.days[day(0)].rounds = 0;
    expect(flowersFor(p, now).total).toBe(0);
  });
  it('a butterfly comes at seven and the big bed at thirty, and neither goes away after a break', () => {
    expect(flowerBox(flowersFor(withDays([20, 21, 22, 23, 24, 25, 26]), now))).toMatchObject({ butterfly: true, big: false, count: 0 });
    expect(flowerBox(flowersFor(withDays(Array.from({ length: BIG_BED }, (_, i) => i + 40)), now)).big).toBe(true);
  });
  it('works across the clocks going forward', () => {
    const f = flowersFor({ days: { [dayKey(new Date(2026, 2, 28, 9))]: { correct: 1, wrong: 0, seconds: 1, rounds: 1, ticket: false, bonus: false } } }, new Date(2026, 2, 30, 0, 30));
    expect(f.days.indexOf(true)).toBe(11);
  });
});

describe('the ticket printer', () => {
  it('shakes, feeds the ticket out, holds it up, and stops; and never shakes in calm mode', () => {
    expect(printStep(0.5, false)).toEqual({ shake: 0, feed: 0, held: 0, done: false });
    expect(printStep(PRINT.shake + 0.1, false).shake).toBe(1);
    expect(printStep(PRINT.up, false).feed).toBe(1);
    expect(printStep(PRINT.end, false)).toMatchObject({ held: 1, done: true });
    for (let t = 0; t < PRINT.end; t += 0.1) expect(printStep(t, true).shake).toBe(0);
    const p = ticketPrinter();
    p.load(true); const t = p.take();
    expect([!!t, p.take()]).toEqual([true, null]);
    expect(new THREE.Box3().setFromObject(p.group).max.x).toBeLessThan(ROOM.w / 2);
  });
});

describe('the classroom itself', () => {
  const open = () => classroom(document.body, { child: c, arrived: false, onLeave() {}, onGrownups() {} });
  it('says nothing after the child has gone, and lets go of the canvas', () => {
    vi.useFakeTimers();
    const off = vi.spyOn(HTMLCanvasElement.prototype, 'removeEventListener');
    const leave = open(); leave();
    vi.advanceTimersByTime(6000);
    expect(said).toEqual([]);
    expect(off.mock.calls.some(([e]) => e === 'pointerup')).toBe(true);
    const stay = open(); vi.advanceTimersByTime(1000);
    expect(said.length).toBeGreaterThan(0);
    stay();
  });
  it('a ticket prints once, and then its card has the same two buttons', () => {
    vi.useFakeTimers();
    history.replaceState(null, '', '/?test');
    const leave = open();
    addTicketForTest(c.key);
    (window as any).__classroom.print();
    expect(document.querySelector('.ticket-panel')).toBeNull();
    for (let i = 0; i < 60 * 5; i++) stage.frame!(1 / 60, i / 60);
    expect(document.querySelectorAll('.ticket-panel')).toHaveLength(1);
    expect([...document.querySelectorAll('.ticket-panel button')].map((b) => b.textContent)).toEqual(['Not now', 'Go to Brick Town']);
    vi.advanceTimersByTime(12000);
    expect(document.querySelectorAll('.ticket-panel')).toHaveLength(1);
    leave(); history.replaceState(null, '', '/');
  });
  it('the ticket still comes if nothing is being drawn', () => {
    vi.useFakeTimers(); history.replaceState(null, '', '/?test');
    const leave = open(); addTicketForTest(c.key); (window as any).__classroom.print();
    vi.advanceTimersByTime(8000);
    expect(document.querySelectorAll('.ticket-panel')).toHaveLength(1);
    leave(); history.replaceState(null, '', '/');
  });
});

describe('learning reaches Brick Town', () => {
  it('a finished sticker page pays once, and a grown-up can turn it off', () => {
    const sam = newProfile('Sam', 'fox'); getSave().players.push(sam); const had = sam.coins;
    expect(payPages(c, sam)).toBe(0);
    const page = pagesFor(c)[0];
    page.stickers.slice(1).forEach((s) => award(c, s.id, null));
    expect(payPages(c, sam)).toBe(0);
    award(c, page.stickers[0].id, null);
    settingsFor(c.key).learningCoins = false;
    expect(payPages(c, sam)).toBe(0);
    settingsFor(c.key).learningCoins = true;
    expect([payPages(c, sam), payPages(c, sam), sam.coins - had]).toEqual([PAGE_COINS, 0, PAGE_COINS]);
    expect(payPages(c, undefined)).toBe(0);
  });
  it('only a finished trophy has a statue in the garden', () => {
    expect(gardenStatues(c)).toEqual([]);
    const p = progressFor(c.key) as any;
    p.rocket = {};
    const ids = pagesFor(c).find((x) => x.id === 'rocket')!.stickers.filter((s) => s.kind === 'mission').map((s) => s.id.split(':')[1]);
    for (const id of new Set([...ids, ...pagesFor(c).filter((x) => x.id === 'rocket').flatMap((x) => x.stickers).filter((s) => s.kind === 'mission').map((s) => s.id.split(':')[1])])) p.rocket[`R:${id}`] = { watched: true, part: '2026-05-01' };
    const made = gardenStatues(c);
    expect(made.map((g) => g.name)).toEqual(['rocket']);
    const plot = gardenPlot('#3BA7E8', () => null), before = plot.group.children.length;
    plot.statues(made); plot.statues(made);
    expect(plot.group.children.length).toBe(before);
    expect(plot.half).toEqual([1.6, 2.2]);
  });
});
