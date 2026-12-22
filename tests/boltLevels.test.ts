import { describe, expect, it } from 'vitest';
import { doorNumber, HUB, levelBefore, levelById, LEVELS, themeOf, WORLDS, worldLevels, type LevelDef, type PlatformDef, type V3 } from '../src/games/platformer/levels';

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
  // A bridge is there once its button can be reached
  const bridges = (l.kit ?? []).flatMap((k) => (k.type === 'bridge' ? [k] : []));
  const boxes = [...l.platforms, ...bridges.map((b) => ({ at: b.at, w: b.w, d: b.d }))].map(box);
  const opens = (j: number, on_: Set<number>) => {
    const b = bridges[j - l.platforms.length];
    return !b || (l.kit ?? []).some((k) => k.type === 'button' && k.id === b.listen && l.platforms.some((p, i) => on_.has(i) && on(k.at, p) && Math.abs(k.at[1] - p.at[1]) < 0.1));
  };
  const startI = l.platforms.findIndex((p) => on(l.start, p) && Math.abs(p.at[1] - l.start[1]) < 0.1);
  const seen = new Set<number>([startI]);
  const todo = [startI];
  while (todo.length) {
    const i = todo.pop()!;
    const a = boxes[i];
    const shroomHere = i < l.platforms.length && l.mushrooms.some((m) => on(m, l.platforms[i]) && Math.abs(m[1] - a.yHi) < 0.1);
    boxes.forEach((b, j) => {
      if (seen.has(j) || !opens(j, seen)) return;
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
  for (const l of WORLDS.flatMap((w) => [...w.levels, ...(w.bonus ? [w.bonus] : [])])) {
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
        const floors: PlatformDef[] = [...l.platforms, ...(l.kit ?? []).flatMap((k) => (k.type === 'bridge' ? [{ at: k.at, w: k.w, d: k.d }] : []))];
        const bad = l.bolts.filter((b) => !floors.some((p) => on(b, p, 1.2) && b[1] - box(p).yLo > -0.2 && b[1] - box(p).yHi < 3.6)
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
  it("nobody meets Baron Gloop without a Bolt Bonk: Rolling Ridge can't be finished without its bridge", () => {
    const l = levelById('w1-3')!, open = reachable(l), shut = reachable({ ...l, kit: l.kit!.filter((k) => k.type !== 'button') });
    const flag = l.platforms.findIndex((p) => on(l.finish!, p));
    expect([open.has(flag), shut.has(flag)]).toEqual([true, false]);
    expect(l.kit).toContainEqual(expect.objectContaining({ type: 'button', mode: 'bonk' }));
    // Much further than the longest double jump (about 9)
    expect(gap(box(l.platforms.find((p) => p.at[2] === -41)!), box(l.platforms.find((p) => p.at[2] === -65)!))).toBeGreaterThan(12);
  });
  it('worlds hold their own levels, with the ids that saves and boards use', () => {
    expect(LEVELS.map((l) => l.id)).toEqual(['w1-1', 'w1-2', 'w1-3', 'w1-boss', 'w2-1', 'w2-2', 'w2-3']);
    for (const w of WORLDS) {
      for (const l of worldLevels(w)) expect(l.id.startsWith(`${w.id}-`), l.id).toBe(true);
      expect(w.levels.map(doorNumber)).toEqual(w.levels.map((_, i) => i + 1));
      expect(w.levels.some((l) => l.boss)).toBe(false);
      if (w.boss) expect([w.boss.boss, doorNumber(w.boss)]).toEqual([true, 0]);
    }
  });
  it('each opens after the one before, and a world after the last of the world before', () => {
    expect(LEVELS.map((l) => levelBefore(l.id)?.id)).toEqual([undefined, ...LEVELS.slice(0, -1).map((l) => l.id)]);
    expect(themeOf(HUB)).toBe(WORLDS[0].theme);
    expect(themeOf(levelById('w2-1')!)).toBe(WORLDS[1].theme);
  });
  it('every level has a door in the workshop', () => {
    expect(LEVELS.map((l) => l.id).sort()).toEqual((HUB.pads ?? []).map((p) => p.id).sort());
  });
});
