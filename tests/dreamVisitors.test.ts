import { describe as group, expect, it } from 'vitest';
import { FLOORS, item, PAINTS, ROOMS } from '../src/games/dream/catalog';
import { addHearts, LEVELS, migrate, newDream, nextPresent, presentWaiting, PRESENTS, READY, type DreamSave } from '../src/games/dream/progress';
import { bestRoom, checkRequest, describe, goodbye, invite, pickRequest, request, REQUESTS, REST_MS, notYet, visitorDue, VISITORS } from '../src/games/dream/visitors';

const seeded = (n: number) => () => (n = (n * 16807) % 2147483647) / 2147483647;
const place = (d: DreamSave, room: number, k: string, c = 0) => d.rooms[room].items.push({ k, x: 0, z: 0, r: 0, c });

group('what visitors ask for', () => {
  it('has at least 30 wishes, all for things that exist, and somebody for each visitor', () => {
    expect(REQUESTS.length).toBeGreaterThanOrEqual(30);
    expect(new Set(REQUESTS.map((r) => r.id)).size).toBe(REQUESTS.length);
    for (const n of [[1, 12], [2, 10], [3, 8]]) expect(REQUESTS.filter((r) => r.needs.length === n[0]).length).toBeGreaterThanOrEqual(n[1]);
    for (const r of REQUESTS) {
      if (r.room) expect(ROOMS.some((x) => x.id === r.room), r.id).toBe(true);
      for (const n of r.needs) {
        if ('item' in n) expect(item(n.item), r.id).toBeTruthy(); else if ('wall' in n) expect(PAINTS[n.wall], r.id).toBeTruthy(); else expect(FLOORS.some((f) => f.id === n.floor), r.id).toBe(true);
      }
    }
    for (const v of VISITORS) expect(REQUESTS.some((r) => r.visitor === v.id && r.needs.length === 1), v.id).toBe(true);
  });

  it('says it in a sentence that sounds right', () => {
    expect(describe(request('lulu-bedlamp')!)).toBe('Lulu would love a pink bed and a lamp in the bedroom!');
    expect(describe(request('toad-pond')!)).toBe('Turbo Toad would love a bath, a green plant and pale blue walls in the bathroom!');
    expect(describe(request('pebbling-green')!)).toBe('The Pebbling would love a little tree and a grassy carpet!');
    for (const r of REQUESTS) expect(describe(r), r.id).not.toMatch(/undefined|\ba [aeiou]|\ban [^aeiou]|  /);
  });

  it('gives a star for each part, and always at least one', () => {
    const d = newDream(), r = request('lulu-dream')!;
    d.rooms[0].wall = PAINTS[0];
    expect(checkRequest(d.rooms[0], r)).toEqual({ met: [false, false, false], stars: 1 });
    place(d, 0, 'bed', 1);
    expect(checkRequest(d.rooms[0], r).met).toEqual([false, false, false]); // the wrong colour
    d.rooms[0].items[0].c = 0; place(d, 0, 'teddy', 8);
    expect(checkRequest(d.rooms[0], r)).toEqual({ met: [true, true, false], stars: 2 });
    d.rooms[0].wall = PAINTS[5];
    expect(checkRequest(d.rooms[0], r)).toEqual({ met: [true, true, true], stars: 3 });
  });

  it('finds the room that suits a wish best', () => {
    const d = newDream();
    place(d, 4, 'teddy');
    expect(bestRoom(d, request('lulu-teddy')!, 0)).toBe(4);
    expect(bestRoom(d, request('wick-lamp')!, 2)).toBe(2);
    expect(bestRoom(d, request('barnaby-cake')!, 2)).toBe(1);
  });
});

group('who calls, and when', () => {
  it('never repeats one of the last five wishes, and meets new friends first', () => {
    const d = newDream(), rng = seeded(5), met: string[] = [], asks: string[] = [];
    for (let i = 0; i < 40; i++) {
      const r = pickRequest(d, false, i % 6, rng);
      expect(asks.slice(-5)).not.toContain(r.id);
      asks.push(r.id);
      if (!met.includes(r.visitor)) met.push(r.visitor);
      if (i < 2) expect(r.needs).toHaveLength(1);
      invite(d, r, 0, '2026-01-01'); goodbye(d, 0, i, '2026-01-01');
      if (i === 9) expect(met).toHaveLength(VISITORS.length);
    }
  });

  it('asks a Little Helper for one thing, in the room they are in', () => {
    const d = newDream(), rng = seeded(3);
    d.guestBook = VISITORS.map((v) => v.id);
    for (let i = 0; i < 60; i++) { const r = pickRequest(d, true, 1, rng); expect(r.needs).toHaveLength(1); if (r.room) expect(r.room).toBe('kitchen'); }
  });

  it("doesn't ask for what is already there", () => {
    const d = newDream();
    for (const k of ['teddy', 'flowerbed', 'lamp', 'bookshelf', 'plant']) place(d, 0, k);
    for (let i = 1; i < 60; i++) expect(['lulu-teddy', 'bumble-flowers', 'wick-lamp', 'bobbin-books', 'pebbling-plant']).not.toContain(pickRequest(d, false, 0, seeded(i)).id);
  });

  it('lets somebody new put something in the house before anyone rings', () => {
    const d = newDream();
    expect(notYet(d)).toBe(true);
    place(d, 2, 'sofa');
    expect(notYet(d)).toBe(false);
    d.rooms[2].items = []; d.lastGuest = { at: 5, day: 'A' };
    expect(notYet(d)).toBe(false); // an empty house later on doesn't keep anyone away
  });

  it('waits twenty minutes, or until a new day, before the next one', () => {
    const d = newDream();
    expect(visitorDue(d, 0, 'A')).toBe(true);
    invite(d, request('wick-lamp')!, 0, 'A');
    expect(visitorDue(d, 1e12, 'B')).toBe(false); // somebody is already waiting, for as long as you like
    goodbye(d, 0, 1000, 'A');
    expect(visitorDue(d, 1000 + REST_MS - 1, 'A')).toBe(false);
    expect(visitorDue(d, 1000 + REST_MS + 1, 'A')).toBe(true);
    expect(visitorDue(d, 2000, 'B')).toBe(true);
  });

  it('pays stars for what was met, and still says thank you if it was not all there', () => {
    const d = newDream();
    place(d, 0, 'bed', 0);
    invite(d, request('lulu-bedlamp')!, 0, 'A');
    expect(goodbye(d, 0, 1, 'A')).toEqual({ stars: 1, coins: 4, all: false, name: 'Lulu' });
    place(d, 0, 'lamp', 0);
    invite(d, request('lulu-bedlamp')!, 0, 'A');
    expect(goodbye(d, 0, 2, 'A')).toEqual({ stars: 2, coins: 5, all: true, name: 'Lulu' });
    expect(d.guestBook).toEqual(['lulu']);
  });
});

group('Cosy Hearts', () => {
  it('reaches the levels at the right numbers, once each', () => {
    const d = newDream();
    expect(addHearts(d, 4)).toEqual([]);
    expect(addHearts(d, 1)).toEqual([1]);
    expect(addHearts(d, 0)).toEqual([]);
    expect(addHearts(d, 15)).toEqual([2, 3]);
    expect(d.level).toBe(3);
    addHearts(d, 1000);
    expect(d.level).toBe(LEVELS.length);
  });

  it('gives each present once, in order, and never promises one that is not made', () => {
    const d = newDream();
    expect(presentWaiting(d, PRESENTS)).toBeNull();
    expect(nextPresent(d, PRESENTS)).toEqual({ present: 'pet', share: 0, left: 5 });
    addHearts(d, 12);
    expect(presentWaiting(d, PRESENTS)).toBe('pet');
    d.pet = { kind: 'kitten', name: 'Mitten' };
    expect(presentWaiting(d, PRESENTS)).toBe('room:attic');
    // Not made yet: nothing is shown, and the hearts are kept for the day it is
    expect(presentWaiting(d, ['pet'])).toBeNull();
    expect(nextPresent(d, ['pet'])).toBeNull();
    d.unlockedRooms.push('attic');
    expect(presentWaiting(d, PRESENTS)).toBeNull();
    expect(READY.every((p) => PRESENTS.includes(p))).toBe(true);
  });

  it('keeps hearts, guests and who is waiting, and copes with an older save that has none', () => {
    const d = newDream();
    invite(d, request('wick-lamp')!, 0, 'A'); addHearts(d, 7); d.lastGuest = { at: 5, day: 'A' }; d.lastAsks = ['wick-rug'];
    expect(migrate(JSON.parse(JSON.stringify(d)))).toEqual(d);
    const old = JSON.parse(JSON.stringify(newDream())); delete old.lastGuest; delete old.lastAsks;
    expect(migrate(old)).toEqual(newDream());
    expect(migrate({ ...old, visitor: { id: 'x', ask: 'no-such-wish' } }).visitor).toBeNull();
  });
});
