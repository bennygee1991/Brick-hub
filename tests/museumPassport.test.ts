import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { exhibitFor, EXHIBITS } from '../src/discovery/exhibits';
import { DISCOVERY_PACKS } from '../src/discovery/packs';
import { MUSEUM_HATS, giveMuseumHat, lookOf, owns } from '../src/core/look';
import { initState } from '../src/core/state';
import { addPlayer } from '../src/core/profiles';
import { fam, progressFor, settingsFor, useFamilyStorage, type DiscoveryRecord } from '../src/family/family';
import { mergeProgress } from '../src/family/merge';
import { openDiscovery, packState } from '../src/homework/discovery';
import { setLevel } from '../src/homework/learning';
import { LAB_NEED, LABS } from '../src/homework/museum/labs';
import { planFor, quizFor } from '../src/homework/museum/levels';
import { CHART_ROWS, chartFor, chartStep, chartSvg, rowFor, rowsFor } from '../src/homework/museum/notebook';
import { cratesToday, fillRecord, rankFor, rankOf, reviewDay, schedule, starCount, starTotal, toNext } from '../src/homework/museum/records';
import { CRATE_QUESTIONS, crateQuestions } from '../src/homework/museum/screens/crate';
import * as speech from '../src/homework/speech';

const kid = (k: 'ezra' | 'ebony') => fam().family.children.find((c) => c.key === k)!;
const mem = () => { const d: Record<string, string> = {}; return { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => { d[k] = v; } }; };
const $ = (q: string) => document.querySelector<HTMLElement>(q);
const $$ = (q: string) => [...document.querySelectorAll<HTMLElement>(q)];
const on = (s: string) => new Date(`${s}T10:00:00`);
const settle = async (ms: number) => { await vi.advanceTimersByTimeAsync(ms); };
const pack = (id: string) => DISCOVERY_PACKS.find((p) => p.id === id)!;
let leave: (() => void) | undefined;
const visit = (who: 'ezra' | 'ebony') => {
  leave?.();
  document.body.replaceChildren();
  leave = openDiscovery(document.body, { child: kid(who), rng: () => 0.4, onClose: () => {} });
  return (window as any).__disc;
};

beforeEach(() => {
  useFamilyStorage(mem());
  history.replaceState(null, '', '/?test');
  vi.useFakeTimers();
  vi.setSystemTime(on('2027-02-01'));
  vi.spyOn(speech, 'speak').mockResolvedValue(undefined as never);
});
afterEach(() => { leave?.(); leave = undefined; vi.useRealTimers(); vi.restoreAllMocks(); });

describe('Mystery Crates: when they come', () => {
  it('3, 7, 21 and 60 days on, and then every 60', () => {
    const d: DiscoveryRecord = { best: 4, passed: '2027-02-01' };
    schedule(d, 'passed', on('2027-02-01'));
    expect(d.nextReview).toBe('2027-02-04');
    const days = ['2027-02-04', '2027-02-11', '2027-03-04', '2027-05-03'];
    const next = ['2027-02-11', '2027-03-04', '2027-05-03', '2027-07-02'];
    days.forEach((x, k) => { schedule(d, 'well', on(x)); expect(d.nextReview).toBe(next[k]); });
    expect(d.reviewStep).toBe(3);
  });
  it('a hard one keeps its place, comes back in two days, and keeps its gold', () => {
    const d: DiscoveryRecord = { best: 4, passed: '2027-01-01', reviewStep: 1, nextReview: '2027-02-01' };
    schedule(d, 'again', on('2027-02-01'));
    expect(d).toMatchObject({ reviewStep: 1, nextReview: '2027-02-03', passed: '2027-01-01', best: 4 });
  });
  it('a save from before crates keeps its three weeks', () => {
    const d = fillRecord({ best: 4, passed: '2027-01-11' }, 'tigers');
    expect(d).toMatchObject({ nextReview: '2027-02-01', reviewStep: 2 });
    expect(reviewDay({ best: 4, passed: '2027-01-11' })).toBe('2027-02-01');
    schedule(d, 'well', on('2027-02-01'));
    expect(d.nextReview).toBe('2027-04-02');
  });
  it('two a day at most, the longest waiting first, and opening them brings no more', () => {
    const c = kid('ezra'), p = progressFor('ezra');
    ['tigers', 'moon', 'light', 'rocks'].forEach((id, k) => { p.discovery![id] = { best: 4, passed: '2026-12-01', reviewStep: 0, nextReview: `2027-01-2${5 - k}` }; });
    expect(cratesToday(c, on('2027-02-01')).map((x) => x.id)).toEqual(['rocks', 'light']);
    schedule(p.discovery!.rocks, 'well', on('2027-02-01'));
    expect(cratesToday(c, on('2027-02-01')).map((x) => x.id)).toEqual(['light']);
    schedule(p.discovery!.light, 'again', on('2027-02-01'));
    expect(cratesToday(c, on('2027-02-01'))).toEqual([]);
    expect(cratesToday(c, on('2027-02-02')).map((x) => x.id)).toEqual(['moon', 'tigers']);
  });
  it('no crate for something never passed, or taken off by a grown-up', () => {
    progressFor('ezra').discovery!.moon = { best: 1, opened: '2026-11-01' };
    progressFor('ezra').discovery!.rocks = { best: 4, passed: '2026-11-01' };
    settingsFor('ezra').discoveryHidden = ['rocks'];
    expect(cratesToday(kid('ezra'))).toEqual([]);
  });
  it('every pack has three quick questions for each child', () => {
    for (const p of DISCOVERY_PACKS) for (const young of [true, false]) {
      expect(crateQuestions(quizFor(p, exhibitFor(p.id), planFor(young ? 1 : 3, young), Math.random)).length, p.id).toBe(CRATE_QUESTIONS);
    }
  });
});

describe('Opening a crate', () => {
  const due = (who: 'ezra' | 'ebony') => { progressFor(who).discovery!.tigers = { best: 4, passed: '2027-01-25', opened: '2027-01-25', reviewStep: 0, nextReview: '2027-01-28' }; };
  it('is kept a secret in the hall, and answering tears off the tape until it opens', async () => {
    for (const who of ['ezra', 'ebony'] as const) {
      due(who);
      visit(who).hall();
      $('.btn.green.big')?.click(); // (a rank first, if there is one)
      const b = $('.mu-crate-btn')!;
      expect(b.textContent + b.getAttribute('aria-label')!).not.toMatch(/tiger/i);
      b.click();
      for (let k = 0; k < 4; k++) {
        expect($$('.tape.torn')).toHaveLength(k);
        $('.mu-crate-area [data-right="true"]')!.click();
        await settle(800);
      }
      expect($('.mu-crate.open')).not.toBeNull();
      expect($('.mu-crate-end h2')!.textContent).toBe('Tigers');
      const d = progressFor(who).discovery!.tigers, now = Object.values(progressFor(who).days)[0];
      expect(d).toMatchObject({ reviewStep: 1, nextReview: '2027-02-08', passed: '2027-01-25' });
      expect(now.correct).toBe(4);
      expect(now.rounds).toBe(1);
      visit(who);
      expect($('.mu-crate-btn')).toBeNull();
    }
  });
  it('still opens when it was hard: the answer glows, its card is shown, and it comes back in two days', async () => {
    due('ezra');
    visit('ezra').crate('tigers');
    for (let k = 0; k < 4; k++) {
      $('.mu-crate-area [data-right="false"]')!.click();
      expect($('.mu-crate-area .glow')).not.toBeNull();
      if (k < 3) expect($('.mu-crate-peek')!.children.length).toBe(2);
      $('.mu-crate-area .glow')!.click();
      await settle(800);
    }
    expect($('.mu-crate.open')).not.toBeNull();
    expect($('.mu-crate-end')!.textContent).toMatch(/peek at it again soon/);
    expect(progressFor('ezra').discovery!.tigers).toMatchObject({ reviewStep: 0, nextReview: '2027-02-03', passed: '2027-01-25', best: 4 });
    expect(packState(kid('ezra'), pack('tigers'))).toBe('gold');
  });
});

describe('Discovery Stars and ranks', () => {
  it('an old save gets its stars from what was already done', () => {
    const d = fillRecord({ best: 5, passed: '2026-12-05', stages: { meet: '2026-12-01', explore: '2026-12-02', experiment: '2026-12-03', discover: '2026-12-05' } }, 'tigers');
    expect(d.stars).toEqual({ explored: '2026-12-02', tested: '2026-12-03', quizzed: '2026-12-05' });
    expect(starCount(fillRecord({ best: 0, stages: { explore: '2026-12-02' } }, 'moon'))).toBe(1);
    expect(fillRecord({ best: 0 }, 'moon').stars).toBeUndefined();
  });
  it('a star is never lost or dated again', () => {
    const d = fillRecord({ best: 5, passed: '2026-12-05' }, 'tigers');
    d.passed = '2027-01-05';
    expect(fillRecord(d, 'tigers').stars!.quizzed).toBe('2026-12-05');
  });
  it('ranks at 9, 24, 45 and every star', () => {
    expect([0, 8, 9, 23, 24, 44].map((n) => rankFor(n, 63))).toEqual([0, 0, 1, 1, 2, 2]);
    expect([45, 62, 63].map((n) => rankFor(n, 63))).toEqual([3, 3, 4]);
    expect(rankFor(45, 45)).toBe(4);
    expect(rankFor(6, 6)).toBe(0);
  });
  it('a rank is never taken away when new exhibits open', () => {
    progressFor('ebony').museum = { rank: 4 };
    expect(rankOf(kid('ebony'))).toBe(4);
    expect(toNext(kid('ebony'))).toBeNull();
    expect(toNext(kid('ezra'))).toMatchObject({ name: 'Explorer', left: 9, done: 0 });
  });
  it('a new rank is told once, on the way back to the hall', () => {
    for (const id of ['tigers', 'moon', 'light']) progressFor('ebony').discovery![id] = { best: 5, passed: '2027-01-31', stages: { explore: '2027-01-30', experiment: '2027-01-30' } };
    expect(starTotal(kid('ebony'))).toEqual({ have: 9, of: DISCOVERY_PACKS.length * 3 });
    visit('ebony');
    expect($('.mu-rank')!.textContent).toMatch(/You are now an Explorer.*hat/);
    expect(progressFor('ebony').museum!.rank).toBe(1);
    $('.mu-rank .btn')!.click();
    expect($('.mu-hall')).not.toBeNull();
    visit('ebony');
    expect($('.mu-rank')).toBeNull();
  });
  it('the stamp goes down once, and the page is spoken', () => {
    progressFor('ezra').discovery!.tigers = { best: 4, passed: '2027-01-31', stages: { explore: '2027-01-30', experiment: '2027-01-30' } };
    const d = visit('ezra');
    d.exhibit('tigers');
    const stamp = $$('.mu-exhibit .btn').find((b) => /Stamp/.test(b.textContent!))!;
    stamp.click();
    expect($$('.mu-stamp.fresh')).toHaveLength(1);
    expect(progressFor('ezra').discovery!.tigers.stamped).toBe('2027-02-01');
    expect(speech.speak).toHaveBeenLastCalledWith(expect.stringMatching(/Animal House! You have one stamp!/), undefined);
    d.passport('tigers');
    expect($$('.mu-stamp.fresh')).toHaveLength(0);
    expect($$('.mu-stamp.on')).toHaveLength(1);
  });
  it('the arrows turn the pages, from the cover to the last gallery and no further', () => {
    visit('ebony').passport();
    const key = (k: string) => window.dispatchEvent(new KeyboardEvent('keydown', { key: k }));
    expect($('.mu-passport.cover')).not.toBeNull();
    key('ArrowLeft'); expect($('.mu-passport.cover')).not.toBeNull();
    for (let k = 0; k < 9; k++) key('ArrowRight');
    expect($('.mu-passport h2')!.textContent).toBe('Toys Through Time');
    expect($('.mu-passport')!.textContent).toMatch(/0 of 1 stamped/);
  });
  it('museum hats go in the wardrobe, and never knock off a hat they chose', () => {
    initState(mem() as never);
    const p = addPlayer('Robin', 'fox', '#3BA7E8');
    expect(giveMuseumHat(p, 0)).toBeNull();
    expect(giveMuseumHat(p, 1)).toBe('museumhat');
    expect(lookOf(p).hat?.id).toBe('museumhat');
    expect(giveMuseumHat(p, 1)).toBeNull();
    expect(giveMuseumHat(p, 4)).toBe('museumhat3');
    expect(MUSEUM_HATS.every((id) => owns(p, id))).toBe(true);
    const q = addPlayer('Sam', 'fox', '#3BA7E8');
    q.look = { ...lookOf(q), hat: { id: 'cap', c: '#E5484D' } };
    giveMuseumHat(q, 3);
    expect(lookOf(q).hat?.id).toBe('cap');
    expect(owns(q, 'museumhat2')).toBe(true);
  });
});

describe('Two tablets', () => {
  it('keep every star, stage, stamp and notebook line from both', () => {
    const base = { days: {}, updatedAt: '2027-02-02T10:00:00.000Z', museum: { rank: 1 }, discovery: { tigers: { best: 3, stages: { meet: '2027-02-01' }, notebook: ['grass'] } } };
    const other = { days: {}, updatedAt: '2027-02-01T10:00:00.000Z', museum: { rank: 2 }, discovery: { tigers: { best: 5, passed: '2027-01-31', reviewStep: 0, nextReview: '2027-02-03', stages: { meet: '2027-01-30', explore: '2027-01-30' }, stars: { explored: '2027-01-30' }, notebook: ['snow'], play: { x: 2 } }, moon: { best: 1 } } };
    for (const m of [mergeProgress(base, other), mergeProgress(other, base)] as any[]) {
      expect(m.museum.rank).toBe(2);
      expect(m.discovery.moon.best).toBe(1);
      expect(m.discovery.tigers).toMatchObject({ best: 5, passed: '2027-01-31', reviewStep: 0, nextReview: '2027-02-03', stages: { meet: '2027-01-30', explore: '2027-01-30' }, stars: { explored: '2027-01-30' }, notebook: ['snow', 'grass'], play: { x: 2 } });
    }
  });
  it('the crate already opened on one tablet stays opened', () => {
    const mk = (updatedAt: string, step: number, next: string) => ({ days: {}, updatedAt, discovery: { tigers: { best: 5, passed: '2027-01-25', reviewStep: step, nextReview: next } } });
    const m = mergeProgress(mk('2027-02-02T10:00:00.000Z', 0, '2027-01-28'), mk('2027-02-01T10:00:00.000Z', 1, '2027-02-08')) as any;
    expect(m.discovery.tigers).toMatchObject({ reviewStep: 1, nextReview: '2027-02-08' });
  });
});

describe('Experiment Notebook', () => {
  it('every try in every lab goes down as a row, for both children', () => {
    for (const e of EXHIBITS) for (const young of [true, false]) {
      const keys = new Set<string>(), lab = e.experiment.lab;
      const el = LABS[lab]({ young, say: () => {}, seen: (k) => { keys.add(k); expect(rowFor(lab, k), `${lab} ${k}`).not.toBeNull(); } });
      const opts = [...el.querySelectorAll<HTMLElement>('.mu-opt')], go = [...el.querySelectorAll<HTMLElement>('.btn')];
      for (const a of opts) for (const b of opts) { a.click(); b.click(); for (const g of go) if (!/Start again/.test(g.textContent!)) for (let k = 0; k < 3; k++) g.click(); }
      expect(keys.size).toBeGreaterThanOrEqual(LAB_NEED[lab]);
      for (const r of rowsFor(lab, [...keys])) { expect(r.pics.length).toBeGreaterThan(0); expect(r.changed && r.happened).toBeTruthy(); }
    }
  });
  it('a page from a newer or older version just leaves out what it cannot read', () => {
    expect(rowsFor('grow', ['true-true', 'nonsense', '']).length).toBe(1);
    for (const e of EXHIBITS) expect(rowFor(e.experiment.lab, 'zz-99')).toBeNull();
  });
  it('a chart needs three tries, and its question is answered by the bars', () => {
    expect(chartFor('grow', ['true-true', 'true-false'])).toBeNull();
    const c = chartFor('grow', ['true-false', 'true-true', 'false-true'])!;
    expect(c.bars.map((b) => b.value)).toEqual([12, 24, 4]);
    expect(c.options.filter((o) => o.right).map((o) => o.label)).toEqual(['Water and sun']);
    const s = chartFor('shadow', ['0-0', '0-1', '0-2', '1-0'])!;
    expect(s.bars.map((b) => b.value)).toEqual([100, 46, 30, 100]);
    expect(s.options.filter((o) => /near/.test(o.label))).toHaveLength(1);
    expect(chartFor('shadow', ['2-0', '2-1', '2-2'])).toBeNull();
    expect(chartFor('planets', ['Earth', 'Jupiter', 'Mars'])!.options.find((o) => o.right)!.label).toBe('Jupiter');
    const m = chartFor('magnet', ['Cork', 'Iron nail', 'Paper clip', 'Rubber', 'Paper'])!;
    expect(m.bars).toEqual([{ label: 'Pulled', value: 2 }, { label: 'Not pulled', value: 3 }]);
    expect(m.options.map((o) => o.label)).toEqual(['2', '1', '3']);
    expect(chartFor('phases', ['0', '1', '2', '3'])).toBeNull();
    expect(CHART_ROWS).toBe(3);
  });
  it('the side of the chart counts in steps a Year 3 child knows, with room for every bar', () => {
    expect([1, 6, 7, 24, 100].map(chartStep)).toEqual([1, 1, 2, 5, 20]);
    const svg = chartSvg(chartFor('planets', ['Earth', 'Jupiter', 'Mars'])!);
    expect(svg).toMatch(/Times as wide as Earth/);
    expect(svg).toMatch(/aria-label="Bar chart/);
    expect(svg).not.toMatch(/NaN|undefined/);
  });
  const tryAll = (n: number) => { $$('.mu-exp-lab .mu-opt').slice(0, n).forEach((b) => b.click()); };
  it('Ebony-Rose gets a table, then a chart and a question that counts; it is kept in My Museum', () => {
    const d = visit('ebony');
    d.stage('magnets', 'experiment');
    tryAll(5);
    expect($$('.mu-nb-table tbody tr')).toHaveLength(5);
    const make = $$('.mu-nb .btn').find((b) => /chart/.test(b.textContent!))!;
    expect(make.hidden).toBe(false);
    make.click();
    expect($('.mu-chart-art')).not.toBeNull();
    $('.mu-chart-opt[data-right="false"]')!.click();
    $('.mu-chart-opt[data-right="true"]')!.click();
    expect(Object.values(progressFor('ebony').days)[0]).toMatchObject({ correct: 0, wrong: 1 });
    expect(progressFor('ebony').discovery!.magnets.notebook).toHaveLength(5);
    d.mine();
    expect($$('.mu-nb-kept .mu-nb-table tbody tr')).toHaveLength(5);
  });
  it('at Extend the chart comes before the finding, when there can be one', () => {
    setLevel(progressFor('ebony'), settingsFor('ebony'), 'discovery', 5);
    const d = visit('ebony');
    d.stage('magnets', 'experiment');
    tryAll(5);
    const found = $('.mu-exp-foot .btn')!;
    expect(found.hidden).toBe(true);
    $$('.mu-nb .btn').find((b) => /chart/.test(b.textContent!))!.click();
    expect(found.hidden).toBe(false);
    d.stage('moon', 'experiment');
    tryAll(5);
    expect($('.mu-exp-foot .btn')!.hidden).toBe(false);
  });
  it('Ezra sticks pictures in, with nothing to read', () => {
    const d = visit('ezra');
    d.stage('magnets', 'experiment');
    tryAll(3);
    expect($$('.mu-nb-sticker.loose')).toHaveLength(3);
    expect($('.mu-nb-page')!.textContent).toBe('');
    $$('.mu-nb .btn').find((b) => /Stick/.test(b.textContent!))!.click();
    expect($$('.mu-nb-sticker.loose')).toHaveLength(0);
    d.mine();
    expect($$('.mu-nb-kept .mu-nb-sticker')).toHaveLength(3);
  });
});
