import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import { ITEMS, item, RX, RZ } from '../src/games/dream/catalog';
import { BODY, boxes, facing, isClear, path, standBy, Walker } from '../src/games/dream/walk';
import { DOING, Player, type PlayId } from '../src/games/dream/play';
import { Fx } from '../src/games/dream/fx';
import type { Placed, Room } from '../src/games/dream/progress';

const P = (k: string, x: number, z: number, r = 0): Placed => ({ k, x, z, r, c: 0 });
const room = (...items: Placed[]): Room => ({ wall: '#FFF4CA', floor: 'wood', items });

describe('walking about the house', () => {
  const full = room(P('sofa', 0, 0), P('bath', 1.6, 1.8), P('tree', -2, 1), P('rug', 0, 2), P('clock', 1, -3), P('table', -1.8, -1.6, 1));

  it('knows what is in the way: not rugs, and not things on the wall', () => {
    expect(boxes(full).map((b) => b.it.k)).toEqual(['sofa', 'bath', 'tree', 'table']);
    const t = boxes(full)[3];
    expect([t.hx, t.hz]).toEqual([0.6, 0.8]);
  });

  it('never walks through anything, or out of the room, whichever way the stick is pushed', () => {
    const all = boxes(full), w = new Walker();
    w.put(0, RZ, all);
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    for (let i = 0, a = 0; i < 6000; i++) {
      if (i % 40 === 0) a = rnd() * Math.PI * 2;
      w.step(1 / 30, { x: Math.cos(a), y: Math.sin(a) }, all);
      for (const b of all) expect(Math.abs(w.x - b.x) < b.hx - 0.01 && Math.abs(w.z - b.z) < b.hz - 0.01).toBe(false);
      expect(Math.abs(w.x)).toBeLessThanOrEqual(RX);
      expect(w.z).toBeGreaterThanOrEqual(-RZ);
      expect(w.z).toBeLessThanOrEqual(RZ + 0.31);
    }
  });

  it('walks round the furniture to where you tapped', () => {
    const all = boxes(room(P('sofa', 0, 0))), w = new Walker();
    w.put(0, 1.5, all);
    w.go({ x: 0, z: -1.6 }, all);
    expect(w.way.length).toBeGreaterThan(1);
    let done = false;
    for (let i = 0; i < 300 && !done; i++) {
      done = w.step(1 / 30, { x: 0, y: 0 }, all).arrived;
      expect(isClear(w.x, w.z, all, BODY - 0.1)).toBe(true);
    }
    expect(done).toBe(true);
    expect(w.x).toBeCloseTo(0, 0);
    expect(w.z).toBeCloseTo(-1.6, 0);
  });

  it('goes as near as it can when there is no way through', () => {
    const all = boxes(room(P('bath', -1.6, 0), P('bath', 0.7, 0), P('bath', 2.4, 0)));
    const way = path({ x: 0, z: 2 }, { x: 0, z: -2 }, all), end = way[way.length - 1];
    if (end) expect(isClear(end.x, end.z, all)).toBe(true);
  });

  it('stands in front of a piece, whichever way it has been turned', () => {
    for (let r = 0; r < 4; r++) {
      const it = P('sofa', 0, 0, r), [fx, fz] = facing(r), at = standBy(it, boxes(room(it)), { x: 2.5, z: 2 });
      expect(Math.sign(Math.round(at.x))).toBe(fx || 0);
      expect(Math.sign(Math.round(at.z))).toBe(fz || 0);
    }
  });

  it('notices when someone walks into a piece, but not when they brush past', () => {
    const all = boxes(room(P('sofa', 0, 0))), w = new Walker();
    w.put(0, 1.2, all);
    for (let i = 0; i < 40; i++) w.step(1 / 30, { x: 0, y: 1 }, all);
    expect(w.leaning?.it.k).toBe('sofa');
    expect(w.leanFor).toBeGreaterThan(0.4);
    w.step(1 / 30, { x: 0, y: 0 }, all);
    expect(w.leaning).toBeNull();
  });
});

describe('playing with the furniture', () => {
  it('gives all 38 pieces something to do, within three seconds, with a sound', () => {
    expect(ITEMS).toHaveLength(38);
    for (const d of ITEMS) {
      expect(DOING[d.play!], d.id).toBeTruthy();
      expect(DOING[d.play!].secs, d.id).toBeLessThanOrEqual(3);
      expect(DOING[d.play!].sound, d.id).toBeTruthy();
    }
    expect(item('bed')!.long).toBe('bounce');
  });

  it('puts everything back exactly as it was, whether it finishes or is stopped half way', () => {
    const at = (o: THREE.Object3D) => { const v: number[] = []; o.traverse((c) => v.push(...c.position.toArray(), c.rotation.x, c.rotation.y, c.rotation.z, ...c.scale.toArray())); return v; };
    for (const d of ITEMS) for (const stopAt of [1, 1000]) for (const id of [d.play!, d.long].filter(Boolean) as PlayId[]) {
      const o = d.build('#F2729B'), who = new THREE.Group(), p = new Player(new Fx(), who, 1.2), it = P(d.id, 0.5, 0.5, 1);
      o.position.set(0.5, d.wall ? 2.6 : 0, 0.5); o.rotation.y = -Math.PI / 2;
      o.userData.toy = o.userData.bake = () => new THREE.Group();
      const before = at(o), stand = { x: 1, z: 2, dir: 0 };
      p.start(id, it, o, stand);
      let n = 0;
      while (p.busy && n++ < 200) { p.update(1 / 30); expect(Number.isFinite(who.position.length()), d.id).toBe(true); if (n / 30 > stopAt) p.stop(); }
      expect(p.busy, d.id).toBe(false);
      if (d.id !== 'easel') expect(at(o), `${d.id} ${id}`).toEqual(before);
      expect(who.position.toArray(), d.id).toEqual([stand.x, 0, stand.z]);
      expect(p.props.children).toHaveLength(0);
    }
  });
});
