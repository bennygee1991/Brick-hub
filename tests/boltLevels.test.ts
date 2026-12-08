import { describe, expect, it } from 'vitest';
import { HUB, LEVELS, type LevelDef, type PlatformDef, type V3 } from '../src/games/platformer/levels';

/** Footprint of a platform, swept over its whole path when it moves. */
function box(p: PlatformDef) {
  const hw = p.w / 2, hd = (p.round ? p.w : p.d ?? p.w) / 2;
  const a = p.at, b = p.move?.to ?? p.at;
  return {
    x0: Math.min(a[0], b[0]) - hw, x1: Math.max(a[0], b[0]) + hw,
    z0: Math.min(a[2], b[2]) - hd, z1: Math.max(a[2], b[2]) + hd,
    yLo: Math.min(a[1], b[1]), yHi: Math.max(a[1], b[1]),
  };
}
const gap = (a: ReturnType<typeof box>, b: ReturnType<typeof box>) =>
  Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.z0 - b.z1, b.z0 - a.z1));
const on = (pt: V3, p: PlatformDef, slack = 0.05) => {
  const q = box(p);
  return pt[0] >= q.x0 - slack && pt[0] <= q.x1 + slack && pt[2] >= q.z0 - slack && pt[2] <= q.z1 + slack;
};

/** Every platform Bolt can stand on, starting from the start spot. */
function reachable(l: LevelDef): Set<number> {
  const boxes = l.platforms.map(box);
  const startI = l.platforms.findIndex((p) => on(l.start, p) && Math.abs(p.at[1] - l.start[1]) < 0.1);
  const seen = new Set<number>([startI]);
  const todo = [startI];
  while (todo.length) {
    const i = todo.pop()!;
    const a = boxes[i];
    const shroomHere = l.mushrooms.some((m) => on(m, l.platforms[i]) && Math.abs(m[1] - a.yHi) < 0.1);
    boxes.forEach((b, j) => {
      if (seen.has(j)) return;
      const rise = b.yLo - a.yHi, g = gap(a, b);
      // Single jump about 2 high / 4.5 long; double jump about 3.4 high. Kept a bit under.
      const ok = rise <= 0 ? g <= 4 : (rise <= 1.8 && g <= 3.5) || (rise <= 3.2 && g <= 2.5) || (shroomHere && rise <= 4.2 && g <= 3);
      if (ok) { seen.add(j); todo.push(j); }
    });
  }
  return seen;
}

const standOn = (l: LevelDef, pt: V3) => l.platforms.some((p) => on(pt, p) && pt[1] >= box(p).yLo - 0.05 && pt[1] <= box(p).yHi + 0.05);

describe("Bolt's Big Rescue levels", () => {
  for (const l of LEVELS.filter((x) => !x.boss)) {
    describe(l.name, () => {
      const r = reachable(l);
      it('every platform can be reached from the start', () => {
        // Platforms below the ground line are far-off scenery islands.
        const missing = l.platforms.map((p, i) => (r.has(i) || p.at[1] < 0 ? null : p.at)).filter(Boolean);
        expect(missing).toEqual([]);
      });
      it('Tinkerbots, checkpoints and the finish stand on a platform', () => {
        for (const pt of [...l.tinkerbots.map((t) => t.at), ...l.checkpoints, l.finish!]) expect(standOn(l, pt), JSON.stringify(pt)).toBe(true);
      });
      it('the gear floats above a platform', () => {
        const g = l.gear!;
        expect(l.platforms.some((p) => on(g, p) && g[1] - box(p).yHi > 0.5 && g[1] - box(p).yHi < 2)).toBe(true);
      });
      it('bolts float within jumping height of a platform', () => {
        const bad = l.bolts.filter((b) => !l.platforms.some((p) => on(b, p, 1.2) && b[1] - box(p).yLo > -0.2 && b[1] - box(p).yHi < 3.6)
          && !l.mushrooms.some((m) => Math.hypot(b[0] - m[0], b[2] - m[2]) < 2 && b[1] - m[1] < 6));
        expect(bad).toEqual([]);
      });
      it('three Tinkerbots with ids no other level uses', () => {
        expect(l.tinkerbots).toHaveLength(3);
        const all = LEVELS.flatMap((x) => x.tinkerbots.map((t) => t.id));
        expect(new Set(all).size).toBe(all.length);
      });
    });
  }
  it('every level has a door in the workshop', () => {
    expect(LEVELS.map((l) => l.id).sort()).toEqual((HUB.pads ?? []).map((p) => p.id).sort());
  });
});
