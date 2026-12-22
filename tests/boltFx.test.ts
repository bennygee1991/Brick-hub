import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { getSave, initState } from '../src/core/state';
import { newProfile } from '../src/core/save';
import { canBonk } from '../src/games/platformer/feel';
import { boltDrops, gooWaves, PuffPool } from '../src/games/platformer/fx';

const at = new THREE.Vector3(1, 2, 3);

describe('the Bolt Bonk', () => {
  const air = { grounded: false, bonking: false, airTime: 0.3, above: 1.5, rising: -1 };
  it('works anywhere in the air, whatever the height of the level', () => {
    expect(canBonk(air)).toBe(true);
    expect(canBonk({ ...air, airTime: 0.02, above: 3 })).toBe(true); // off a ledge
    expect(canBonk({ ...air, airTime: 0.1, above: 0.1 })).toBe(true);
  });
  it('is a spin on the ground, or in the first moment of a hop', () => {
    expect(canBonk({ ...air, grounded: true })).toBe(false);
    expect(canBonk({ ...air, airTime: 0.02, above: 0.1 })).toBe(false);
    expect(canBonk({ ...air, bonking: true })).toBe(false);
    expect(canBonk({ ...air, rising: 10 })).toBe(false);
  });
});

describe('puffs', () => {
  it('use one drawing, however many there are, and go away', () => {
    initState(null);
    getSave().players = [{ ...newProfile('Sam', 'fox'), calm: false }];
    getSave().activePlayerId = getSave().players[0].id;
    const scene = new THREE.Scene(), p = new PuffPool(scene);
    for (let i = 0; i < 30; i++) p.puff(at, '#FFFFFF', 14, 3, 3, 0.5);
    p.update(0.016);
    expect(scene.children).toHaveLength(1);
    expect([p.live, p.mesh.count]).toEqual([160, 160]);
    for (let i = 0; i < 40; i++) p.update(0.016);
    expect([p.live, p.mesh.count, p.mesh.visible]).toEqual([0, 0, false]);
    p.puff(at, '#FFFFFF', 3, 3, 3, 0.5); p.update(0.016);
    expect(p.mesh.count).toBe(3);
    p.dispose();
    expect(scene.children).toHaveLength(0);
  });
});

describe('dropped bolts and goo waves', () => {
  it('are used again instead of made again', () => {
    const scene = new THREE.Scene();
    const drops = boltDrops(scene, new THREE.BoxGeometry(), new THREE.MeshBasicMaterial());
    for (let i = 0; i < 100; i++) { drops.take(); drops.give(0); }
    expect(scene.children).toHaveLength(1);
    for (let i = 0; i < 100; i++) drops.take();
    expect([scene.children.length, drops.out.length]).toEqual([24, 24]);
    const waves = gooWaves(scene, '#A78BFA'), first = waves.take();
    for (let i = 0; i < 6; i++) waves.take();
    expect(waves.out).toHaveLength(6);
    expect(waves.out.at(-1)).toBe(first); // the oldest comes round again
  });
});
