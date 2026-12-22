// @vitest-environment jsdom
/** Today's Plan: steady for the day, new tomorrow, and never in the way of a ticket. */
import { beforeEach, describe, expect, it } from 'vitest';
import { dayKey, fam, goalProgress, progressFor, settingsFor, today, useFamilyStorage, type Child } from '../src/family/family';
import { cardDone, planCards, planDone, planFor, planSays } from '../src/homework/plan';
import { countAnswer } from '../src/homework/practice';
import { scoreAnswer } from '../src/homework/scoring';

const kid = (key: string): Child => fam().family.children.find((c) => c.key === key)!;
beforeEach(() => { useFamilyStorage({ getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 } as Storage); });
const day = (n: number) => new Date(2026, 9, 5 + n, 16);
const q = { skill: 'nr-count', say: 'x', text: 'x', input: 'choice', answer: '1', choices: ['1', '2'] } as const;
const answer = (c: Child, activity: 'rocket' | 'spell' | 'arcade' | 'french', n: number) => { for (let i = 0; i < n; i++) scoreAnswer(c, { ...q, choices: [...q.choices] }, { activity, firstTry: true, miss: false, secs: 1, young: true }); };

describe("Today's Plan", () => {
  it('is one maths table and one words table, the same all day and different on other days', () => {
    for (const key of ['ezra', 'ebony']) {
      const c = kid(key), seen = new Set<string>();
      for (let n = 0; n < 14; n++) {
        const ids = planFor(c, day(n));
        expect(ids).toHaveLength(2);
        expect(['rocket', 'tables', 'maths3']).toContain(ids[0]);
        expect(['spell', 'tricky']).toContain(ids[1]);
        // Practising, and even asking again on a fresh tablet, doesn't change it
        progressFor(key).skills['nr-count'] = { recent: [], times: [], seen: 9, mastered: true, box: 0, due: '2026-01-01' } as any;
        expect(planFor(c, day(n))).toEqual(ids);
        delete progressFor(key).skills['nr-count'];
        delete progressFor(key).plan;
        expect(planFor(c, day(n))).toEqual(ids);
        seen.add(ids.join());
      }
      expect(seen.size).toBeGreaterThan(3);
    }
  });
  it('picks the maths table with the most to practise again', () => {
    const c = kid('ezra');
    for (const id of ['nr-count', 'nr-dice']) progressFor('ezra').skills[id] = { recent: [], times: [], seen: 9, mastered: true, box: 0, due: '2026-10-01' } as any;
    for (let n = 0; n < 6; n++) expect(planFor(c, day(n))[0]).toBe('rocket');
  });
  it("doesn't mark the save as changed just by being looked at", () => {
    const before = progressFor('ezra').updatedAt;
    planCards(kid('ezra'));
    expect(progressFor('ezra').updatedAt).toBe(before);
  });
  it('fills the right card, and the three together come to the goal', () => {
    const c = kid('ezra');
    progressFor('ezra').plan = { day: dayKey(new Date()), ids: ['rocket', 'spell'] };
    expect(planCards(c).map((i) => i.target)).toEqual([6, 6, 3]);
    expect(planSays(c)).toBe('Today: a bit of Number Rocket, some Word Workshop, then anything you like!');
    answer(c, 'rocket', 4);
    expect(planCards(c).map((i) => i.done)).toEqual([4, 0, 0]);
    // Extra at a planned table counts as "anything you like"
    answer(c, 'rocket', 4);
    expect(planCards(c).map((i) => i.done)).toEqual([6, 0, 2]);
    countAnswer(c, true, 1, 'french');
    expect(planCards(c).map(cardDone)).toEqual([true, false, true]);
    expect(planSays(c)).toBe('Today: a bit of Word Workshop.');
    answer(c, 'spell', 6);
    expect(planDone(c)).toBe(true);
  });
  it('never stands in the way of a ticket', () => {
    const c = kid('ezra');
    let ticket = null;
    for (let i = 0; i < 15; i++) ticket = countAnswer(c, true, 1, 'arcade') ?? ticket;
    expect(ticket).not.toBeNull();
    expect(goalProgress('ezra').frac).toBe(1);
    expect(planDone(c)).toBe(false);
    expect(today('ezra').ticket).toBe(true);
  });
  it('leaves out hidden tables, and still adds up', () => {
    settingsFor('ezra').roomTables = ['french', 'spell'];
    expect(planFor(kid('ezra'))).toEqual(['spell']);
    const cards = planCards(kid('ezra'));
    expect(cards.map((i) => i.target)).toEqual([9, 6]);
    settingsFor('ezra').roomTables = ['french'];
    expect(planCards(kid('ezra')).map((i) => [i.id, i.target])).toEqual([['free', 15]]);
  });
});
