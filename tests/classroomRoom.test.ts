// @vitest-environment jsdom
/** The classroom's plan: room round every table, and only stopping opens one. */
import { beforeEach, describe, expect, it } from 'vitest';
import { fam, settingsFor, useFamilyStorage } from '../src/family/family';
import { familySettings } from '../src/family/settingsPanel';
import { BODY_R, CORNERS, DOOR, dwell, keepIn, layoutFor, passes, ROOM, route, RUG, standAt, TABLE_R, type Dwell, type Spot } from '../src/homework/room';

beforeEach(() => { useFamilyStorage({ getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 } as Storage); });
const kids = () => fam().family.children;

describe('the four corners', () => {
  it('every table is clear of the walls and of the next table, for both children', () => {
    for (const c of kids()) {
      const all = layoutFor(c);
      expect(all.length).toBe(8);
      expect(new Set(all.map((t) => t.id)).size).toBe(8);
      for (const t of all) {
        expect(ROOM.w / 2 - Math.abs(t.x), t.id).toBeGreaterThanOrEqual(2.2);
        expect(ROOM.d / 2 - Math.abs(t.z), t.id).toBeGreaterThanOrEqual(2.2);
        const k = CORNERS.find((x) => x.id === t.corner)!;
        expect(Math.hypot(t.x - k.x, t.z - k.z)).toBeLessThan(RUG);
        for (const o of all) if (o !== t) expect(Math.hypot(o.x - t.x, o.z - t.z), `${t.id} ${o.id}`).toBeGreaterThanOrEqual(2.8);
      }
    }
  });
  it('the way to any table or the door goes round the others', () => {
    const all = layoutFor(kids()[0]);
    const goals: Spot[] = [...all.map(standAt), { x: DOOR.x, z: DOOR.z + 0.2 }];
    for (const t of all) { const p = { ...standAt(t) }; keepIn(p, all); expect(p).toEqual(standAt(t)); }
    // From everywhere a child can stand, corners and all
    for (let x = -11; x <= 11; x += 2) for (let z = -6.5; z <= 6.5; z += 1.3) {
      const from = { x, z }; keepIn(from, all);
      for (const g of goals) {
        const way = route(from, g, all);
        expect(way.length).toBeGreaterThan(0);
        expect(Math.hypot(way[way.length - 1].x - g.x, way[way.length - 1].z - g.z)).toBeLessThan(0.2);
        // (squeezed between two tables, a child starts a little closer than that)
        let at: Spot = from;
        for (const w of way) { for (const t of all) expect(passes(at, w, t), `${JSON.stringify(from)} past ${t.id}`).toBeGreaterThan(Math.min(TABLE_R + BODY_R, Math.hypot(from.x - t.x, from.z - t.z)) - 0.05); at = w; }
      }
    }
  });
});

describe('the tables a grown-up picks', () => {
  it('everything is there to begin with, and unticking one takes it out of that classroom only', () => {
    const ids = (key: string) => layoutFor(kids().find((c) => c.key === key)!).map((t) => t.id);
    expect(ids('ezra')).toEqual(expect.arrayContaining(['tables', 'french', 'discover']));
    familySettings(document.body, () => {}, 'ezra');
    const press = (id: string) => document.querySelector<HTMLElement>(`[data-table="${id}"]`)!.click();
    expect(document.querySelectorAll('.room-tables [aria-pressed="true"]')).toHaveLength(8);
    press('arcade');
    expect(ids('ezra')).not.toContain('arcade');
    expect(ids('ezra')).toHaveLength(7);
    expect(ids('ebony')).toHaveLength(8);
    // The old times tables setting has a similar name and must not change
    expect(settingsFor('ezra').tables).toEqual([2, 5, 10]);
    press('arcade');
    expect(settingsFor('ezra').roomTables).toBeNull();
    // One always stays
    for (const id of ids('ezra')) press(id);
    expect(ids('ezra')).toHaveLength(1);
    document.body.replaceChildren();
  });
});

describe('stopping next to a table', () => {
  const stand = { dist: 1.8, range: 2, speed: 0, facing: 1 };
  const run = (d: Dwell, secs: number, now: typeof stand) => { let n = 0; for (let t = 0; t < secs - 1e-9; t += 0.05) if (dwell(d, 0.05, now)) n++; return n; };
  it('opens after half a second, once', () => {
    const d = { near: false, held: 0 };
    expect(run(d, 0.4, stand)).toBe(0);
    expect(run(d, 0.2, stand)).toBe(1);
    expect(run(d, 5, stand)).toBe(0);
    // A small step away is not enough; a proper walk is
    run(d, 0.1, { ...stand, dist: 2.4, speed: 5 });
    expect(run(d, 2, stand)).toBe(0);
    run(d, 0.1, { ...stand, dist: 2.7, speed: 5 });
    expect(run(d, 0.6, stand)).toBe(1);
  });
  it('never opens while walking past, looking away or out of reach, and moving starts the wait again', () => {
    const d = { near: false, held: 0 };
    expect(run(d, 3, { ...stand, speed: 5 })).toBe(0);
    expect(run(d, 3, { ...stand, facing: 0 })).toBe(0);
    expect(run(d, 3, { ...stand, dist: 2.1 })).toBe(0);
    for (let i = 0; i < 5; i++) { expect(run(d, 0.4, stand)).toBe(0); run(d, 0.1, { ...stand, speed: 2 }); }
  });
});
