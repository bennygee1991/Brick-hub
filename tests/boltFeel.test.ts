import { describe, expect, it } from 'vitest';
import { edge, headSlide, ledgeNudge, type Block, glide, pressOnce, rideUp } from '../src/games/platformer/feel';
import { loadRapier } from '../src/core/physics';

const box: Block = { x: 0, y: 2, z: 0, w: 4, d: 4, h: 1, round: false };
const stone: Block = { x: 0, y: 2, z: 0, w: 4, d: 4, h: 1, round: true };
const falling = { x: -3, y: -5, z: 0 };

describe('one press of a button', () => {
  // The game takes 60 steps a second, whatever the screen does
  const jumpsAt = (steps: number[]) => {
    const taps = pressOnce<'a'>();
    let jumps = 0;
    steps.forEach((n, frame) => { taps.frame({ a: frame === 0 }); for (let i = 0; i < n; i++) { if (taps.take('a')) jumps++; taps.done(); } });
    return jumps;
  };
  it('is one jump on a slow phone, a usual one and a fast screen', () => {
    expect([jumpsAt([2, 2, 2]), jumpsAt([1, 1, 1]), jumpsAt([0, 1, 0, 1]), jumpsAt([4, 4])]).toEqual([1, 1, 1, 1]);
  });
  it('is not saved up for later when there was no use for it', () => {
    const taps = pressOnce<'a'>();
    taps.frame({ a: true }); taps.done(); taps.frame({ a: false });
    expect(taps.take('a')).toBe(false);
  });
});

describe('riding a lift up', () => {
  it('keeps his feet on top all the way, however far', () => {
    let feet = 0, top = 0;
    for (let i = 0; i < 600; i++) { const by = 0.05; top += by; feet = rideUp(feet + by - 0.01, top)!; expect(feet).toBeCloseTo(top, 5); }
  });
  it('leaves him alone when he is above it, or it is well over his feet', () => {
    expect([rideUp(1.2, 1), rideUp(0, 1)]).toEqual([null, null]);
  });
});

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

describe('walking on a long flat floor', () => {
  it('never sticks, wherever he sets off from', async () => {
    const R = await loadRapier();
    const walk = (step: typeof glide) => {
      let stuck = 0;
      for (let k = 0; k < 40; k++) {
        const world = new R.World({ x: 0, y: 0, z: 0 });
        world.createCollider(R.ColliderDesc.cuboid(1.5, 0.3, 6.7), world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation(0, 4.1, -52.5)));
        const body = world.createRigidBody(R.RigidBodyDesc.kinematicPositionBased().setTranslation((k % 5) * 0.2 - 0.4, 5.3 + k * 0.007, -46.2 - k * 0.05));
        const col = world.createCollider(R.ColliderDesc.capsule(0.34, 0.36), body);
        const cc = world.createCharacterController(0.02);
        cc.enableAutostep(0.35, 0.25, false); cc.enableSnapToGround(0.25); cc.setSlideEnabled(true);
        world.step();
        let vy = 0;
        for (let i = 0; i < 90; i++) {
          vy -= 36 / 60;
          const { moved, floor } = step(cc, col, { x: 0, y: vy / 60, z: i < 20 ? 0 : -6 / 60 });
          if (floor) vy = 0;
          const at = body.translation();
          body.setNextKinematicTranslation({ x: at.x + moved.x, y: at.y + moved.y, z: at.z + moved.z });
          world.step();
        }
        if (body.translation().z > -46.2 - k * 0.05 - 6) stuck++;
        expect(body.translation().y).toBeGreaterThan(5.1);
        world.free();
      }
      return stuck;
    };
    // Without the help it does stick, so this is really testing something
    expect(walk((cc, body, want) => { const c = cc as InstanceType<typeof R.KinematicCharacterController>; c.computeColliderMovement(body as never, want); return { moved: c.computedMovement(), floor: c.computedGrounded() }; })).toBeGreaterThan(0);
    expect(walk(glide)).toBe(0);
  });
});
