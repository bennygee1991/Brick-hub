import { describe, expect, it, vi } from 'vitest';
import { createHearts } from '../src/games/platformer/hearts';

/** Timers that only run when told. */
const setup = (max = 3) => {
  const waiting: (() => void)[] = [];
  const onChange = vi.fn(), onOut = vi.fn();
  const h = createHearts({ max, onChange, onOut, timers: { after: (_s, fn) => { waiting.push(fn); return () => {}; } } });
  return { h, onChange, onOut, later: () => waiting.splice(0).forEach((f) => f()), waiting };
};

describe("Bolt's hearts", () => {
  it('last heart lost to a bump, then a fall straight after: one heart, one pop back', () => {
    const { h, onOut, later } = setup();
    h.lose('bump'); h.lose('fall');
    const before = h.lost;
    expect(h.now).toBe(1);
    expect(h.lose('bump')).toBe(true);
    h.lose('fall'); h.lose('fall'); h.lose('bump');
    expect(h.lost).toBe(before + 1);
    expect(onOut).not.toHaveBeenCalled();
    later();
    expect(onOut).toHaveBeenCalledOnce();
    expect([h.now, h.recovering]).toEqual([3, false]);
  });

  it('a fall with the last heart pops back at once', () => {
    const { h, onOut, waiting } = setup(1);
    expect(h.lose('fall')).toBe(true);
    expect(onOut).toHaveBeenCalledOnce();
    expect(waiting).toHaveLength(0);
    expect(h.now).toBe(1);
  });

  it('counts again after popping back, and tells the screen every change', () => {
    const { h, onChange, later } = setup(2);
    h.lose('bump'); h.lose('bump'); later(); h.lose('fall');
    expect(onChange.mock.calls.map(([n]) => n)).toEqual([1, 0, 2, 1]);
    expect(h.lost).toBe(3);
  });

  it('a checkpoint fills them up, but not while tumbling', () => {
    const { h, later } = setup(2);
    h.lose('bump'); h.refill();
    expect(h.now).toBe(2);
    h.lose('bump'); h.lose('bump'); h.refill();
    expect(h.now).toBe(0);
    later();
    expect(h.now).toBe(2);
  });
});
