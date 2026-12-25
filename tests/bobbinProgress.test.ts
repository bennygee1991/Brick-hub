/** Bobbin's second save: the world table, and first-version saves that carry on exactly where they were. */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BOARDS } from '../src/core/leaderboards';
import { mergeGame } from '../src/family/gameMerge';
import { BOBBIN_COLOURS } from '../src/games/bobbin/colours';
import { ALL_LEVELS, parseLevel } from '../src/games/bobbin/levels';
import { bridgeOpen, isOpen, levelProg, mapPath, progress, totals } from '../src/games/bobbin/progress';
import { finaleCards, FOUND, PAGE_ORDER, PAGES, worldDoneCard } from '../src/games/bobbin/story';
import { mapBook, startSpread, worldWaiting } from '../src/games/bobbin/mapBook';
import { ALL_COINS, COMING, FINDS, SCENES, WORLDS } from '../src/games/bobbin/worlds';
import * as THREE from 'three';

const L = (done: boolean, coins = [false, false, false], page = false, secrets: string[] = []) => ({ done, coins, page, secrets, bestTime: done ? 50 : null });
const V1 = () => ({
  levels: { '1-1': L(true, [true, true, true], true, ['a']), '1-2': L(true, [true, true, true]), '1-g': L(true, [true]), '1-3': L(true), '1-4': L(true), '1-f': L(true, [false, false]), '2-1': L(true), '2-2': L(true), '2-3': L(true) },
  buttons: 40, buttonsAll: 160, outfit: 'bee', owned: ['classic', 'berry', 'bee'], seenIntro: true, seenFinale: true, glade: true, seenWood: true, at: '2-3',
});

describe('Bobbin’s saves', () => {
  it('carries a first-version save on, with the same levels open and nothing lost', () => {
    const old = V1(), prog = progress({ games: { bobbin: old } } as never);
    expect(prog.version).toBe(2);
    expect(prog.found).toEqual({ '1-g': true });
    expect([prog.worlds[1].done, prog.worlds[2].seenWelcome, prog.worlds[2].done]).toEqual([true, true, true]);
    for (const id of mapPath().filter((x) => x < '3')) expect(isOpen(prog, id), id).toBe(true);
    expect(isOpen(prog, '3-1'), '7 coins are not enough for World 3').toBe(false);
    expect(totals(prog)).toEqual({ coins: 7, pages: 1, secrets: 1 });
    expect(prog).toMatchObject({ buttons: 40, buttonsAll: 160, outfit: 'bee', owned: ['classic', 'berry', 'bee'], at: '2-3', glade: true, seenFinale: true, seenWood: true });
    expect(prog.levels).toEqual(old.levels);
  });

  it('opens and saves again without changing, and survives a save with nothing in it', () => {
    const p = { games: { bobbin: V1() } } as never as { games: { bobbin: unknown } };
    progress(p as never);
    const once = JSON.parse(JSON.stringify(p.games.bobbin));
    expect(JSON.parse(JSON.stringify(progress({ games: { bobbin: once } } as never)))).toEqual(once);
    for (const raw of [undefined, {}, { levels: null, worlds: null, found: null }]) expect(progress({ games: { bobbin: raw } } as never).at).toBe('1-1');
  });

  it('in a new save, opens each level after the one before, and hidden ones only once found', () => {
    const prog = progress({ games: {} } as never);
    expect(mapPath().filter((id) => isOpen(prog, id))).toEqual(['1-1']);
    for (const w of WORLDS) {
      for (const id of w.levels.filter((x) => !w.hidden.includes(x))) {
        if (id === w.levels[0] && w.gate) {
          expect(isOpen(prog, id), 'the bridge is up').toBe(false);
          // Every coin so far, up to one short of the gate; then one more
          const collect = (n: number) => { for (const l of mapPath()) if (l < id) { const lp = levelProg(prog, l); lp.coins = lp.coins.map(() => n-- > 0); } };
          collect(w.gate - 1);
          expect([bridgeOpen(prog, w.n), isOpen(prog, id)]).toEqual([false, false]);
          collect(w.gate);
        }
        expect(isOpen(prog, id), id).toBe(true);
        levelProg(prog, id).done = true;
      }
      for (const id of w.hidden) { expect(isOpen(prog, id)).toBe(false); prog.found[id] = true; expect(isOpen(prog, id)).toBe(true); expect(FOUND[id], id).toBeTruthy(); }
    }
    expect(isOpen(prog, '9-9')).toBe(false);
  });

  it('joins two tablets, one of them not updated yet, without losing anything', () => {
    const a = progress({ games: { bobbin: { ...V1(), glade: false, buttonsTaken: { '1-1': [0, 1] } } } } as never), b = V1();
    a.buttonsTaken = { '1-1': [0, 1], '1-2': [4] };
    const other = { ...JSON.parse(JSON.stringify(a)), buttonsTaken: { '1-1': [1, 7] }, found: { '1-g': true } };
    const both = mergeGame('bobbin', a, other) as ReturnType<typeof progress>;
    expect(both.buttonsTaken['1-1'].sort()).toEqual([0, 1, 7]);
    expect([both.buttonsTaken['1-2'], both.found['1-g']]).toEqual([[4], true]);
    expect(progress({ games: { bobbin: mergeGame('bobbin', a, b) } } as never).found['1-g']).toBe(true);
  });
});

describe('Bobbin’s world table', () => {
  const files = readdirSync('src/games/bobbin/levels').filter((f) => f.endsWith('.tmj')).map((f) => f.slice(0, -4)).sort();

  it('knows every map, what is in it and where it stands', () => {
    expect(mapPath().filter((id) => !SCENES.includes(id)).sort()).toEqual(files);
    expect(Object.keys(FINDS).sort()).toEqual([...mapPath()].sort());
    for (const id of files) {
      const d = parseLevel(id, readFileSync(`src/games/bobbin/levels/${id}.tmj`, 'utf8'));
      expect({ coins: d.coins.length, page: !!d.page, secrets: d.secrets.length }, id).toEqual(FINDS[id]);
      expect(d.name).toBe(ALL_LEVELS.find((l) => l.id === id)!.name);
    }
    for (const w of WORLDS) { expect(Object.keys(w.spots).sort()).toEqual([...w.levels].sort()); expect(w.levels).toContain(w.finale); }
  });

  it('refuses a map whose Dragon Coins are not numbered properly, and sorts ones that are', () => {
    const map = (...n: number[]) => {
      const d = JSON.parse(readFileSync('src/games/bobbin/levels/1-1.tmj', 'utf8'));
      const objs = d.layers.find((l: { type: string }) => l.type === 'objectgroup').objects;
      const coins = objs.filter((o: { type?: string; class?: string }) => (o.class || o.type) === 'coin');
      coins.forEach((c: { properties: { name: string; value: number }[] }, i: number) => { c.properties.find((p) => p.name === 'i')!.value = n[i]; });
      return JSON.stringify(d);
    };
    expect(parseLevel('1-1', map(2, 0, 1)).coins.map((c) => c.i)).toEqual([0, 1, 2]);
    expect(() => parseLevel('1-1', map(0, 2, 3))).toThrow('1-1: Dragon Coins must be numbered 0 to 2');
    expect(() => parseLevel('1-g', map(0, 1, 2))).toThrow('worlds.ts says it has 1');
  });

  it('gives every level a time board in the Town Hall, and no board without a level', () => {
    const boards = BOARDS.filter((b) => b.game === 'bobbin' && b.board.endsWith('-time')).map((b) => b.board).sort();
    expect(boards).toEqual(ALL_LEVELS.filter((l) => !l.scene).map((l) => `bb-${l.id}-time`).sort());
  });

  it('opens Puddlewick with 14 Dragon Coins after World 2, and shows its hidden attic only once found', () => {
    const p = progress({ games: { bobbin: V1() } } as never), full = (id: string) => { p.levels[id] = L(true, [true, true, true]); };
    expect(isOpen(p, '3-1')).toBe(false);
    ['1-3', '1-4', '2-1', '2-2'].forEach(full);
    expect(isOpen(p, '3-1')).toBe(true);
    expect(isOpen(p, '3-2')).toBe(false);
    for (const id of ['3-1', '3-2', '3-3']) full(id);
    expect([isOpen(p, '3-g'), isOpen(p, '3-4')]).toEqual([false, true]);
    p.found['3-g'] = true;
    expect(isOpen(p, '3-g')).toBe(true);
  });

  it('has a Story Page card for every page on a map', () => {
    for (const id of mapPath()) if (FINDS[id].page) expect(PAGES[id]?.text, id).toBeTruthy();
    expect(PAGE_ORDER).toEqual(mapPath().filter((id) => FINDS[id].page));
  });

  it('tells a gate’s real numbers', () => {
    const c = worldDoneCard(1, 4);
    expect(c).toMatchObject({ need: 6, coins: 4 });
    expect(c.text).toContain('needs 6 Dragon Coins. You have 4!');
    expect(worldDoneCard(1, 9).text).toContain('it is open');
    expect(finaleCards(1, 4).map((x) => x.scene)).toEqual(['flapaway', 'onward']);
    expect(ALL_COINS).toBe(48);
    expect(worldDoneCard(2, 14)).toMatchObject({ need: 14, coins: 14 });
  });

  it('uses only the palette and Bobbin’s own few colours', () => {
    const ok = new Set(BOBBIN_COLOURS.map((c) => c.toUpperCase()));
    for (const f of readdirSync('src/games/bobbin').filter((x) => x.endsWith('.ts'))) {
      const odd = (readFileSync(`src/games/bobbin/${f}`, 'utf8').match(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi) ?? []).filter((c) => !ok.has(c.toUpperCase()));
      expect(odd, f).toEqual([]);
    }
  });
});

describe('the storybook map', () => {
  it('opens where Bobbin stands, and an old save opens on the first spread', () => {
    expect(startSpread(progress({ games: { bobbin: V1() } } as never))).toBe(0);
    expect(startSpread(progress({ games: {} } as never))).toBe(0);
    expect(startSpread({ ...progress({ games: {} } as never), at: 'gone' })).toBe(0);
  });

  it('turns a page there and back, with one spread to tap at a time', () => {
    // jsdom has no canvas, so signs and painted pages draw on a stand-in
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = (() => new Proxy({}, { get: () => () => ({ addColorStop() {} }), set: () => true })) as never;
    try {
      const prog = progress({ games: { bobbin: V1() } } as never), path = mapPath().filter((id) => isOpen(prog, id));
      const map = mapBook(new THREE.Scene(), prog, path, 0);
      let turned = 0;
      map.onTurned = () => turned++;
      const what = () => map.hits().map((h) => h.userData.hit);
      expect(what().filter((x) => x.i !== undefined).length).toBe(path.length);
      expect(what().filter((x) => x.world).map((x) => x.world)).toEqual([2, 3]);
      expect(map.turn(0)).toBe(false);
      expect(map.turn(1)).toBe(true);
      expect([map.turn(0), map.turning, map.hits().length], 'nothing to tap while a page is in the air').toEqual([false, true, 0]);
      for (let i = 0; i < 40; i++) map.update(0.05, i * 0.05);
      expect([map.spread, map.turning, turned]).toEqual([1, false, 1]);
      expect(new Set(what().map((x) => x.world))).toEqual(new Set([4]));
      expect(map.turn(0)).toBe(true);
      map.update(5, 9);
      expect([map.spread, turned]).toEqual([0, 2]);
    } finally { HTMLCanvasElement.prototype.getContext = real; }
  });

  it('has every spot on its own page, clear of its neighbours', () => {
    const at = [...WORLDS.map((w) => ({ n: w.n, s: w.spread, spots: Object.values(w.spots) })), ...COMING.map((w) => ({ n: w.n, s: w.spread, spots: w.spots }))];
    for (const w of at) for (const [x, z] of w.spots) {
      expect(w.n % 2 ? x < 0 : x > 0, `world ${w.n} is on the ${w.n % 2 ? 'left' : 'right'} page`).toBe(true);
      expect(Math.abs(x) < 10.4 && z > -4 && z < 4).toBe(true);
    }
    for (const s of [0, 1]) { const all = at.filter((w) => w.s === s).flatMap((w) => w.spots); all.forEach((a, i) => all.slice(i + 1).forEach((b) => expect(Math.hypot(a[0] - b[0], a[1] - b[1])).toBeGreaterThan(1.9))); }
    expect(worldWaiting(progress({ games: {} } as never), 3)).toBe(true);
  });
});
