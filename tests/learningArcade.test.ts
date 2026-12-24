import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PAL } from '../src/core/palette';
import { setGamePaused } from '../src/core/pause';
import { dayKey, fam, progressFor, settingsFor, today, useFamilyStorage } from '../src/family/family';
import { ACTIVITIES, tablesFor } from '../src/homework/activities';
import { MAX_MISSES, addMiss, arcadeOf, clearMiss, creditRound, endLine, floorBest, openArcade, scoreKey, scoreRound, type Score } from '../src/homework/arcade/arcade';
import { MEANING_WORDS, OLDER_CABINETS, ROUND, ROUND_YOUNG, SPELL_WORDS, WARM_FIRST, YOUNG_CABINETS, asChoices, makeQ, warmUp, type ArcadeQ, type CabinetId, type Ctx } from '../src/homework/arcade/cabinets';
import { playClock } from '../src/homework/arcade/clock';
import { GAMES } from '../src/homework/arcade/games/game';
import { seeded } from '../src/homework/questions';
import { MISTAKES } from '../src/homework/spell/year3';
import { soundsUpTo } from '../src/homework/spell/phonics';

const mem = () => { const d: Record<string, string> = {}; return { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => { d[k] = v; } }; };
// These play the plain big buttons. The toy games are in arcadeGames.test.ts, which checks both save the same.
beforeEach(() => { useFamilyStorage(mem()); for (const k of Object.keys(GAMES)) delete GAMES[k as CabinetId]; });
const BANNED = /\b(christmas|easter|halloween|santa|witch|slow|slower|fastest|loser|lose)\b/i;
const ctx = (young: boolean, seed = 1): Ctx => ({ r: seeded(seed), young, phonicsSet: 8, tricky: [], tables: young ? [2, 5, 10] : [3, 4, 8], upTo: 10, focus: ['8x7'] });

describe('Cabinets', () => {
  it('every cabinet makes 300 sound questions: one right answer, no repeats among the choices', () => {
    for (const [young, cabs] of [[true, YOUNG_CABINETS], [false, OLDER_CABINETS]] as const) {
      for (const cab of cabs) {
        if (cab.id === 'review') continue;
        const x = ctx(young, 7);
        for (let i = 0; i < 300; i++) {
          let q = makeQ(cab.id, x);
          if (young) q = asChoices(q, x.r);
          expect(q.answer, `${cab.id}`).toBeTruthy();
          expect(q.say, cab.id).toBeTruthy();
          expect(q.say + (q.ask ?? '') + q.text, cab.id).not.toMatch(/undefined|NaN|\[object/);
          if (q.input === 'choice') {
            expect(q.choices!.filter((ch) => ch === q.answer).length, `${cab.id}: ${q.say}`).toBe(1);
            expect(new Set(q.choices).size, `${cab.id}: ${q.choices}`).toBe(q.choices!.length);
            if (q.choiceVisuals) expect(q.choiceVisuals.length).toBe(q.choices!.length);
          } else expect(Number.isFinite(Number(q.answer)), cab.id).toBe(true);
          if (young) expect(q.input, `${cab.id} is all tapping for Ezra`).toBe('choice');
        }
      }
    }
  });
  it("Ezra's Sound Pop only plays sounds school has taught", () => {
    const taught = new Set(soundsUpTo(3).map((s) => s.id));
    const x = { ...ctx(true), phonicsSet: 3 };
    for (let i = 0; i < 200; i++) {
      const q = makeQ('sounds', x);
      expect(taught.has(q.sound!)).toBe(true);
      expect(q.choices!.length).toBe(3);
    }
  });
  it('Word Pop uses his own tricky words when he has some', () => {
    const x = { ...ctx(true), tricky: ['the', 'to', 'I', 'no', 'go'] };
    for (let i = 0; i < 50; i++) expect(x.tricky).toContain(makeQ('words', x).answer);
  });
  it('Spelling Sprint offers the real spelling and two near misses; meanings never give the word away', () => {
    for (const w of SPELL_WORDS) expect(MISTAKES[w].includes(w)).toBe(false);
    for (const m of MEANING_WORDS) expect(m.meaning.toLowerCase()).not.toContain(m.word.toLowerCase());
    expect(MEANING_WORDS.length).toBeGreaterThanOrEqual(30);
  });
  it('Table Pinball stays inside her tables', () => {
    const x = ctx(false, 3);
    for (let i = 0; i < 200; i++) {
      const q = makeQ('tables', x);
      expect([3, 4, 8]).toContain(Number(q.skill.slice(3)));
    }
  });
  it('a warm-up is gentler: two to choose from', () => {
    const x = ctx(false, 5);
    for (let i = 0; i < 100; i++) {
      const q = warmUp(makeQ('mental', x), x.r);
      expect(q.input).toBe('choice');
      expect(q.choices!.length).toBe(2);
      expect(q.choices).toContain(q.answer);
    }
  });
  it('no unkind or holiday words anywhere', () => {
    for (const cab of [...YOUNG_CABINETS, ...OLDER_CABINETS]) expect(cab.name + cab.about).not.toMatch(BANNED);
    for (let right = 0; right <= 12; right++) for (const change of [null, -3, 0, 2]) for (const young of [true, false])
      expect(endLine({ right, total: 12, isBest: false, first: change === null, change, young })).not.toMatch(BANNED);
  });
});

describe('Scores and Try Again', () => {
  it('keeps a personal best, the last score and how it changed', () => {
    const scores: Record<string, Score> = {};
    const k = scoreKey('tables', 'challenge', true);
    expect(k).toBe('tables:challenge:timed');
    expect(scoreRound(scores, k, 7, 9)).toEqual({ isBest: false, first: true, change: null, best: 7, stars: 1 });
    expect(scoreRound(scores, k, 5, 8)).toEqual({ isBest: false, first: false, change: -2, best: 7, stars: 1 });
    expect(scoreRound(scores, k, 9, 10)).toEqual({ isBest: true, first: false, change: 4, best: 9, stars: 3 });
    expect(scores[k]).toEqual({ best: 9, last: 9, plays: 3, acc: 90, stars: 3 });
  });
  it('a missed question waits in Try Again once, and leaves when it is got right', () => {
    const c = fam().family.children[1];
    const st = arcadeOf(c);
    const x = ctx(false, 9);
    const qs: ArcadeQ[] = Array.from({ length: 30 }, () => makeQ('spell', x));
    addMiss(st, qs[0]); addMiss(st, qs[0]);
    expect(st.misses.length).toBe(1);
    clearMiss(st, qs[0]);
    expect(st.misses.length).toBe(0);
    for (const q of qs) addMiss(st, q);
    expect(st.misses.length).toBeLessThanOrEqual(MAX_MISSES);
    expect(JSON.parse(JSON.stringify(progressFor(c.key).arcade)).misses.length).toBe(st.misses.length);
  });
});

describe('In the classroom', () => {
  it('both children have the Learning Arcade table; the timed tables run keeps its own id', () => {
    for (const c of fam().family.children) expect(tablesFor(c)).toContain('arcade');
    expect(ACTIVITIES.arcade.name).toBe('Learning Arcade');
    expect(ACTIVITIES.speed).toBeTruthy();
  });
  for (const kid of [0, 1]) {
    it(`opens for ${kid ? 'Ebony-Rose' : 'Ezra'}, plays a practice round to the end and records it`, async () => {
      const c = fam().family.children[kid];
      const young = kid === 0;
      if (young) settingsFor(c.key).phonicsUpTo = 8;
      history.replaceState(null, '', '/?test');
      const root = document.createElement('div');
      document.body.append(root);
      let closed = false;
      const close = openArcade(root, { child: c, rng: seeded(4), onClose: () => { closed = true; } });
      expect(root.querySelectorAll('.la-cab').length).toBe(young ? 5 : 6);
      // Try Again is empty at first: it says so and stays on the floor
      (root.querySelector('[data-cab="review"]') as HTMLElement).click();
      expect(root.querySelector('.la-floor')).toBeTruthy();
      const first = young ? 'count' : 'mental';
      (root.querySelector(`[data-cab="${first}"]`) as HTMLElement).click();
      if (young) expect(root.querySelector('.la-mode'), 'one tap and Ezra is playing').toBeNull();
      else {
        expect(root.querySelectorAll('.la-mode').length).toBe(3);
        expect(root.querySelector('.la-timer')).toBeTruthy();
        (root.querySelector('[data-mode="practice"]') as HTMLElement).click();
      }
      const n = young ? ROUND_YOUNG.practice : ROUND.practice;
      for (let i = 0; i < n; i++) {
        const step = root.querySelector('.la-step');
        expect(step, `question ${i}`).toBeTruthy();
        if (young) expect(step!.querySelector('.la-pad')).toBeNull();
        if (young && i < WARM_FIRST) expect(step!.querySelectorAll('.la-choice').length, 'he starts with two to choose from').toBe(2);
        const right = step!.querySelector('[data-right="true"]') as HTMLElement | null;
        if (i === 0 && right) {
          // One wrong answer first, so it comes back in Try Again
          (step!.querySelector('[data-right="false"]') as HTMLElement).click();
        }
        if (right) right.click();
        else {
          const ans: string = (window as any).__arcade.current().answer;
          for (const d of ans) (step!.querySelector(`[data-k="${d}"]`) as HTMLElement).click();
          (step!.querySelector('[data-k="ok"]') as HTMLElement).click();
        }
        await new Promise((res) => setTimeout(res, 760));
      }
      expect(root.querySelector('.la-end'), 'end card').toBeTruthy();
      const st = arcadeOf(c);
      expect(st.scores[`${first}:practice`].plays).toBe(1);
      expect(today(c.key).rounds).toBe(1);
      expect(Object.keys(progressFor(c.key).skills).filter((id) => id.startsWith(young ? 'nr-' : 'y3-')).length, 'the skills practised are written down').toBeGreaterThan(0);
      expect(root.querySelector('[data-act="big"]'), 'no big round yet').toBeNull();
      if (young) expect(st.misses.length, 'the wrong first answer waits in Try Again').toBe(1);
      close();
      expect(closed).toBe(true);
    }, 20000);
  }
});

/** Plays the round that is open, getting the questions in `slips` wrong first. */
async function playOut(root: HTMLElement, slips: number[] = [], tick = (ms: number) => new Promise<unknown>((r) => setTimeout(r, ms)), most = 99): Promise<number> {
  let i = 0;
  for (; i < most && root.querySelector('.la-step'); i++) {
    const step = root.querySelector('.la-step')!;
    if (slips.includes(i)) {
      const bad = step.querySelector<HTMLElement>('[data-right="false"]');
      if (bad) bad.click();
      else { step.querySelector<HTMLElement>('[data-k="1"]')!.click(); step.querySelector<HTMLElement>('[data-k="ok"]')!.click(); }
    }
    const right = step.querySelector<HTMLElement>('[data-right="true"]');
    if (right) right.click();
    else { for (const d of (window as any).__arcade.current().answer) step.querySelector<HTMLElement>(`[data-k="${d}"]`)!.click(); step.querySelector<HTMLElement>('[data-k="ok"]')!.click(); }
    await tick(760);
  }
  return i;
}
const openFor = (kid: number, seed = 4) => {
  history.replaceState(null, '', '/?test');
  const c = fam().family.children[kid], root = document.createElement('div');
  document.body.append(root);
  return { c, root, close: openArcade(root, { child: c, rng: seeded(seed), onClose: () => {} }) };
};

describe('Answers count like everywhere else', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });
  const tick = (ms: number) => vi.advanceTimersByTimeAsync(ms);

  it('a table fact missed in the arcade is remembered, and asked more often', async () => {
    const { c, root, close } = openFor(1);
    root.querySelector<HTMLElement>('[data-cab="tables"]')!.click();
    root.querySelector<HTMLElement>('[data-mode="practice"]')!.click();
    const key = ((window as any).__arcade.current().factKey as string);
    await playOut(root, [0], tick, 1);
    expect(progressFor(c.key).facts![key].miss).toBeGreaterThanOrEqual(1);
    expect((window as any).__arcade.focus()).toContain(key);
    // Tables go to the tables level, not to number work
    expect(progressFor(c.key).levels?.tables).toBeTruthy();
    expect(progressFor(c.key).levels?.number).toBeFalsy();
    close();
  });
  it('tiny rounds add up to one round, not five', () => {
    const c = fam().family.children[1];
    for (let i = 0; i < 5; i++) creditRound(c, 1);
    expect(today(c.key).rounds).toBe(1);
    expect(arcadeOf(c).shortAnswers).toBe(1);
    creditRound(c, 8);
    expect(today(c.key).rounds).toBe(2);
    expect(arcadeOf(c).shortAnswers).toBe(1);
  });
  it('after two rounds Ezra is offered a big round of eight, and only warms up once a day', async () => {
    const { c, root, close } = openFor(0);
    settingsFor(c.key).phonicsUpTo = 8;
    root.querySelector<HTMLElement>('[data-cab="count"]')!.click();
    expect(await playOut(root, [], tick)).toBe(ROUND_YOUNG.practice);
    expect(arcadeOf(c).warmed!.count).toBe(dayKey());
    expect(root.querySelector('[data-act="big"]')).toBeNull();
    root.querySelector<HTMLElement>('[data-act="again"]')!.click();
    expect(root.querySelectorAll('.la-choice').length, 'warmed up already').toBeGreaterThanOrEqual(2);
    await playOut(root, [], tick);
    root.querySelector<HTMLElement>('[data-act="big"]')!.click();
    expect(await playOut(root, [], tick)).toBe(ROUND_YOUNG.challenge);
    expect(arcadeOf(c).scores['count:challenge'].plays).toBe(1);
    (window as any).__arcade.home();
    expect(root.querySelector('[data-cab="count"]')!.textContent!.trim(), 'no scores on his floor').toBe('Count & Match');
    close();
  });
});

describe('The best on the floor', () => {
  const s = (best: number): Score => ({ best, last: best, plays: 1, acc: 90 });
  it('is the longest untimed way played, never the clock', () => {
    expect(floorBest({}, 'tables')).toBeNull();
    expect(floorBest({ 'tables:challenge:timed': s(23) }, 'tables')).toBeNull();
    expect(floorBest({ 'tables:warm': s(4) }, 'tables')).toEqual({ key: 'tables:warm', best: 4, out: 4 });
    expect(floorBest({ 'tables:warm': s(4), 'tables:practice': s(7) }, 'tables')).toEqual({ key: 'tables:practice', best: 7, out: 8 });
    expect(floorBest({ 'tables:warm': s(4), 'tables:practice': s(7), 'tables:challenge': s(9), 'tables:challenge:timed': s(23) }, 'tables')).toEqual({ key: 'tables:challenge', best: 9, out: 12 });
    expect(floorBest({ 'spell:challenge': s(9) }, 'tables')).toBeNull();
  });
  it('shows both on the card', () => {
    const c = fam().family.children[1];
    Object.assign(arcadeOf(c).scores, { 'tables:challenge:timed': s(23), 'tables:practice': s(7) });
    const { root, close } = openFor(1);
    const notes = [...root.querySelectorAll('[data-cab="tables"] .la-cab-note')].map((x) => x.textContent!.trim());
    expect(notes).toEqual(['Best 7 / 8', '23']);
    close();
  });
});

describe('The clock counts play, not time', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); setGamePaused(false); });
  const hidden = (on: boolean) => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => on }); document.dispatchEvent(new Event('visibilitychange')); };
  it('waits while the app is hidden, paused or behind something, and while a word is said', () => {
    const end = vi.fn(), tick = vi.fn(), clock = playClock(60_000, { tick, end });
    vi.advanceTimersByTime(10_000);
    hidden(true); expect(tick).toHaveBeenLastCalledWith(50_000, true);
    vi.advanceTimersByTime(20_000); hidden(false);
    expect(clock.left()).toBe(50_000);
    setGamePaused(true); vi.advanceTimersByTime(5000); setGamePaused(false);
    window.dispatchEvent(new Event('blur')); vi.advanceTimersByTime(5000); window.dispatchEvent(new Event('focus'));
    expect(clock.left()).toBe(50_000);
    // Three seconds of listening at the most
    clock.during(new Promise(() => {}));
    vi.advanceTimersByTime(8000);
    expect(clock.left()).toBe(45_000);
    vi.advanceTimersByTime(44_000); expect(end).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1200); expect(end).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(60_000); expect(end).toHaveBeenCalledTimes(1);
  });
  it('stops for good when the arcade closes', () => {
    const end = vi.fn(), clock = playClock(1000, { tick: () => {}, end });
    clock.stop(); vi.advanceTimersByTime(5000);
    expect(end).not.toHaveBeenCalled();
  });
});

describe("Penny's own words and colours", () => {
  it('no arcade question talks about Beep, Captain Nova or moon rocks', () => {
    for (const cab of ['count', 'pattern'] as const) {
      const x = ctx(true, 11);
      for (let i = 0; i < 400; i++) {
        const q = makeQ(cab, x);
        expect([q.say, q.ask, q.text, q.clue, q.hint, q.answer, ...(q.choices ?? [])].join(' ')).not.toMatch(/Beep|Nova|moon|\brocks?\b/);
        for (const v of [q.visual, ...(q.choiceVisuals ?? [])]) if (v && (v.kind === 'rocks' || v.kind === 'groups')) expect(v.item).toBe('duck');
      }
    }
  });
  it('every colour comes from the palette', async () => {
    const { readFileSync, readdirSync } = await import('node:fs');
    const ok = new Set(Object.values(PAL).map((x) => String(x).toUpperCase()));
    const walk = (d: string): string[] => readdirSync(d, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? walk(`${d}/${f.name}`) : [`${d}/${f.name}`]));
    for (const f of walk('src/homework/arcade')) for (const [hex] of readFileSync(f, 'utf8').matchAll(/#[0-9a-f]{6}\b/gi)) expect(ok.has(hex.toUpperCase()), `${f}: ${hex}`).toBe(true);
  });
});
