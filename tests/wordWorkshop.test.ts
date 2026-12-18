import { beforeEach, describe, expect, it } from 'vitest';
import { fam, progressFor, settingsFor, useFamilyStorage } from '../src/family/family';
import { activeLists, addSchoolLists } from '../src/family/wordLists';
import { tablesFor } from '../src/homework/activities';
import { word3, YEAR_3_WORDS } from '../src/homework/detective/bank';
import { ALL_SOUNDS, CAPTIONS, CAPTION_TRICKY, captionSet, KEY_ONLY, PWORDS, pword, rime, SETS, setByDate, soundsUpTo, split, wordsUpTo } from '../src/homework/spell/phonics';
import { PICS } from '../src/homework/spell/pics';
import { openWordWorkshop, SCHOOL_SPELL, STATIONS, starsFor } from '../src/homework/spell/workshop';
import { APOSTROPHES, MISTAKES, MORPH, SOUND_ITEMS } from '../src/homework/spell/year3';

const mem = () => { const d: Record<string, string> = {}; return { getItem: (k: string) => d[k] ?? null, setItem: (k: string, v: string) => { d[k] = v; } }; };
beforeEach(() => useFamilyStorage(mem()));
const BANNED = /\b(christmas|easter|halloween|santa|witch)\b/i;

describe('Phonics (Ezra)', () => {
  it('sounds follow the Little Wandle order, starting s a t p', () => {
    expect(SETS[0].sounds.map((s) => s.g)).toEqual(['s', 'a', 't', 'p']);
    expect(SETS[8].sounds.map((s) => s.g)).toEqual(['sh', 'th', 'ng', 'nk']);
    expect(new Set(ALL_SOUNDS.map((s) => s.id)).size).toBe(ALL_SOUNDS.length);
  });
  it('every word splits back into itself and has a picture; every sound has a key picture', () => {
    for (const p of PWORDS) {
      expect(p.parts.join(''), p.w).toBe(p.w);
      expect(PICS[p.w], p.w).toBeTruthy();
      expect(split(p.w)).toEqual(p.parts);
    }
    for (const s of ALL_SOUNDS) {
      expect(PICS[s.key], s.key).toBeTruthy();
      expect(s.key.includes(s.g), `${s.g} in ${s.key}`).toBe(true);
    }
    for (const k of KEY_ONLY) expect(PICS[k], k).toBeTruthy();
  });
  it('a word only uses sounds taught by its set', () => {
    for (const p of PWORDS) {
      const taught = new Set(soundsUpTo(p.set).map((s) => s.g));
      for (const g of p.parts) expect(taught.has(g), `${p.w}: ${g}`).toBe(true);
    }
    expect(pword('frog')!.set).toBe(13); // two consonants together: Phase 4
    expect(pword('ship')!.set).toBe(8);
  });
  it('there are always enough words, and rhymes to find from the third set on', () => {
    for (let i = 0; i < SETS.length; i++) {
      const pool = wordsUpTo(i);
      expect(pool.length, `set ${i}`).toBeGreaterThanOrEqual(6);
      if (i >= 2) expect(pool.some((p) => pool.some((q) => q !== p && rime(q) === rime(p))), `set ${i}`).toBe(true);
    }
  });
  it('sentences use taught words and booklet tricky words, with pictures', () => {
    for (const cap of CAPTIONS) {
      for (const w of cap.text.split(' ')) if (!CAPTION_TRICKY.has(w)) expect(() => split(w), w).not.toThrow();
      for (const p of cap.pics) expect(PICS[p], p).toBeTruthy();
      expect(BANNED.test(cap.text)).toBe(false);
    }
    expect(CAPTIONS.filter((c) => captionSet(c.text) <= 2).length).toBeGreaterThan(0);
  });
  it('goes by the date until a grown-up says: never backwards through the year', () => {
    let last = 0;
    for (let d = new Date('2026-09-01'); d < new Date('2027-07-20'); d = new Date(d.getTime() + 7 * 864e5)) {
      const s = setByDate(d);
      expect(s).toBeGreaterThanOrEqual(last);
      expect(s).toBeLessThan(SETS.length);
      last = s;
    }
    expect(setByDate(new Date('2026-12-10'))).toBe(8);
  });
});

describe('Year 3 (Ebony-Rose)', () => {
  it('spelling choices: one right, wrong ones differ and are not real list words', () => {
    for (const it of SOUND_ITEMS) {
      expect(it.wrong).not.toContain(it.right);
      expect(new Set(it.wrong).size).toBe(it.wrong.length);
      expect(it.tip.length).toBeGreaterThan(10);
    }
    expect(SOUND_ITEMS.length).toBeGreaterThanOrEqual(30);
  });
  it('prefixes and suffixes: each has a reason, and the answer is not a wrong option', () => {
    for (const m of MORPH) {
      expect(m.wrong).not.toContain(m.right);
      expect(m.why.length).toBeGreaterThan(10);
    }
    expect(MORPH.filter((m) => m.kind === 'join').length).toBeGreaterThanOrEqual(30);
    expect(MORPH.filter((m) => m.kind === 'family').length).toBeGreaterThanOrEqual(8);
  });
  it('apostrophes: one gap each', () => {
    for (const a of APOSTROPHES) { expect(a.gap.split('___').length - 1).toBe(1); expect(a.wrong).not.toContain(a.right); }
  });
  it('proofreading mistakes are not the word itself, nor another Year 3 and 4 word', () => {
    const list = new Set(YEAR_3_WORDS.map((w) => w.toLowerCase()));
    for (const [w, bad] of Object.entries(MISTAKES)) {
      expect(word3(w), w).toBeTruthy();
      for (const b of bad) { expect(b.toLowerCase()).not.toBe(w.toLowerCase()); expect(list.has(b.toLowerCase()), b).toBe(false); }
    }
    expect(Object.keys(MISTAKES).length).toBeGreaterThanOrEqual(60);
  });
  it('no holiday themes anywhere', () => {
    expect(BANNED.test(JSON.stringify([SOUND_ITEMS, MORPH, APOSTROPHES, MISTAKES]))).toBe(false);
  });
});

describe('The Word Workshop', () => {
  it('both children have the table; star rules', () => {
    const [ezra, ebony] = fam().family.children;
    expect(tablesFor(ezra)).toContain('spell');
    expect(tablesFor(ebony)).toContain('spell');
    expect(starsFor(6, 6)).toBe(3);
    expect(starsFor(4, 6)).toBe(2);
    expect(starsFor(1, 6)).toBe(1);
  });
  it("Ebony-Rose gets the Year 3 and 4 words as a spelling list, once", () => {
    addSchoolLists(SCHOOL_SPELL);
    addSchoolLists(SCHOOL_SPELL);
    const ebony = fam().family.children[1];
    const lists = activeLists(ebony.key, 'spelling').filter((l) => l.name.includes('Year 3 and 4'));
    expect(lists.length).toBe(1);
    expect(lists[0].words.length).toBeGreaterThanOrEqual(100);
  });
  it('Ebony-Rose gets her focus words (the red ones), once, each with a sentence', () => {
    addSchoolLists(SCHOOL_SPELL);
    addSchoolLists(SCHOOL_SPELL);
    const ebony = fam().family.children[1];
    const focus = activeLists(ebony.key, 'spelling').filter((l) => l.id === 'school-ebony-focus-spell');
    expect(focus.length).toBe(1);
    expect(focus[0].words).toEqual(expect.arrayContaining(['because', 'two', 'their', 'whose', 'often']));
    expect(focus[0].words.length).toBe(27);
    for (const w of focus[0].words) expect(focus[0].sentences?.[w]?.toLowerCase()).toContain(w);
    expect(activeLists(fam().family.children[0].key, 'spelling').some((l) => l.id === 'school-ebony-focus-spell')).toBe(false);
  });
  for (const kid of [0, 1]) {
    it(`opens for ${kid ? 'Ebony-Rose' : 'Ezra'}: five stations, and each one starts with something to choose`, () => {
      const c = fam().family.children[kid];
      const young = kid === 0;
      if (young) settingsFor(c.key).phonicsUpTo = 8;
      const root = document.createElement('div');
      document.body.append(root);
      let closed = false;
      const close = openWordWorkshop(root, { child: c, rng: () => 0.3, onClose: () => { closed = true; } });
      expect(root.querySelectorAll('.ww-station').length).toBe(5);
      if (young) expect(root.querySelectorAll('.ww-sound').length).toBe(soundsUpTo(8).length);
      else expect(root.querySelector('.ww-shelf')).toBeNull();
      for (const st of STATIONS) {
        if (!young && st.id === 'builder') continue; // her spelling lists
        (root.querySelector(`.ww-home [data-station="${st.id}"]`) as HTMLElement).click();
        const step = root.querySelector('.ww-step');
        expect(step, st.id).toBeTruthy();
        const choices = step!.querySelectorAll('[data-right], .ww-tile, .ww-card, .hw-letter');
        expect(choices.length, st.id).toBeGreaterThanOrEqual(2);
        if (step!.querySelector('[data-right]')) expect(step!.querySelectorAll('[data-right="true"]').length, st.id).toBe(1);
        (root.querySelector('.hw-head .btn') as HTMLElement).click(); // back to the workshop
        expect(root.querySelector('.ww-home'), st.id).toBeTruthy();
      }
      // Looking around stores nothing in the word records
      expect(Object.keys(progressFor(c.key).words).length).toBe(0);
      close();
      expect(closed).toBe(true);
    });
  }
});
