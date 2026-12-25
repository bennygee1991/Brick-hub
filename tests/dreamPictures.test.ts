import fs from 'node:fs';
import { describe, expect, it } from 'vitest';
import { FLOOR_ICON, PAINT_ICON, ROOM_ICONS, ROOMS } from '../src/games/dream/catalog';
import { openPresent } from '../src/games/dream/present';

const frames = JSON.parse(fs.readFileSync('public/assets/sprites/dream/bits.json', 'utf8')).frames as Record<string, unknown>;

describe('Dream House pictures', () => {
  it('has a Blender picture for the present and for everything that floats up', () => {
    for (const k of ['gift_base', 'gift_lid', ...['heart', 'star', 'bubble', 'note', 'puff', 'drop', 'zed'].map((x) => `fx_${x}`)]) expect(frames[k], k).toBeTruthy();
  });

  it('a present is a drawing with a lid that comes off, until its pictures arrive', () => {
    const root = document.createElement('div');
    const close = openPresent(root, 'set:space', () => {});
    const box = root.querySelector('.gift')!;
    expect(box.querySelectorAll('.base rect').length).toBe(2);
    expect(box.querySelector('.lid path')).toBeTruthy();
    (box as HTMLElement).click(); (box as HTMLElement).click();
    expect(box.classList.contains('open')).toBe(false);
    (box as HTMLElement).click();
    expect(box.classList.contains('open')).toBe(true);
    close();
    expect(root.childElementCount).toBe(0);
  });

  it('every room has an icon with an ink outline and nothing to read', () => {
    for (const s of [...ROOMS.map((r) => ROOM_ICONS[r.id]), PAINT_ICON, FLOOR_ICON]) {
      expect(s).toContain('stroke="#23324A"');
      expect(s).not.toContain('<text');
    }
  });
});
