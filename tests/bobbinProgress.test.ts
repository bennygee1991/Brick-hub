/** Bobbin's second save: the world table, and first-version saves that carry on exactly where they were. */
import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { BOARDS } from '../src/core/leaderboards';
import { mergeGame } from '../src/family/gameMerge';
import { BOBBIN_COLOURS } from '../src/games/bobbin/colours';
import { ALL_LEVELS, parseLevel } from '../src/games/bobbin/levels';
import { bridgeOpen, isOpen, levelProg, mapPath, progress, totals } from '../src/games/bobbin/progress';
import { finaleCards, FOUND, worldDoneCard } from '../src/games/bobbin/story';
import { ALL_COINS, FINDS, WORLDS } from '../src/games/bobbin/worlds';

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
    for (const id of mapPath()) expect(isOpen(prog, id), id).toBe(true);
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
          levelProg(prog, '1-1').coins = [true, true, true];
          levelProg(prog, '1-2').coins = [true, true, false];
          expect([bridgeOpen(prog, w.n), isOpen(prog, id)]).toEqual([false, false]);
          levelProg(prog, '1-2').coins = [true, true, true];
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
    expect([...mapPath()].sort()).toEqual(files);
    expect(Object.keys(FINDS).sort()).toEqual(files);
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
    expect(boards).toEqual(ALL_LEVELS.map((l) => `bb-${l.id}-time`).sort());
  });

  it('tells a gate’s real numbers', () => {
    const c = worldDoneCard(1, 4);
    expect(c).toMatchObject({ need: 6, coins: 4 });
    expect(c.text).toContain('needs 6 Dragon Coins. You have 4!');
    expect(worldDoneCard(1, 9).text).toContain('it is open');
    expect(finaleCards(1, 4).map((x) => x.scene)).toEqual(['flapaway', 'onward']);
    expect(ALL_COINS).toBe(24);
  });

  it('uses only the palette and Bobbin’s own few colours', () => {
    const ok = new Set(BOBBIN_COLOURS.map((c) => c.toUpperCase()));
    for (const f of readdirSync('src/games/bobbin').filter((x) => x.endsWith('.ts'))) {
      const odd = (readFileSync(`src/games/bobbin/${f}`, 'utf8').match(/#(?:[0-9a-f]{6}|[0-9a-f]{3})\b/gi) ?? []).filter((c) => !ok.has(c.toUpperCase()));
      expect(odd, f).toEqual([]);
    }
  });
});
