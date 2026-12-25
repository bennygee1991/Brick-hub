import { describe, expect, it, vi } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { chapterMap, type ChapterMapOpts } from '../src/games/comet/chapters';
import { nextUnlock, stampCard } from '../src/games/comet/company';
import { REGION_REP, STORY_JOBS, storyRep } from '../src/games/comet/economy/rules';
import { CHAPTERS, chapterState, JOBS, nextStoryJob, openJobs } from '../src/games/comet/jobs';

const all = Object.fromEntries(JOBS.filter((j) => j.chapter === 1).map((j) => [j.id, 2]));

describe('Gran’s chapters', () => {
  it('are seven worlds, and every story job is in one', () => {
    expect(CHAPTERS.map((c) => c.n)).toEqual([1, 2, 3, 4, 5, 6, 7]);
    expect(new Set(CHAPTERS.map((c) => c.region)).size).toBe(7);
    expect(CHAPTERS.flatMap((c) => c.jobs)).toEqual(JOBS.map((j) => j.id));
    expect(CHAPTERS[0]).toMatchObject({ finale: 'party' });
    expect(CHAPTERS[0].jobs).toHaveLength(18);
  });

  it('open one after another: the finale first, then the stamps', () => {
    const { party: _, ...nearly } = all;
    expect(chapterState(CHAPTERS[0], {}, 0)).toBe('open');
    expect(chapterState(CHAPTERS[1], nearly, 99)).toBe('locked');
    // Old saves with all 18 done are straight into chapter 2
    expect(chapterState(CHAPTERS[0], all, 0)).toBe('done');
    expect(chapterState(CHAPTERS[1], all, 0)).toBe('open');
    const far = { ...CHAPTERS[1], region: 'neon' as const };
    expect(chapterState(far, all, REGION_REP.neon - 1)).toBe('locked');
    expect(chapterState(far, all, REGION_REP.neon)).toBe('open');
  });

  it('give one new job at a time', () => {
    expect(nextStoryJob({})?.id).toBe('cake');
    expect(openJobs({ cake: 1 }).map((j) => j.id)).toEqual(['cake', 'race_jelly']);
    expect(nextStoryJob({ cake: 1, race_jelly: 3 })?.id).toBe('telescope');
  });
});

describe('the chapter map', () => {
  const make = (o: Partial<ChapterMapOpts>) => {
    const card = document.createElement('div'), pick = vi.fn(), next = vi.fn(), say = vi.fn();
    chapterMap(card, { done: {}, rep: 0, gran: '', stamp: '', world: () => '', jobPic: () => '', say, pick, next, buttons: () => [], ...o });
    return { card, pick, next, say, ch: () => [...card.querySelectorAll<HTMLElement>('.ch')] };
  };
  it('shows now, says the next job aloud, and starts it', () => {
    const { card, next, say, ch } = make({ done: { cake: 3 } });
    expect(ch().map((c) => c.classList.contains('now'))).toEqual([true, false, false, false, false, false, false]);
    expect(say.mock.calls[0][0]).toContain('Next job: Ring race: Jellybean');
    card.querySelector<HTMLElement>('.comet-next')!.click();
    expect(next.mock.calls[0][0].id).toBe('race_jelly');
  });
  it('ticks a finished chapter, and any of its jobs can be flown again', () => {
    const { card, pick, ch } = make({ done: all, rep: 19 });
    expect(ch()[0].classList.contains('done')).toBe(true);
    ch()[0].click();
    const jobs = card.querySelectorAll<HTMLElement>('.comet-job-tile');
    expect(jobs).toHaveLength(18);
    jobs[17].click();
    expect(pick.mock.calls[0][0].id).toBe('party');
  });
  it('says how many stamps a locked world needs', () => {
    const { say, ch } = make({ done: { cake: 1 }, rep: 1 });
    ch()[4].click();
    expect(say.mock.calls.at(-1)![0]).toBe('Lumpy’s Song needs 4 more thank-you stamps.');
  });
});

describe('thank-you stamps', () => {
  const o = { stamps: Array<string>(40).fill('<svg class="face"></svg>'), worldIcon: () => '<svg class="world"></svg>', worldName: () => 'Redrock' };
  it('fill a card, with what opens next at the end', () => {
    const el = stampCard(o, 1);
    expect(el.querySelectorAll('.slot')).toHaveLength(REGION_REP.redrock);
    expect(el.querySelectorAll('.slot.got .face')).toHaveLength(1);
    expect(el.querySelector('.prize')!.textContent).toBe('Redrock opens here!');
    expect(nextUnlock(1)).toMatchObject({ at: 2, region: 'redrock' });
    expect(nextUnlock(12)).toMatchObject({ rank: 3 });
    expect(nextUnlock(9999)).toBeNull();
    expect(stampCard(o, 74).querySelectorAll('.slot')).toHaveLength(10);
    expect(() => stampCard({ ...o, stamps: [] }, 0)).not.toThrow();
  });
  it('are worth more for the nest, and the story alone opens Galaxy Edge', () => {
    expect(STORY_JOBS.reduce((n, id) => n + storyRep(id), 0)).toBeGreaterThanOrEqual(REGION_REP.edge);
  });
  it('are the only words the children see: never credits or reputation', () => {
    const dir = 'src/games/comet', bad: string[] = [];
    for (const f of [...readdirSync(dir).filter((x) => x.endsWith('.ts')).map((x) => `${dir}/${x}`), `${dir}/economy/rules.ts`]) {
      for (const m of readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '').matchAll(/'[^'\n]*'|`[^`\n]*`/g)) {
        const text = m[0].replace(/\$\{[^}]*\}/g, '');
        // Words in a sentence, not a class name or a field
        if (/\breputation\b|[ }]credits\b[ .!,]/i.test(text) && !/^'(pay|pill|tag)/.test(text)) bad.push(`${f}: ${text}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
