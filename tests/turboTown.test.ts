import { describe, expect, it } from 'vitest';
import { VEHICLES } from '../src/games/turbo/art/vehicles';
import { STARTER_TUNE } from '../src/games/turbo/race/handling';
import { Kart, NO_INPUT } from '../src/games/turbo/race/kart';
import { TRACKS } from '../src/games/turbo/world/tracks';
import { DRIVE_IN, PLACES } from '../src/games/turbo/world/town';
import { AIM, MISS_SECONDS, Slalom } from '../src/games/turbo/town/slalom';
import { applyOp, newWallet, OPS, type Wallet } from '../src/games/turbo/economy/rules';
import { SLALOM, TOWN_PAVED, WORLD, WORLD_RADIUS, WorldSense, areaName, distToSeg, padAt, type Box } from '../src/games/turbo/world/worldMap';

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
      if (p.id === 'square') continue;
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

describe('places you drive into', () => {
  it('every place but the square has a pad and a card, and no pad is on the slalom', () => {
    // openPlace() in freeRoam.ts won't compile unless each of these has its card
    expect([...DRIVE_IN].sort()).toEqual(PLACES.map((p) => p.id).filter((id) => id !== 'square').sort());
    for (const p of WORLD.pads.filter((x) => x.kind === 'place')) expect(DRIVE_IN).toContain(p.id);
    const pad = WORLD.pads.find((p) => p.id === 'practice')!;
    for (let x = SLALOM.finish; x <= SLALOM.start + 8; x++) for (const z of [-AIM, 0, AIM]) expect(padAt(x, SLALOM.z + z)?.id).toBeUndefined();
    expect(new WorldSense().locate(pad.x, pad.z).surface).toBe('road');
  });
  it('no sign promises what is not there yet', () => {
    const says = Object.fromEntries(PLACES.map((p) => [p.id, p.does.toLowerCase()]));
    for (const word of ['boost', 'brakes']) expect(says.garage).not.toContain(word);
    for (const word of ['sticker', 'wheel', 'helmet']) expect(says.paint).not.toContain(word);
    for (const word of ['ramp', 'lesson']) expect(says.practice).not.toContain(word);
  });
});

describe('the slalom', () => {
  /** Drive it: `weave` aims for the glowing spots, otherwise straight along one side. */
  function drive(id: string, weave: boolean, go = 1) {
    const sense = new WorldSense(), k = new Kart(VEHICLES.find((v) => v.id === id)!.stats, STARTER_TUNE), run = new Slalom();
    k.place(SLALOM.start + 7, SLALOM.z, -Math.PI / 2, sense);
    let bumps = 0, last: string | null = null;
    for (let t = 0; t < 40 && run.phase !== 'done'; t += DT) {
      // Look a little way ahead along a smooth weave through the glowing spots
      const tx = k.x - 3.5, along = (SLALOM.cones[0].x - tx) / (SLALOM.cones[0].x - SLALOM.cones[1].x);
      const tz = SLALOM.z + (weave ? AIM * 1.15 * Math.cos(Math.PI * Math.max(0, Math.min(SLALOM.cones.length - 1, along))) : AIM);
      const want = Math.atan2(tx - k.x, tz - k.z), diff = Math.atan2(Math.sin(want - k.h), Math.cos(want - k.h));
      const slow = k.speed > 7.5 * go;
      k.step({ ...NO_INPUT, steer: Math.max(-1, Math.min(1, -diff * 4)), go: slow ? 0 : 1 }, DT, sense);
      if (k.events.bump > 1) bumps++;
      const e = run.update(k.x, k.z, DT);
      if (e) last = e.kind;
    }
    return { run, bumps, last };
  }
  it('every car can weave past every cone', () => {
    for (const v of VEHICLES) {
      const { run, last, bumps } = drive(v.id, true);
      expect(last, v.id).toBe('done');
      expect([run.misses, bumps], v.id).toEqual([0, 0]);
      expect(run.time).toBeGreaterThan(3); expect(run.time).toBeLessThan(15);
    }
  });
  it('a cone on the wrong side adds two seconds and you carry on', () => {
    const good = drive('zoomer', true).run, straight = drive('zoomer', false);
    expect(straight.last).toBe('done');
    expect(straight.run.misses).toBe(2);
    expect(straight.run.time).toBeGreaterThan(good.time - 2 + 2 * MISS_SECONDS - 1);
  });
  it('driving off ends it, with nothing to say', () => {
    const run = new Slalom();
    expect(run.update(SLALOM.start - 1, SLALOM.z, DT)).toEqual({ kind: 'go' });
    expect(run.update(0, 34, DT)).toEqual({ kind: 'left' });
    expect(run.update(0, 34, DT)).toBeNull();
  });
  it('the wallet keeps the best time, pays nothing, and checks what it is told', () => {
    expect(OPS).toContain('practice');
    let w = (applyOp(newWallet(), { op: 'starter', car: 'zoomer' }) as { wallet: Wallet }).wallet;
    for (const time of [9.5, 8.25, 11]) w = (applyOp(w, { op: 'practice', car: 'zoomer', time }) as { wallet: Wallet }).wallet;
    expect(w.best).toEqual({ practice: 8.25 });
    expect([w.coins, w.races]).toEqual([0, 0]);
    for (const time of [undefined, 0, NaN, 9999]) expect(applyOp(w, { op: 'practice', car: 'zoomer', time })).toHaveProperty('error');
    expect(applyOp(w, { op: 'practice', car: 'pebble', time: 9 })).toHaveProperty('error');
  });
});
