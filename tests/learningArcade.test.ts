import { beforeEach, describe, expect, it } from 'vitest';
import { fam, progressFor, settingsFor, useFamilyStorage } from '../src/family/family';
import { ACTIVITIES, tablesFor } from '../src/homework/activities';
import { MAX_MISSES, addMiss, arcadeOf, clearMiss, endLine, openArcade, scoreKey, scoreRound, type Score } from '../src/homework/arcade/arcade';
import { MEANING_WORDS, OLDER_CABINETS, ROUND, SPELL_WORDS, YOUNG_CABINETS, asChoices, makeQ, warmUp, type ArcadeQ, type Ctx } from '../src/homework/arcade/cabinets';
import { seeded } from '../src/homework/questions';
import { MISTAKES } from '../src/homework/spell/year3';
import { soundsUpTo } from '../src/homework/spell/phonics';

const mem = () => { const d: Record<string, string> = {}; return { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => { d[k] = v; } }; };
beforeEach(() => useFamilyStorage(mem()));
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
  it('Table Blaster stays inside her tables', () => {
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
    expect(scoreRound(scores, k, 7, 9)).toEqual({ isBest: false, first: true, change: null, best: 7 });
    expect(scoreRound(scores, k, 5, 8)).toEqual({ isBest: false, first: false, change: -2, best: 7 });
    expect(scoreRound(scores, k, 9, 10)).toEqual({ isBest: true, first: false, change: 4, best: 9 });
    expect(scores[k]).toEqual({ best: 9, last: 9, plays: 3, acc: 90 });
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
      expect(root.querySelector('.la-home')).toBeTruthy();
      const first = young ? 'count' : 'mental';
      (root.querySelector(`[data-cab="${first}"]`) as HTMLElement).click();
      expect(root.querySelectorAll('.la-mode').length).toBe(3);
      expect(!!root.querySelector('.la-timer'), 'only Ebony-Rose has a clock switch').toBe(!young);
      (root.querySelector('[data-mode="practice"]') as HTMLElement).click();
      for (let i = 0; i < ROUND.practice; i++) {
        const step = root.querySelector('.la-step');
        expect(step, `question ${i}`).toBeTruthy();
        if (young) expect(step!.querySelector('.la-pad')).toBeNull();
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
      if (young) expect(st.misses.length, 'the wrong first answer waits in Try Again').toBe(1);
      close();
      expect(closed).toBe(true);
    }, 20000);
  }
});
