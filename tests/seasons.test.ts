import { describe, expect, it } from 'vitest';
import { seasonOf, weatherOf, weatherFx } from '../src/hub/seasons';

describe('Seasons and weather in Brick Town', () => {
  it('follows the real date', () => {
    expect(seasonOf(new Date('2026-12-18T12:00:00Z'))).toBe('winter');
    expect(seasonOf(new Date('2027-02-10T12:00:00Z'))).toBe('winter');
    expect(seasonOf(new Date('2027-04-10T12:00:00Z'))).toBe('spring');
    expect(seasonOf(new Date('2027-07-10T12:00:00Z'))).toBe('summer');
    expect(seasonOf(new Date('2027-10-10T12:00:00Z'))).toBe('autumn');
  });

  it('every tablet gets the same weather for the same three hours, and it fits the season', () => {
    const a = new Date('2026-12-18T09:05:00Z'), b = new Date('2026-12-18T10:55:00Z');
    expect(weatherOf(a)).toBe(weatherOf(b));
    const seen = new Set<string>();
    for (let d = 0; d < 60; d++) {
      const t = new Date(Date.UTC(2026, 11, 1 + d, 13));
      const w = weatherOf(t);
      expect(['snow', 'clear', 'rain']).toContain(w);
      seen.add(w);
    }
    expect(seen.has('snow')).toBe(true);
    for (let d = 0; d < 30; d++) expect(['leaves', 'rain', 'clear']).toContain(weatherOf(new Date(Date.UTC(2027, 9, 1 + d, 13))));
  });

  it('clear weather draws nothing; snow is one small cloud of points that keeps falling', () => {
    expect(weatherFx('clear', false).object).toBeNull();
    const fx = weatherFx('snow', true);
    const pos = fx.object!.geometry.getAttribute('position');
    expect(pos.count).toBeLessThanOrEqual(300);
    const before = pos.getY(0);
    fx.update(0.1, 1, { x: 0, y: 0, z: 0 } as never);
    expect(pos.getY(0)).not.toBe(before);
    fx.dispose();
  });
});
