import * as THREE from 'three';
import { existsSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { addPlayer } from '../src/core/profiles';
import { initState } from '../src/core/state';
import { addCoins } from '../src/core/rewards';
import { town } from '../src/core/town';
import type { Profile } from '../src/core/types';
import { openBench } from '../src/games/platformer/bench';
import { newStickers, openBook, pageFull } from '../src/games/platformer/botbook';
import { build, canBuild, GADGETS, gadgetsOn, giveEasy, isBuilt, switchGadget } from '../src/games/platformer/gadgets';
import { createGadgets, FLOAT, floatDown } from '../src/games/platformer/gadgetKit';
import { JOBS } from '../src/games/platformer/jobs';
import { ALL_LEVELS, isBonus, WORLDS } from '../src/games/platformer/levels';
import { boltModel, buyLook, hatModel, HATS, ownsLook, PAINTS, secretHat, wearLook } from '../src/games/platformer/looks';
import { hatIcon } from '../src/games/platformer/looksIcons';
import { gearsTotal, ghostFor, levelProgress, progress } from '../src/games/platformer/progress';

let p: Profile;
beforeEach(() => { initState(null); document.body.innerHTML = ''; p = addPlayer('Sam', 'fox'); });
/** Finds this many Golden Gears (some in levels still to come). */
const gears = (n: number) => { for (let i = 0; i < n; i++) levelProgress(p, `g${i}`).gear = true; };

describe('Granny Sprocket\'s gadgets', () => {
  it('are made with gears found, and nothing is ever spent', () => {
    const report = vi.spyOn(town, 'report');
    gears(5);
    expect(build(p, 'brolly')).toBe(false);
    expect(build(p, 'magnet')).toBe(true);
    expect(report).toHaveBeenCalledWith(expect.objectContaining({ event: 'gadget_built', data: { id: 'magnet' } }), p);
    expect(build(p, 'magnet')).toBe(false); // only once
    gears(6);
    expect(canBuild(p, 'brolly')).toBe(true);
    build(p, 'brolly');
    expect(gearsTotal(p)).toBe(6);
    expect(progress(p).gadgets).toEqual({ built: ['magnet', 'brolly'], on: ['magnet', 'brolly'] });
    report.mockRestore();
  });
  it('can be switched off and on again, but only once made', () => {
    gears(6); build(p, 'brolly');
    switchGadget(p, 'brolly', false);
    expect([...gadgetsOn(p)]).toEqual([]);
    expect(isBuilt(p, 'brolly')).toBe(true);
    switchGadget(p, 'brolly', true); switchGadget(p, 'brolly', true);
    expect(progress(p).gadgets.on).toEqual(['brolly']);
    expect(switchGadget(p, 'boots', true)).toBe(false);
  });
  it('on Easy, the first two make themselves, and one switched off stays off', () => {
    gears(3);
    expect(giveEasy(p).map((g) => g.id)).toEqual(['magnet']);
    switchGadget(p, 'magnet', false);
    gears(15);
    expect(giveEasy(p).map((g) => g.id)).toEqual(['brolly']);
    expect([...gadgetsOn(p)]).toEqual(['brolly']);
  });
  it('the brolly floats down slowly, at three tenths of the pull', () => {
    expect(floatDown(0, 36, 0.1)).toBeCloseTo(-1.08);
    let v = 0; for (let i = 0; i < 200; i++) v = floatDown(v, 36, 1 / 60);
    expect(v).toBe(-FLOAT.fall);
    // From much faster than that, it slows him straight down
    expect(floatDown(-20, 36, 1 / 60)).toBe(-FLOAT.fall);
  });
  it('the bubble takes one bump, and clearing up leaves nothing behind', () => {
    const scene = new THREE.Scene(), k = createGadgets(scene, new Set(['shield', 'brolly', 'spinner'] as const));
    expect(scene.children).toHaveLength(3);
    const s = { feet: new THREE.Vector3(), floating: true, spinning: true, hidden: false };
    for (let i = 0; i < 90; i++) k.frame(1 / 60, i / 60, s);
    expect(k.shield).toBe(true); k.pop(); expect(k.shield).toBe(false);
    k.dispose(); expect(scene.children).toHaveLength(0);
    expect(createGadgets(scene, new Set()).shield).toBe(false);
  });
  it('at the bench, a card makes it, then switches it', () => {
    gears(3);
    const shut = vi.fn(), close = openBench(document.body, p, shut);
    const card = (i: number) => document.querySelectorAll<HTMLButtonElement>('.bt-gadget')[i];
    expect(document.querySelectorAll('.bt-gadget')).toHaveLength(GADGETS.length);
    card(1).click(); expect(progress(p).gadgets.built).toEqual([]);
    expect(document.querySelector('.bt-says')!.textContent).toContain('3 more Golden Gears');
    card(0).click(); expect(progress(p).gadgets.on).toEqual(['magnet']);
    card(0).click(); expect(progress(p).gadgets).toEqual({ built: ['magnet'], on: [] });
    close(); expect(shut).toHaveBeenCalledWith(true);
    expect(document.querySelector('.bt-sheet')).toBeNull();
  });
});

describe('the Paint and Hat Shop', () => {
  it('takes the coins once, and the hat stays on', () => {
    addCoins(75, p);
    expect(wearLook(p, 'hat', 'crown')).toBe(false); // not theirs
    expect(buyLook(p, 'hat', 'crown')).toBe('bought');
    expect(p.coins).toBe(5);
    expect(buyLook(p, 'hat', 'crown')).toBe('owned');
    expect(buyLook(p, 'paint', 'yellow')).toBe('coins');
    expect(p.coins).toBe(5);
    expect(progress(p).looks).toEqual({ paint: 'blue', hat: 'crown', owned: ['hat:crown'] });
    expect(wearLook(p, 'hat', null)).toBe(true);
    expect(ownsLook(p, 'hat', 'crown')).toBe(true);
    expect(wearLook(p, 'paint', 'blue')).toBe(true);
  });
  it('eight of each, at fair prices, each with a picture and a model that fits the head', () => {
    expect(PAINTS).toHaveLength(8); expect(HATS.filter((x) => !x.from)).toHaveLength(8);
    for (const x of PAINTS.slice(1)) { expect(x.price).toBeGreaterThanOrEqual(20); expect(x.price).toBeLessThanOrEqual(60); }
    for (const x of HATS) {
      if (!x.from) { expect(x.price).toBeGreaterThanOrEqual(30); expect(x.price).toBeLessThanOrEqual(80); }
      expect(hatIcon(x.id)).not.toBe(hatIcon('none'));
      const b = new THREE.Box3().setFromObject(hatModel(x.id));
      expect(b.min.y, x.id).toBeGreaterThan(-0.1); expect(b.max.y, x.id).toBeLessThan(1.1);
      expect(b.max.x - b.min.x, x.id).toBeLessThan(1.1);
    }
  });
  it('a secret hat comes with its friend from behind a Gear Door, and is never sold', () => {
    addCoins(500, p);
    for (const x of HATS.filter((k) => k.from)) {
      const l = ALL_LEVELS.find((k) => k.tinkerbots.some((b) => b.id === x.from))!;
      expect(isBonus(l)).toBe(true);
      expect([secretHat(p, x.id), ownsLook(p, 'hat', x.id), buyLook(p, 'hat', x.id), wearLook(p, 'hat', x.id)]).toEqual([true, false, 'unknown', false]);
      levelProgress(p, l.id).rescued.push(x.from!);
      expect([secretHat(p, x.id), wearLook(p, 'hat', x.id)]).toEqual([false, true]);
    }
    expect(p.coins).toBe(500);
  });
  it('Bolt can wear all of it, in a few pieces', () => {
    for (const paint of PAINTS) for (const hat of [null, 'propeller', 'flowers']) {
      const r = boltModel({ paint: paint.id, hat }, 1, true);
      let n = 0; r.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) n++; });
      expect(n, `${paint.id} ${hat}`).toBeLessThan(40);
    }
    expect(() => boltModel({ paint: 'gone', hat: 'gone' })).not.toThrow();
  });
  it('a ghost wears its owner\'s paint', () => {
    const lp = levelProgress(p, 'w1-1'); lp.ghost = { t: 50, d: [0, 0, 0, 0] };
    expect(ghostFor(p, [p], 'w1-1')).not.toHaveProperty('paint');
    progress(p).looks.paint = 'mint';
    expect(ghostFor(p, [p], 'w1-1')).toMatchObject({ t: 50, paint: 'mint' });
  });
});

describe('the Bot Book', () => {
  it('every Tinkerbot has a name of its own and a sticker', () => {
    const names = ALL_LEVELS.flatMap((l) => l.tinkerbots.map((b) => JOBS[b.id].name));
    expect(new Set(names).size).toBe(names.length);
    for (const l of ALL_LEVELS) for (const b of l.tinkerbots) expect(existsSync(`public/assets/bolt/bot-${b.id}.webp`), `${b.id}: run npm run bolt-pictures -- stickers`).toBe(true);
  });
  it('a new friend is stuck in the next time it opens, once', () => {
    levelProgress(p, 'w1-1').rescued.push('painter');
    expect(newStickers(p)).toEqual(['painter']);
    const close = openBook(document.body, p, () => {});
    expect(document.querySelectorAll('.bt-slot')).toHaveLength(10);
    expect(document.querySelectorAll('.bt-slot.new')).toHaveLength(1);
    expect(document.querySelector('.who')!.textContent).toContain('Dotty the Painter');
    expect(progress(p).stickers).toEqual(['painter']);
    close();
    openBook(document.body, p, () => {})
    expect(document.querySelectorAll('.bt-slot.new')).toHaveLength(0);
    expect(document.querySelectorAll('.bt-slot.got')).toHaveLength(1);
  });
  it('a page is gold when everyone is home and its boss is beaten', () => {
    const w = WORLDS[0];
    for (const l of [...w.levels, w.bonus!]) levelProgress(p, l.id).rescued = l.tinkerbots.map((b) => b.id);
    expect(pageFull(p, w)).toBe(false);
    levelProgress(p, w.boss!.id).done = true;
    expect(pageFull(p, w)).toBe(true);
  });
});
