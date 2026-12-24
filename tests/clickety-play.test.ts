import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// The 3D view needs a graphics card: here it is a stand-in that lets the test turn the clock.
const frames = vi.hoisted(() => ({ advance: null as ((dt: number) => number) | null, views: [] as string[] }));
vi.mock('../src/games/clickety-junction/scenes/railway3d', () => ({
  mountRailway3D: (_c: unknown, _s: unknown, _r: unknown, o: { advance(dt: number): number }) => {
    frames.advance = o.advance;
    const v = { camera: 'chase', beforeStep() {}, setCamera(m: string) { v.camera = m; frames.views.push(m); }, follow() {}, setSafeArea() {}, setStar() {}, setNight() {}, setLoads() {}, setDoors() {}, dispose() {}, diorama: { showGoal() {} } };
    return v;
  },
}));
vi.mock('../src/games/clickety-junction/scenes/shed3d', () => ({ mountShed: () => ({ setEngine() {}, add: () => ({ act() {} }), folk: {}, dispose() {} }) }));
vi.mock('../src/games/clickety-junction/ui/yard', () => ({ openYard: vi.fn() }));
vi.mock('../src/games/clickety-junction/ui/shed', () => ({ openShed: vi.fn() }));
vi.mock('../src/games/clickety-junction/scenes/signs', () => ({ stopSignTexture: () => ({ image: { toDataURL: () => 'data:,' } }), starShape: vi.fn() }));
const said = vi.hoisted(() => [] as string[]);
vi.mock('../src/homework/speech', () => ({ speak: (t: string) => { said.push(t); return Promise.resolve(); }, hush: vi.fn() }));

import game from '../src/games/clickety-junction/index';
import { startDriving } from '../src/games/clickety-junction/play';
import { memoryStore, freshProgress, type CjProgress } from '../src/games/clickety-junction/core/progress';
import { PROFILES } from '../src/games/clickety-junction/data/schema';
import { GLIDE_SWEET } from '../src/games/clickety-junction/core/cab';
import { mountHud } from '../src/games/clickety-junction/ui/hud';
import { makeVoice } from '../src/games/clickety-junction/ui/voice';
import { sceneTimers } from '../src/core/timers';
import { setGamePaused } from '../src/core/engine';
import { initState } from '../src/core/state';
import { addPlayer } from '../src/core/profiles';
import type { Profile } from '../src/core/types';

type Drive = ReturnType<typeof startDriving>;
beforeEach(() => {
  vi.useFakeTimers();
  said.length = 0; frames.views.length = 0;
  vi.stubGlobal('matchMedia', () => ({ matches: false, addEventListener() {}, removeEventListener() {} }));
});
afterEach(() => { setGamePaused(false); vi.useRealTimers(); vi.unstubAllGlobals(); document.body.replaceChildren(); });

/** Plays a few jobs to the end, pressing what stage 1 offers. */
function play(g: Drive, jobs: number) {
  for (let n = 0; n < jobs; n++) {
    const was = g.last;
    if (n) g.startJob();
    for (let i = 0; i < 20 * 900 && g.last === was; i++) {
      const c = g.cab;
      if (c.stopped && !c.doorsOpen && c.hint === 'go') c.go();
      if (c.mode === 'run' && c.toStar() <= GLIDE_SWEET) c.stop();
      if (c.stopped && c.hint === 'back') c.back();
      g.skip(0.05);
    }
    expect(g.last, `job ${n + 1}`).not.toBe(was);
  }
}

describe('Clickety pays town coins however the child leaves', () => {
  let player: Profile;
  let paid: number[];
  const open = (extra: object = {}) => {
    history.replaceState(null, '', '?test');
    initState({ getItem: () => null, setItem: () => {} } as never);
    player = addPlayer('Robin', 'fox', '#E5484D');
    player.child = 'ezra';
    paid = [];
    const box = document.createElement('div');
    document.body.append(box);
    let extras: { onClick(): void }[] | null = null;
    const ctx = { finish: (r: { coins: number }) => { paid.push(r.coins); }, menu() {}, exit() {}, setMenuExtras: (x: never) => { extras = x; }, timers: sceneTimers(), ...extra };
    game.start(box, player, ctx as never);
    box.querySelector<HTMLButtonElement>('[data-door=drive]')!.click();
    return { drive: (window as never as { __clickety: Drive }).__clickety, leave: () => extras![0].onClick() };
  };
  const coppers = () => (player.games.clickety as CjProgress).coppers;

  it('through "The Engine Shed": once, on the results card', () => {
    const g = open();
    play(g.drive, 1);
    g.leave();
    expect(paid).toEqual([coppers()]);
    game.stop();
    expect(player.coins).toBe(0); // the runner pays what finish() was told; nothing more is added
  });

  it('straight back to town after two jobs: what was earned, once', () => {
    const g = open();
    play(g.drive, 2);
    const n = coppers();
    game.stop();
    game.stop();
    expect(n).toBeGreaterThan(8);
    expect(player.coins).toBe(n);
    expect(paid).toEqual([]);
  });

  it('doubled in a gold carriage', () => {
    const g = open({ doubleCoins: () => true });
    play(g.drive, 1);
    const n = coppers();
    game.stop();
    expect(player.coins).toBe(n * 2);
  });

  it('nothing when only looking round', () => {
    const g = open({ viewOnly: true });
    play(g.drive, 1);
    game.stop();
    expect(player.coins).toBe(0);
    expect(player.games.clickety).toBeUndefined();
  });
});

describe('Clickety stops talking when it should', () => {
  const start = (o: object = {}) => {
    const box = document.createElement('div');
    document.body.append(box);
    return startDriving(box, { child: 'ezra', seed: 1, store: memoryStore(), ...o });
  };
  const count = () => document.querySelector('.cj-load .big')?.textContent;

  it('nothing is counted or said after leaving part way through a count', async () => {
    const g = start();
    g.skip(0.2); // passengers get on where the train is standing
    await vi.advanceTimersByTimeAsync(1800);
    expect(Number(count())).toBeGreaterThan(0);
    const show = vi.spyOn(g.hud, 'showLoad');
    g.dispose();
    const n = said.length;
    await vi.advanceTimersByTimeAsync(20000);
    expect(said.length).toBe(n);
    expect(show).not.toHaveBeenCalled();
  });

  it('the count waits for the pause card', async () => {
    const g = start();
    g.skip(0.2);
    await vi.advanceTimersByTimeAsync(1300);
    const at = count(), n = said.length;
    setGamePaused(true);
    await vi.advanceTimersByTimeAsync(15000);
    expect(count()).toBe(at);
    expect(said.length).toBe(n);
    setGamePaused(false);
    await vi.advanceTimersByTimeAsync(3000);
    expect(count()).not.toBe(at);
    g.dispose();
  });

  it('the camera button goes round the four views, and the last one is remembered', () => {
    const store = memoryStore();
    const g = start({ store });
    frames.views.length = 0;
    const b = document.querySelector<HTMLButtonElement>('.cj-cam')!;
    for (let i = 0; i < 4; i++) b.click();
    expect(frames.views).toEqual(['cab', 'window', 'bird', 'chase']);
    b.click();
    g.dispose();
    expect((store.load() as CjProgress).camera).toBe('cab');
    frames.views.length = 0;
    start({ store }).dispose();
    expect(frames.views).toEqual(['cab']);
  });
});

describe('Clickety: the green zone on the strip', () => {
  it('is as wide as the child\'s own stopping zone', () => {
    const width = (stopZone: number) => {
      const box = document.createElement('div');
      document.body.append(box);
      const g = startDriving(box, { child: 'ezra', store: memoryStore() });
      const hud = mountHud(box, g.cab, { units: 'numbers', unit: 1, tickHz: 20, stopZone, starZone: 0.15, voice: makeVoice(), timers: sceneTimers() });
      const w = 2 * Number(hud.el.querySelector<HTMLElement>('.zone')!.style.getPropertyValue('--z'));
      g.dispose(); hud.dispose();
      return w;
    };
    expect(width(0.6) / width(0.9)).toBeCloseTo(2 / 3, 2);
    expect(width(0.9)).toBeCloseTo(0.15, 3);
  });
  it('each child has their own', () => { expect(PROFILES.driver.stopZone).toBeLessThan(PROFILES.junior.stopZone); void freshProgress; });
});
