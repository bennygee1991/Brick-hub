import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import { BOSSES, bossOf } from '../src/games/platformer/bosses';
import { booped, createBubbleBlower, round } from '../src/games/platformer/bosses/bubbleBlower';
import { levelById, WORLDS } from '../src/games/platformer/levels';
import { BLOWER } from '../src/games/platformer/levels/w2';

/** A pretend player with simple jumps. `hops` jumps when a bubble is near; `bonks` does a Bolt Bonk on the way down. */
function fight(o: { easy: boolean; pace?: number; bonks: boolean; hops: boolean; most?: number }) {
  const scene = new THREE.Scene(), said: string[] = [], feet = new THREE.Vector3(3.4, 0, 9.4), vel = new THREE.Vector3();
  let bolts = 0, hurts = 0, beaten = 0, time = 0;
  const boss = createBubbleBlower({
    scene, assist: o.easy, pace: o.pace, say: (t) => said.push(t), puff: () => {}, shake: () => {}, spawnGloopy: () => {}, solid: () => {},
    dropBolt: () => bolts++, onBeaten: () => beaten++, effects: [],
  });
  const p = { pounding: false, grounded: true, hurt: () => { hurts++; }, bounce: (v: number) => { vel.y = v; p.grounded = false; p.pounding = false; } };
  const dt = 1 / 60;
  const floorAt = () => (BLOWER.buttons.some((b) => Math.hypot(feet.x - b[0], feet.z - b[2]) < 1.3) && feet.y > 2.2 ? 2.5 : 0);
  while (!beaten && time < (o.most ?? 240)) {
    time += dt;
    const bubbles = scene.children.filter((c) => (c as THREE.Mesh).geometry?.type === 'SphereGeometry' && c.visible);
    if (boss.dizzy()) {
      // To the spring; once in the air, over to the button
      const b = boss.position(), i = BLOWER.buttons.findIndex((q) => q[0] === b.x && q[2] === b.z), s = BLOWER.springs[i], to = p.grounded ? s : BLOWER.buttons[i];
      const dx = to[0] - feet.x, dz = to[2] - feet.z, l = Math.hypot(dx, dz) || 1e-6, go = Math.min(l, 6 * dt);
      feet.x += (dx / l) * go; feet.z += (dz / l) * go;
      if (o.bonks && !p.grounded && vel.y < 0 && l < 0.5) p.pounding = true;
    } else if (p.grounded && Math.hypot(feet.x - 5, feet.z - 6) > 0.3) {
      // Out in the open, where the stands are no shelter
      const l = Math.hypot(5 - feet.x, 6 - feet.z); feet.x += ((5 - feet.x) / l) * 6 * dt; feet.z += ((6 - feet.z) / l) * 6 * dt;
    } else if (o.hops && p.grounded && bubbles.some((b) => Math.hypot(b.position.x - feet.x, b.position.z - feet.z) < 1.9)) { vel.y = 10.5; p.grounded = false; }
    if (!p.grounded) {
      if (!boss.dizzy()) { feet.x += vel.x * dt; feet.z += vel.z * dt; }
      vel.y -= (vel.y > 0 ? 28 : 36) * dt;
      feet.y += (p.pounding ? -26 : vel.y) * dt;
      const f = floorAt();
      if (feet.y <= f && vel.y <= 0) { feet.y = f; p.grounded = true; vel.set(0, 0, 0); if (p.pounding) { boss.onPound(feet); p.pounding = false; } }
    } else if (feet.y > floorAt()) p.grounded = false;
    boss.update(dt, time, feet, vel, p);
  }
  return { time, bolts, hurts, beaten, said };
}

describe("Gloop's Bubble Blower", () => {
  it('on Easy, landing on the buttons is enough, and it is over well inside four minutes', () => {
    const r = fight({ easy: true, pace: 0.7, bonks: false, hops: false });
    expect(r.beaten).toBe(1);
    expect(r.time).toBeLessThan(120);
    expect(r.bolts).toBe(24);
    expect(r.said).toContain("It's off! Cloudberry Hills is free!");
  });
  it('on Normal it takes Bolt Bonks, not landings', () => {
    expect(fight({ easy: false, bonks: false, hops: true, most: 90 }).beaten).toBe(0);
    const r = fight({ easy: false, bonks: true, hops: true });
    expect([r.beaten, r.bolts]).toEqual([1, 24]);
  });
  it('its bubbles really do bump somebody who never jumps, and can be jumped', () => {
    const still = fight({ easy: false, bonks: true, hops: false }), hops = fight({ easy: false, bonks: true, hops: true });
    expect(still.hurts).toBeGreaterThan(3);
    expect(hops.hurts).toBeLessThan(still.hurts / 2);
  });
  it('one plain jump clears a bubble, with time to spare for small thumbs', () => {
    for (const easy of [true, false]) for (const n of [0, 1, 2]) {
      const r = round(n, easy), v = r.speed * (easy ? 0.7 : 1), clear: number[] = [];
      // Jump when it is `from` away and see whether it ever touches him
      for (let from = 0.6; from < 4; from += 0.02) {
        let y = 0, up = 10.5, hit = false;
        for (let t = 0; t < 0.8; t += 1 / 60) { up -= (up > 0 ? 28 : 36) / 60; y = Math.max(0, y + up / 60); hit ||= booped(new THREE.Vector3(0, y, 0), new THREE.Vector3(from - v * t, 0, 0), r.size, easy); }
        if (!hit && from < v * 0.7) clear.push(from);
      }
      expect((clear.at(-1)! - clear[0]) / v, `${easy ? 'Easy' : 'Normal'}, round ${n + 1}`).toBeGreaterThan(0.15);
    }
  });
  it('gets a little quicker each round, and Easy is slower with bigger bubbles', () => {
    for (const easy of [true, false]) for (const n of [1, 2]) { expect(round(n, easy).speed).toBeGreaterThan(round(n - 1, easy).speed); expect(round(n, easy).every).toBeLessThan(round(n - 1, easy).every); }
    for (const n of [0, 1, 2]) { expect(round(n, true).speed * 0.7).toBeLessThan(round(n, false).speed); expect(round(n, true).size).toBeGreaterThan(round(n, false).size); }
  });
  it('can be sent straight to any part of the fight, for checking', () => {
    const beaten = vi.fn(), boss = createBubbleBlower({ scene: new THREE.Scene(), assist: false, say: () => {}, puff: () => {}, shake: () => {}, spawnGloopy: () => {}, solid: () => {}, dropBolt: () => {}, onBeaten: beaten, effects: [] });
    boss.skip!(1, true); expect([boss.dizzy(), boss.position().x]).toEqual([true, BLOWER.buttons[1][0]]);
    boss.skip!(2); expect(boss.dizzy()).toBe(false);
    boss.skip!(3);
    for (let i = 0; i < 500; i++) boss.update(1 / 60, i / 60, new THREE.Vector3(0, 0, 9), new THREE.Vector3(), { pounding: false, grounded: true, hurt: () => {}, bounce: () => {} });
    expect(beaten).toHaveBeenCalledTimes(1);
  });
});

it('every boss level has its words, and each spring is on the island and clear of its button', () => {
  for (const w of WORLDS) if (w.boss) expect(bossOf(w.boss)!.won.length).toBeGreaterThan(5);
  expect(bossOf(levelById('w1-1'))).toBeUndefined();
  expect(BOSSES.gloop.name).toBe('Baron Gloop');
  BLOWER.springs.forEach((s, i) => { expect(Math.hypot(s[0], s[2])).toBeLessThan(11); expect(Math.hypot(s[0] - BLOWER.buttons[i][0], s[2] - BLOWER.buttons[i][2])).toBeGreaterThan(2.4); });
});
