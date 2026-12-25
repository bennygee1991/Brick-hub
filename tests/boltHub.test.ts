import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import type { Profile } from '../src/core/types';
import { nextPad, nextStop, spotLine } from '../src/games/platformer/hub';
import { HUB, ISLAND, LEVELS, SOON, WORLDS, type V3 } from '../src/games/platformer/levels';
import { robot } from '../src/games/platformer/models';
import { levelProgress, progress } from '../src/games/platformer/progress';
import { crowd, fuse } from '../src/games/platformer/robots';

const child = (...done: string[]) => {
  const p = { id: 'fixture', name: 'Sam', games: {} } as unknown as Profile;
  for (const id of done) levelProgress(p, id).done = true;
  return p;
};
const ids = LEVELS.map((l) => l.id);
const far = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[2] - b[2]);

describe('Workshop Island', () => {
  it('the arrow points at the one next door, for a new, a part-way and a finished save', () => {
    expect(nextPad(child())?.id).toBe(ids[0]);
    for (let i = 1; i < ids.length; i++) expect(nextPad(child(...ids.slice(0, i)))?.id).toBe(ids[i]);
    expect(nextPad(child(...ids))).toBeNull();
  });

  it('a new player is sent to practise a Bolt Bonk before Baron Gloop, once', () => {
    const p = child('w1-1', 'w1-2');
    expect(nextStop(p)?.id).toBe('w1-3');
    levelProgress(p, 'w1-3').done = true;
    expect(nextStop(p)?.id).toBe('practice');
    progress(p).seen.bonkPractice = true;
    expect(nextStop(p)?.id).toBe('w1-boss');
    expect(nextStop(child(...ids.slice(0, 4)))?.id).toBe('w2-1');
    expect(nextStop(child(...ids))).toBeNull();
  });

  it('every door and stall is on the island, with room between them', () => {
    const all = [...HUB.pads!, ...HUB.spots!];
    for (const a of all) {
      expect(Math.hypot(a.at[0], a.at[2]) + 1, a.id).toBeLessThan(ISLAND.r);
      expect(far(a.at, HUB.start), a.id).toBeGreaterThan(3);
      // Two cards never open at once
      for (const b of all) if (a !== b) expect(far(a.at, b.at), `${a.id} and ${b.id}`).toBeGreaterThan((a.r ?? 1.3) + (b.r ?? 1.3));
    }
    expect(new Set(all.map((a) => a.id)).size).toBe(all.length);
  });

  it('five paths, one for each world, each with a gate', () => {
    expect(HUB.paths).toHaveLength(5);
    expect(new Set([...WORLDS, ...SOON].map((w) => w.id)).size).toBe(5);
    expect(HUB.spots!.filter((s) => s.id.startsWith('gate:'))).toHaveLength(5);
    // Nothing planted on a path
    const things = [...HUB.deco.trees!, ...HUB.deco.windmills!, ...HUB.deco.bushes!] as unknown as V3[];
    for (const p of HUB.paths!) for (let k = 0; k <= 1; k += 0.05) for (const t of things) {
      expect(far([p.from[0] + (p.to[0] - p.from[0]) * k, 0, p.from[2] + (p.to[2] - p.from[2]) * k], t)).toBeGreaterThan(2);
    }
  });

  it('a locked gate says who to beat, an open one says hello, and one not built says so', () => {
    expect(spotLine(child(), 'gate:w1')).toContain('Sunny Meadows');
    expect(spotLine(child(), 'gate:w2')).toBe('Beat Baron Gloop to open!');
    expect(spotLine(child('w1-1', 'w1-2', 'w1-3', 'w1-boss'), 'gate:w2')).toContain('Cloudberry Hills');
    expect(spotLine(child(...ids), 'gate:w3')).toContain('Buzzy Woods');
    expect(spotLine(child('w2-1'), 'gate:w3')).toBe('Beat the Bubble Blower to open!');
    expect(spotLine(child(...ids), 'gate:w4')).toContain('still building');
    const p = child();
    levelProgress(p, 'w1-2').gear = true;
    expect(spotLine(p, 'gear:w1')).toContain('1 found, 2 to go');
    for (const s of HUB.spots!) expect(spotLine(p, s.id).length).toBeGreaterThan(5);
  });
});

describe('cheap robots', () => {
  const meshes = (o: THREE.Object3D) => { let n = 0; o.traverse((x) => { if ((x as THREE.Mesh).isMesh) n++; }); return n; };
  it('a fused robot has far fewer pieces, the same size, and still moves its arms', () => {
    const r = robot('#3BA7E8'), size = new THREE.Box3().setFromObject(r.group), before = meshes(r.group);
    fuse(r.group, [r.body, r.head, ...r.arms, ...r.legs], [r.lamp, ...r.eyes]);
    expect(meshes(r.group)).toBeLessThan(before / 2);
    const after = new THREE.Box3().setFromObject(r.group);
    // Rounder shapes lose a few corners, nothing you could see
    expect(after.min.distanceTo(size.min)).toBeLessThan(0.05);
    expect(after.max.distanceTo(size.max)).toBeLessThan(0.05);
    expect(meshes(r.arms[1])).toBe(1);
  });
  it('a crowd is a handful of shapes however many robots there are', () => {
    const few = crowd(['#E5484D'], 0.6), many = crowd(Array.from({ length: 18 }, () => '#3BA7E8'), 0.6);
    expect(meshes(many.group)).toBe(meshes(few.group));
    expect(meshes(many.group)).toBeLessThan(10);
    many.place(17, 3, 0, 4, 1, 0.5);
    const m = new THREE.Matrix4();
    (many.group.children[0] as THREE.InstancedMesh).getMatrixAt(17, m);
    expect(new THREE.Vector3().setFromMatrixPosition(m).toArray()).toEqual([3, 0, 4]);
  });
});
