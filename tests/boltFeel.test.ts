import { describe, expect, it } from 'vitest';
import { edge, headSlide, ledgeNudge, type Block } from '../src/games/platformer/feel';

const box: Block = { x: 0, y: 2, z: 0, w: 4, d: 4, h: 1, round: false };
const stone: Block = { x: 0, y: 2, z: 0, w: 4, d: 4, h: 1, round: true };
const falling = { x: -3, y: -5, z: 0 };

describe('ledge nudge', () => {
  it('puts a jump that just missed onto the edge, a little way in', () => {
    for (const b of [box, stone]) {
      const to = ledgeNudge(b, { x: 2.5, y: 1.85, z: 0 }, falling)!;
      expect(to.y).toBe(2);
      expect(to.x).toBeCloseTo(1.7);
    }
  });
  it('does nothing for a real miss', () => {
    expect(ledgeNudge(box, { x: 2.5, y: 1.7, z: 0 }, falling)).toBeNull(); // too low
    expect(ledgeNudge(box, { x: 2.8, y: 1.9, z: 0 }, falling)).toBeNull(); // too far
    expect(ledgeNudge(box, { x: 2.5, y: 1.9, z: 0 }, { ...falling, y: 3 })).toBeNull(); // still going up
  });
  it('never pulls Bolt back when he steps off', () => {
    expect(ledgeNudge(box, { x: 2.4, y: 1.95, z: 0 }, { x: 4, y: -1, z: 0 })).toBeNull();
    expect(ledgeNudge(box, { x: 2.4, y: 1.95, z: 0 }, { x: 0, y: -1, z: 0 })).toBeNull();
  });
});

describe('a bumped head', () => {
  it('slides round an edge it only clips', () => {
    const s = headSlide(box, { x: 2.2, y: 1, z: 0 })!;
    expect(edge(box, 2.2 + s.x, 0).out).toBeGreaterThan(0.36);
    expect(headSlide(box, { x: 1, y: 1, z: 0 })).toBeNull(); // right underneath: the jump stops
    expect(headSlide(box, { x: 2.2, y: 0.2, z: 0 })).toBeNull(); // not there yet
  });
});
