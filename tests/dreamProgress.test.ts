import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { migrate as bringUpToDate } from '../src/core/saveSteps';
import type { Profile } from '../src/core/types';
import { mergeGame } from '../src/family/gameMerge';
import { COLOURS, ITEMS, MODELLED, nearestPaint, PAINTS, ROOMS, V1_COLOUR_MAP, V1_ITEMS } from '../src/games/dream/catalog';
import { FIRST_ROOMS, loadDream, migrate, newDream, showTown, storeDream, windowColours } from '../src/games/dream/progress';

const V1_COLOURS = ['#F2729B', '#FFB020', '#FFD84D', '#7BC74D', '#3BA7E8', '#8B5CF6', '#FFFFFF', '#A86B3C'];
const V1_PAINTS: [string, string][] = [['#FFA8C2', '#F8B5C4'], ['#FFCF8F', '#FACE88'], ['#FFEE94', '#FFF4CA'], ['#B3EAA0', '#BDE09C'], ['#CDBBFF', '#C9A7FF'], ['#A6DAFF', '#BEE6F4'], ['#FFFFFF', '#FFF8EC']];
const fixture = JSON.parse(readFileSync('tests/fixtures/saves/2026-12.json', 'utf8'));
const v1 = () => ({
  v: 1, paid: 24, shown: 3,
  rooms: ROOMS.map((_, i) => ({ wall: V1_PAINTS[i][0], floor: 'wood', items: Array.from({ length: 4 }, (_, n) => ({ k: ITEMS[i * 4 + n].id, x: n - 1.5, z: 0.5, r: n, c: (i + n) % 8 })) })),
});

describe('Dream House saves', () => {
  it('come up to version 2 with every piece, place and turn kept', () => {
    const was = v1(), d = migrate(structuredClone(was));
    expect(d.v).toBe(2);
    was.rooms.forEach((r, i) => {
      expect(d.rooms[i].items.map((x) => x.k)).toEqual(r.items.map((x) => x.k));
      expect(d.rooms[i].floor).toBe('wood');
      d.rooms[i].items.forEach((x, n) => {
        expect(x.c).toBe(V1_COLOUR_MAP[r.items[n].c]);
        if (!ITEMS.find((t) => t.id === x.k)!.wall) expect(x.r).toBe(r.items[n].r);
      });
    });
    expect(d).toMatchObject({ paid: 24, shown: 3, hearts: 0, level: 0, unlockedRooms: FIRST_ROOMS });
    expect(d.owned).toEqual(V1_ITEMS);
    expect(V1_ITEMS).toHaveLength(38);
  });

  it('keep the same families of colour', () => {
    V1_COLOURS.forEach((c, i) => expect(COLOURS[V1_COLOUR_MAP[i]], c).toBe(c === '#FFB020' ? '#F5A524' : c));
    for (const [old, now] of V1_PAINTS) expect(nearestPaint(old), old).toBe(now);
    for (const p of PAINTS) expect(nearestPaint(p)).toBe(p);
    for (const r of ROOMS) expect(PAINTS).toContain(r.wall);
  });

  it('are the same whether brought up to date by the app or by the game', () => {
    for (const p of fixture.players) {
      const old = p.games.dream, up = bringUpToDate('dream', old).saved;
      expect(migrate(up)).toEqual(migrate(old));
      const at = (d: any) => d.rooms.map((r: any) => r.items.map((x: any) => [x.k, x.x, x.z, x.r]));
      expect(at(up)).toEqual(at(old));
      // The colours are only ever changed once
      const again = bringUpToDate('dream', up, 2);
      expect(again.saved).toEqual(up);
    }
  });

  it('are cleaned of junk, and never crash', () => {
    for (const bad of [undefined, null, 7, 'x', [], {}, { v: 9, rooms: [] }, { v: 2 }]) expect(migrate(bad)).toEqual(newDream());
    const d = migrate({ v: 2, rooms: [null, { wall: 'red', floor: 'lava', items: [{ k: 'dragon' }, null, { k: 'bed', x: 99, z: 'no', r: 7, c: 99 }] }], owned: ['bed', 4, 'bed'], hearts: -3, pet: { kind: 'wolf' }, mode: 'boss', stars: 5 });
    expect(d.rooms).toHaveLength(ROOMS.length);
    expect(d.rooms[1]).toMatchObject({ wall: ROOMS[1].wall, floor: ROOMS[1].floor });
    expect(d.rooms[1].items).toHaveLength(1);
    expect(d).toMatchObject({ hearts: 0, pet: null, mode: null, owned: V1_ITEMS, stars: { day: '', found: [] } });
  });

  it('go round and come back the same', () => {
    const p = { games: {} } as unknown as Profile;
    const d = migrate(v1());
    Object.assign(d, { hearts: 12, level: 3, visitor: { id: 'lulu', room: 'bedroom', ask: 'lulu-bedlamp', day: '2026-12-24' }, guestBook: ['pip'], sets: ['ocean'], pet: { kind: 'kitten', name: 'Button' }, stars: { day: '2026-12-24', found: [1, 4] }, photos: [{ id: 'a', at: '2026-12-24', room: 0 }], mode: 'designer', ext: { roof: 'red' }, lastPaidDay: '2026-12-24' });
    d.unlockedRooms.push('attic'); d.owned.push('shell-bed');
    d.rooms[0].items[1].on = 0;
    storeDream(p, structuredClone(d));
    expect(loadDream(p)).toEqual(d);
    expect(windowColours(p)).toEqual(d.rooms.slice(0, 3).map((r) => r.wall));
  });

  it('from two tablets keep the best of both', () => {
    const a = { ...newDream(), hearts: 9, owned: [...V1_ITEMS, 'x'], paid: 4 }, b = { ...newDream(), hearts: 12, level: 2, owned: [...V1_ITEMS, 'y'], paid: 30 };
    const m = mergeGame('dream', a, b) as any;
    expect(m).toMatchObject({ hearts: 12, level: 2, paid: 30, owned: [...V1_ITEMS, 'x', 'y'] });
  });
});

describe('what the tick earns', () => {
  const fill = (d: ReturnType<typeof newDream>, n: number) => { for (let i = 0; i < n; i++) d.rooms[i % 6].items.push({ k: 'duck', x: 0, z: 0, r: 0, c: 0 }); };
  it('is a coin for two new things, and one a day for tidying up', () => {
    const d = newDream();
    fill(d, 4);
    expect(showTown(d, '2026-12-24').coins).toBe(3);
    for (let i = 0; i < 5; i++) expect(showTown(d, '2026-12-24').coins).toBe(0);
    expect(showTown(d, '2026-12-25').coins).toBe(1);
    // Putting things away and getting them out again is not new
    d.rooms.forEach((r) => (r.items = []));
    showTown(d, '2026-12-25'); fill(d, 4);
    expect(showTown(d, '2026-12-25').coins).toBe(0);
  });
  it('is never more than six for new things', () => {
    const d = newDream();
    fill(d, 60);
    expect(showTown(d, '2026-12-24')).toMatchObject({ coins: 7, items: 60, allRooms: true });
  });
});

describe('Dream House models', () => {
  const list = 'public/models/dream/models.json';
  it.skipIf(!existsSync(list))('are all there for the pieces that say they have one', () => {
    const have = Object.keys(JSON.parse(readFileSync(list, 'utf8')));
    for (const id of MODELLED) { expect(have, id).toContain(id); expect(V1_ITEMS, id).toContain(id); }
  });
});
