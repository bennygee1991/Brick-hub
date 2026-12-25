import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { PAL } from '../src/core/palette';
import { checkpointFlag, chest, coin, gem, goalArch, heart, key, openChest, padlock3d, present, raiseFlag, signpost, star, trophy } from '../src/core/shared3d';
import { parseList } from '../src/core/sprites';
import { toyButton, loadingScreen } from '../src/ui/toyButton';
import { toyIcons, type ToyIconName } from '../src/ui/toyIcons';

const pub = (p: string) => resolve(__dirname, '../public', p);
const list = (g: string) => parseList(JSON.parse(readFileSync(pub(`assets/sprites/shared/${g}.json`), 'utf8')));

describe('shared toys', () => {
  it('are inside their budgets', () => {
    const m = JSON.parse(readFileSync(pub('models/shared/models.json'), 'utf8'));
    expect(m.coin.tris.lod0).toBeLessThanOrEqual(400);
    expect(m.star.tris.lod0).toBeLessThanOrEqual(400);
    const budget = { heart: 300, gem: 300, key: 400, chest: 1000, present_box: 600, flag_checkpoint: 500, goal_arch: 1500, signpost_picture: 700, padlock: 300 };
    for (const [n, most] of Object.entries(budget)) expect(m[n].tris.lod0, n).toBeLessThanOrEqual(most);
  });

  it('have a simple shape to use until the file arrives', () => {
    for (const o of [coin(), star(), star(false)]) {
      const size = new THREE.Box3().setFromObject(o).getSize(new THREE.Vector3());
      expect(size.x).toBeGreaterThan(0.4);
      expect(size.x).toBeLessThan(0.65);
      expect(size.z).toBeLessThan(0.2);
    }
  });
});

describe('the shared toys that move', () => {
  it('stand in with the same size and the same moving parts', () => {
    const tall = (o: THREE.Object3D) => new THREE.Box3().setFromObject(o).max.y;
    for (const [o, h] of [[present(), 0.6], [checkpointFlag(), 1.6], [signpost(), 1.77], [trophy('silver'), 0.8], [padlock3d(), 0.38], [gem(), 0.4]] as const) expect(Math.abs(tall(o) - h), o.name).toBeLessThan(0.12);
    for (const [o, names] of [[chest(), ['body', 'lid', 'glow']], [present(), ['body', 'lid', 'bow']], [checkpointFlag(), ['pole', 'flag']], [goalArch(), ['banner', 'confetti_l', 'confetti_r']], [signpost(), ['picture']], [padlock3d(), ['body', 'loop']]] as const) for (const n of names) expect(o.getObjectByName(n), `${o.name} ${n}`).toBeTruthy();
    expect(heart().children.length + key().children.length).toBeGreaterThan(1);
  });
  it('leaves a way through the goal 4 wide and 2.6 tall', () => {
    const ray = new THREE.Raycaster();
    const g = goalArch(); g.updateMatrixWorld(true);
    for (const [x, y] of [[-1.95, 0.2], [1.95, 0.2], [0, 2.5], [-1.95, 2.5]]) { ray.set(new THREE.Vector3(x, y, 5), new THREE.Vector3(0, 0, -1)); expect(ray.intersectObject(g, true)).toHaveLength(0); }
  });
  it('opens the chest and raises the flag', () => {
    const c = chest(), f = checkpointFlag(), glow = c.getObjectByName('glow')!, flag = f.getObjectByName('flag')!;
    expect(glow.visible).toBe(false);
    openChest(c, 1);
    expect(glow.visible).toBe(true);
    expect(c.getObjectByName('lid')!.rotation.x).toBeCloseTo((-110 * Math.PI) / 180);
    const low = flag.position.y;
    raiseFlag(f, 1, PAL.green);
    expect(flag.position.y).toBeGreaterThan(low + 0.5);
    expect(((flag.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial).color.getHexString()).toBe(PAL.green.slice(1).toLowerCase());
  });
});

describe('shared sprites', () => {
  it('has every picture, at both sizes', () => {
    expect(list('coin').anims.coin_spin).toMatchObject({ fps: 12, loop: true });
    expect(list('coin').anims.coin_spin.frames).toHaveLength(8);
    expect(Object.keys(list('stars').frames)).toEqual(expect.arrayContaining(['star_full', 'star_empty', 'star_pop_03']));
    expect(list('stars').anims.star_pop).toMatchObject({ loop: false });
    expect(list('toybox').anims.toybox_loop.frames).toHaveLength(12);
    expect(Object.keys(list('buttons').frames).sort()).toEqual(['basket', 'book', 'hat', 'map', 'medal', 'play'].map((n) => `button_${n}`));
    expect(Object.keys(list('heart').frames)).toEqual(expect.arrayContaining(['heart_full', 'heart_empty']));
    expect(list('heart').anims.heart_beat.frames).toHaveLength(6);
    expect(Object.keys(list('gem').frames).sort()).toEqual(['blue', 'green', 'lilac', 'pink', 'teal'].map((n) => `gem_${n}`));
    expect(list('key').anims.key_spin.frames).toHaveLength(8);
    expect(Object.keys(list('results').frames).sort()).toEqual(['card', 'plinth', 'ribbon', 'window'].map((n) => `results_${n}`));
    expect(list('hand').anims.hand_tap.frames).toHaveLength(4);
    const fx = list('fx');
    for (const c of ['pink', 'yellow', 'blue', 'green', 'lilac', 'orange']) expect(fx.anims[`confetti_${c}`].frames).toHaveLength(4);
    expect([fx.anims.sparkle_twinkle, fx.anims.puff_pop, fx.anims.ring_grow].map((a) => a.frames.length)).toEqual([6, 6, 5]);
    for (const n of ['one', 'two', 'three']) expect(fx.frames[`note_${n}`]).toBeTruthy();
    for (const g of ['coin', 'stars', 'toybox', 'buttons', 'heart', 'gem', 'key', 'fx', 'hand', 'results']) for (const s of ['1x', '2x']) expect(existsSync(pub(`assets/sprites/shared/${g}@${s}.webp`))).toBe(true);
  });
});

describe('toy icons and buttons', () => {
  it('has 24 icons, in palette colours only', () => {
    expect(Object.keys(toyIcons)).toHaveLength(24);
    const pal = new Set<string>(Object.values(PAL));
    for (const [n, s] of Object.entries(toyIcons)) {
      for (const c of s.match(/#[0-9A-Fa-f]{3,8}/g) ?? []) expect(pal.has(c), `${n} ${c}`).toBe(true);
      const doc = new DOMParser().parseFromString(s, 'image/svg+xml');
      expect(doc.querySelector('parsererror'), n).toBeNull();
      expect(s, n).not.toContain('undefined');
    }
  });

  it('makes a button that says what it does and can be pressed', () => {
    const onClick = vi.fn();
    const b = toyButton({ icon: 'map' as ToyIconName, aria: 'Map', kind: 'second', size: 56, onClick });
    expect(b.getAttribute('aria-label')).toBe('Map');
    expect(b.className).toBe('toybtn second s56');
    b.click();
    expect(onClick).toHaveBeenCalledOnce();
  });
});

describe('the loading toy box', () => {
  it('does not flash for a quick load, and always goes away', () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', async () => ({ ok: false, status: 404 }));
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const quick = loadingScreen(document.body);
    quick();
    vi.advanceTimersByTime(1000);
    expect(document.querySelector('.toybox-loading')).toBeNull();
    const slow = loadingScreen(document.body);
    vi.advanceTimersByTime(300);
    expect(document.querySelector('.toybox-loading canvas')).not.toBeNull();
    slow();
    expect(document.querySelector('.toybox-loading')).toBeNull();
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });
});
