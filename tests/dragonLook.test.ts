// @vitest-environment jsdom
import fs from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Atlas } from '../src/core/sprites';
import { frameAt, parseList } from '../src/core/sprites';
import { blobMask, bugAnim, bugSheet, clear, groundFrame, heroAnim, keeperAnim, paint, put } from '../src/games/dragon/look';
import { drawGate, drawWren } from '../src/games/dragon/draw';
import type { EnemyKind, Theme } from '../src/games/dragon/levels';

const THEMES: Theme[] = ['meadow', 'sands', 'frost', 'jungle', 'caves', 'sky', 'castle', 'peak'];
const list = (g: string) => parseList(JSON.parse(fs.readFileSync(`public/assets/sprites/dragon/${g}.json`, 'utf8')));
const look = { facing: 1 as const, t: 0.4, speed: 0, air: false, cap: false, glide: false };
afterEach(clear);

/** A canvas that notes what is asked of it. */
const canvas = () => {
  const calls: string[] = [];
  const c = new Proxy({ globalAlpha: 1 } as Record<string, unknown>, { get: (o, k: string) => (k in o ? o[k] : (...a: unknown[]) => { calls.push(k); void a; return { addColorStop() { /* */ } }; }), set: (o, k: string, v) => { o[k] = v; return true; } });
  return { c: c as unknown as CanvasRenderingContext2D, calls };
};

describe("Dragon's Secret pictures", () => {
  it('ground meets its neighbours in 47 ways, and every world has a tile for each', () => {
    const all = new Set<number>();
    for (let m = 0; m < 256; m++) {
      const at = [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
      all.add(blobMask((dx, dy) => !!(m & (1 << at.findIndex(([x, y]) => x === dx && y === dy)))));
    }
    expect(all.size).toBe(47);
    for (const t of THEMES) {
      const { frames, anims } = list(`tiles-${t}`);
      for (const m of all) for (let x = 0; x < 5; x++) expect(frames[groundFrame(m, x, 3)], `${t} ${groundFrame(m, x, 3)}`).toBeTruthy();
      for (const n of ['brick_still', 'ledge_left', 'ledge_mid', 'ledge_right', 'ledge_one', 'water_body', 'crumble_0', 'crumble_1', 'crumble_2']) expect(frames[n], `${t} ${n}`).toBeTruthy();
      expect([anims.water_top.frames.length, anims.thorn_sway.frames.length]).toEqual([4, 4]);
    }
  });

  it('every world has its view, in three strips that are one width', () => {
    for (const t of THEMES) {
      const { frames } = list(`bg-${t}`);
      expect(['far', 'mid', 'near'].map((n) => frames[`bg_${n}`].w), t).toEqual([2032, 2032, 2032]);
    }
  });

  it('Wren and Ember have a film for everything they do, in both colours, and Wren always has a place for the feather', () => {
    const doing = [{}, { speed: 6 }, { air: true, vy: -3 }, { air: true, vy: 3 }, { air: true, glide: true }, { act: 'cheer' }, { act: 'poof' }];
    for (const who of ['wren', 'ember'] as const) for (const g of [who, `${who}_golden`]) {
      const l = list(g);
      for (const d of doing) if (!(who === 'ember' && d.act === 'poof')) expect(frameAt(l, `${g}_${heroAnim({ ...look, ...d }, who).name}`, 0.1), `${g} ${JSON.stringify(d)}`).toBeTruthy();
      if (who === 'wren') for (const [n, f] of Object.entries(l.frames)) expect(f.at?.hat?.length, n).toBe(7);
      else for (const n of ['sleep', 'puff', 'wake']) expect(l.anims[`${g}_${n}`], n).toBeTruthy();
    }
    expect(heroAnim({ ...look, air: true, vy: -3 }, 'wren').name).toBe('jump');
    expect(heroAnim({ ...look, air: true, vy: 3 }, 'wren').name).toBe('fall');
    expect(heroAnim({ ...look, air: true, vy: -3 }, 'ember').name).toBe('flap');
  });

  it('every Keeper has a film for each thing they do, and a portrait', () => {
    const states = { bristle: ['a', 'curl', 'roll', 'dizzy'], pinchy: ['a', 'claws', 'bubbles', 'rest'], brrr: ['a', 'leap', 'pant'], croak: ['a', 'aim', 'tongue', 'tired'], spore: ['a', 'appear', 'sleepy'], bluster: ['a', 'gust', 'land'] } as const;
    for (const id of Object.keys(states) as (keyof typeof states)[]) {
      const l = list(`keeper-${id}`);
      expect(l.frames[`keeper_${id}_portrait`], id).toBeTruthy();
      for (const state of [...states[id], 'intro', 'giveup']) for (const t of [0.1, 0.4, 0.8, 1.6]) for (const hurtT of [0, 0.8]) {
        const k = keeperAnim({ id, state, t, hurtT, vy: 0, onGround: true, fired: false }, 3);
        expect(l.anims[`keeper_${id}_${k.name}`], `${id} ${state} ${k.name}`).toBeTruthy();
        expect(k.t).toBeGreaterThanOrEqual(0);
      }
    }
    // The time to jump on them never looks like anything else
    expect(keeperAnim({ id: 'bristle', state: 'dizzy', t: 1, hurtT: 0, vy: 0, onGround: true, fired: false }, 0).name).toBe('dizzy');
    expect(keeperAnim({ id: 'bluster', state: 'land', t: 1, hurtT: 0, vy: 0, onGround: true, fired: false }, 0).name).toBe('puffed');
  });

  it('every world has its five creatures', () => {
    for (const t of THEMES) {
      const { anims } = list(bugSheet(t));
      for (const kind of ['walker', 'hopper', 'flyer', 'bubbler', 'prickly'] as EnemyKind[]) for (const onGround of [true, false]) for (const at of [0.2, 2]) {
        const k = bugAnim({ kind, t: at, onGround, sx: 4 }, 1);
        expect(anims[k.name], `${t} ${k.name}`).toBeTruthy();
      }
    }
  });

  it('draws the pictures when they are here, and the old shapes when they are not', () => {
    vi.stubGlobal('fetch', () => Promise.reject(new Error('no pictures')));
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const bare = canvas();
    expect(paint(bare.c, 'wren', 'wren_idle', 0, 0, 0, 64)).toBe(false);
    drawWren(bare.c, 100, 100, 64, look); drawGate(bare.c, 0, 0, 64, 0);
    expect([bare.calls.includes('drawImage'), bare.calls.includes('fill')]).toEqual([false, true]);
    put('wren', { ...list('wren'), image: {} as CanvasImageSource, scale: 1 } as Atlas);
    const art = canvas();
    drawWren(art.c, 100, 100, 64, look);
    expect([art.calls.filter((x) => x === 'drawImage').length, art.calls.includes('fill')]).toEqual([1, false]);
    vi.unstubAllGlobals(); vi.restoreAllMocks();
  });
});
