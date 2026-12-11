import { describe, expect, it } from 'vitest';
import { VEHICLES } from '../src/games/turbo/art/vehicles';
import { STARTER_TUNE } from '../src/games/turbo/race/handling';
import { Kart, NO_INPUT } from '../src/games/turbo/race/kart';
import { TRACKS } from '../src/games/turbo/world/tracks';
import { PLACES } from '../src/games/turbo/world/town';
import { TOWN_PAVED, WORLD, WORLD_RADIUS, WorldSense, areaName, distToSeg, padAt, type Box } from '../src/games/turbo/world/worldMap';

const DT = 1 / 60;
const zoomer = VEHICLES.find((v) => v.id === 'zoomer')!;
const inside = (b: Box, x: number, z: number) => x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1;

/** Drive through waypoints; returns the pads touched on the way. */
function driveThrough(k: Kart, sense: WorldSense, pts: [number, number][], secs = 60) {
  const touched = new Set<string>();
  let w = 0;
  for (let t = 0; t < secs && w < pts.length; t += DT) {
    const [tx, tz] = pts[w];
    if (Math.hypot(tx - k.x, tz - k.z) < 3) { w++; continue; }
    const want = Math.atan2(tx - k.x, tz - k.z);
    const diff = Math.atan2(Math.sin(want - k.h), Math.cos(want - k.h));
    const slow = Math.abs(diff) > 0.6 && k.speed > 8;
    k.step({ ...NO_INPUT, steer: Math.max(-1, Math.min(1, -diff * 3)), go: slow ? 0 : 1, brake: slow ? 1 : 0 }, DT, sense);
    const p = padAt(k.x, k.z);
    if (p) touched.add(p.id);
  }
  return { touched, done: w >= pts.length };
}

describe('Turbo Town world map', () => {
  it('every place has its building or pad, and every road circuit a compound with a gate', () => {
    for (const p of PLACES) {
      if (p.id === 'square' || p.id === 'practice') continue;
      expect(WORLD.pads.some((d) => d.kind === 'place' && d.id === p.id), p.id).toBe(true);
    }
    const roadTracks = TRACKS.filter((t) => t.world.gate === 'road');
    expect(WORLD.compounds.length).toBe(roadTracks.length);
    for (const c of WORLD.compounds) expect(WORLD.pads).toContain(c.gate);
  });

  it('compounds, buildings and the town keep apart, and roads only cross their own compound', () => {
    const cs = WORLD.compounds;
    for (let i = 0; i < cs.length; i++) for (let j = i + 1; j < cs.length; j++) {
      const a = cs[i].box, b = cs[j].box;
      const overlap = a.x0 < b.x1 && b.x0 < a.x1 && a.z0 < b.z1 && b.z0 < a.z1;
      expect(overlap, `${cs[i].track.id} / ${cs[j].track.id}`).toBe(false);
    }
    for (const c of cs) {
      // Clear of the paved town
      const cx = Math.max(c.box.x0, Math.min(c.box.x1, 0)), cz = Math.max(c.box.z0, Math.min(c.box.z1, 0));
      expect(Math.hypot(cx, cz), c.track.id).toBeGreaterThan(TOWN_PAVED);
      expect(Math.max(...[c.box.x0, c.box.x1].flatMap((x) => [c.box.z0, c.box.z1].map((z) => Math.hypot(x, z)))), c.track.id).toBeLessThan(WORLD_RADIUS);
      // Other circuits' roads stay out of this compound
      for (const o of cs) if (o !== c) for (const r of o.road) {
        for (let s = 0; s <= 20; s++) {
          const x = r.a[0] + (r.b[0] - r.a[0]) * s / 20, z = r.a[1] + (r.b[1] - r.a[1]) * s / 20;
          expect(inside(c.box, x, z), `road to ${o.track.id} crosses ${c.track.id}`).toBe(false);
        }
      }
    }
  });

  it('pads are clear to drive onto, and trees stay off the roads', () => {
    const sense = new WorldSense();
    for (const p of WORLD.pads) expect(sense.contact(p.x, p.z, 1.2), p.id).toBeNull();
    for (const t of WORLD.trees) for (const r of WORLD.roads) expect(distToSeg(t.x, t.z, r)).toBeGreaterThan(r.w / 2);
    expect(sense.locate(0, 34).surface).toBe('road');
    expect(sense.locate(WORLD.trees[0].x, WORLD.trees[0].z + 3).surface).toBe('runoff');
  });

  it('padAt and areaName know where you are', () => {
    for (const p of WORLD.pads) expect(padAt(p.x, p.z)?.id).toBe(p.id);
    expect(padAt(0, 34)).toBeNull();
    expect(areaName(0, 5)).toBe(PLACES.find((p) => p.id === 'square')!.name);
    const c = WORLD.compounds[0], r = c.road[0];
    expect(areaName((r.a[0] + r.b[0]) / 2, (r.a[1] + r.b[1]) / 2)).toMatch(/Turbo Town|Road to/);
    expect(areaName(0, WORLD_RADIUS - 5)).toBe('The countryside');
  });

  it('a car driven at a building is stopped at its wall', () => {
    const sense = new WorldSense();
    for (const b of WORLD.buildings) {
      const k = new Kart(zoomer.stats, STARTER_TUNE);
      // Start on the door pad and drive straight in
      const pad = WORLD.pads.find((p) => p.id === b.place.id)!;
      k.place(pad.x, pad.z, pad.h, sense);
      for (let t = 0; t < 4; t += DT) {
        k.step({ ...NO_INPUT, go: 1 }, DT, sense);
        expect(inside(b.box, k.x, k.z), b.place.id).toBe(false);
      }
    }
  });

  it('a car can drive from the square to each door', () => {
    const sense = new WorldSense();
    for (const b of WORLD.buildings) {
      const pad = WORLD.pads.find((p) => p.id === b.place.id)!;
      const k = new Kart(zoomer.stats, STARTER_TUNE);
      k.place(0, 34, Math.PI, sense);
      // Out along the avenue the place sits beside, then across to its pad
      const ax = Math.abs(pad.x) > Math.abs(pad.z);
      // (round the fountain, which sits in the middle of the square)
      const pts: [number, number][] = ax ? [[0, 20], [pad.x, 20 * Math.sign(pad.z || 1)], [pad.x, pad.z]] : [[14, 14], [14, -14], [0, -26], [pad.x, pad.z]];
      const out = driveThrough(k, sense, pts, 40);
      expect(out.touched.has(pad.id), `reach ${pad.id}`).toBe(true);
    }
  });

  it('a car can drive the road out to each circuit gate', () => {
    const sense = new WorldSense();
    for (const c of WORLD.compounds) {
      const k = new Kart(zoomer.stats, STARTER_TUNE);
      const [sx, sz] = c.road[0].a;
      const pts: [number, number][] = c.road.filter((r) => r.a !== r.b).map((r) => r.b);
      pts[pts.length - 1] = [c.gate.x, c.gate.z];
      k.place(sx, sz, Math.atan2(pts[0][0] - sx, pts[0][1] - sz), sense);
      const out = driveThrough(k, sense, pts, 60);
      expect(out.touched.has(c.track.id), `reach ${c.track.id} gate`).toBe(true);
      // and never inside the compound's fence
      expect(inside(c.box, k.x, k.z)).toBe(false);
    }
  });
});
