/**
 * La liste de Lucie: three little errands a day, each at a different place. They
 * are made once a day from the words due back, and saved, so both tablets have
 * the same list. No screen, so it can all be tested.
 */
import { dayKey, touchProgress, type Child } from '../../family/family';
import * as A from './art';
import { dueWords, wordId, type FrenchWords } from './memory';
import { frenchOf } from './save';
import { ANIMALS, DIRECTIONS, FAMILY, FOOD, FOOD_PLURAL, FRUIT, FRUIT_PLURAL, NUMBERS, PLACES, colouredAnimals, setItems, setsFor, type PlaceId } from './words';

export type ErrandKind = 'listen' | 'buy' | 'basket' | 'find' | 'route' | 'who';
export interface Errand {
  place: PlaceId; kind: ErrandKind;
  /** The words it is about, as the place has them. */
  words: string[];
  /** What to look for: a word, or a coloured animal ("le chat noir"). */
  what: string;
  /** How many, for the shops. */
  n?: number;
  say: { fr: string; en: string };
}

/** The daily number that both tablets agree on. */
function seedOf(text: string): () => number {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), h | 1); h ^= h + Math.imul(h ^ (h >>> 7), h | 61); return ((h ^ (h >>> 14)) >>> 0) / 4294967296; };
}
const bareEn = (t: string) => t.replace(/ \(.*\)$/, '');
const manyEn = (t: string, n: number) => `${['', '', 'two', 'three', '', 'five'][n]} ${bareEn(t).replace(/^(a|an|some) /, '').replace(/pastry$/, 'pastrie').replace(/strawberry$/, 'strawberrie').replace(/(cherr)ies$/, '$1ie')}s`;

/** Everything that could be asked for at a place. */
export function errandsAt(place: PlaceId, young: boolean, name: string): Errand[] {
  const first = <T>(xs: T[], n: number) => (young ? xs.slice(0, n) : xs);
  switch (place) {
    case 'boulangerie': return first(FOOD, 4).flatMap((f) => (young ? [1] : [2, 3]).map((n): Errand => ({ place, kind: 'buy', words: [f.fr], what: f.fr, n,
      say: n === 1 ? { fr: `${f.fr} !`, en: `Buy ${bareEn(f.en)}!` } : { fr: `Achète ${NUMBERS[n]} ${FOOD_PLURAL[f.fr]}`, en: `Buy ${manyEn(f.en, n)}.` } })));
    case 'marche': return first(FRUIT, 4).flatMap((f) => (young ? [2, 3] : [3, 5]).map((n): Errand => ({ place, kind: 'basket', words: [f.fr], what: f.fr, n,
      say: { fr: `${NUMBERS[n]} ${FRUIT_PLURAL[f.fr]} !`, en: `Get ${manyEn(f.en, n)}!` } })));
    case 'parc': return [...first(ANIMALS, 4).map((a): Errand => ({ place, kind: 'find', words: [a.fr], what: a.fr, say: { fr: `Trouve ${a.fr} !`, en: `Find ${a.en}!` } })),
      ...(young ? [] : colouredAnimals().map((a): Errand => ({ place, kind: 'find', words: [ANIMALS.find((x) => a.label.startsWith(x.fr))!.fr, a.col], what: a.label, say: { fr: `Trouve ${a.label} !`, en: `Find ${a.en}!` } })))];
    case 'gare': return ([['à gauche', 'Tournez à gauche !', 'Turn left'], ['à droite', 'Tournez à droite !', 'Turn right'], ...(young ? [] : [['tout droit', 'Allez tout droit !', 'Go straight on']])] as string[][])
      .map(([w, f, e]): Errand => ({ place, kind: 'route', words: [w], what: w, say: { fr: f, en: `${e}, to the station!` } }));
    case 'maison': return first(FAMILY, 3).map((f): Errand => ({ place, kind: 'who', words: [f.fr], what: f.fr, say: { fr: `Où est ${f.fr} ?`, en: `Find ${/^(mum|dad|grandma|grandad)$/.test(f.en) ? f.en : f.en}!` } }));
    case 'ecole': return setsFor(PLACES.find((p) => p.id === 'ecole')!, young).filter((s) => s.id !== 'names').flatMap((s) => setItems(s, young, name))
      .map((i): Errand => ({ place, kind: 'listen', words: [i.fr], what: i.fr, say: { fr: i.fr, en: `At the school, find: ${i.en}` } }));
  }
}

/** Today's three. Places with a word due come first; at most one new word in each; nothing from the last list if it can be helped. */
export function makeErrands(o: { child: string; young: boolean; name: string; words: FrenchWords; day: string; before?: Errand[] }): Errand[] {
  const rng = seedOf(`${o.day}|${o.child}`);
  const mix = <T>(xs: T[]) => xs.map((x) => [rng(), x] as const).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const last = new Set((o.before ?? []).map((e) => `${e.place}:${e.what}`));
  const best = mix(PLACES.map((p) => p.id)).map((place) => {
    const id = (w: string) => wordId(place, w);
    const all = mix(errandsAt(place, o.young, o.name));
    const waiting = new Set(dueWords(o.words, o.day, [...new Set(all.flatMap((e) => e.words.map(id)))]));
    const news = (e: Errand) => e.words.filter((w) => !o.words[id(w)]).length;
    const fine = all.filter((e) => news(e) <= 1), old = fine.filter((e) => !last.has(`${place}:${e.what}`));
    const pool = old.length ? old : fine;
    const due = [...waiting].flatMap((w) => pool.filter((e) => e.words.some((x) => id(x) === w)));
    return { e: due[0] ?? pool[0], due: due.length > 0 };
  });
  return [...best.filter((b) => b.due), ...best.filter((b) => !b.due)].slice(0, 3).map((b) => b.e);
}

/** Today's list for a child, made the first time it is asked for. */
export function errandsFor(c: Child, day = dayKey()): { list: Errand[]; done: boolean[] } {
  const s = frenchOf(c);
  if (s.errands?.day !== day) {
    s.errands = { day, list: makeErrands({ child: c.key, young: c.track === 'rocket', name: c.displayName, words: s.words, day, before: s.errands?.list as Errand[] | undefined }), done: [false, false, false] };
    touchProgress(c.key);
  }
  return s.errands as { list: Errand[]; done: boolean[] };
}
/** Ticks one off. True if that was the last of them. */
export function tickErrand(c: Child, k: number, day = dayKey()): boolean {
  const e = errandsFor(c, day);
  if (e.done[k]) return false;
  e.done[k] = true;
  touchProgress(c.key);
  return e.done.every(Boolean);
}
/** A picture of the thing itself. */
export function errandPic(e: Errand, name = ''): string {
  const from = (xs: { fr: string; pic: string }[]) => xs.find((x) => x.fr === e.what)?.pic;
  return (e.place === 'parc' ? colouredAnimals().find((a) => a.label === e.what)?.art : undefined)
    ?? from([...FOOD, ...FRUIT, ...ANIMALS, ...FAMILY, ...DIRECTIONS]) ?? from(PLACES[0].sets.flatMap((s) => s.items(name))) ?? A.LUCIE;
}
