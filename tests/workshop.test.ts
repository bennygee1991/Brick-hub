// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import { fam, progressFor, settingsFor, useFamilyStorage } from '../src/family/family';
import { CURRICULUM } from '../src/homework/curriculum';
import { seeded, skillById } from '../src/homework/questions';
import { MACHINES } from '../src/homework/workshop/machines';
import { WORKSHOP_3, WORKSHOP_R } from '../src/homework/workshop/skills';
import { factState, machineOpen, machineRecord, openTimesTables, partsBuilt, suggestTable, tableMood, tableTrend } from '../src/homework/workshop/world';
import { partsMended, recordFor } from '../src/homework/rocket/world';
import { factPicture, tableStars, tableTier } from '../src/homework/timesTables';
import { catchUp, pagesFor } from '../src/homework/stickerBook';
import { nameAllowed, ROBOT_NAMES, tidyName } from '../src/homework/names';
import { mergeProgress } from '../src/family/merge';
import { trophySays } from '../src/homework/trophies';
import { workshopEarned, workshopSpecials } from '../src/homework/workshop/stickers';
import { groupsQ, nextGroup, openFactPractice, shownTables } from '../src/homework/timesTables';
import { MACHINES as ALL_MACHINES } from '../src/homework/workshop/machines';
import { visualSvg } from '../src/homework/visuals';
import { robotSvg } from '../src/homework/workshop/art';

const mem = () => { const d: Record<string, string> = {}; return { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => { d[k] = v; } }; };
beforeEach(() => useFamilyStorage(mem()));
const kid = (k: string) => fam().family.children.find((c) => c.key === k)!;

describe('Times Tables workshop machines', () => {
  it('has eight machines, each giving a different robot part, with skills that exist and are tagged', () => {
    expect(MACHINES).toHaveLength(8);
    expect(new Set(MACHINES.map((m) => m.part.id)).size).toBe(8);
    for (const m of MACHINES) for (const t of ['R', '3'] as const) {
      const side = m[t];
      expect(side.skills.length, `${m.id} ${t}`).toBeGreaterThanOrEqual(2);
      for (const id of [...side.skills, ...side.extra]) {
        expect(skillById(id), `${m.id} ${t} ${id}`).toBeTruthy();
        expect(CURRICULUM[id], `${id} tag`).toBeTruthy();
      }
      expect(side.example.steps.length).toBeGreaterThanOrEqual(3);
      expect(side.story.length).toBeGreaterThan(20);
    }
  });

  it('keeps Year R on Reception foundations, and Year 3 on Year 2 and 3 tables work', () => {
    for (const m of MACHINES) {
      for (const id of [...m.R.skills, ...m.R.extra]) expect(CURRICULUM[id].year, id).toBe('EYFS');
      for (const id of m['3'].skills) expect(['Y2', 'Y3'], id).toContain(CURRICULUM[id].year);
    }
  });

  it('draws every picture, including every worked example step and the robot', () => {
    const r = seeded(3);
    for (const s of [...WORKSHOP_R, ...WORKSHOP_3]) for (let i = 0; i < 40; i++) {
      const q = s.gen(r);
      if (q.visual) expect(visualSvg(q.visual), s.id).toMatch(/^<svg/);
    }
    for (const m of MACHINES) for (const t of ['R', '3'] as const) {
      expect(visualSvg(m[t].example.visual)).toMatch(/^<svg/);
      for (const st of m[t].example.steps) if (st.visual) expect(visualSvg(st.visual)).toMatch(/^<svg/);
    }
    expect(visualSvg({ kind: 'boxes', counts: [3, 6], item: 'cog', hide: 1 })).toContain('?');
    expect(robotSvg(new Set(['body', 'head']))).toContain('2 of 8 parts built');
    const all = robotSvg(new Set(MACHINES.map((m) => m.part.id)), 'heart');
    expect(all).toContain('8 of 8 parts built');
    expect(all).not.toContain('dasharray');
    expect(robotSvg(new Set()).match(/nr-ask/g)).toHaveLength(8);
    for (const m of MACHINES) expect(all, m.part.id).toContain(`data-part="${m.part.id}"`);
    for (const n of [1, 7, 10]) expect(visualSvg({ kind: 'socks', n }).match(/class="it"/g)).toHaveLength(n);
    expect(visualSvg({ kind: 'family', a: 3, b: 8, product: 24, hide: 'b' })).not.toContain('>8<');
  });

  it('gives clues that never give the answer away, and keeps Year R choices small', () => {
    const r = seeded(17);
    for (const s of [...WORKSHOP_R, ...WORKSHOP_3]) for (let i = 0; i < 300; i++) {
      const q = s.gen(r);
      expect(q.clue, s.id).toBeTruthy();
      const words = q.clue!.toLowerCase();
      expect(new RegExp(`(^|[^\\d/])${q.answer.toLowerCase().replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')}($|[^\\d/])`).test(words), `${s.id}: "${q.clue}" gives away ${q.answer}`).toBe(false);
      // Year R: picture answers to tap (no typing); counting-in-steps can go past 10, everything else stays within 10
      if (s.id.startsWith('twr-')) {
        expect(q.input, s.id).toBe('choice');
        if (s.id !== 'twr-count') for (const c of q.choices ?? []) if (/^\d+$/.test(c)) expect(+c, s.id).toBeLessThanOrEqual(10);
      }
    }
  });

  it('opens machines one after another, kept apart from Number Rocket', () => {
    const ebony = kid('ebony');
    expect(machineOpen(ebony, '3', 0)).toBe(true);
    expect(machineOpen(ebony, '3', 1)).toBe(false);
    machineRecord(ebony, '3', 'packer').part = '2026-12-10';
    expect(machineOpen(ebony, '3', 1)).toBe(true);
    expect(partsBuilt(ebony, '3')).toEqual(new Set(['body']));
    expect(partsMended(ebony, '3').size).toBe(0);
    recordFor(ebony, '3', 'number').part = '2026-12-10';
    expect(partsBuilt(ebony, '3').size).toBe(1);
    settingsFor('ebony').workshopOpen = true;
    expect(machineOpen(ebony, '3', 5)).toBe(true);
  });
});

describe('The two new machines', () => {
  it('keeps the six old parts and opens the seventh machine', () => {
    for (const [k, t] of [['ezra', 'R'], ['ebony', '3']] as const) {
      const c = kid(k);
      for (const id of ['packer', 'press', 'doubler', 'splitter', 'dial', 'orders']) machineRecord(c, t, id).part = '2026-12-10';
      expect(partsBuilt(c, t)).toEqual(new Set(['body', 'head', 'arms', 'legs', 'antenna', 'wheels']));
      expect([machineOpen(c, t, 6), machineOpen(c, t, 7)]).toEqual([true, false]);
    }
  });

  it('asks questions with exactly one right answer', () => {
    const r = seeded(29);
    const gen = (id: string) => Array.from({ length: 400 }, () => skillById(id)!.gen(r));
    for (const id of ['twr-oddeven', 'twr-family', 'tw3-multiples', 'tw3-family']) for (const q of gen(id)) {
      if (!q.choices) continue;
      expect(q.choices, q.say).toContain(q.answer);
      expect(new Set(q.choices).size, q.say).toBe(q.choices.length);
    }
    for (const q of gen('twr-oddeven')) {
      const n = (q.visual as { n: number }).n;
      expect(n).toBeGreaterThanOrEqual(2); expect(n).toBeLessThanOrEqual(10);
      expect(['Yes', 'Odd'].includes(q.answer), q.say).toBe(n % 2 === 1);
      expect(q.choiceVisuals).toHaveLength(2);
    }
    for (const q of gen('tw3-multiples')) {
      const of = q.ask!.match(/multiple of (\d+)/);
      if (of) expect(q.choices!.filter((n) => +n % +of[1] === 0)).toEqual([q.answer]);
      else if (q.ask!.includes('10 times table')) { expect(q.choices!.filter((n) => +n % 10 === 0)).toEqual([q.answer]); expect(q.choices!.filter((n) => +n % 5 === 0).length).toBeGreaterThanOrEqual(2); }
      else expect(q.answer).toBe(+q.text % 2 ? 'Odd' : 'Even');
    }
    const nums = (t: string) => t.match(/\d+/g)!.map(Number).sort((a, b) => a - b).join();
    for (const q of gen('tw3-family')) {
      if (q.choices) { expect(q.choices).toHaveLength(4); expect(q.choices.filter((x) => nums(x) === nums(q.text) && !x.includes('+'))).toEqual([q.answer]); }
      else { const [p, b] = q.text.match(/\d+/g)!.map(Number); expect(p / +q.answer).toBe(b); }
    }
  });
});

describe('The robot\'s name', () => {
  it('offers eight picture names, and lets through typed ones that are kind', () => {
    expect(new Set(ROBOT_NAMES).size).toBe(8);
    for (const n of [...ROBOT_NAMES, 'Peacock', 'Classic', 'Bo']) expect(nameAllowed(n), n).toBe(true);
    for (const n of ['', 'A', 'stupid', 'Ugly', 'shit', 'shhiitt', 'XFuckX']) expect(nameAllowed(n), n).toBe(false);
    expect(['z4p! py', 'ALPHABETSOUP', '<b>', ''].map(tidyName)).toEqual(['Zppy', 'Alphabetso', 'B', '']);
  });

  it('is asked for once, when the first part is on, and is used everywhere after', () => {
    const c = kid('ezra');
    let close = openTimesTables(document.body, { child: c, onClose: () => {} });
    expect(document.querySelector('.tw-name-card')).toBeNull();
    close();
    machineRecord(c, 'R', 'packer').part = '2026-12-10';
    close = openTimesTables(document.body, { child: c, onClose: () => {} });
    const cards = [...document.querySelectorAll<HTMLButtonElement>('.tw-name')];
    expect(cards).toHaveLength(8);
    expect(document.querySelector('.tw-name-field')).toBeNull();
    const yes = () => [...document.querySelectorAll<HTMLButtonElement>('.tw-name-card .btn')].pop()!;
    expect(yes().disabled).toBe(true);
    cards[3].click(); yes().click();
    expect(progressFor('ezra').robot).toEqual({ name: 'Pickle', colour: 'orange' });
    expect(document.querySelector('.tw-name-card')).toBeNull();
    expect(document.querySelector('.tw-myrobot')!.textContent).toContain('Pickle 1 / 8');
    close();
    close = openTimesTables(document.body, { child: c, onClose: () => {} });
    expect(document.querySelector('.tw-name-card')).toBeNull();
    close();
    expect(trophySays(c, 'workshop')).toBe('Pickle has 1 part. 7 more machines to finish Pickle!');
    expect(pagesFor(c).flatMap((p) => p.stickers).find((s) => s.id === 'workshop:doubler:mission')!.how).toContain("Pickle's arms");
  });

  it('can be typed by a reader, letters only, and not with an unkind word', () => {
    const c = kid('ebony');
    machineRecord(c, '3', 'packer').part = '2026-12-10';
    const close = openTimesTables(document.body, { child: c, onClose: () => {} });
    const field = document.querySelector<HTMLInputElement>('.tw-name-field')!, yes = [...document.querySelectorAll<HTMLButtonElement>('.tw-name-card .btn')].pop()!;
    const type = (v: string) => { field.value = v; field.dispatchEvent(new Event('input')); };
    type('stupid'); expect(yes.disabled).toBe(true);
    type('mr cogs 7'); expect(field.value).toBe('Mrcogs'); expect(yes.disabled).toBe(false);
    yes.click();
    expect(progressFor('ebony').robot!.name).toBe('Mrcogs');
    close();
  });

  it('is kept when two tablets are joined, whichever is newer', () => {
    const at = (updatedAt: string, robot?: { name: string; colour: string }) => ({ days: {}, updatedAt, ...(robot ? { robot } : {}) });
    const old = at('2026-12-01', { name: 'Rivet', colour: 'orange' }), late = at('2026-12-02');
    expect(mergeProgress(old, late)!.robot!.name).toBe('Rivet');
    expect(mergeProgress(late, old)!.robot!.name).toBe('Rivet');
    expect(mergeProgress(old, at('2026-12-03', { name: 'Clank', colour: 'orange' }))!.robot!.name).toBe('Clank');
    expect(mergeProgress(late, at('2026-12-03'))).not.toHaveProperty('robot');
  });
});

describe('Table stars', () => {
  const skill = (o: object) => ({ seen: 0, right: 0, recent: [], ...o }) as never;
  it('are nought to three, at the same marks as none, bronze, silver and gold', () => {
    const c = kid('ebony'), p = progressFor('ebony');
    p.skills['tt-3'] = skill({ seen: 6, recent: [true, true, true, false, false, true] });
    p.skills['tt-4'] = skill({ seen: 10, recent: Array.from({ length: 10 }, (_, i) => i > 1) });
    p.skills['tt-5'] = skill({ seen: 20, recent: [], mastered: true });
    expect([2, 3, 4, 5].map((t) => tableStars(c, t))).toEqual([0, 1, 2, 3]);
    expect([2, 3, 4, 5].map((t) => tableTier(c, t))).toEqual(['none', 'bronze', 'silver', 'gold']);
  });

  it('give a sticker once a table has all three', () => {
    const c = kid('ezra'), p = progressFor('ezra');
    p.skills['tt-2'] = skill({ seen: 20, mastered: true });
    p.skills['tt-5'] = skill({ seen: 10, recent: Array(10).fill(true) });
    expect(workshopEarned(p, 'R').map((x) => x.id)).toEqual(['workshop:table:2']);
    catchUp(c);
    expect(Object.keys(p.stickers!)).toEqual(['workshop:table:2']);
    const slots = pagesFor(c).flatMap((x) => x.stickers.map((s) => s.id));
    expect(slots.filter((x) => x === 'workshop:table:2')).toHaveLength(1);
  });
});

describe('What is known', () => {
  it('knows a fact after two right first time (either way round), and practises it after a miss', () => {
    const p = progressFor('ebony');
    expect(factState(p, 3, 4)).toBe('new');
    p.factLog = { '3x4': { r: 1, w: 0, ok: true, last: '2026-12-01' } };
    expect(factState(p, 3, 4)).toBe('practising');
    p.factLog['4x3'] = { r: 1, w: 0, ok: true, last: '2026-12-02' };
    expect(factState(p, 3, 4)).toBe('known');
    expect(factState(p, 4, 3)).toBe('known');
    p.factLog['4x3'] = { r: 1, w: 1, ok: false, last: '2026-12-03' };
    expect(factState(p, 3, 4)).toBe('practising');
  });

  it('shows the change from the ten answers before', () => {
    const p = progressFor('ebony');
    p.skills['tt-8'] = { seen: 20, right: 12, recent: [...Array(10).fill(false).map((_, i) => i < 4), ...Array(10).fill(true).map((_, i) => i < 8)] } as never;
    expect(tableTrend(p, 8)).toEqual({ acc: 80, change: 40 });
    expect(tableTrend(p, 3)).toEqual({ acc: null, change: null });
  });

  it('says how a table is going in a kind word, even when it dropped', () => {
    const p = progressFor('ebony');
    const last = (before: number, now: number) => { p.skills['tt-8'] = { seen: 20, right: 12, recent: [before, now].flatMap((n) => Array.from({ length: 10 }, (_, i) => i < n)) } as never; return tableMood(p, 8); };
    expect(tableMood(p, 3)).toBeNull();
    expect([last(4, 6), last(10, 8), last(6, 6), last(7, 6), last(9, 4)]).toEqual(['growing', 'growing', 'steady', 'steady', 'practise']);
  });

  it('suggests the focus table with the most still to learn', () => {
    const ebony = kid('ebony');
    const p = progressFor('ebony');
    p.factLog = {};
    // Every fact known except the 8s
    for (const t of [2, 3, 4, 5, 10]) for (let b = 1; b <= 12; b++) p.factLog[`${t}x${b}`] = { r: 3, w: 0, ok: true, last: '2026-12-01' };
    expect(suggestTable(ebony)).toBe(8);
  });
});

describe('Playing with the sound off', () => {
  it('writes every Number Rocket and workshop question on screen, for both children', async () => {
    const { writtenFor } = await import('../src/homework/round');
    const { ROCKET, TABLE_SKILLS } = await import('../src/homework/questions');
    const { NOVA_R, NOVA_3 } = await import('../src/homework/rocket/skills');
    const r = seeded(9);
    for (const s of [...ROCKET, ...TABLE_SKILLS, ...NOVA_R, ...NOVA_3, ...WORKSHOP_R, ...WORKSHOP_3]) for (let i = 0; i < 60; i++) {
      const q = s.gen(r);
      for (const young of [true, false]) {
        const w = writtenFor(q, true, young);
        // Either the question is written out, or the sum on screen is the whole question
        expect(w || /^What is /.test(q.say) && q.text, `${s.id}: ${q.say}`).toBeTruthy();
      }
    }
  });
});

describe('Fact practice', () => {
  it('has a picture for every fact up to 12 × 12, with the right number of things in it', () => {
    for (let t = 1; t <= 12; t++) for (let k = 1; k <= 12; k++) {
      const v = factPicture(k, t);
      expect(visualSvg(v), `${k} × ${t}`).toMatch(/^<svg/);
      expect(v.kind === 'array' ? v.rows * v.cols : v.kind === 'boxes' ? v.counts.reduce((a, b) => a + b, 0) : 0).toBe(k * t);
    }
  });
});

describe('The Light-up Wall', () => {
  const know = (key: string, t: number, bs: number[], over = {}) => { const log = (progressFor(key).factLog ??= {}); for (const b of bs) log[`${t}x${b}`] = { r: 2, w: 0, ok: true, last: '2026-12-01', ...over }; };
  const upTo = (n: number) => Array.from({ length: n }, (_, i) => i + 1);
  const rows = () => [...document.querySelectorAll<HTMLElement>('.tw-lights')];
  const open = (key: string) => openFactPractice(document.body, { child: kid(key), onClose: () => {} });

  it('has a bulb for every fact, lit as well as it is known', () => {
    know('ebony', 3, [1, 2, 5]); know('ebony', 3, [4], { r: 1 });
    const close = open('ebony'), row = rows()[2];
    expect([...row.querySelectorAll('.bulb')].map((b) => b.getAttribute('class')!.slice(5))).toEqual(['known', 'known', 'new', 'practising', 'known', ...Array(7).fill('new')]);
    expect(row.getAttribute('aria-label')).toBe('The 3 times table, doing this at school. 3 of 12 lights on, no stars yet');
    // The same fact the other way round
    expect(rows()[4].querySelectorAll('.bulb.known')).toHaveLength(1);
    close();
  });

  it('gives Ezra ten rows with 2, 5 and 10 first, and Ebony-Rose twelve', () => {
    expect(shownTables(kid('ezra'))).toEqual([2, 5, 10, 1, 3, 4, 6, 7, 8, 9]);
    expect(shownTables(kid('ebony'))).toEqual(upTo(12));
    settingsFor('ebony').upTo12 = false;
    expect(shownTables(kid('ebony'))).toEqual(upTo(10));
    settingsFor('ebony').upTo12 = true; settingsFor('ebony').showTables = [2, 3];
    expect(shownTables(kid('ebony'))).toEqual([2, 3, 11, 12]);
    let close = open('ezra');
    expect(rows().map((r) => r.dataset.t)).toEqual(['2', '5', '10', '1', '3', '4', '6', '7', '8', '9']);
    expect(rows()[0].querySelector('.tw-arrow')).toBeTruthy();
    close();
    know('ezra', 2, upTo(10));
    close = open('ezra');
    expect(rows()[1].querySelector('.tw-arrow')).toBeTruthy();
    // One row at a time for him
    rows()[0].click(); rows()[1].click();
    expect(rows().filter((r) => r.classList.contains('on'))).toHaveLength(1);
    close();
  });

  it('turns 11 and 12 on once for a family saved before, and leaves a grown-up\'s choice alone after that', () => {
    const saved = (set: object) => { const f = fam(); const doc = JSON.parse(JSON.stringify(f)); for (const k of ['ezra', 'ebony']) { doc.family.settings[k].upTo12 = false; delete doc.family.settings[k].to12Known; Object.assign(doc.family.settings[k], set); } const text = JSON.stringify(doc); useFamilyStorage({ getItem: () => text, setItem: () => {} }); };
    saved({});
    expect([settingsFor('ezra').upTo12, settingsFor('ebony').upTo12]).toEqual([false, true]);
    expect(settingsFor('ebony').schoolTables).toEqual([3, 4, 8]);
    saved({ to12Known: true });
    expect(settingsFor('ebony').upTo12).toBe(false);
  });

  it('celebrates a full row once, with its sticker, even if a bulb goes dim and comes back', () => {
    know('ezra', 2, upTo(10));
    let close = open('ezra');
    expect(document.querySelectorAll('.tw-lights.wave')).toHaveLength(1);
    expect(progressFor('ezra').stickers).toHaveProperty(['workshop:table:2']);
    close();
    progressFor('ezra').factLog!['2x3'].ok = false; close = open('ezra'); close();
    know('ezra', 2, [3]); close = open('ezra');
    expect(document.querySelectorAll('.tw-lights.wave')).toHaveLength(0);
    close();
    expect(workshopEarned(progressFor('ezra'), 'R').map((x) => x.id)).toEqual(['workshop:table:2']);
  });

  it('has a light show for the whole wall, once', () => {
    for (const t of upTo(12)) know('ebony', t, upTo(12));
    let close = open('ebony');
    expect(document.querySelectorAll('.tw-dancer')).toHaveLength(1);
    expect(document.querySelector('.tw-arrow')).toBeNull();
    expect(progressFor('ebony').stickers).toHaveProperty(['workshop:wall']);
    close(); close = open('ebony');
    expect(document.querySelectorAll('.tw-dancer')).toHaveLength(0);
    close();
  });

  it('lets Ezra practise by counting groups, the first dark bulbs and missed ones first', () => {
    const r = seeded(4), c = kid('ezra');
    for (let t = 1; t <= 10; t++) for (let k = 1; k <= 10; k++) {
      const q = groupsQ(r, k, t);
      expect([q.answer, q.input, q.choices!.length, new Set(q.choices).size]).toEqual([String(k * t), 'choice', 3, 3]);
      expect(q.choices).toContain(q.answer); expect(visualSvg(q.visual!)).toMatch(/^<svg/); expect(q.hint!.split(', ').pop()).toBe(q.answer);
    }
    know('ezra', 5, [1, 2]);
    const got = new Set(Array.from({ length: 200 }, () => nextGroup(r, c, 5)));
    expect([...got].sort()).toEqual([1, 2, 3, 4, 5]);
    progressFor('ezra').facts = { '5x9': { miss: 1, due: '2026-01-01' } };
    const often = Array.from({ length: 200 }, () => nextGroup(r, c, 5)).filter((k) => k === 9).length;
    expect(often).toBeGreaterThan(70);
  });
});

describe('Workshop stickers', () => {
  it('come from naming and finishing the robot, and have a place for the rows on show', () => {
    const p = progressFor('ezra'), ids = () => workshopEarned(p, 'R').map((x) => x.id);
    expect(ids()).toEqual([]);
    p.robot = { name: 'Rivet', colour: 'orange' };
    ALL_MACHINES.slice(1).forEach((m) => { machineRecord(kid('ezra'), 'R', m.id).part = '2026-12-10'; });
    expect(ids()).toEqual(['workshop:robot:named']);
    machineRecord(kid('ezra'), 'R', ALL_MACHINES[0].id).part = '2026-12-10';
    expect(ids()).toEqual(['workshop:robot:named', 'workshop:robot:done']);
    settingsFor('ezra').showTables = [2, 5];
    const tables = (have = {}) => workshopSpecials('R', kid('ezra'), have).filter((x) => x.id.includes('table')).map((x) => x.id.split(':')[2]);
    expect(tables()).toEqual(['2', '5']);
    expect(tables({ 'workshop:table:9': '2026-12-01' })).toEqual(['2', '5', '9']);
  });
});
