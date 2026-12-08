import { describe, expect, it } from 'vitest';
import { item, ITEMS, ROOM_ICONS, ROOM_THINGS, ROOMS } from '../src/games/dream/catalog';

describe('Dream House rooms', () => {
  it('has six rooms, each with a picture tab and its own things', () => {
    expect(ROOMS.map((r) => r.id)).toEqual(['bedroom', 'kitchen', 'lounge', 'bathroom', 'playroom', 'garden']);
    for (const r of ROOMS) {
      expect(ROOM_ICONS[r.id]).toContain('<svg');
      expect(ROOM_THINGS[r.id].length).toBeGreaterThanOrEqual(5);
      for (const k of ROOM_THINGS[r.id]) expect(item(k), `${r.id}: ${k}`).toBeTruthy();
    }
  });
  it('every piece of furniture has a unique id and builds', () => {
    expect(new Set(ITEMS.map((i) => i.id)).size).toBe(ITEMS.length);
    expect(ITEMS.length).toBeGreaterThanOrEqual(38);
    for (const d of ITEMS) expect(d.build('#FF0000').children.length, d.id).toBeGreaterThan(0);
  });
});
