import { describe, expect, it } from 'vitest';
import { PAL } from '../src/core/palette';
import { regionSvg } from '../src/homework/quest/art';
import { REGIONS } from '../src/homework/quest/regions';
import { planetSvg } from '../src/homework/rocket/art';
import { PLANETS } from '../src/homework/rocket/planets';
import { machineSvg } from '../src/homework/workshop/art';
import { MACHINES } from '../src/homework/workshop/machines';
import { mix } from '../src/homework/worlds/locked';

const colours = (svg: string) => new Set([...svg.matchAll(/#[0-9A-Fa-f]{6}\b/g)].map((m) => m[0].toUpperCase()));
const sat = (hex: string) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return Math.max(...c) - Math.min(...c); };
const PLACES = [
  ...PLANETS.map((p) => ({ id: p.id, look: p.look as string[], art: (l: boolean) => planetSvg(p, l) })),
  ...REGIONS.map((p) => ({ id: p.id, look: p.look as string[], art: (l: boolean) => regionSvg(p, l) })),
  ...MACHINES.map((p) => ({ id: p.id, look: p.look as string[], art: (l: boolean) => machineSvg(p, l) })),
];

describe('places that are still locked', () => {
  it('keep their own colours, paler, and wear a butter padlock (a wooden one on Maths Quest\'s boards)', () => {
    for (const p of PLACES) {
      const open = colours(p.art(false)), shut = colours(p.art(true));
      expect(p.art(true), p.id).toContain('nr-lock');
      expect(p.art(false), p.id).not.toContain('nr-lock');
      expect(shut.has((REGIONS as { id: string }[]).some((x) => x.id === p.id) ? PAL.oak : PAL.butter), p.id).toBe(true);
      expect(open.has(p.look[0]) && shut.has(mix(p.look[0], PAL.cream, 0.55)), p.id).toBe(true);
    }
  });
  it('each world is far from grey', () => {
    for (const set of [PLANETS, REGIONS, MACHINES]) {
      const s = set.map((p) => sat(mix(p.look[0], PAL.cream, 0.55)));
      expect(s.reduce((a, b) => a + b, 0) / s.length).toBeGreaterThan(35);
    }
  });
});

describe('mix', () => {
  it('goes from the first colour to the second', () => {
    expect([mix('#000000', '#FFFFFF', 0), mix('#000000', '#FFFFFF', 0.5), mix('#000000', '#FFFFFF', 1)]).toEqual(['#000000', '#808080', '#FFFFFF']);
  });
});
