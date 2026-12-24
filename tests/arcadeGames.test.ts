import { readFileSync, readdirSync, statSync } from 'node:fs';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { dayKey, fam, progressFor, settingsFor, today, useFamilyStorage } from '../src/family/family';
import { mergeProgress } from '../src/family/merge';
import { DAY_TOKENS, EMPTIED_TOKENS, addMiss, arcadeOf, cabinetStars, earnTokens, findTokens, openArcade, plaqueFor, pushedOff, roundStars, scoreRound, tidyMisses, tokensFor, tokensOf, type Score } from '../src/homework/arcade/arcade';
import * as art from '../src/homework/arcade/art';
import { pennyIn } from '../src/homework/arcade/prizeArt';
import { MEANING_WORDS, ROUND, ROUND_YOUNG, asChoices, cabinetsFor, makeQ, sameQ, SHAPE_SKILLS, warmUp, withId, type CabinetId, type Ctx } from '../src/homework/arcade/cabinets';
import { caughtWords } from '../src/homework/arcade/aquarium';
import { LAYOUT } from '../src/homework/arcade/games/shapeParade';
import { GAMES, rowOf, type CabinetGame, type Kit, type Target, type Win } from '../src/homework/arcade/games/game';
import { ringFor } from '../src/homework/arcade/games/rollABall';
import { MEGA, SHORT, TABLE, WAYS, wayFor } from '../src/homework/arcade/games/tablePinball';
import { JOKES, jokeFor } from '../src/homework/arcade/puzzlebox';
import { HEAP, MAX_CAPSULES } from '../src/homework/arcade/games/claw';
import { PRIZES, buyPrize, prizesFor, wearHat, wrapCabinet } from '../src/homework/arcade/prizes';
import { arcadeStand } from '../src/homework/trophies';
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

describe('The Second-Go Claw', () => {
  const wait3 = (c: ReturnType<typeof open>['c']) => { for (let i = 0; i < 3; i++) addMiss(arcadeOf(c), makeQ('spell', ctx(false, 20 + i * 7))); };
  it('holds a capsule for every question waiting, on the floor and in the machine, up to twenty', async () => {
    GAMES.review = REAL.review;
    const { c, root, close } = open(1);
    wait3(c);
    api().home();
    const n = arcadeOf(c).misses.length;
    expect(n).toBe(3);
    expect(root.querySelectorAll('[data-cab="review"] .cap')).toHaveLength(n);
    root.querySelector<HTMLElement>('[data-cab="review"]')!.click();
    await tick(600);
    expect(root.querySelectorAll('.sc-machine .caps .cap')).toHaveLength(n);
    expect(HEAP).toHaveLength(MAX_CAPSULES);
    close();
  });
  it('right first time takes the capsule out; right after a miss puts it back for another day', async () => {
    GAMES.review = REAL.review;
    const { c, root, close } = open(1);
    wait3(c);
    api().home();
    root.querySelector<HTMLElement>('[data-cab="review"]')!.click();
    await playOut(root, { 1: 1 });
    await tick(4000);
    expect(arcadeOf(c).misses).toHaveLength(1);
    expect(progressFor(c.key).stickers?.['arcade:claw']).toBeUndefined();
    close();
  });
  it('emptying it wins the sticker once, and five extra tokens once a day', async () => {
    const { c, root, close } = open(1);
    const empty = async () => {
      addMiss(arcadeOf(c), makeQ('spell', ctx(false, 3)));
      api().home();
      const had = tokensOf(c);
      root.querySelector<HTMLElement>('[data-cab="review"]')!.click();
      await playOut(root);
      return tokensOf(c) - had;
    };
    const first = await empty(), second = await empty();
    expect(first - second).toBe(EMPTIED_TOKENS);
    expect(arcadeOf(c).emptied).toBe(dayKey(new Date()));
    expect(progressFor(c.key).stickers?.['arcade:claw']).toBeTruthy();
    close();
  });
  it('with nothing waiting it says so, and does not start', async () => {
    const { root, close } = open(0);
    root.querySelector<HTMLElement>('[data-cab="review"]')!.click();
    await tick(1000);
    expect(api().view()).toBe('home');
    expect(root.querySelector('.la-bubble')!.textContent).toBe('Nothing to try again. Brilliant!');
    close();
  });
});

describe('The Prize Counter', () => {
  const counter = (kid: number, tokens: number) => { const o = open(kid); api().addTokens(tokens); root(o).querySelector<HTMLElement>('.la-tocounter')!.click(); return o; };
  const root = (o: { root: HTMLElement }) => o.root;
  const tap = (r: HTMLElement, sel: string) => r.querySelector<HTMLElement>(sel)!.click();
  it('has twenty-four prizes, twelve of them on the shorter counter, each with a picture', () => {
    expect(PRIZES).toHaveLength(24);
    expect(new Set(PRIZES.map((p) => p.id)).size).toBe(24);
    expect(prizesFor(true).length).toBeLessThanOrEqual(12);
    for (const p of PRIZES) { expect(p.art, p.id).toContain('<svg'); expect(p.price).toBeGreaterThanOrEqual(10); expect(p.price).toBeLessThanOrEqual(60); }
  });
  it('shows every price, and nothing about it is chance or a sale', () => {
    const { root: r, close } = counter(1, 30);
    expect(r.querySelectorAll('.la-prize')).toHaveLength(24);
    for (const p of PRIZES) expect(r.querySelector(`[data-prize="${p.id}"] .la-prize-price`)!.textContent!.trim()).toBe(String(p.price));
    for (const f of ['prizes', 'prizeArt', 'counter']) expect(readFileSync(`src/homework/arcade/${f}.ts`, 'utf8')).not.toMatch(/Math\.random|\brng\b|seeded|shuffle|\bsale\b|mystery/i);
    close();
  });
  it('takes the price once, however fast it is tapped, and only after "Yes please!"', async () => {
    const { c, root: r, close } = counter(0, 30);
    tap(r, '[data-prize="duck-sticker"]');
    expect(tokensOf(c)).toBe(30);
    tap(r, '[data-act="no"]');
    expect(tokensOf(c)).toBe(30);
    tap(r, '[data-prize="duck-sticker"]');
    const yes = r.querySelector<HTMLElement>('[data-act="yes"]')!;
    yes.click(); yes.click(); yes.click();
    expect(tokensOf(c)).toBe(20);
    await tick(1500);
    expect(r.querySelector('[data-prize="duck-sticker"]')!.textContent).toContain('Yours!');
    expect(progressFor(c.key).stickers?.['arcade:duck-sticker']).toBeTruthy();
    tap(r, '[data-act="no"]'); tap(r, '[data-prize="duck-sticker"]');
    expect(r.querySelector('[data-act="yes"]')).toBeNull();
    expect(buyPrize(c, 'duck-sticker')).toBe(false);
    expect(tokensOf(c)).toBe(20);
    close();
  });
  it('says how many more are needed, and takes nothing', () => {
    const { c, root: r, close } = counter(1, 23);
    tap(r, '[data-prize="toy-duck"]');
    expect(r.querySelector('.la-forward-cost')!.textContent).toContain('12 tokens more');
    expect(r.querySelector('[data-act="yes"]')).toBeNull();
    expect(buyPrize(c, 'toy-duck')).toBe(false);
    expect(tokensOf(c)).toBe(23);
    close();
  });
  it('leaving while a prize is being wrapped keeps it, paid for once', async () => {
    const { c, root: r, close } = counter(0, 30);
    tap(r, '[data-prize="star-sticker"]'); tap(r, '[data-act="yes"]');
    close();
    await tick(3000);
    expect([tokensOf(c), Object.keys(arcadeOf(c).prizes!)]).toEqual([20, ['star-sticker']]);
    expect(progressFor(c.key).stickers?.['arcade:star-sticker']).toBeTruthy();
  });
  it('a hat goes on Penny, and a wrap on one cabinet at a time', async () => {
    const { c, root: r, close } = counter(1, 60);
    tap(r, '[data-prize="top-hat"]'); tap(r, '[data-act="yes"]');
    await tick(1500);
    expect(arcadeOf(c).hat).toBe('top-hat');
    tap(r, '[data-act="wear"]');
    expect(arcadeOf(c).hat).toBeUndefined();
    tap(r, '[data-act="no"]'); tap(r, '[data-prize="lilac-wrap"]'); tap(r, '[data-act="yes"]');
    await tick(1500);
    tap(r, '[data-wrap="spell"]'); tap(r, '[data-wrap="tables"]');
    expect(arcadeOf(c).wraps).toEqual({ tables: 'lilac-wrap' });
    wrapCabinet(c, 'teal-wrap', 'spell'); wearHat(c, 'sun-hat');
    expect(arcadeOf(c).wraps, 'only things that are theirs').toEqual({ tables: 'lilac-wrap' });
    expect(arcadeOf(c).hat).toBeUndefined();
    close();
  });
  it('shelf toys stand in the classroom', () => {
    const c = fam().family.children[0];
    expect(arcadeStand(c)).toBeNull();
    const toys = PRIZES.filter((p) => p.kind === 'shelf');
    arcadeOf(c).prizes = Object.fromEntries(toys.map((p) => [p.id, '2026-03-02']));
    const stand = arcadeStand(c)!;
    for (const p of toys) expect(stand.getObjectByName(p.id), p.id).toBeTruthy();
  });
});

describe('Every game, over three hundred questions', () => {
  const PLAYS: [CabinetId, boolean][] = [['count', true], ['sounds', true], ['words', true], ['pattern', true], ['mental', false], ['tables', false], ['spell', false], ['meaning', false], ['mixed', false], ['review', true], ['review', false]];
  it.each(PLAYS)('%s (young: %s) has one target for each answer, and only one is right', async (id, young) => {
    const g = await REAL[id]!(), field = document.createElement('div');
    document.body.append(field);
    const kit: Kit = { young, calm: true, timed: false, pictures: true, total: 8, waiting: () => 5, wait: async () => {} };
    g.mount(field, kit);
    const x = { ...ctx(young, 77), tables: [3, 4, 8] };
    const from = id === 'review' ? (young ? 'words' : 'spell') : id;
    let shown = 0;
    for (let i = 0; i < 300; i++) {
      const q = makeQ(from, x), targets = g.present(q, i);
      if (g.shows && !g.shows(q)) continue;
      if (q.input !== 'choice') continue;
      if (!targets?.length) continue;
      shown++;
      expect(targets.map((t) => t.value).sort(), `${id} ${i}`).toEqual([...q.choices!].sort());
      expect(targets.filter((t) => t.value === q.answer)).toHaveLength(1);
      for (const t of targets) for (const n of [t.slot.x - t.slot.w / 2, t.slot.y - t.slot.h / 2]) expect(n, `${id} off the edge`).toBeGreaterThanOrEqual(-0.02);
    }
    g.dispose();
    // Two of them are played on the number pad
    if (id !== 'mental' && id !== 'tables') expect(shown).toBeGreaterThan(30);
  }, 20000);
  it('says nothing unkind, and nothing from a betting shop, anywhere in the arcade', () => {
    const dir = 'src/homework/arcade', files = [...readdirSync(dir), ...readdirSync(`${dir}/games`).map((f) => `games/${f}`)].filter((f) => f.endsWith('.ts'));
    expect(files.length).toBeGreaterThan(15);
    for (const f of files) {
      const text = readFileSync(`${dir}/${f}`, 'utf8').replace(/\/\*[\s\S]*?\*\/|(^|\s)\/\/.*$/gm, ' ');
      for (const [str] of text.matchAll(/'(?:[^'\\\n]|\\.)*'|"[^"\n]*"|`[^`]*`/g)) expect(str, `${f}: ${str.slice(0, 80)}`).not.toMatch(/\b(wrong|fail(ed)?|lose|lost|loser|game over|jackpot|bet|gambl\w*|slow(ly|er)?)\b/i);
    }
  });
});

describe('Blender toys', () => {
  it('has every picture the arcade asks for, in lists small enough for a tablet', async () => {
    const asked = new Set<string>(), note = (html: string) => { for (const [, p] of html.matchAll(/data-pic="([^"]+)"/g)) asked.add(p); };
    for (const young of [true, false]) for (const cab of cabinetsFor(young)) for (const p of ['bronze', 'silver', 'gold', null] as const) note(art.bigCabinet(cab.colour, cab.screen, p));
    for (const p of PRIZES) { note(p.art); if (p.colour) note(art.bigCabinet(p.colour, '', null)); if (p.kind === 'penny-hat') note(pennyIn(p.id)); }
    [art.PENNY, art.TOKEN, art.JAR, art.COUNTER].forEach(note);
    for (const [id, young] of [['count', true], ['sounds', true], ['words', true], ['pattern', true], ['mental', false], ['tables', false], ['spell', false], ['meaning', false], ['mixed', false], ['review', false]] as [CabinetId, boolean][]) {
      const g = await REAL[id]!(), field = document.createElement('div');
      g.mount(field, { young, calm: true, timed: false, pictures: true, total: 8, waiting: () => 9, wait: async () => {} });
      for (let i = 0; i < 40; i++) for (const t of g.present(makeQ(id === 'review' ? 'spell' : id, ctx(young, i)), i) ?? []) { const el = document.createElement('div'); field.append(el); t.paint(el); }
      note(field.innerHTML);
      g.dispose();
    }
    expect(asked.size).toBeGreaterThan(60);
    for (const pic of asked) {
      const [area, group, name] = pic.split('/'), file = `public/assets/sprites/${area}/${group}`;
      expect(area).toBe('homework');
      expect(JSON.parse(readFileSync(`${file}.json`, 'utf8')).frames[name], pic).toBeTruthy();
      expect(statSync(`${file}@2x.webp`).size, group).toBeLessThan(350_000);
    }
  });
  it('has a table of its own in the classroom', () => {
    expect(JSON.parse(readFileSync('public/models/homework/models.json', 'utf8')).arcade_table_set.tris.lod0).toBeLessThanOrEqual(3000);
  });
});

describe('Two tablets', () => {
  it('prizes chosen on either are kept', () => {
    const p = (at: string, arcade: object) => ({ updatedAt: at, days: {}, arcade: { scores: {}, misses: [], ...arcade } });
    const a = p('2026-03-02T10:00:00Z', { prizes: { 'toy-duck': '2026-03-01' }, spent: 35, emptied: '2026-03-02' }), b = p('2026-03-02T11:00:00Z', { prizes: { 'top-hat': '2026-03-02' }, spent: 20 });
    for (const m of [mergeProgress(a, b), mergeProgress(b, a)] as any[]) expect([m.arcade.prizes, m.arcade.spent, m.arcade.emptied]).toEqual([{ 'toy-duck': '2026-03-01', 'top-hat': '2026-03-02' }, 35, '2026-03-02']);
  });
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

describe("Ebony-Rose's five toy games", () => {
  const OLD: CabinetId[] = ['mental', 'tables', 'spell', 'meaning', 'mixed'];
  const inside = (t: Target, why: string) => {
    expect(t.slot.x - t.slot.w / 2, why).toBeGreaterThanOrEqual(-0.01); expect(t.slot.x + t.slot.w / 2, why).toBeLessThanOrEqual(1.01);
    expect(t.slot.y - t.slot.h / 2, why).toBeGreaterThanOrEqual(-0.02); expect(t.slot.y + t.slot.h / 2, why).toBeLessThanOrEqual(1.02);
  };
  it('take every question as cards, or leave it to the number pad', async () => {
    for (const id of OLD) for (const timed of [false, true]) {
      const g = await REAL[id]!(), field = document.createElement('div');
      g.mount(field, { young: false, calm: true, timed, total: timed ? null : 8, pictures: false, wait: async () => {} });
      expect(g.id).toBe(id);
      for (let seed = 1; seed < 50; seed++) {
        const x = ctx(false, seed);
        let q = makeQ(id, x);
        if (timed) q = asChoices(q, x.r);
        const ts = g.present(q, seed)!;
        expect(ts.map((t) => t.value), `${id} ${q.skill}`).toEqual(q.input === 'choice' ? q.choices : []);
        for (const t of ts) { inside(t, `${id} ${t.value}`); const b = document.createElement('button'); t.paint(b); expect(b.querySelector('b')!.textContent).toBe(t.value); }
      }
      g.dispose();
    }
  });
  it('a practice round of each plays to the end card, by cards and by the pad', async () => {
    for (const id of OLD) {
      useFamilyStorage(mem());
      GAMES[id] = REAL[id];
      const { root, close } = open(1, 6);
      root.querySelector<HTMLElement>(`[data-cab="${id}"]`)!.click();
      root.querySelector<HTMLElement>('[data-mode="practice"]')!.click();
      await vi.waitFor(() => expect(api().game()).toBe(id));
      expect(await playOut(root, { 1: 1 }), id).toBe(8);
      await tick(9000);
      expect(root.querySelector('.la-end'), id).toBeTruthy();
      expect(root.querySelector('.la-headline')!.textContent).toBe('7 of 8 right first time');
      close();
    }
  });
  it('Roll-a-Ball: eight in a row puts most of the balls in the 50', () => {
    const rings = Array.from({ length: 8 }, (_, i) => ringFor({ firstTry: true, streak: i + 1 }, i));
    expect(rings.filter((x) => x === 50).length).toBeGreaterThanOrEqual(5);
    expect([0, 1, 2].map((i) => ringFor({ firstTry: false, streak: 0 }, i)).every((x) => x < 40)).toBe(true);
  });
  it('Table Pinball: every way stays on the table and ends back in the plunger lane; a run takes the ramp', () => {
    for (const way of [...WAYS, SHORT, MEGA]) {
      for (const [x, y] of way) { expect(x).toBeGreaterThan(TABLE.left); expect(x).toBeLessThan(TABLE.right); expect(y).toBeGreaterThan(TABLE.top); expect(y).toBeLessThan(TABLE.bottom); }
      expect(way.at(-1)).toEqual(way[0]);
      expect(way.some((p) => p[2] !== undefined)).toBe(true);
    }
    expect(WAYS).toHaveLength(6);
    expect(wayFor({ firstTry: true, streak: 3 }, 0, false)).toBe(MEGA);
    expect(wayFor({ firstTry: false, streak: 0 }, 0, false)).toBe(SHORT);
    expect(wayFor({ firstTry: true, streak: 9 }, 0, true)).toBe(SHORT);
  });
  it('the Riddle Box has a joke for at least forty of its words, and a line for the rest', () => {
    const words = new Set(MEANING_WORDS.map((w) => w.word)), have = Object.keys(JOKES);
    expect(have.filter((w) => words.has(w) || w === 'grammar').length).toBeGreaterThanOrEqual(40);
    for (const w of have) expect(words.has(w), w).toBe(true);
    expect(new Set(Object.values(JOKES)).size).toBe(have.length);
    for (const j of Object.values(JOKES)) expect(j).not.toMatch(/\b(stupid|fat|ugly|dumb|birthday|christmas|kill|dead|die)\b/i);
    expect(jokeFor('although', 0)).toBeTruthy();
  });
});

describe('The Token Pusher', () => {
  it('pays by the count of right answers alone: a token each time, and two every fourth', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 8].map(pushedOff)).toEqual([1, 1, 1, 2, 1, 1, 1, 2]);
  });
  it('eight right pay the same whatever the questions and the dice, with the machine or the plain buttons', async () => {
    const seen = new Set<number>();
    for (const seed of [2, 11, 23]) for (const machine of [true, false]) {
      useFamilyStorage(mem());
      if (machine) GAMES.mixed = REAL.mixed; else delete GAMES.mixed;
      const { c, root, close } = open(1, seed);
      root.querySelector<HTMLElement>('[data-cab="mixed"]')!.click();
      root.querySelector<HTMLElement>('[data-mode="practice"]')!.click();
      if (machine) await vi.waitFor(() => expect(api().game()).toBe('mixed'));
      expect(await playOut(root)).toBe(8);
      seen.add(tokensOf(c));
      close();
    }
    expect([...seen]).toEqual([8 + 1 + 10]);
  });
});
