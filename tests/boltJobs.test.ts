import * as THREE from 'three';
import { existsSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { Profile } from '../src/core/types';
import { createHud } from '../src/games/platformer/hud';
import { ALL_LEVELS, HUB, ISLAND } from '../src/games/platformer/levels';
import { STALLS } from '../src/games/platformer/levels/hub';
import { JOBS, jobHat, working } from '../src/games/platformer/jobs';
import { familyBest } from '../src/games/platformer/progress';
import { crowd } from '../src/games/platformer/robots';

const bots = ALL_LEVELS.flatMap((l) => l.tinkerbots);

describe('Tinkerbots at work', () => {
  it('every Tinkerbot has a job, a line and somewhere to be', () => {
    expect(Object.keys(JOBS).sort()).toEqual(bots.map((b) => b.id).sort());
    expect(new Set(Object.values(JOBS).map((j) => j.line)).size).toBe(bots.length);
    for (const [id, j] of Object.entries(JOBS)) {
      const [x, z] = j.at, far = (a: readonly number[]) => Math.hypot(a[0] - x, a[2] - z);
      expect(Math.hypot(x, z), id).toBeLessThan(ISLAND.r - 1.5);
      for (const p of [...HUB.pads!, ...HUB.spots!]) expect(far(p.at), `${id} and ${p.id}`).toBeGreaterThan((p.r ?? 1.3) + 0.3);
      for (const s of STALLS) expect(far(s.at), `${id} and ${s.id}`).toBeGreaterThan(1.5);
      for (const [o, k] of Object.entries(JOBS)) if (o !== id) expect(Math.hypot(k.at[0] - x, k.at[1] - z), `${id} and ${o}`).toBeGreaterThan(1.9);
      // Nobody is in the middle of a path
      for (const p of HUB.paths!) for (let t = 0; t <= 1; t += 0.05) expect(far([p.from[0] + (p.to[0] - p.from[0]) * t, 0, p.from[2] + (p.to[2] - p.from[2]) * t]), `${id} and a path`).toBeGreaterThan(1.4);
    }
  });
  it('each one makes something that stays, and only a few things move', () => {
    let live = 0;
    for (const [id, j] of Object.entries(JOBS)) {
      const g = new THREE.Group();
      j.make((o, x, y, z, turn = 0) => { o.position.set(x, y, z); o.rotation.y = turn; g.add(o); return o; }, (_o, move) => { live++; move(1); move(2.5); });
      const box = new THREE.Box3().setFromObject(g);
      expect(g.children.length, id).toBeGreaterThan(1);
      expect(box.min.y, id).toBeGreaterThan(-0.15);
      expect(box.max.x - box.min.x, id).toBeLessThan(4);
      expect(jobHat(j.hat, j.hatColour).children.length, id).toBeGreaterThan(0);
    }
    expect(live).toBeLessThan(8);
  });
  it('a crowd holds its tools, and they go where the arms go', () => {
    const c = crowd(['#E5484D', '#3BA7E8'], 0.6, ['brush', 'can']);
    const tools = c.group.children.filter((o) => (o as THREE.InstancedMesh).count === 1) as THREE.InstancedMesh[];
    expect(tools).toHaveLength(2);
    const at = () => { const m = new THREE.Matrix4(); tools[0].getMatrixAt(0, m); return new THREE.Vector3().setFromMatrixPosition(m); };
    c.place(0, 0, 0, 0, 0, 0, [[0, 0], [0, 0]]); const down = at();
    c.place(0, 0, 0, 0, 0, 0, [[0, 0], [-1.6, 0]]); const out = at();
    expect(out.z).toBeGreaterThan(down.z + 0.1);
    expect(out.y).toBeGreaterThan(down.y);
    for (const t of ['brush', 'hammer', 'whisk', 'can']) expect(working(t, 0.2)).not.toEqual(working(t, 0.6));
  });
});

describe('the level card', () => {
  it('every level has its picture', () => {
    for (const l of ALL_LEVELS) expect(existsSync(`public/assets/bolt/${l.id}.webp`), `${l.id}: run npm run bolt-pictures`).toBe(true);
  });
  it('the best time is the quickest in the family', () => {
    const kid = (name: string, t: number | null) => ({ name, games: { bolt: { levels: { 'w1-1': { bestTime: t } } } } }) as unknown as Profile;
    expect(familyBest([kid('Sam', 90), kid('Robin', 72.5), kid('Lee', null)], 'w1-1')).toMatchObject({ t: 72.5, who: { name: 'Robin' } });
    expect(familyBest([kid('Lee', null), { games: {} } as unknown as Profile], 'w1-1')).toBeNull();
  });
});

describe('friends from before', () => {
  it('a slot has a little house if it was rescued on an earlier go, and keeps it', () => {
    document.body.innerHTML = '';
    const hud = createHud(document.body, { mode: 'level', bots: [{ id: 'painter', colour: '#F2729B' }, { id: 'baker', colour: '#FFD84D' }], gear: false, hearts: false, onHome() {}, homeLabel: '' });
    hud.setRescued([]); hud.setHome(['painter']);
    const houses = () => document.querySelectorAll('.topbar .at-home').length;
    expect(houses()).toBe(1);
    hud.setRescued(['painter', 'baker']);
    expect(houses()).toBe(1);
  });
  it('a Tinkerbot talks with its own face, then Pip has the bubble back', () => {
    document.body.innerHTML = '';
    const hud = createHud(document.body, { mode: 'hub', bots: [], gear: false, hearts: false, onHome() {}, homeLabel: '' });
    const face = () => document.querySelector('.pip-bubble svg')!.innerHTML;
    hud.say('Hello!'); const pip = face();
    hud.say('Fresh buns!', 100, 'now', '#FFD84D'); expect(face()).not.toBe(pip);
    hud.say('Hello!'); expect(face()).toBe(pip);
  });
});
