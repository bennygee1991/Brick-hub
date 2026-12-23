// @vitest-environment jsdom
/** Maths Quest's story Quests: every one makes sense, and a child can leave and come back. */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fam, progressFor, today, useFamilyStorage } from '../src/family/family';
import { mergeProgress } from '../src/family/merge';
import { CURRICULUM } from '../src/homework/curriculum';
import { seeded, skillById } from '../src/homework/questions';
import { stationsFor } from '../src/homework/worlds/world';
import { visualSvg } from '../src/homework/visuals';
import { openMathsQuest, QUEST, regionRecord } from '../src/homework/quest/world';
import { QUESTS, questsFor, savedQuest } from '../src/homework/quest/story';

const kid = (key: string) => fam().family.children.find((c) => c.key === key)!;
beforeEach(() => {
  useFamilyStorage({ getItem: () => null, setItem: () => {}, removeItem: () => {}, clear: () => {}, key: () => null, length: 0 } as Storage);
  history.replaceState(null, '', '/?test'); document.body.replaceChildren(); vi.useFakeTimers();
});
afterEach(() => vi.useRealTimers());

describe('the story Quests', () => {
  it('has 6 to 10 for every region on both maps, about 110 altogether', () => {
    for (const track of ['R', '3'] as const) for (const st of stationsFor(QUEST, track)) {
      const n = questsFor(st.id, track).length;
      expect(n >= 6 && n <= 10, `${track} ${st.id}: ${n}`).toBe(true);
    }
    expect(QUESTS.length).toBeGreaterThanOrEqual(105);
    expect(new Set(QUESTS.map((t) => t.id)).size).toBe(QUESTS.length);
  });

  describe.each(['R', '3'] as const)('on map %s', (track) => {
    it.each(QUESTS.filter((t) => t.track === track).map((t) => [t.id, t] as const))('%s: the steps lead to the answer, 100 times over', (id, t) => {
      const stories = new Set<string>();
      for (let seed = 1; seed <= 100; seed++) {
        const s = t.intro(seeded(seed)), all = [...s.steps, s.final];
        expect(s.leads(s.steps.map((x) => x.q.answer)), `${id} ${seed}: ${s.say}`).toBe(s.final.q.answer);
        // The same seed always tells the same story, so a child can come back to it
        if (seed < 6) expect(JSON.stringify(t.intro(seeded(seed)))).toBe(JSON.stringify(s));
        if (track === 'R') expect(all).toHaveLength(2); else expect(all.length >= 2 && all.length <= 4, id).toBe(true);
        for (const text of [s.say, ...all.flatMap((x) => [x.q.say, x.q.clue!, x.q.hint!])]) {
          expect(text, id).toMatch(/^\S.*\S$/);
          expect(text, id).not.toMatch(/undefined|NaN|\b1 (acorns|apples|biscuits|ducks|cars|hops|days|weeks|litres|minutes)\b|\ba (apple|acorn)\b|birthday|christmas/i);
        }
        stories.add(all.map((x) => x.q.answer).join());
        for (const { q, card } of all) {
          const at = `${id} ${seed}: ${q.say} = ${q.answer} [${q.choices}]`;
          expect(skillById(q.skill), at).toBeTruthy(); expect(CURRICULUM[q.skill], at).toBeTruthy();
          expect(card.length, card).toBeLessThanOrEqual(28);
          expect(q.answer, at).not.toBe('');
          expect(q.clue!.replace(/[^\w£:']+/g, ' ').split(' '), at).not.toContain(q.answer);
          if (q.input === 'pad') { expect(track).toBe('3'); expect(q.answer, at).toMatch(/^[1-9]\d{0,4}$/); }
          else {
            expect(q.choices!.filter((x) => x === q.answer), at).toHaveLength(1);
            expect(new Set(q.choices).size, at).toBe(q.choices!.length);
            expect(q.choices!.length, at).toBeGreaterThanOrEqual(2);
            if (q.choiceVisuals) { const drawn = q.choiceVisuals.map(visualSvg); expect(drawn.length).toBe(q.choices!.length); expect(new Set(drawn).size, at).toBe(drawn.length); }
            else if (track === 'R') for (const x of q.choices!) expect(x, at).toMatch(/^([1-9]|10)( o'clock)?$/);
          }
          if (q.visual) expect(visualSvg(q.visual), at).not.toMatch(/undefined|NaN/);
          // A picture of things to count shows as many as the answer
          const v = q.visual;
          if (v?.kind === 'groups') expect(v.a + v.b, at).toBe(+q.answer);
          if (v?.kind === 'rocks' && /How many .* (can you count|are left)/.test(q.say)) expect(v.n - (v.gone ?? 0), at).toBe(+q.answer);
          if (v?.kind === 'price' && /How many pence does/.test(q.say)) expect(v.p, at).toBe(+q.answer);
          if (v?.kind === 'rect') expect(2 * (v.w + v.h), at).toBe(+q.answer);
          if (v?.kind === 'ruler') expect(v.length, at).toBe(+q.answer);
          if (v?.kind === 'jug' && !v.plain) expect(v.ml, at).toBe(+q.answer);
          if (v?.kind === 'scales') expect(v.g, at).toBe(+q.answer);
        }
      }
      if (!/sfalls-(flower|chick|house|school)|mmountain-(drink|finish|fill)|village-(roof|window|sign)|pwoods-(climb|peep)|village-(roller|tent|frame)|sfalls-sky|city-mystery/.test(id)) expect(stories.size, id).toBeGreaterThan(2);
    });
  });
});

describe('playing a Quest', () => {
  const open = (key: string, track: 'R' | '3', region: string) => {
    regionRecord(kid(key), track, region).part = '2026-12-10';
    const close = openMathsQuest(document.body, { child: kid(key), onClose() {} });
    return { close, start: () => (window as any).__quest.ctx.mission(region, 'extra') };
  };
  const q = () => (window as any).__round.q();
  const answer = async (good = true) => {
    const x = q(), text = (b: Element) => b.getAttribute('aria-label') ?? b.textContent;
    if (x.input === 'pad') { for (const d of good ? x.answer : '99999') window.dispatchEvent(new KeyboardEvent('keydown', { key: d })); window.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' })); }
    else [...document.querySelectorAll<HTMLElement>('.hw-choice:not([disabled])')].find((b) => (text(b) === x.answer) === good)!.click();
    await vi.advanceTimersByTimeAsync(3000);
  };
  const cards = () => [...document.querySelectorAll('.mq-step')].map((e) => (e.classList.contains('filled') ? 'x' : e.classList.contains('now') ? '>' : '-')).join('');

  it('fills in the cards one by one, tells three stories, and gives stars at the end', async () => {
    const g = open('ebony', '3', 'harbour'); g.start(); await vi.advanceTimersByTimeAsync(1800);
    const heads = new Set<string>(), had = today('ebony').correct;
    let n = 0;
    while (document.querySelector('.mq-story')) {
      heads.add(document.querySelector('.mq-story small')!.textContent!.split(' · ')[1]);
      const now = [...document.querySelectorAll('.mq-step')].findIndex((e) => e.classList.contains('now'));
      expect(document.querySelectorAll('.mq-step.filled')).toHaveLength(now);
      await answer(); if (++n > 14) break;
    }
    expect([...heads]).toEqual(['Quest 1 of 3', 'Quest 2 of 3', 'Quest 3 of 3']);
    expect(today('ebony').correct - had).toBe(n);
    expect(progressFor('ebony').questInProgress).toBeUndefined();
    expect(regionRecord(kid('ebony'), '3', 'harbour').stars!.extra).toBe(3);
    g.close();
  });
  it('gives the step\'s clue on a miss, then carries on with the answer on the card', async () => {
    const g = open('ebony', '3', 'ffalls'); g.start(); await vi.advanceTimersByTimeAsync(1800);
    const clue = q().clue;
    await answer(false);
    expect(document.querySelector('.hw-help')!.textContent).toBe(clue);
    await answer(false);
    expect(document.querySelector('.mq-step')!.classList.contains('filled')).toBe(true);
    expect(document.querySelector('.mq-step .mq-tick')).toBeNull();
    (document.querySelector('.hw-answer button') as HTMLElement).click();
    expect(cards()).toMatch(/^x>/);
    g.close();
  });
  it('remembers the place when a child leaves, and Rowan offers to carry on', async () => {
    const g = open('ezra', 'R', 'market'); g.start(); await vi.advanceTimersByTimeAsync(1800);
    await answer();
    const story = document.querySelector('.mq-story')!.textContent, step = JSON.stringify(q());
    (document.querySelector('.hw-round.mq-round .hw-head button') as HTMLElement).click();
    expect(progressFor('ezra').questInProgress).toMatchObject({ step: 1, at: 0, right: 1, asked: 1 });
    g.close();
    const again = open('ezra', 'R', 'market');
    expect(document.querySelector('.nr-bubble')!.textContent).toMatch(/Shall we carry on/);
    (document.querySelector('.mq-carry') as HTMLElement).click(); await vi.advanceTimersByTimeAsync(1800);
    expect(document.querySelector('.mq-story')!.textContent).toBe(story);
    expect(cards()).toBe('x>');
    expect(JSON.parse(step).answer).toBe(q().answer);
    for (let i = 0; i < 3; i++) await answer();
    expect(savedQuest(kid('ezra'), 'R')).toBeNull();
    // Both sittings count: 4 steps out of 4
    expect(regionRecord(kid('ezra'), 'R', 'market').extra).toBe(4);
    again.close();
  });
  it('still tells the story when moving scenes are switched off', async () => {
    (fam().family.settings.ezra ??= {} as never).access = { scenes: false };
    const g = open('ezra', 'R', 'meadow'); g.start(); await vi.advanceTimersByTimeAsync(1800);
    expect(document.querySelector('.mq-story')!.textContent!.length).toBeGreaterThan(20);
    g.close();
  });
  it('old saves are fine without it, a Quest that has gone is ignored, and the newest tablet knows best', () => {
    expect(savedQuest(kid('ezra'), 'R')).toBeNull();
    progressFor('ezra').questInProgress = { templateId: 'r-gone', seed: 1, step: 1, at: 0, right: 0, asked: 1 };
    expect(savedQuest(kid('ezra'), 'R')).toBeNull();
    const base = { skills: {}, days: {}, words: {}, bests: {}, tricky: [] }, half = { templateId: 'r-market-two', seed: 5, step: 1, at: 0, right: 1, asked: 1 };
    const older = { ...base, updatedAt: '2026-12-20T10:00:00.000Z', questInProgress: half }, newer = { ...base, updatedAt: '2026-12-21T10:00:00.000Z' };
    expect((mergeProgress(older as never, newer as never) as any).questInProgress).toBeUndefined();
    expect((mergeProgress({ ...base, updatedAt: '2026-12-19T10:00:00.000Z' } as never, older as never) as any).questInProgress).toEqual(half);
  });
});
