import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { bossOf } from '../src/games/platformer/bosses';
import { createBigBuzz, eight, FLOWER_UP, round } from '../src/games/platformer/bosses/bigBuzz';
import { bigBuzz } from '../src/games/platformer/bosses/buzzModel';
import { ALL_LEVELS, levelById } from '../src/games/platformer/levels';
import { BUZZ, WORLD_3 } from '../src/games/platformer/levels/w3';
import { hatModel, HATS } from '../src/games/platformer/looks';
import { daisy, honeycomb, honeySplats, rideBee } from '../src/games/platformer/woodsModels';
import { unlockModel } from '../src/hub/decor3d';
import { newProfile } from '../src/core/save';

/** A pretend player who keeps out of the way, then uses the flower. `bonks`: Bolt Bonks on the way down. */
function fight(o: { easy: boolean; pace?: number; bonks: boolean; still?: boolean; most?: number }) {
  const scene = new THREE.Scene(), said: string[] = [], feet = new THREE.Vector3(0, 0, 9.4), vel = new THREE.Vector3();
  let bolts = 0, hurts = 0, beaten = 0, time = 0, honey = 0, rode = 0, cool = 0;
  let seat: THREE.Vector3 | null = null;
  const boss = createBigBuzz({
    scene, assist: o.easy, pace: o.pace, say: (t) => said.push(t), puff: () => {}, shake: () => {}, spawnGloopy: () => {}, solid: () => {},
    dropBolt: () => bolts++, onBeaten: () => beaten++, effects: [], honey: () => honey++, seat: (s) => { seat = s; },
  });
  const p = { pounding: false, grounded: true, hurt: () => { if (cool <= 0) { hurts++; cool = 1.5; } }, bounce: (v: number) => { vel.y = v; p.grounded = false; p.pounding = false; } };
  const dt = 1 / 60;
  while (!beaten && time < (o.most ?? 240)) {
    time += dt; cool -= dt;
    if (seat) { feet.copy(seat); rode += dt; }
    else {
      const b = boss.position(), i = BUZZ.goo.findIndex((q) => q[0] === b.x && q[2] === b.z), s = BUZZ.springs[i];
      const to = o.still ? (time % 10 < 5 ? [5, 0, 2] : [-5, 0, 2]) : boss.dizzy() ? (p.grounded || vel.y > 6 ? s : BUZZ.goo[i]) : [0, 0, 9.4];
      const dx = to[0] - feet.x, dz = to[2] - feet.z, l = Math.hypot(dx, dz) || 1e-6, go = Math.min(l, 6 * dt);
      feet.x += (dx / l) * go; feet.z += (dz / l) * go;
      if (o.bonks && boss.dizzy() && !p.grounded && vel.y < 0 && l < 0.6) p.pounding = true;
      if (!p.grounded) {
        vel.y -= (vel.y > 0 ? 28 : 36) * dt;
        feet.y += (p.pounding ? -26 : vel.y) * dt;
        if (p.pounding) vel.y = -26;
        if (feet.y <= 0 && vel.y <= 0) { feet.y = 0; p.grounded = true; vel.set(0, 0, 0); p.pounding = false; }
      }
    }
    boss.update(dt, time, feet, vel, p);
  }
  return { time, bolts, hurts, beaten, said, honey, rode };
}

describe('Big Buzz', () => {
  it('on Easy, landing on the goo is enough', () => {
    const r = fight({ easy: true, pace: 0.7, bonks: false });
    expect([r.beaten, r.bolts]).toEqual([1, 24]);
    expect(r.time).toBeLessThan(120);
    expect(r.rode).toBeGreaterThan(5);
    expect(r.said).toContain('My wings! They work!');
  });
  it('on Normal and Hard it takes Bolt Bonks, not landings', () => {
    expect(fight({ easy: false, bonks: false, most: 90 }).beaten).toBe(0);
    for (const pace of [1, 1.2]) expect(fight({ easy: false, pace, bonks: true }).beaten, `pace ${pace}`).toBe(1);
  });
  it('drips honey, and bumps somebody who stands in his way', () => {
    const r = fight({ easy: false, bonks: false, still: true, most: 60 });
    expect(r.honey).toBeGreaterThan(5);
    expect(r.hurts).toBeGreaterThan(0);
  });
  it('the flower goes higher than the goo, and is on the ground, clear of him', () => {
    BUZZ.springs.forEach((s, i) => {
      expect(FLOWER_UP ** 2 / 56).toBeGreaterThan(BUZZ.goo[i][1] + 1);
      expect(Math.hypot(s[0] - BUZZ.rest[0], s[2] - BUZZ.rest[2])).toBeGreaterThan(3.2);
      expect(Math.hypot(s[0], s[2])).toBeLessThan(11);
    });
  });
  it('his figure of eight stays in the clearing, and each round is a little quicker', () => {
    for (let a = 0; a < 7; a += 0.05) expect(eight(a, new THREE.Vector3()).length()).toBeLessThan(9);
    for (const easy of [true, false]) for (const n of [1, 2]) expect(round(n, easy).speed).toBeGreaterThan(round(n - 1, easy).speed);
    for (const n of [0, 1, 2]) expect(round(n, true).rest).toBeGreaterThan(round(n, false).rest);
  });
  it('is about four times as tall as Bolt, and can be sent to any part for checking', () => {
    const m = bigBuzz(BUZZ.goo.map((g) => new THREE.Vector3(...g)));
    expect(new THREE.Box3().setFromObject(m.group).getSize(new THREE.Vector3()).y).toBeGreaterThan(4);
    const beaten = vi.fn(), boss = createBigBuzz({ scene: new THREE.Scene(), assist: false, say: () => {}, puff: () => {}, shake: () => {}, spawnGloopy: () => {}, solid: () => {}, dropBolt: () => {}, onBeaten: beaten, effects: [] });
    boss.skip!(1, true); expect(boss.dizzy()).toBe(true);
    boss.skip!(3);
    for (let i = 0; i < 700; i++) boss.update(1 / 60, i / 60, new THREE.Vector3(0, 0, 9), new THREE.Vector3(), { pounding: false, grounded: true, hurt: () => {}, bounce: () => {} });
    expect(beaten).toHaveBeenCalledTimes(1);
    expect(bossOf(WORLD_3.boss!)!.name).toBe('Big Buzz');
  });
});

describe('Buzzy Woods', () => {
  it('has no grumpy bees: every bee here is a friend', () => {
    for (const l of [...WORLD_3.levels, WORLD_3.boss!, WORLD_3.bonus!]) expect(l.enemies.filter((e) => e.type === 'buzzbee'), l.id).toEqual([]);
    expect(WORLD_3.levels[2].platforms.filter((p) => p.look === 'bee').length).toBeGreaterThan(4);
  });
  it('things to stand on are flat at the top, where the level says', () => {
    const top = (g: THREE.Object3D, r: number) => { g.updateMatrixWorld(true); const hit = new THREE.Raycaster(new THREE.Vector3(r, 5, 0.1), new THREE.Vector3(0, -1, 0)).intersectObject(g, true)[0]; return hit ? hit.point.y : -99; };
    for (const r of [0, 0.7, 1.2]) for (const [name, g] of [['daisy', daisy(4)], ['round comb', honeycomb(4, 4, 1, true)], ['comb', honeycomb(6, 6, 1, false)]] as const) expect(Math.abs(top(g, r)), `${name} at ${r}`).toBeLessThan(0.08);
    expect(Math.abs(top(rideBee(3), 0))).toBeLessThan(0.12);
  });
  it('honey dries up, and only slows Bolt while it is there', () => {
    const h = honeySplats(new THREE.Scene()), feet = new THREE.Vector3(0.2, 1, 0);
    h.add(0, 1, 0, 1, 3); h.frame(1);
    expect([h.under(feet), h.under(new THREE.Vector3(3, 1, 0)), h.under(new THREE.Vector3(0.2, 2, 0))]).toEqual([true, false, false]);
    h.frame(2.5);
    expect(h.under(feet)).toBe(false);
  });
  it("the Queen's Gardener brings a crown, and the one in the shop is still there", () => {
    expect(HATS.find((h) => h.from === 'queengardener')?.price).toBe(0);
    for (const h of HATS) expect(hatModel(h.id), h.id).toBeTruthy();
  });
  it('a beehive comes to town', () => {
    const d = unlockModel('beehive', newProfile('Sam', 'fox'))!, bee = d.obj.children.at(-1)!, x = bee.position.x;
    d.anim!(0.1, 1.5);
    expect(bee.position.x).not.toBe(x);
  });
});

describe('views', () => {
  it('each camera zone is a real box with a sensible view, round somewhere Bolt can stand', () => {
    let n = 0;
    for (const l of ALL_LEVELS) for (const c of l.cameras ?? []) {
      n++;
      const [a, b] = c.box;
      for (const i of [0, 1, 2]) expect(a[i], l.id).toBeLessThan(b[i]);
      expect(c.height).toBeGreaterThan(5); expect(c.back).toBeGreaterThan(8);
      expect(l.platforms.some((p) => p.at.every((v, i) => v >= a[i] && v <= b[i])), l.id).toBe(true);
    }
    expect(n).toBeGreaterThan(3);
    const side = levelById('w1-3')!.platforms.filter((p) => Math.abs(p.at[0]) > 10);
    for (const p of side) expect(levelById('w1-3')!.cameras!.some(({ box: [a, b] }) => p.at.every((v, i) => v > a[i] && v < b[i]))).toBe(true);
  });
});
