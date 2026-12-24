import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fam, progressFor, settingsFor, today, useFamilyStorage } from '../src/family/family';
import { mergeProgress } from '../src/family/merge';
import { DAY_TOKENS, addMiss, arcadeOf, cabinetStars, earnTokens, findTokens, openArcade, plaqueFor, roundStars, scoreRound, tidyMisses, tokensFor, tokensOf, type Score } from '../src/homework/arcade/arcade';
import { ROUND, ROUND_YOUNG, makeQ, sameQ, SHAPE_SKILLS, warmUp, withId, type CabinetId, type Ctx } from '../src/homework/arcade/cabinets';
import { caughtWords } from '../src/homework/arcade/aquarium';
import { LAYOUT } from '../src/homework/arcade/games/shapeParade';
import { GAMES, rowOf, type CabinetGame, type Kit, type Win } from '../src/homework/arcade/games/game';
import { seeded } from '../src/homework/questions';

/** The real toy games; most tests here use the plain buttons, or a game made up for the test. */
const REAL = { ...GAMES };

const mem = () => { const d: Record<string, string> = {}; return { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => { d[k] = v; } }; };
beforeEach(() => { for (const k of Object.keys(GAMES)) delete GAMES[k as CabinetId]; useFamilyStorage(mem()); vi.useFakeTimers(); history.replaceState(null, '', '/?test'); });
afterEach(() => { vi.useRealTimers(); document.body.replaceChildren(); vi.restoreAllMocks(); });
const tick = (ms: number) => vi.advanceTimersByTimeAsync(ms);
const ctx = (young: boolean, seed = 1): Ctx => ({ r: seeded(seed), young, phonicsSet: 8, tricky: [], tables: [3, 4, 8], upTo: 10, focus: [] });

/** The simplest game there could be: a box for each answer. It writes down what it is told. */
function dummy(id: CabinetId, log: string[]): CabinetGame {
  return {
    id,
    mount: (f) => { f.append(document.createElement('i')); log.push('mount'); },
    present: (q) => (q.choices ?? []).map((value, i) => ({ value, slot: rowOf(q.choices!.length, { y: 0.5, w: 0.2, h: 0.5 })[i], paint: (el) => { el.textContent = value; } })),
    right: async (_v, o: Win) => { log.push(`right ${o.firstTry} ${o.streak}`); },
    miss: (_v, o) => { log.push(`miss ${o.willRetry}`); },
    reveal: () => { log.push('reveal'); },
    end: async (o) => { log.push(`end ${o.right}/${o.total} ${o.stars}`); },
    dispose: () => { log.push('dispose'); },
  };
}

const open = (kid: number, seed = 4) => {
  const c = fam().family.children[kid], root = document.createElement('div');
  if (!kid) settingsFor(c.key).phonicsUpTo = 8;
  document.body.append(root);
  return { c, root, close: openArcade(root, { child: c, rng: seeded(seed), onClose: () => {} }) };
};
const api = () => (window as any).__arcade;
/** Plays the open round, missing the questions in `slips` this many times first. */
async function playOut(root: HTMLElement, slips: Record<number, number> = {}): Promise<number> {
  let i = 0;
  for (let step = 0; step < 200 && api().view() === 'play'; step++) {
    // A toy game takes a moment between questions
    if (!api().current() || !root.querySelector('[data-right="true"]:not(.good), .la-entry:not(.good)')) { if (!api().current() && i) break; await tick(300); continue; }
    for (let n = 0; n < (slips[i] ?? 0); n++) {
      const bad = root.querySelector<HTMLElement>('[data-right="false"]:not([disabled])');
      if (bad) bad.click();
      else if (root.querySelector('.la-pad')) { root.querySelector<HTMLElement>('[data-k="1"]')!.click(); root.querySelector<HTMLElement>('[data-k="ok"]')!.click(); }
    }
    const right = root.querySelector<HTMLElement>('[data-right="true"]');
    if (right) right.click();
    else if (root.querySelector('.la-pad') && !(slips[i] > 1)) { for (const d of api().current().answer) root.querySelector<HTMLElement>(`[data-k="${d}"]`)!.click(); root.querySelector<HTMLElement>('[data-k="ok"]')!.click(); }
    await tick(2600);
    i++;
  }
  return i;
}
/** Everything a round changes, without the times of day in it. */
const saved = (key: string) => { const p = JSON.parse(JSON.stringify(progressFor(key))); delete p.updatedAt; for (const s of Object.values(p.skills) as { times?: unknown }[]) delete s.times; for (const d of Object.values(p.days) as { seconds?: unknown }[]) delete d.seconds; return p; };

describe('The toy game frame', () => {
  it('plays exactly as the plain buttons do: the same scores, misses, tokens, day and skills', async () => {
    const seen: unknown[] = [];
    for (const withGame of [false, true]) {
      useFamilyStorage(mem());
      const log: string[] = [];
      if (withGame) GAMES.words = async () => dummy('words', log); else delete GAMES.words;
      const { c, root, close } = open(0);
      root.querySelector<HTMLElement>('[data-cab="words"]')!.click();
      await tick(10);
      expect(api().game()).toBe(withGame ? 'words' : null);
      expect(!!root.querySelector('.la-field')).toBe(withGame);
      expect(await playOut(root, { 1: 1, 3: 2 })).toBe(ROUND_YOUNG.practice);
      await tick(3100);
      expect(root.querySelector('.la-end')).toBeTruthy();
      seen.push(saved(c.key));
      if (withGame) {
        expect(log.filter((x) => x === 'mount')).toHaveLength(1);
        expect(log).toContain('miss true');
        expect(log).toContain('reveal');
        expect(log.at(-2)).toBe('end 4/6 3');
        expect(log.at(-1)).toBe('dispose');
      }
      close();
    }
    delete GAMES.words;
    expect(seen[1]).toEqual(seen[0]);
  });

  it('keys 1 to 9 pick a toy, and there is one right one', async () => {
    GAMES.words = async () => dummy('words', []);
    const { root, close } = open(0);
    root.querySelector<HTMLElement>('[data-cab="words"]')!.click();
    await tick(10);
    const all = [...root.querySelectorAll<HTMLElement>('.la-target')];
    expect(all.length).toBeGreaterThanOrEqual(2);
    expect(all.filter((b) => b.dataset.right === 'true')).toHaveLength(1);
    const k = all.findIndex((b) => b.dataset.right === 'true');
    window.dispatchEvent(new KeyboardEvent('keydown', { key: String(k + 1) }));
    expect(all[k].classList.contains('good')).toBe(true);
    expect(api().tokens()).toBe(1);
    delete GAMES.words;
    close();
  });

  it('a game that will not load or draw steps aside for the big buttons, and a grown-up can choose them', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    for (const bad of [async () => { throw new Error('no file'); }, async () => ({ ...dummy('words', []), mount: () => { throw new Error('no picture'); } })]) {
      GAMES.words = bad as () => Promise<CabinetGame>;
      const { root, close } = open(0);
      root.querySelector<HTMLElement>('[data-cab="words"]')!.click();
      await tick(10);
      expect(root.querySelector('.la-field')).toBeNull();
      expect(root.querySelectorAll('.la-choice').length).toBeGreaterThanOrEqual(2);
      close();
    }
    expect(warn).toHaveBeenCalled();
    const make = vi.fn(async () => dummy('words', []));
    GAMES.words = make;
    for (const access of [{ bigButtons: true }, { scenes: false }]) {
      const { c, root, close } = open(0);
      settingsFor(c.key).access = access;
      root.querySelector<HTMLElement>('[data-cab="words"]')!.click();
      await tick(10);
      expect(root.querySelectorAll('.la-choice').length).toBeGreaterThanOrEqual(2);
      close();
    }
    expect(make).not.toHaveBeenCalled();
    delete GAMES.words;
  });
});

describe('Penny Tokens', () => {
  it('one for a right answer on the first or second try, and one more for a run', () => {
    expect(tokensFor({ ok: true, tries: 0, streak: 1, young: false })).toBe(1);
    expect(tokensFor({ ok: true, tries: 1, streak: 0, young: false })).toBe(1);
    expect(tokensFor({ ok: true, tries: 2, streak: 0, young: false })).toBe(0);
    expect(tokensFor({ ok: false, tries: 1, streak: 0, young: false })).toBe(0);
    expect(tokensFor({ ok: true, tries: 0, streak: 5, young: false })).toBe(2);
    expect(tokensFor({ ok: true, tries: 0, streak: 3, young: true })).toBe(2);
    expect(tokensFor({ ok: true, tries: 0, streak: 4, young: true })).toBe(1);
  });
  it('a round of 8 with 6 right first time, 1 on the second try and 1 shown pays 7, and is still there next time', async () => {
    const { c, root, close } = open(1);
    root.querySelector<HTMLElement>('[data-cab="spell"]')!.click();
    root.querySelector<HTMLElement>('[data-mode="practice"]')!.click();
    expect(await playOut(root, { 2: 1, 5: 2 })).toBe(ROUND.practice);
    expect(tokensOf(c)).toBe(7);
    expect(root.querySelector('.la-won')!.getAttribute('aria-label')).toBe('7 tokens');
    close();
    const again = open(1);
    expect(again.root.querySelector('.la-tokens b')!.textContent).toBe('7');
    again.close();
  });
  it('the jar holds a day of them, then starts again tomorrow', () => {
    const c = fam().family.children[1];
    expect(earnTokens(c, 149, new Date('2026-03-02T10:00:00'))).toBe(149);
    expect(earnTokens(c, 5, new Date('2026-03-02T18:00:00'))).toBe(DAY_TOKENS - 149);
    expect(earnTokens(c, 5, new Date('2026-03-02T18:30:00'))).toBe(0);
    expect(earnTokens(c, 5, new Date('2026-03-03T09:00:00'))).toBe(5);
    expect(tokensOf(c)).toBe(155);
  });
  it('a child who played before there were tokens finds ten, once; a new child starts with none', () => {
    const [a, b] = fam().family.children;
    arcadeOf(a).scores['count:practice'] = { best: 5, last: 5, plays: 1, acc: 80 };
    expect(findTokens(a)).toBe(10);
    expect(findTokens(a)).toBe(0);
    expect(findTokens(b)).toBe(0);
    expect([tokensOf(a), tokensOf(b)]).toEqual([10, 0]);
  });
});

describe('Stars and plaques', () => {
  it('one for finishing, two for the pass mark, three for nearly all; on the clock by how many', () => {
    const s = (right: number, total: number, young: boolean, timed = false, isBest = false) => roundStars({ right, total, young, timed, isBest });
    expect([s(0, 8, false), s(5, 8, false), s(6, 8, false), s(7, 8, false), s(8, 8, false)]).toEqual([1, 1, 2, 3, 3]);
    expect([s(1, 6, true), s(4, 6, true), s(6, 6, true)]).toEqual([1, 3, 3]);
    expect([s(4, 9, false, true), s(10, 12, false, true), s(20, 21, false, true), s(6, 8, false, true, true)]).toEqual([1, 2, 3, 3]);
  });
  it('are kept for each way of playing and never go down', () => {
    const scores: Record<string, Score> = {};
    scoreRound(scores, 'tables:practice', 8, 8); scoreRound(scores, 'tables:practice', 1, 8);
    expect(scores['tables:practice'].stars).toBe(3);
    scoreRound(scores, 'spell:warm', 1, 4);
    expect([cabinetStars(scores, 'tables'), cabinetStars(scores, 'spell'), cabinetStars(scores, 'mental')]).toEqual([3, 1, 0]);
  });
  it('plaques come at 3, 10 and 25 rounds, however they went', () => {
    expect([0, 2, 3, 9, 10, 24, 25, 90].map(plaqueFor)).toEqual([null, null, 'bronze', 'bronze', 'silver', 'silver', 'gold', 'gold']);
  });
  it('the floor shows the plaque, and a gold one is a sticker', async () => {
    const { c, root, close } = open(0);
    arcadeOf(c).scores['words:practice'] = { best: 6, last: 6, plays: 24, acc: 100, stars: 3 };
    root.querySelector<HTMLElement>('[data-cab="words"]')!.click();
    await playOut(root);
    expect(progressFor(c.key).stickers!['arcade:plaque:words']).toBeTruthy();
    api().home();
    const cab = root.querySelector('[data-cab="words"]')!;
    expect(cab.classList.contains('gold')).toBe(true);
    expect(cab.textContent, 'Ezra never sees a score').not.toMatch(/\d/);
    close();
  });
});

describe('Try Again', () => {
  it('keeps the question as it was first made, not the easier one it was missed as', async () => {
    const { c, root, close } = open(1, 9);
    root.querySelector<HTMLElement>('[data-cab="spell"]')!.click();
    root.querySelector<HTMLElement>('[data-mode="warm"]')!.click();
    expect(root.querySelectorAll('.la-choice')).toHaveLength(2);
    await playOut(root, { 0: 1 });
    expect(arcadeOf(c).misses).toHaveLength(1);
    expect(arcadeOf(c).misses[0].choices!.length).toBeGreaterThan(2);
    close();
  });
  it('tells questions apart by skill, answer and picture', () => {
    const x = ctx(true, 5), a = withId(makeQ('count', x));
    expect(sameQ(a, warmUp(a, x.r))).toBe(true);
    expect(sameQ(a, { ...a, id: undefined })).toBe(true);
    expect(sameQ(a, { ...a, id: undefined, visual: { kind: 'dice', n: 4 } })).toBe(false);
    const st = { misses: [] as (typeof a)[] };
    addMiss(st, a); addMiss(st, { ...a, id: undefined });
    expect(st.misses).toHaveLength(1);
  });
  it('drops saved questions that can no longer be asked, and keeps the rest', () => {
    const good = makeQ('count', ctx(true, 5)), { choices: _c, ...noChoices } = makeQ('spell', ctx(false, 5));
    const kept = tidyMisses([good, noChoices, null, 7, { skill: 'x' }, { ...good, visual: { kind: 'no-such-picture' } }, { ...good, answer: 'not there' }]);
    expect(kept.map((q) => q.skill)).toEqual([good.skill]);
    expect(kept[0].id).toBeTruthy();
    expect(tidyMisses(undefined)).toEqual([]);
  });
  it('emptied, "Again" goes back to the floor with a cheer', async () => {
    const { c, root, close } = open(1);
    addMiss(arcadeOf(c), makeQ('spell', ctx(false, 3)));
    api().home();
    root.querySelector<HTMLElement>('[data-cab="review"]')!.click();
    expect(await playOut(root)).toBe(1);
    expect(today(c.key).rounds, 'one question is not a round').toBe(0);
    root.querySelector<HTMLElement>('[data-act="again"]')!.click();
    expect(root.querySelector('.la-floor')).toBeTruthy();
    expect(root.querySelector('.la-bubble')!.textContent).toContain('You emptied it!');
    close();
  });
});

describe('Two tablets', () => {
  it('the best of each score, and the most tokens, whichever was saved last', () => {
    const p = (at: string, arcade: object) => ({ updatedAt: at, days: {}, arcade });
    const s = (best: number, last: number, plays: number, stars?: number) => ({ best, last, plays, acc: 80, ...(stars ? { stars } : {}) });
    const a = p('2026-03-02T10:00:00Z', { scores: { 'tables:practice': s(8, 8, 9, 3), 'spell:practice': s(4, 4, 1) }, misses: [1], tokens: 40, spent: 10, tokenDay: { day: '2026-03-02', n: 40 } });
    const b = p('2026-03-02T11:00:00Z', { scores: { 'tables:practice': s(6, 5, 10, 2) }, misses: [2], tokens: 12, tokenDay: { day: '2026-03-02', n: 12 } });
    for (const m of [mergeProgress(a, b), mergeProgress(b, a)] as unknown as { arcade: { scores: Record<string, Score>; misses: unknown[]; tokens: number; spent: number; tokenDay: { n: number } } }[]) {
      expect(m.arcade.scores['tables:practice']).toEqual({ best: 8, last: 5, plays: 10, acc: 80, stars: 3 });
      expect(m.arcade.scores['spell:practice'].best).toBe(4);
      expect([m.arcade.tokens, m.arcade.spent, m.arcade.tokenDay.n]).toEqual([40, 10, 40]);
      expect(m.arcade.misses).toEqual([2]);
    }
  });
});

describe("Ezra's four toy games", () => {
  const kit: Kit = { young: true, calm: true, timed: false, total: 6, pictures: true, wait: async () => {} };
  it('every question of each cabinet has one toy for each answer, inside the field', async () => {
    for (const id of ['count', 'sounds', 'words', 'pattern'] as CabinetId[]) {
      const g = await REAL[id]!(), field = document.createElement('div');
      expect(g.id).toBe(id);
      g.mount(field, kit);
      for (let seed = 1; seed < 60; seed++) {
        const q = makeQ(id, { ...ctx(true, seed), phonicsSet: 40 });
        const ts = g.present(q, seed % 6)!;
        expect(ts.map((t) => t.value), q.skill).toEqual(q.choices);
        for (const t of ts) {
          expect(t.slot.x - t.slot.w / 2, q.skill).toBeGreaterThanOrEqual(-0.01);
          expect(t.slot.x + t.slot.w / 2, q.skill).toBeLessThanOrEqual(1.01);
          const b = document.createElement('button'); b.className = 'la-target'; b.setAttribute('aria-label', t.value);
          t.paint(b);
          expect(b.querySelector('svg, b'), `${q.skill} ${t.value}`).toBeTruthy();
          if (id === 'sounds' || id === 'words') expect(b.textContent).toBe(t.value);
        }
        // No two side by side share a place
        for (let i = 1; i < ts.length; i++) expect(ts[i].slot.x - ts[i - 1].slot.x, q.skill).toBeGreaterThan(0.1);
      }
      await g.end({ right: 6, total: 6, stars: 3 });
      g.dispose();
    }
  });
  it('a whole round of each plays to its end, with only one right toy each time', async () => {
    for (const id of ['count', 'sounds', 'words', 'pattern'] as CabinetId[]) {
      useFamilyStorage(mem());
      GAMES[id] = REAL[id];
      const { root, close } = open(0, 7);
      root.querySelector<HTMLElement>(`[data-cab="${id}"]`)!.click();
      await vi.waitFor(() => expect(api().game()).toBe(id));
      expect(root.querySelectorAll('.la-target[data-right="true"]')).toHaveLength(1);
      expect(await playOut(root, { 1: 1, 2: 2 }), id).toBe(6);
      await tick(9000);
      expect(root.querySelector('.la-end'), id).toBeTruthy();
      close();
    }
  });
  it('every kind of shape question has its place in the parade', () => {
    expect(Object.keys(LAYOUT).sort()).toEqual([...new Set(SHAPE_SKILLS)].sort());
  });
});

describe('The aquarium', () => {
  it('keeps the words he catches, the most caught first, and a fish says its word', async () => {
    GAMES.words = REAL.words;
    const { c, root, close } = open(0, 3);
    delete arcadeOf(c).aquarium; // a save from before there was one
    root.querySelector<HTMLElement>('.la-tank')!.click();
    expect(root.querySelector('.la-aqua'), 'empty: Penny says how to fill it').toBeNull();
    root.querySelector<HTMLElement>('[data-cab="words"]')!.click();
    await vi.waitFor(() => expect(api().game()).toBe('words'));
    await playOut(root, { 0: 2 });
    const n = Object.values(arcadeOf(c).aquarium!).reduce((a, b) => a + b, 0);
    expect(n, 'the one he was shown got away').toBe(5);
    arcadeOf(c).aquarium!.zebra = 50;
    api().home();
    root.querySelector<HTMLElement>('.la-tank')!.click();
    expect(root.querySelector<HTMLElement>('.la-aqua-fish')!.dataset.word).toBe('zebra');
    root.querySelector<HTMLElement>('[data-act="home"]')!.click();
    expect(root.querySelector('.la-floor')).toBeTruthy();
    close();
  });
  it('shows twelve at most, and only Ezra has one', () => {
    const [a] = fam().family.children;
    arcadeOf(a).aquarium = Object.fromEntries(Array.from({ length: 20 }, (_, i) => [`w${i}`, i + 1]));
    expect(caughtWords(a)).toHaveLength(12);
    expect(caughtWords(a)[0]).toBe('w19');
    const { root, close } = open(1);
    expect(root.querySelector('.la-tank')).toBeNull();
    close();
  });
  it('two tablets: the most catches of each word', () => {
    const m = mergeProgress({ updatedAt: '2026-03-02T10:00:00Z', days: {}, arcade: { aquarium: { the: 4, go: 1 } } }, { updatedAt: '2026-03-02T11:00:00Z', days: {}, arcade: { aquarium: { the: 2, said: 3 } } }) as { arcade: { aquarium: object } };
    expect(m.arcade.aquarium).toEqual({ the: 4, go: 1, said: 3 });
  });
});
