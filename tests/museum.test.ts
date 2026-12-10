import { describe, expect, it } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { DESIGNS } from '../src/discovery/designs';
import { checkExhibit, EXHIBITS, exhibitFor, orderSteps, sortItems, STAGES } from '../src/discovery/exhibits';
import { DISCOVERY_PACKS } from '../src/discovery/packs';
import { PHOTO_LIST, photosFor } from '../src/discovery/photos';
import { LAB_NEED, LABS } from '../src/homework/museum/labs';

const words = (t: string) => t.trim().split(/\s+/).length;

describe('Discovery Museum exhibits', () => {
  it('every pack has an exhibit, and each exhibit has a pack', () => {
    expect(DISCOVERY_PACKS.every((p) => exhibitFor(p.id))).toBe(true);
    expect(EXHIBITS.every((e) => DISCOVERY_PACKS.some((p) => p.id === e.pack))).toBe(true);
  });
  for (const e of EXHIBITS) {
    it(`${e.pack}: passes the exhibit checker (parts on the picture, evidence on the cards, short sentences for Ezra)`, () => {
      expect(checkExhibit(e, DISCOVERY_PACKS)).toEqual([]);
    });
  }
  it('has six stages in the right order', () => {
    expect(STAGES).toEqual(['meet', 'explore', 'investigate', 'experiment', 'create', 'discover']);
  });
  it('order tasks give every step a picture and a label for both children', () => {
    for (const e of EXHIBITS) if (e.create.kind === 'order') for (const y of [true, false]) {
      const st = orderSteps(e.create, y);
      expect(st.length).toBeGreaterThanOrEqual(3);
      expect(st.every((s) => s.label && s.pic.startsWith('<svg'))).toBe(true);
    }
  });
  it('sort tasks put things in both bins', () => {
    for (const e of EXHIBITS) if (e.create.kind === 'sort') {
      for (const y of [true, false]) { const items = sortItems(e.create, y);
      expect(new Set(items.map((i) => i.bin)).size).toBe(2); }
    }
  });
});

describe('Designs', () => {
  for (const [id, d] of Object.entries(DESIGNS)) {
    it(`${id}: draws a safe picture for every choice`, () => {
      for (let p = 0; p < d.parts.length; p++) for (let o = 0; o < d.parts[p].options.length; o++) {
        const picks = d.parts.map((_, k) => (k === p ? o : 0));
        const svg = d.draw(picks);
        expect(svg.startsWith('<svg')).toBe(true);
        expect(svg).not.toMatch(/<script|on\w+=|href|<image|url\(/i);
        expect(d.label(picks).length).toBeGreaterThan(0);
      }
    });
  }
});

describe('Labs', () => {
  for (const [id, lab] of Object.entries(LABS)) {
    it(`${id}: renders, and trying the choices counts enough different tries`, () => {
      const seen = new Set<string>();
      const el = lab({ young: false, say: () => {}, seen: (k) => seen.add(k) });
      document.body.replaceChildren(el);
      const btns = [...el.querySelectorAll('button')];
      expect(btns.length).toBeGreaterThan(1);
      // Try each choice, then press the action buttons (Wait a week, Let go...) a few times
      const actions = () => [...el.querySelectorAll<HTMLButtonElement>('button:not(.mu-opt)')];
      for (const pass of [0, 1]) for (const b of [...el.querySelectorAll<HTMLButtonElement>('button.mu-opt')]) {
        if (pass) [...el.querySelectorAll<HTMLButtonElement>('button.mu-opt')][0].click();
        b.click();
        for (const a of actions()) for (let k = 0; k < 3; k++) a.click();
      }
      expect(seen.size).toBeGreaterThanOrEqual(LAB_NEED[id as keyof typeof LAB_NEED]);
      expect(el.innerHTML).not.toMatch(/<script|href=|<image/i);
    });
  }
});

describe('Real photos', () => {
  it('every photo is public domain or CC0, with a credit and short captions', () => {
    for (const [pack, list] of Object.entries(PHOTO_LIST)) {
      expect(DISCOVERY_PACKS.some((p) => p.id === pack)).toBe(true);
      for (const ph of list) {
        expect(['Public domain', 'CC0 public domain dedication']).toContain(ph.licence);
        expect(ph.credit.length).toBeGreaterThan(2);
        expect(ph.alt.length).toBeGreaterThan(5);
        expect(words(ph.young)).toBeLessThanOrEqual(12);
        expect(`${ph.caption} ${ph.credit} ${ph.young}`).not.toMatch(/https?:|www\.|\.com|\.org/);
      }
    }
  });
  it('photo files are small, local and listed', () => {
    const dir = 'src/discovery/photos/';
    for (const list of Object.values(PHOTO_LIST)) for (const ph of list) {
      if (!existsSync(dir + ph.file)) continue;
      const buf = readFileSync(dir + ph.file);
      expect(buf.length).toBeLessThan(200_000);
      expect(buf[0] === 0xff && buf[1] === 0xd8).toBe(true); // a real JPEG
    }
  });
  it('at least the first photos are in the app', () => {
    expect(photosFor('tigers').length).toBeGreaterThan(0);
    expect(photosFor('planets').length).toBeGreaterThan(0);
    expect(photosFor('nope')).toEqual([]);
  });
});
