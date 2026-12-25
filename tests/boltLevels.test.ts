import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { loadRapier } from '../src/core/physics';
import type { Platform } from '../src/games/platformer/mechanics';
import { box, floors, gap, lost, over, reach, standsOn } from './boltReach';
import { ALL_LEVELS, doorNumber, HUB, isBonus, levelBefore, levelById, LEVELS, themeOf, WORLDS, worldLevels, type LevelDef } from '../src/games/platformer/levels';

const alongLine = (a: number[], b: number[], p: number[]) => {
  const d = a.map((v, i) => b[i] - v), k = Math.max(0, Math.min(1, d.reduce((n, v, i) => n + v * (p[i] - a[i]), 0) / d.reduce((n, v) => n + v * v, 0)));
  return Math.hypot(...a.map((v, i) => v + d[i] * k - p[i]));
};
const levels = WORLDS.flatMap((w) => [...w.levels, ...(w.bonus ? [w.bonus] : [])]);

describe("Bolt's Big Rescue levels", () => {
  for (const l of levels) {
    describe(l.name, () => {
      it('every platform, Tinkerbot, checkpoint and button, the gear and the finish can be reached, with no gadgets', () => {
        expect(lost(l)).toEqual([]);
        expect([l.gear, l.finish].every(Boolean)).toBe(true);
      });
      it('its gadget secrets need the gadget', () => {
        for (const s of l.gadgetSpots ?? []) {
          const there = (o: Parameters<typeof reach>[1]) => [...reach(l, o).got].some((f) => standsOn(s.at, f.box));
          expect([there({}), there({ gadget: s.gadget })], `${l.name}: the ${s.gadget} secret at ${s.at}`).toEqual([false, true]);
        }
      });
      it('bolts float within jumping height of a platform', () => {
        const all = floors(l).map((f) => f.box);
        const bad = l.bolts.filter((b) => !all.some((q) => over(b, q, 1.2) && b[1] - q.yLo > -0.2 && b[1] - q.yHi < 3.6)
          // or on the way up from something bouncy, up a fan, or along a bubble's way
          && !(l.kit ?? []).some((k) => ((k.type === 'spring' || k.type === 'fan') && Math.hypot(b[0] - k.at[0], b[2] - k.at[2]) < 2 && b[1] - k.at[1] < 7) || (k.type === 'bubble' && alongLine(k.from, k.to, b) < 1.5))
          && !l.mushrooms.some((m) => Math.hypot(b[0] - m[0], b[2] - m[2]) < 2 && b[1] - m[1] < 6));
        expect(bad).toEqual([]);
      });
      it('three Tinkerbots (one in a bonus level) with ids no other level uses', () => {
        expect(l.tinkerbots).toHaveLength(isBonus(l) ? 1 : 3);
        const all = ALL_LEVELS.flatMap((x) => x.tinkerbots.map((t) => t.id));
        expect(new Set(all).size).toBe(all.length);
      });
    });
  }
  it("nobody meets Baron Gloop without a Bolt Bonk: Rolling Ridge can't be finished without its bridge", () => {
    const l = levelById('w1-3')!;
    expect(lost(l)).toEqual([]);
    expect(lost({ ...l, kit: l.kit!.filter((k) => k.type !== 'button') }).join()).toContain("Rolling Ridge (w1-3): can't get to the finish");
    expect(l.kit).toContainEqual(expect.objectContaining({ type: 'button', mode: 'bonk' }));
    // Much further than the longest double jump (about 9)
    expect(gap(box(l.platforms.find((p) => p.at[2] === -41)!), box(l.platforms.find((p) => p.at[2] === -65)!))).toBeGreaterThan(12);
  });
  it('says what is wrong, where: each new piece carries Bolt only as far as it should', () => {
    const at = (kit: LevelDef['kit'], y: number, z: number): LevelDef => ({ ...levels[0], name: 'Try', id: 'try', start: [0, 0, 0], platforms: [{ at: [0, 0, 0], w: 6 }, { at: [0, y, z], w: 4 }], kit, tinkerbots: [{ id: 'sam', colour: '#fff', tool: 'can', at: [0, y, z] }], checkpoints: [], mushrooms: [], bolts: [], gear: undefined, finish: undefined });
    const ok = (l: LevelDef, o = {}) => !lost(l, o).some((x) => x.includes('Tinkerbot'));
    expect(lost(at([], 5, -6))).toEqual(["Try (try): can't get to the Tinkerbot sam at 0, 5, -6", "Try (try): can't get to the platform at 0, 5, -6"]);
    expect([ok(at([{ type: 'spring', at: [0, 0, -2] }], 6, -7)), ok(at([{ type: 'spring', at: [0, 0, -2] }], 6.5, -7))]).toEqual([true, false]);
    expect([ok(at([{ type: 'fan', at: [0, 0, -2], dir: [0, 1, 0], reach: 9, r: 1, strength: 5 }], 6, -7)), ok(at([{ type: 'fan', at: [0, 0, -2], dir: [1, 0, 0], reach: 9, r: 1, strength: 5 }], 6, -7))]).toEqual([true, false]);
    expect(ok(at([{ type: 'bubble', from: [0, 1.2, -3.6], to: [0, 9, -20] }], 8, -20))).toBe(true);
    const clouds: LevelDef['kit'] = [{ type: 'cloudPuff', at: [0, 0, -7], w: 3 }, { type: 'cloudPuff', at: [0, 0, -12], w: 3 }];
    expect([ok(at(clouds, 0, -17)), ok(at(clouds, 0, -17), { clouds: false })]).toEqual([true, false]);
    const lift = { type: 'lift' as const, at: [0, 0, -5] as [number, number, number], to: [0, 8, -5] as [number, number, number], w: 3, d: 3, listen: 'go' };
    expect([ok(at([lift, { type: 'button', at: [0, 0, 0], id: 'go', mode: 'step' }], 8, -9)), ok(at([lift, { type: 'button', at: [0, 8, -9], id: 'go', mode: 'step' }], 8, -9))]).toEqual([true, false]);
    expect(lost(at([{ type: 'gate', at: [0, 0, 1], w: 3, h: 2, listen: 'g' }, { type: 'button', at: [0, 0, -1], id: 'g', mode: 'step' }], 0, -4)).join()).toContain('in front of the gate "g"');
  });
  it('on Easy no level relies on a cloud that fades: every one of them stays put', async () => {
    const { createKit, CLOUD } = await import('../src/games/platformer/mechanics');
    const R = await loadRapier();
    for (const l of levels) {
      const clouds = (l.kit ?? []).filter((k) => k.type === 'cloudPuff'), made: Platform[] = [];
      const world = new R.World({ x: 0, y: 0, z: 0 });
      const kit = createKit(clouds, { scene: new THREE.Scene(), R, world, easy: true, pace: 1, sfx: () => {}, puff: () => {}, addBouncer: () => {}, addPlatform: (def, mesh) => {
        const body = world.createRigidBody(R.RigidBodyDesc.fixed()), pos = new THREE.Vector3(...def.at);
        const p: Platform = { def, mesh, body, collider: world.createCollider(R.ColliderDesc.ball(1), body), pos, from: pos, to: pos, delta: new THREE.Vector3(), moving: false };
        made.push(p);
        return p;
      } });
      for (const p of made) kit.stand(p, p.pos);
      for (let t = 0; t < CLOUD.stays * 2; t += 0.1) { kit.before(0.1); expect(made.filter((p) => p.gone), l.name).toEqual([]); }
      expect(made).toHaveLength(clouds.length);
    }
  });
  it('worlds hold their own levels, with the ids that saves and boards use', () => {
    expect(LEVELS.map((l) => l.id)).toEqual(['w1-1', 'w1-2', 'w1-3', 'w1-boss', 'w2-1', 'w2-2', 'w2-3', 'w2-boss', 'w3-1', 'w3-2', 'w3-3', 'w3-boss']);
    for (const w of WORLDS) {
      for (const l of worldLevels(w)) expect(l.id.startsWith(`${w.id}-`), l.id).toBe(true);
      expect(w.levels.map(doorNumber)).toEqual(w.levels.map((_, i) => i + 1));
      expect(w.levels.some((l) => l.boss)).toBe(false);
      if (w.boss) expect([!!w.boss.boss, doorNumber(w.boss)]).toEqual([true, 0]);
    }
  });
  it('a bonus level has nothing grumpy in it, no door number, and nothing waits on it', () => {
    for (const w of WORLDS) if (w.bonus) {
      expect([w.bonus.enemies.length, doorNumber(w.bonus), levelBefore(w.bonus.id), LEVELS.includes(w.bonus)]).toEqual([0, 0, undefined, false]);
      expect(levelById(`${w.id}-bonus`)).toBe(w.bonus);
      expect(themeOf(w.bonus)).toBe(w.theme);
    }
  });
  it('every level but a boss has a time of Pip\'s to beat', () => {
    for (const l of ALL_LEVELS) expect(l.boss ? !l.pipTime : l.pipTime! >= 40 && l.pipTime! <= 100, l.id).toBe(true);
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
