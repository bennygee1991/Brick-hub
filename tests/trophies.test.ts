// @vitest-environment jsdom
/** The trophy shelf shows what has been won, no more and no less, and celebrates a finished one once. */
import * as THREE from 'three';
import { beforeEach, describe, expect, it } from 'vitest';
import { fam, progressFor, useFamilyStorage } from '../src/family/family';
import { PLANETS } from '../src/homework/rocket/planets';
import { TROPHIES, trophyModel, trophySays, trophyShelf, trophyState } from '../src/homework/trophies';
import { stationsFor } from '../src/homework/worlds/world';

const ezra = () => fam().family.children.find((c) => c.key === 'ezra')!;
beforeEach(() => { useFamilyStorage({ getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 } as Storage); });
const mend = (n: number) => { const w = (progressFor('ezra').rocket ??= {}); PLANETS.slice(0, n).forEach((p) => { w[`R:${p.id}`] = { part: '2026-10-01' }; }); };
const parts = (g: THREE.Object3D) => { const out: string[] = []; g.traverse((o) => { if (o.name && o.name !== 'lid' && !o.name.startsWith('template_') && o !== g) out.push(o.name); }); return out; };

describe('the trophy shelf', () => {
  it('three planets mended is a rocket with those three parts', () => {
    mend(3);
    const s = trophyState(ezra(), 'rocket');
    expect(parts(trophyModel('rocket', s, []))).toEqual(PLANETS.slice(0, 3).map((p) => p.part.id));
    // The other five show pale and see-through, so you can tell where they go
    const pale: string[] = [];
    trophyModel('rocket', s, []).traverse((o) => { if (o.name.startsWith('template_')) { pale.push(o.name.slice(9)); o.traverse((m) => { if (m instanceof THREE.Mesh) expect((m.material as THREE.Material).transparent).toBe(true); }); } });
    expect(pale.sort()).toEqual(PLANETS.slice(3).map((p) => p.part.id).sort());
    expect(trophySays(ezra(), 'rocket')).toBe('Your rocket has 3 parts. 5 more planets to mend it!');
  });
  it('every part of every trophy can be seen, for both children', () => {
    for (const { id, cfg } of TROPHIES) for (const track of ['R', '3'] as const) {
      const all = stationsFor(cfg, track).map((s) => s.part.id);
      expect(parts(trophyModel(id, { parts: new Set(all), total: all.length, done: true }, all)).sort()).toEqual([...all].sort());
      expect(parts(trophyModel(id, { parts: new Set(), total: all.length, done: false }, all))).toEqual([]);
    }
  });
  it('a finished one is celebrated once, then only when tapped, and always comes home', () => {
    mend(PLANETS.length - 1);
    const shelf = trophyShelf(new THREE.Scene(), ezra(), () => {});
    expect(shelf.due()).toBeNull();
    expect(shelf.play('rocket')).toBe(false);
    mend(PLANETS.length); shelf.refresh();
    expect(shelf.due()).toBe('rocket');
    expect(progressFor('ezra').trophies).toEqual({ rocket: 'celebrated' });
    expect(shelf.due()).toBeNull();
    const seat = shelf.group.children.find((o) => o.userData.trophy === 'rocket')!, home = seat.position.clone();
    expect(shelf.play('rocket')).toBe(true);
    expect(shelf.play('rocket')).toBe(false);
    let far = 0;
    for (let t = 0; t < 8; t += 0.05) { shelf.update(0.05); far = Math.max(far, seat.position.distanceTo(home)); expect(Math.abs(seat.position.x)).toBeLessThan(11.5); expect(Math.abs(seat.position.z)).toBeLessThan(7.3); }
    expect(far).toBeGreaterThan(8);
    expect(seat.position).toEqual(home);
    // A tap is only a hop, and says how many stickers are left
    expect(shelf.play('rocket', true)).toBe(true);
    for (let t = 0; t < 1; t += 0.05) { shelf.update(0.05); expect(seat.position.distanceTo(home)).toBeLessThan(0.5); }
    expect(seat.position).toEqual(home);
    expect(trophySays(ezra(), 'rocket')).toMatch(/^Whee! It works! \d+ rocket stickers left to find\.$/);
    expect(shelf.hit(seat.children[0].children[0])).toBe('rocket');
  });
  it('the finished robot goes round the room, keeps near the child, and comes home; after that a tap is a dance', () => {
    const w = (progressFor('ezra').workshop ??= {}), child = { x: 3, z: 4 };
    const all = stationsFor(TROPHIES[1].cfg, 'R');
    // Celebrated once with six parts, before there were eight
    progressFor('ezra').trophies = { workshop: 'celebrated' };
    all.slice(0, 6).forEach((m) => { w[`R:${m.id}`] = { part: '2026-10-01' }; });
    const shelf = trophyShelf(new THREE.Scene(), ezra(), () => {}, () => child);
    expect(shelf.due()).toBeNull();
    all.forEach((m) => { w[`R:${m.id}`] = { part: '2026-10-01' }; }); shelf.refresh();
    expect([shelf.due(), shelf.due()]).toEqual(['workshop', null]);
    const seat = shelf.group.children.find((o) => o.userData.trophy === 'workshop')!, home = seat.position.clone();
    shelf.play('workshop');
    let near = 99, low = 99, last = seat.position.clone(), jump = 0;
    for (let t = 0; t < 20.5; t += 1 / 30) {
      shelf.update(1 / 30);
      const p = seat.position;
      jump = Math.max(jump, p.distanceTo(last)); last = p.clone(); low = Math.min(low, p.y);
      if (t > 12 && t < 17) near = Math.min(near, Math.hypot(p.x - child.x, p.z - child.z));
      expect(Math.abs(p.x)).toBeLessThan(11.5); expect(Math.abs(p.z)).toBeLessThan(7.6);
    }
    expect(low).toBeLessThan(0.2);
    expect(near).toBeCloseTo(1.5, 1);
    expect(jump).toBeLessThan(0.7);
    expect(seat.position).toEqual(home);
    expect(shelf.play('workshop', true)).toBe(true);
    for (let t = 0; t < 2.2; t += 0.05) { shelf.update(0.05); expect(seat.position.distanceTo(home)).toBeLessThan(0.3); }
    expect(seat.position).toEqual(home);
  });
});
