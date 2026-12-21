import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { PAL } from '../src/core/palette';
import { coin, star } from '../src/core/shared3d';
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

describe('shared sprites', () => {
  it('has every picture, at both sizes', () => {
    expect(list('coin').anims.coin_spin).toMatchObject({ fps: 12, loop: true });
    expect(list('coin').anims.coin_spin.frames).toHaveLength(8);
    expect(Object.keys(list('stars').frames)).toEqual(expect.arrayContaining(['star_full', 'star_empty', 'star_pop_03']));
    expect(list('stars').anims.star_pop).toMatchObject({ loop: false });
    expect(list('toybox').anims.toybox_loop.frames).toHaveLength(12);
    expect(Object.keys(list('buttons').frames).sort()).toEqual(['basket', 'book', 'hat', 'map', 'medal', 'play'].map((n) => `button_${n}`));
    for (const g of ['coin', 'stars', 'toybox', 'buttons']) for (const s of ['1x', '2x']) expect(existsSync(pub(`assets/sprites/shared/${g}@${s}.webp`))).toBe(true);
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
