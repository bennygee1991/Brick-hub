import { beforeEach, describe, expect, it } from 'vitest';
import { defaultFamily, fam, progressFor, settingsFor, useFamilyStorage } from '../src/family/family';
import { mergeById } from '../src/family/merge';
import { activeWords, addList, cleanWordList, moveOldSpellings, practiseOrder, recordWord, testSoon, updateList } from '../src/family/wordLists';
import { PICKER_TABLES, TABLE_SKILLS, seeded, tablesQ, type Question } from '../src/homework/questions';
import { COMMON_WORDS, distractors } from '../src/homework/trickyWords';
import { hideLetters, jumble } from '../src/homework/spellingLists';
import { FRENCH_TOPICS } from '../src/homework/french';
import { tablesFor } from '../src/homework/activities';

const mem = () => { const d: Record<string, string> = {}; return { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => { d[k] = v; } }; };
beforeEach(() => useFamilyStorage(mem()));

const DIVISION = /÷|divid|share|\bhalf\b|\bquarter\b/i;
const solveMult = (q: Question) => {
  let m = q.text.match(/^(\d+) × (\d+)$/); if (m) return +m[1] * +m[2];
  m = q.text.match(/^(\d+) × \? = (\d+)$/); if (m) return +m[2] / +m[1];
  m = q.text.match(/^\? × (\d+) = (\d+)$/); if (m) return +m[2] / +m[1];
  return NaN;
};

describe('Times Tables area: multiplication only', () => {
  it('never asks a division question, over 10,000 generated questions', () => {
    const r = seeded(2026);
    let n = 0;
    const opts = [{}, { missing: true }, { pictures: true }, { upTo: 12, missing: true }, { missing: true, focus: ['7x4', '3x9', '12x12', 'bad'] }];
    while (n < 10000) {
      const tables = PICKER_TABLES.filter(() => r() < 0.4);
      const q = tablesQ(r, tables.length ? tables : [r() < 0.5 ? 1 : 10], opts[n % opts.length]);
      expect(`${q.text} ${q.say} ${q.hint ?? ''}`, q.text).not.toMatch(DIVISION);
      expect(q.text).toMatch(/×/);
      expect(Number(q.answer)).toBe(solveMult(q));
      n++;
    }
    // The table skills (used for the report and reviews) too
    for (const sk of TABLE_SKILLS) for (let i = 0; i < 200; i++) expect(sk.gen(r).text).not.toMatch(DIVISION);
  });

  it('keeps to the picked tables and goes up to × 10, or × 12 when switched on', () => {
    const r = seeded(5);
    for (let i = 0; i < 2000; i++) {
      const q = tablesQ(r, [3, 7], { upTo: 10 });
      const [a, b] = q.text.split(' × ').map(Number);
      expect([3, 7].includes(a) || [3, 7].includes(b)).toBe(true);
      expect(Math.max(a, b) <= 10 || [a, b].every((x) => x <= 10)).toBe(true);
      expect(['tt-3', 'tt-7']).toContain(q.skill);
    }
    const big = Array.from({ length: 2000 }, () => tablesQ(r, [6], { upTo: 12 })).map((q) => q.text.split(' × ').map(Number)).flat();
    expect(Math.max(...big)).toBe(12);
  });

  it('brings missed facts back more often', () => {
    const r = seeded(9);
    const hits = Array.from({ length: 1000 }, () => tablesQ(r, [7], { focus: ['7x8'] }).factKey).filter((k) => k === '7x8').length;
    expect(hits).toBeGreaterThan(250);
  });

  it('settings: all ten shown by default; Phase 1 tables become the "at school" glow', () => {
    expect(settingsFor('ezra').showTables).toBeNull();
    expect(settingsFor('ebony').schoolTables).toEqual([3, 4, 8]);
  });
});

describe('Word lists', () => {
  it('cleans pasted words: lines, commas, repeats, links, numbers and long text', () => {
    const c = cleanWordList('the, was\nsaid;  THE \nhttp://x.com\nwww.bad.co.uk\n1234\nbecause: I wore a coat because it was cold.\nthis is far too long to be one word\nfavourite\ncolour\n\tmum\n"they"');
    expect(c.words).toEqual(['the', 'was', 'said', 'because', 'favourite', 'colour', 'mum', 'they']);
    expect(c.sentences.because).toBe('I wore a coat because it was cold.');
    expect(c.rejected.map((x) => x.why)).toEqual(['looks like a link', 'looks like a link', 'has numbers in it', 'too long for one word']);
  });

  it('reads a CSV file the same way', () => {
    expect(cleanWordList('word,word2\r\nhappy,sad\r\n').words).toEqual(['word', 'happy', 'sad']);
  });

  it('a pasted list of 10 tricky words is ready to play straight away', () => {
    const c = cleanWordList('the\nto\nI\nno\ngo\ninto\nhe\nshe\nwe\nme');
    addList({ child: 'ezra', kind: 'tricky', name: 'Phase 2', words: c.words });
    expect(activeWords('ezra', 'tricky')).toHaveLength(10);
    expect(tablesFor(fam().family.children[0])).toContain('tricky');
  });

  it('only active lists count, and deleted lists stay deleted when tablets are joined', () => {
    const a = addList({ child: 'ebony', kind: 'spelling', name: 'Week 1', words: ['because', 'believe'] });
    const b = addList({ child: 'ebony', kind: 'spelling', name: 'Week 2', words: ['February'] });
    updateList(a, { active: false });
    expect(activeWords('ebony', 'spelling')).toEqual(['February']);
    const old = { ...b, updatedAt: '2000-01-01T00:00:00.000Z', deleted: false };
    updateList(b, { deleted: true });
    expect(mergeById([old], [b])[0].deleted).toBe(true);
  });

  it('moves the Phase 1 weekly spellings into a list once', () => {
    settingsFor('ebony').spellings = ['because', 'believe'];
    moveOldSpellings();
    moveOldSpellings();
    expect(fam().lists.filter((l) => l.child === 'ebony')).toHaveLength(1);
    expect(settingsFor('ebony').spellings).toEqual([]);
  });

  it('tricky words: five right in a row is known; a miss comes back tomorrow, first', () => {
    const now = new Date('2026-12-09T10:00:00');
    for (let i = 0; i < 5; i++) recordWord('ezra', 'said', true, now);
    expect(progressFor('ezra').words.said.known).toBe(true);
    recordWord('ezra', 'was', false, now);
    expect(progressFor('ezra').words.was.due).toBe('2026-12-10');
    const order = practiseOrder('ezra', ['said', 'new', 'was'], new Date('2026-12-10T10:00:00'));
    expect(order[0]).toBe('was');
    expect(order[order.length - 1]).toBe('said');
  });

  it('spellings: a miss goes on the "tricky for me" pile until spelt right twice', () => {
    recordWord('ebony', 'because', false);
    expect(progressFor('ebony').words.because.pile).toBe(true);
    recordWord('ebony', 'because', true);
    expect(progressFor('ebony').words.because.pile).toBe(true);
    recordWord('ebony', 'because', true);
    expect(progressFor('ebony').words.because.pile).toBe(false);
  });

  it('a list with a test in the next few days gets the quest slot', () => {
    const now = new Date('2026-12-09T10:00:00');
    addList({ child: 'ebony', kind: 'spelling', name: 'Friday', words: ['said'], testDate: '2026-12-11' });
    addList({ child: 'ebony', kind: 'spelling', name: 'Next month', words: ['said'], testDate: '2027-01-15' });
    expect(testSoon('ebony', now)?.name).toBe('Friday');
  });
});

describe('Tricky Words game', () => {
  it('wrong choices are his own words first, then real similar words, never made-up', () => {
    const r = seeded(3);
    const own = ['said', 'have', 'like', 'some'];
    for (let i = 0; i < 300; i++) {
      const d = distractors('said', own, r);
      expect(d).toHaveLength(3);
      expect(d.map((x) => x.toLowerCase())).not.toContain('said');
      expect(new Set(d).size).toBe(3);
      for (const w of d) expect(own.includes(w) || COMMON_WORDS.includes(w)).toBe(true);
      expect(d.every((w) => own.includes(w))).toBe(true);
    }
    const lone = distractors('because', [], r);
    for (const w of lone) expect(COMMON_WORDS).toContain(w);
    expect(lone.filter((w) => w[0] === 'b' || w.length === 7).length).toBeGreaterThan(0);
  });
});

describe('Spelling games', () => {
  it('missing letters hides one to three letters, never the whole word', () => {
    const r = seeded(1);
    for (const w of ['at', 'said', 'because', 'February', "don't"]) for (let i = 0; i < 50; i++) {
      const hid = hideLetters(w, r);
      expect(hid.length).toBeGreaterThanOrEqual(1);
      expect(hid.length).toBeLessThanOrEqual(Math.max(1, Math.min(3, w.length - 1)));
      for (const k of hid) expect(w[k]).toMatch(/\p{L}/u);
    }
  });
  it('unjumble never gives the word already in order', () => {
    const r = seeded(2);
    for (const w of ['was', 'because', 'February']) for (let i = 0; i < 50; i++) {
      const j = jumble(w, r);
      expect(j.join('')).not.toBe(w);
      expect([...j].sort().join('')).toBe([...w].sort().join(''));
    }
  });
});

describe('French', () => {
  it('has the five topics, each with unique words and English, ready for a quiz', () => {
    expect(FRENCH_TOPICS.map((t) => t.id)).toEqual(['numbers', 'greetings', 'colours', 'howareyou', 'names']);
    for (const t of FRENCH_TOPICS) {
      const items = t.items('Ebony-Rose');
      expect(items.length).toBeGreaterThanOrEqual(3);
      expect(new Set(items.map((x) => x.fr)).size).toBe(items.length);
      expect(new Set(items.map((x) => x.en)).size).toBe(items.length);
      for (const it of items) { expect(it.pic).toMatch(/^<svg/); expect(it.sound.length).toBeGreaterThan(1); }
    }
    expect(FRENCH_TOPICS[0].items('x').map((x) => x.fr)).toEqual(['un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf', 'dix']);
    expect(FRENCH_TOPICS[4].items('Ebony-Rose').map((x) => x.fr)).toContain("Je m'appelle Ebony-Rose");
  });
  it('Ebony-Rose has a French table; Ezra does not', () => {
    const [ezra, ebony] = defaultFamily().children;
    expect(tablesFor(ebony)).toContain('french');
    expect(tablesFor(ezra)).not.toContain('french');
    expect(tablesFor(ezra)).not.toContain('speed');
  });
});
