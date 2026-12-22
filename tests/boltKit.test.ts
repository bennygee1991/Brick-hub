import * as THREE from 'three';
import { beforeAll, describe, expect, it, vi } from 'vitest';
import { loadRapier, type Rapier } from '../src/core/physics';
import { LEVELS, type Piece, type PlatformDef } from '../src/games/platformer/levels';
import { LAB } from '../src/games/platformer/levels/lab';
import { CLOUD, createKit, SPRING_UP, type Bouncer, type Platform } from '../src/games/platformer/mechanics';

let R: Rapier;
beforeAll(async () => { R = await loadRapier(); });

/** The kit on its own, with real physics shapes but no game or screen. */
function build(pieces: Piece[], easy = false) {
  const world = new R.World({ x: 0, y: 0, z: 0 });
  const platforms: Platform[] = [], bouncers: Bouncer[] = [], pressed = vi.fn();
  const kit = createKit(pieces, {
    scene: new THREE.Scene(), R, world, easy, pace: 1, sfx: vi.fn() as never, puff: vi.fn(), onButton: pressed,
    addPlatform(def: PlatformDef, mesh, moving = false) {
      const pos = new THREE.Vector3(...def.at), h = def.h ?? 1.2;
      const body = world.createRigidBody((moving ? R.RigidBodyDesc.kinematicPositionBased() : R.RigidBodyDesc.fixed()).setTranslation(pos.x, pos.y - h / 2, pos.z));
      const p: Platform = { def, mesh, body, collider: world.createCollider(R.ColliderDesc.cuboid(1, h / 2, 1), body), pos, from: pos.clone(), to: pos.clone(), delta: new THREE.Vector3(), moving };
      platforms.push(p);
      return p;
    },
    addBouncer: (_at, _r, _h, b) => { bouncers.push(b); },
  });
  const run = (secs: number, each?: () => void) => { for (let i = 0; i < Math.round(secs * 60); i++) { kit.before(1 / 60); each?.(); world.step(); } };
  return { kit, platforms, bouncers, pressed, run };
}
const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);

describe('level pieces', () => {
  it('a button lifts its bridge into place, once, and it stays', () => {
    const { kit, platforms, pressed, run } = build([{ type: 'button', at: [0, 0, 0], id: 'b', mode: 'step' }, { type: 'bridge', at: [0, 0, -8], w: 3, d: 6, listen: 'b' }, { type: 'bridge', at: [9, 0, -8], w: 3, d: 6, listen: 'other' }]);
    run(1);
    expect(platforms.map((p) => p.pos.y)).toEqual([-7, -7]);
    kit.stand(null, at(0.4, 0.26, 0)); kit.stand(null, at(0.4, 0.26, 0));
    run(4);
    expect(platforms.map((p) => p.pos.y)).toEqual([0, -7]);
    expect(platforms[0].moving).toBe(false);
    expect(pressed).toHaveBeenCalledOnce();
  });

  it('a Bonk button needs a Bonk, except on Easy', () => {
    const piece: Piece = { type: 'button', at: [0, 0, 0], id: 'b', mode: 'bonk' };
    const normal = build([piece]), easy = build([piece], true);
    for (const w of [normal, easy]) { w.kit.stand(null, at(0, 0.4, 0)); expect(w.pressed).not.toHaveBeenCalled(); w.kit.land(at(0, 0.4, 0), false); }
    expect([normal.pressed.mock.calls.length, easy.pressed.mock.calls.length]).toEqual([0, 1]);
    normal.kit.land(at(1.2, 0, 0), true);
    expect(normal.pressed).toHaveBeenCalledWith('b');
  });

  it('a cloud fades after a moment and comes back; on Easy it never goes', () => {
    for (const easy of [false, true]) {
      const { kit, platforms: [p], run } = build([{ type: 'cloudPuff', at: [0, 0, 0], w: 3 }], easy);
      kit.stand(p, at(0, 0, 0));
      run(CLOUD.stays - 0.1);
      expect(!!p.gone).toBe(false);
      run(0.3);
      expect([!!p.gone, p.collider.isEnabled()]).toEqual(easy ? [false, true] : [true, false]);
      run(CLOUD.back);
      expect([!!p.gone, p.collider.isEnabled()]).toEqual([false, true]);
    }
  });

  it('a bubble takes Bolt all the way, then pops', () => {
    const { kit, run } = build([{ type: 'bubble', from: [0, 1, 0], to: [0, 3, -8] }]);
    const feet = at(0, 0.2, 0);
    let pops = 0;
    run(4, () => { const r = kit.ride(feet, false, 1 / 60); if (r) { feet.copy(r.feet); if (r.popped) pops++; } });
    expect([pops, kit.riding]).toEqual([1, false]);
    expect(feet.z).toBeCloseTo(-8);
    expect(feet.y).toBeCloseTo(2.3);
    // Out of a bubble by falling back to a checkpoint: it lets go
    run(2); kit.ride(at(0, 0.3, 0), false, 1 / 60);
    expect(kit.riding).toBe(true);
    kit.respawn();
    expect(kit.riding).toBe(false);
  });

  it('belts, gears and wind carry him; honey slows him; a spring beats a mushroom', () => {
    const { kit, platforms, bouncers } = build([
      { type: 'conveyor', at: [0, 0, 0], w: 3, d: 6, dir: [0, -1], speed: 3 }, { type: 'turner', at: [20, 0, 0], r: 3, speed: 15 },
      { type: 'fan', at: [40, 1, 0], dir: [1, 0, 0], reach: 5, r: 2, strength: 2 }, { type: 'fan', at: [60, 0, 0], dir: [0, 1, 0], reach: 4, r: 1.3, strength: 5 },
      { type: 'honey', at: [80, 0, 0], w: 4, d: 4 }, { type: 'spring', at: [90, 0, 0] },
    ]);
    const by = (on: Platform | null, feet: THREE.Vector3) => { const o = at(0, 0, 0); kit.carry(on, feet, 1, o); return o; };
    expect(by(platforms[0], at(0, 0, 0)).z).toBeCloseTo(-3);
    const g = by(platforms[1], at(22, 0, 0)); // a quarter turn
    expect(Math.hypot(22 + g.x - 20, g.z)).toBeCloseTo(2);
    expect(by(null, at(42, 0.6, 0)).x).toBeCloseTo(2);
    expect(by(null, at(47, 0.6, 0)).x).toBe(0);
    expect(kit.lift(at(60, 0, 0), 0, true, 1 / 60)).toBeGreaterThan(0);
    expect(kit.lift(at(60, 6, 0), -2, false, 1 / 60)).toBe(-2);
    expect(kit.grip(at(80, 0, 1)).speed).toBeLessThan(0.6);
    expect(kit.grip(at(83, 0, 1))).toEqual({ speed: 1, jump: 1 });
    expect(bouncers[0].up).toBeCloseTo(SPRING_UP);
    expect(SPRING_UP).toBeGreaterThan(16);
  });

  it('the Lab has one of everything, and is not in the game', () => {
    expect(new Set(LAB.kit!.map((k) => k.type)).size).toBe(14);
    expect(LEVELS).not.toContain(LAB);
  });
});
