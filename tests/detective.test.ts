import { beforeEach, describe, expect, it } from 'vitest';
import { defaultFamily, fam, progressFor, useFamilyStorage } from '../src/family/family';
import { activeLists, addSchoolLists, activeWords, updateList } from '../src/family/wordLists';
import { HOMOPHONES, YEAR_3, YEAR_R, YEAR_R_WORDS, sentenceFor } from '../src/homework/detective/bank';
import { SCHOOL, STORIES, gapOf, lookalikes, openAgency } from '../src/homework/detective/agency';
import { tablesFor } from '../src/homework/activities';

const mem = () => { const d: Record<string, string> = {}; return { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => { d[k] = v; } }; };
beforeEach(() => useFamilyStorage(mem()));
const hasWord = (s: string, w: string) => new RegExp(`\\b${w}\\b`, 'i').test(s);
const BANNED = /christmas|easter|halloween|santa|witch/i;

describe('Word Detective word bank', () => {
  it("Ezra's booklet: 49 words in the booklet's order, each in its own sentence", () => {
    expect(YEAR_R_WORDS.length).toBe(49);
    expect(YEAR_R_WORDS.slice(0, 5)).toEqual(['is', 'I', 'the', 'put', 'pull']);
    expect(YEAR_R_WORDS[48]).toBe('today');
    for (const [w, s] of Object.entries(YEAR_R)) {
      expect(hasWord(s, w), `${w}: ${s}`).toBe(true);
      expect(s.split(' ').length, s).toBeLessThanOrEqual(7);
    }
  });
  it('Year 3 and 4 words: a meaning, one gap each, and syllables that spell the word', () => {
    expect(YEAR_3.length).toBeGreaterThanOrEqual(100);
    for (const w of YEAR_3) {
      expect(w.meaning.length, w.word).toBeGreaterThan(3);
      expect(w.gap.split('___').length - 1, w.word).toBe(1);
      expect(hasWord(w.meaning, w.word), `${w.word} meaning gives it away`).toBe(false);
      if (w.syl) expect(w.syl.join(''), w.word).toBe(w.word);
      if (w.parts) expect(w.parts.every((p) => p.length > 0)).toBe(true);
    }
    expect(new Set(YEAR_3.map((w) => w.word)).size).toBe(YEAR_3.length);
  });
  it('homophone sets: every sentence has one gap, and sets have 2 or 3 words', () => {
    for (const set of HOMOPHONES) {
      expect(set.length).toBeGreaterThanOrEqual(2);
      expect(set.length).toBeLessThanOrEqual(3);
      for (const [, s] of set) expect(s.split('___').length - 1).toBe(1);
    }
  });
  it('no holiday themes anywhere', () => {
    const all = JSON.stringify([YEAR_R, YEAR_3, HOMOPHONES, STORIES]);
    expect(all).not.toMatch(BANNED);
  });
  it('sentenceFor fills a Year 3 gap, with a capital at the start', () => {
    expect(sentenceFor('perhaps')).toBe('Perhaps it will rain later.');
    expect(sentenceFor('library')).toBe('I got three books from the library.');
    expect(sentenceFor('said')).toBe('Mum said yes.');
    expect(sentenceFor('zebra')).toBeNull();
  });
  it('gapOf only takes out a whole word', () => {
    expect(gapOf('The cat sat on the mat.', 'at')).toBeNull();
    expect(gapOf('The cat sat on the mat.', 'cat')).toBe('The ___ sat on the mat.');
  });
  it('lookalikes are real words from the pool, never the answer, never twice', () => {
    for (let k = 0; k < 20; k++) {
      const out = lookalikes('library', YEAR_3.map((w) => w.word), 3, Math.random);
      expect(out.length).toBe(3);
      expect(out).not.toContain('library');
      expect(new Set(out).size).toBe(3);
    }
  });
});

describe('School lists', () => {
  it('each child gets their school list once, even if added again', () => {
    defaultFamily();
    addSchoolLists(SCHOOL); addSchoolLists(SCHOOL);
    expect(fam().lists.filter((l) => l.id === 'school-ezra-tricky').length).toBe(1);
    expect(activeWords('ezra', 'tricky').length).toBe(49);
    expect(activeWords('ebony', 'tricky').length).toBe(YEAR_3.length);
  });
  it('a deleted school list stays deleted', () => {
    addSchoolLists(SCHOOL);
    const l = fam().lists.find((x) => x.id === 'school-ezra-tricky')!;
    updateList(l, { deleted: true, active: false });
    addSchoolLists(SCHOOL);
    expect(fam().lists.filter((x) => x.id === 'school-ezra-tricky').length).toBe(1);
    expect(activeLists('ezra', 'tricky').length).toBe(0);
  });
  it('both children have the Word Detectives table', () => {
    const [ezra, ebony] = fam().family.children;
    expect(tablesFor(ezra)).toContain('tricky');
    expect(tablesFor(ebony)).toContain('tricky');
  });
});

describe('The agency', () => {
  for (const kid of [0, 1]) {
    it(`opens for ${kid ? 'Ebony-Rose' : 'Ezra'}: front page, a case and the casebook`, () => {
      addSchoolLists(SCHOOL);
      const c = fam().family.children[kid];
      const root = document.createElement('div');
      document.body.append(root);
      let closed = false;
      const close = openAgency(root, { child: c, rng: () => 0.4, onClose: () => { closed = true; } });
      expect(root.querySelector('[data-act="case"]')).toBeTruthy();
      (root.querySelector('[data-act="case"]') as HTMLElement).click();
      expect(root.querySelector('.dt-case.intro')).toBeTruthy();
      (root.querySelector('.dt-case.intro .btn') as HTMLElement).click();
      const opts = root.querySelectorAll('.dt-opts [data-right]');
      expect(opts.length).toBeGreaterThanOrEqual(2);
      expect(root.querySelectorAll('.dt-opts [data-right="true"]').length).toBe(1);
      // Opening a case must not start a record for every word (only words actually tried)
      expect(Object.keys(progressFor(c.key).words).length).toBe(0);
      close();
      expect(closed).toBe(true);
      expect(progressFor(c.key).detective).toBeTruthy();
      root.remove();
    });
  }
});
