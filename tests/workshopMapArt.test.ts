// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { shelfEl, wallEl } from '../src/homework/workshop/mapArt';

const dir = resolve(__dirname, '../public/assets/sprites/homework');
const list = (n: string) => JSON.parse(readFileSync(`${dir}/${n}.json`, 'utf8')) as { frames: Record<string, { w: number; h: number }> };
afterEach(() => { vi.unstubAllGlobals(); vi.restoreAllMocks(); });

describe('the workshop behind the map', () => {
  it('keeps the plain wall and drawn gears when the pictures do not load', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    vi.stubGlobal('fetch', () => Promise.reject(new Error('offline')));
    const wall = wallEl(), shelf = shelfEl();
    await new Promise((r) => setTimeout(r, 20));
    expect(wall.querySelectorAll('.tw-gears svg')).toHaveLength(4);
    expect(wall.querySelector('canvas')).toBeNull();
    expect(shelf.childElementCount).toBe(0);
    expect(wall.getAttribute('aria-hidden')).toBe('true');
    // The Light-up Wall is .tw-wall: sharing its name would let nobody tap it
    expect(wall.classList.contains('tw-wall')).toBe(false);
  });
  it('has a wall big enough for a tablet, a shelf and four gears', () => {
    const w = list('workshop_map').frames.map_wall;
    expect(w.w).toBeGreaterThanOrEqual(2000);
    expect(w.w / w.h).toBeCloseTo(16 / 9, 1);
    expect(Object.keys(list('workshop_map_bits').frames).sort()).toEqual(['map_gear_0', 'map_gear_1', 'map_gear_2', 'map_gear_3', 'map_shelf']);
  });
});
