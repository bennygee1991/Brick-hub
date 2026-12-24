import { afterEach, describe, expect, it } from 'vitest';
import { ROOMS, RX } from '../src/games/dream/catalog';
import { ALL, areaOf, climbWay, drawnIn, roomIndex, roomNear, route, SPACES, spaceY, through, type SpaceId } from '../src/games/dream/layout';
import { pinched } from '../src/games/dream/camera';
import { Walker, walkIn } from '../src/games/dream/walk';

afterEach(() => walkIn(null));
const open = ALL.filter((s) => !s.locked).map((s) => s.id);

describe('the walk-through house', () => {
  it('has a place for every saved room, without moving anything in it', () => {
    for (const r of ROOMS) { expect(SPACES[r.id as SpaceId]?.hx, r.id).toBe(RX); expect(roomIndex(r.id as SpaceId)).toBeGreaterThanOrEqual(0); }
  });
  it('has no two spaces in the same place', () => {
    for (const a of ALL) for (const b of ALL) if (a.id < b.id && a.floor === b.floor) expect(Math.abs(a.x - b.x), `${a.id} ${b.id}`).toBeGreaterThanOrEqual(a.hx + b.hx);
  });
  it('can reach every open room from the hall, and from each other', () => {
    for (const a of open) for (const b of open) {
      const way = route(a, b)!;
      expect(way, `${a} to ${b}`).not.toBeNull();
      if (a !== b) expect(way[way.length - 1].to).toBe(b);
    }
    expect(route('hall', 'hall')).toEqual([]);
  });
  it('goes through archways and up the stairs', () => {
    expect(route('hall', 'playroom')!.map((s) => [s.to, s.by])).toEqual([['landing1', 'stairs'], ['landing2', 'stairs'], ['playroom', 'arch']]);
    expect(route('bathroom', 'garden')!.map((s) => s.to)).toEqual(['landing1', 'hall', 'lounge', 'garden']);
  });
  it('keeps the attic shut', () => {
    expect(route('hall', 'attic')).toBeNull();
    expect(through('landing2', 9)).toBeNull();
    expect(areaOf(SPACES.landing2).gates).toHaveLength(1);
  });
  it('really can be walked, by the stick or by itself, with every archway and the foot of every stair in reach', () => {
    for (const id of open) for (const next of open) {
      const step = route(id, next)![0], s = SPACES[id];
      if (!step) continue;
      walkIn(areaOf(s));
      const w = new Walker();
      w.put(0, 2, s.blocked); w.go(step.at, s.blocked);
      for (let i = 0; i < 900 && w.way.length; i++) w.step(1 / 60, { x: 0, y: 0 }, s.blocked);
      if (step.by === 'arch') expect(through(id, w.x), `${id} to ${step.to}`).toBe(step.to);
      else expect(Math.hypot(w.x - step.at.x, w.z - step.at.z), `${id} to ${step.to}`).toBeLessThan(0.2);
    }
  });
  it('has walls everywhere else', () => {
    walkIn(areaOf(SPACES.bedroom));
    const w = new Walker();
    w.put(0, -1.5, []);
    for (let i = 0; i < 300; i++) w.step(1 / 60, { x: 1, y: 0 }, []);
    expect(w.x).toBeLessThan(RX);
    for (let i = 0; i < 300; i++) w.step(1 / 60, { x: -1, y: 0 }, []);
    expect(w.x).toBeGreaterThan(-RX);
  });
  it('draws you into an archway or up the stairs from anywhere near, so that the stick need not be exact', () => {
    for (const id of open) {
      const s = SPACES[id];
      walkIn(areaOf(s));
      for (const a of s.arches) for (const z of [-0.4, 0.4, 2, 2.8]) {
        if (SPACES[a.to].locked || (s.hx < 2 && z < 0.4)) continue;
        const w = new Walker(), push = { x: a.side, y: 0 };
        w.put(0, z, s.blocked);
        for (let i = 0; i < 400 && !through(id, w.x); i++) { w.step(1 / 60, push, s.blocked); const d = drawnIn(id, w, push, 0.03); w.x += d.x; w.z += d.z; }
        expect(through(id, w.x), `${id} to ${a.to} from ${z}`).toBe(a.to);
      }
    }
    expect(drawnIn('hall', { x: 0, z: -1 }, { x: 0, y: 1 }, 0.05).x).toBeCloseTo(0.05);
    expect(drawnIn('landing2', { x: 1.1, z: 1.2 }, { x: 1, y: 0 }, 0.05)).toEqual({ x: 0, z: 0 });
  });
  it('climbs from one floor to where you stand on the next', () => {
    for (const s of ALL) for (const st of s.stairs) {
      const way = climbWay(s.id, st.to), last = way[way.length - 1];
      expect(way[0].y).toBe(spaceY(s)); expect(last.y).toBe(spaceY(SPACES[st.to]));
      const on = SPACES[st.to].stairs.find((q) => q.to !== s.id);
      if (on) expect(last.x).toBe(on.foot.x);
    }
  });
  it('knows which room is next door', () => { for (const s of open) expect(roomNear(s)).toBeGreaterThanOrEqual(0); });
  it('steps the camera back or closer with a pinch, and stops at the ends', () => {
    expect([pinched('walk', 0.7), pinched('walk', 1.4), pinched('walk', 1.05), pinched('whole', 0.5), pinched('close', 2)]).toEqual(['whole', 'close', null, null, null]);
  });
});
