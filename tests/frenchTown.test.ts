import { beforeEach, describe, expect, it } from 'vitest';
import { defaultFamily, progressFor, useFamilyStorage } from '../src/family/family';
import { openPlace, stampsOf } from '../src/homework/french/place';
import { ANIMALS, FAMILY, FOOD, FRUIT, FRUIT_PLURAL, LIKES, PLACES, sentenceText, setItems, setsFor } from '../src/homework/french/words';
import * as A from '../src/homework/french/art';

const mem = () => { const m = new Map<string, string>(); return { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) }; };
beforeEach(() => useFamilyStorage(mem() as any));

const safeSvg = (s: string) => s.startsWith('<svg') && !/<script|on\w+=|href=|<image|<foreignObject/i.test(s);

describe('French Town words', () => {
  it('has six places, each with a sign, a hello and a job for both children', () => {
    expect(PLACES.map((p) => p.id).sort()).toEqual(['boulangerie', 'ecole', 'gare', 'maison', 'marche', 'parc']);
    for (const p of PLACES) {
      expect(safeSvg(p.sign)).toBe(true);
      expect(p.hello.young.length).toBeGreaterThan(5);
      expect(p.hello.older.length).toBeGreaterThan(5);
      expect(p.job.young && p.job.older).toBeTruthy();
    }
  });
  it('every place has words for Ezra and for Ebony-Rose, each with a safe picture', () => {
    for (const p of PLACES) for (const young of [true, false]) {
      const sets = setsFor(p, young);
      expect(sets.length, `${p.id} ${young}`).toBeGreaterThan(0);
      for (const s of sets) {
        const items = setItems(s, young, 'Ezra');
        expect(items.length).toBeGreaterThanOrEqual(3);
        for (const it of items) { expect(safeSvg(it.pic), `${p.id} ${it.fr}`).toBe(true); expect(it.fr && it.en).toBeTruthy(); }
        // No two cards in a set share a picture, so a picture quiz is fair
        expect(new Set(items.map((i) => i.pic)).size).toBe(items.length);
      }
    }
  });
  it('Ezra gets short sets', () => {
    for (const p of PLACES) for (const s of setsFor(p, true)) expect(setItems(s, true, 'Ezra').length).toBeLessThanOrEqual(6);
  });
  it('sentences are made of tiles and read as French', () => {
    for (const p of PLACES) {
      const list = p.sentences('Ebony-Rose');
      expect(list.length).toBeGreaterThanOrEqual(3);
      for (const s of list) {
        expect(s.tiles.length).toBeGreaterThanOrEqual(2);
        expect(s.tiles.every((t) => t.trim() === t && t.length > 0)).toBe(true);
        expect(safeSvg(s.pic)).toBe(true);
        expect(sentenceText(s.tiles)).not.toMatch(/\s,|\s\s/);
      }
    }
    expect(sentenceText(['Je voudrais', 'un croissant', "s'il vous plaît"])).toBe("Je voudrais un croissant, s'il vous plaît");
  });
  it('every fruit has a plural for the market', () => {
    for (const f of FRUIT) expect(FRUIT_PLURAL[f.fr], f.fr).toBeTruthy();
  });
  it('word lists are big enough for the jobs', () => {
    expect(FOOD.length).toBeGreaterThanOrEqual(6);
    expect(FRUIT.length).toBeGreaterThanOrEqual(6);
    expect(ANIMALS.length).toBe(6);
    expect(FAMILY.length).toBeGreaterThanOrEqual(7);
    expect(LIKES.length).toBeGreaterThanOrEqual(6);
  });
  it('the art is safe, and the train has no face', () => {
    for (const s of [A.LUCIE, A.TRAIN, A.GARE, A.BILLET, A.LEFT, A.RIGHT, A.STRAIGHT, A.stampSvg(A.SIGN.gare, '#3B5BDB'), A.animalPic('chat', '#22232B')]) expect(safeSvg(s)).toBe(true);
    expect(A.TRAIN).not.toMatch(/<circle[^>]*r="[1-3](\.\d)?"/);
  });
});

describe('French Town places', () => {
  for (const kid of [0, 1]) for (const p of PLACES) {
    it(`${p.id} opens for ${kid ? 'Ebony-Rose' : 'Ezra'}, and its job starts`, () => {
      const c = defaultFamily().children[kid];
      const root = document.createElement('div');
      document.body.append(root);
      let closed = false;
      const close = openPlace({ root, child: c, young: c.track === 'rocket', rng: () => 0.3, onTicket: () => {}, onClose: () => { closed = true; } }, p);
      const acts = root.querySelectorAll('.ft-act');
      expect(acts.length).toBeGreaterThanOrEqual(kid ? 4 : 2);
      expect(root.querySelector('[data-act$="-job"]')).toBeTruthy();
      (root.querySelector('[data-act$="-job"]') as HTMLElement).click();
      expect(root.querySelector('.ft-job, .ft-idcard')).toBeTruthy();
      close();
      expect(closed).toBe(true);
      expect(root.querySelector('.ft-place')).toBeNull();
      root.remove();
    });
  }
  it('stamps live in the child\'s progress', () => {
    const c = defaultFamily().children[1];
    expect(stampsOf(c)).toEqual([]);
    stampsOf(c).push('gare');
    expect(progressFor(c.key).frenchTown?.stamps).toEqual(['gare']);
  });
});
