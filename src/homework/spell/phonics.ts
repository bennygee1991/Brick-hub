/**
 * Phonics for the Word Workshop (Ezra, Year R). Sounds come in the order of
 * Little Wandle Letters and Sounds Revised, the programme Ezra's booklet
 * follows (its tricky words are in the same order). A grown-up sets how far
 * school has got; until then it goes by the date in the school year.
 *
 * Every picture word is decodable: it is split into its graphemes ("sh i p")
 * and belongs to the first set where all of them are taught. Pictures are in
 * pics.ts. Sounds are played from a grown-up's recording when there is one,
 * otherwise the tablet's voice says a close match ("mmm", "tuh").
 */
import { playRecording } from '../../family/recordings';
import type { Child } from '../../family/family';
import { speak } from '../speech';

export interface Sound {
  /** Unique id (the two "oo" sounds differ). */
  id: string;
  /** What it looks like written. */
  g: string;
  /** What the tablet voice says for it when there is no recording. */
  say: string;
  /** A word with the sound in it (it has a picture). */
  key: string;
  /** Where the sound is in the key word. */
  at: 'start' | 'middle' | 'end';
}

const S = (id: string, say: string, key: string, at: Sound['at'] = 'start', g = id): Sound => ({ id, g, say, key, at });

/** The sets, in teaching order. Set 14 is Phase 4: no new sounds, longer words. */
export const SETS: { name: string; when: string; sounds: Sound[] }[] = [
  { name: 's a t p', when: 'Autumn 1, week 1', sounds: [S('s', 'sss', 'sun'), S('a', 'a', 'ant'), S('t', 'tuh', 'tap'), S('p', 'puh', 'pig')] },
  { name: 'i n m d', when: 'Autumn 1, week 2', sounds: [S('i', 'ih', 'igloo'), S('n', 'nnn', 'net'), S('m', 'mmm', 'map'), S('d', 'duh', 'dog')] },
  { name: 'g o c k', when: 'Autumn 1, week 3', sounds: [S('g', 'guh', 'goat'), S('o', 'o', 'orange'), S('c', 'kuh', 'cat'), S('k', 'kuh', 'king')] },
  { name: 'ck e u r', when: 'Autumn 1, week 4', sounds: [S('ck', 'kuh', 'duck', 'end'), S('e', 'eh', 'egg'), S('u', 'uh', 'umbrella'), S('r', 'rrr', 'rat')] },
  { name: 'h b f l', when: 'Autumn 1, week 5', sounds: [S('h', 'huh', 'hat'), S('b', 'buh', 'bus'), S('f', 'fff', 'fan'), S('l', 'lll', 'leg')] },
  { name: 'ff ll ss j', when: 'Autumn 2, week 1', sounds: [S('ff', 'fff', 'puffin', 'middle'), S('ll', 'lll', 'bell', 'end'), S('ss', 'sss', 'dress', 'end'), S('j', 'juh', 'jam')] },
  { name: 'v w x y', when: 'Autumn 2, week 2', sounds: [S('v', 'vvv', 'van'), S('w', 'wuh', 'web'), S('x', 'ks', 'fox', 'end'), S('y', 'yuh', 'yoyo')] },
  { name: 'z zz qu ch', when: 'Autumn 2, week 3', sounds: [S('z', 'zzz', 'zip'), S('zz', 'zzz', 'fizz', 'end'), S('qu', 'kwuh', 'quilt'), S('ch', 'chuh', 'chick')] },
  { name: 'sh th ng nk', when: 'Autumn 2, week 4', sounds: [S('sh', 'shh', 'ship'), S('th', 'th', 'moth', 'end'), S('ng', 'ng', 'ring', 'end'), S('nk', 'nk', 'sink', 'end')] },
  { name: 'ai ee igh oa', when: 'Spring 1, week 1', sounds: [S('ai', 'ay', 'rain', 'middle'), S('ee', 'ee', 'bee', 'end'), S('igh', 'eye', 'light', 'middle'), S('oa', 'oh', 'boat', 'middle')] },
  { name: 'oo oo ar or', when: 'Spring 1, week 2', sounds: [S('oo', 'oo', 'moon', 'middle'), S('oo2', 'u', 'book', 'middle', 'oo'), S('ar', 'ar', 'car', 'end'), S('or', 'or', 'fork', 'middle')] },
  { name: 'ur ow oi ear', when: 'Spring 1, week 3', sounds: [S('ur', 'ur', 'church', 'middle'), S('ow', 'ow', 'cow', 'end'), S('oi', 'oy', 'coin', 'middle'), S('ear', 'ear', 'ear')] },
  { name: 'air er', when: 'Spring 1, week 4', sounds: [S('air', 'air', 'chair', 'end'), S('er', 'uh', 'farmer', 'end')] },
  { name: 'Longer words (Phase 4)', when: 'Summer', sounds: [] },
];

export const ALL_SOUNDS = SETS.flatMap((s) => s.sounds);
export const soundById = (id: string) => ALL_SOUNDS.find((s) => s.id === id);

/** Graphemes, longest first, for splitting a word. */
const GRAPHEMES = [...new Set(ALL_SOUNDS.map((s) => s.g))].sort((a, b) => b.length - a.length);
const SET_OF = new Map<string, number>();
SETS.forEach((st, i) => st.sounds.forEach((s) => { if (!SET_OF.has(s.g)) SET_OF.set(s.g, i); }));
/** Every way of writing a vowel sound. */
export const VOWELS = new Set(['a', 'e', 'i', 'o', 'u', 'ai', 'ee', 'igh', 'oa', 'oo', 'ar', 'or', 'ur', 'ow', 'oi', 'ear', 'air', 'er']);

/** Splits a word into graphemes, longest match first ("chair" → ch air). */
export function split(word: string): string[] {
  const out: string[] = [];
  let i = 0;
  while (i < word.length) {
    const g = GRAPHEMES.find((x) => word.startsWith(x, i));
    if (!g) throw new Error(`No grapheme for "${word}" at ${i}`);
    out.push(g); i += g.length;
  }
  return out;
}

export interface PWord { w: string; parts: string[]; set: number }

/** Words with pictures, roughly in teaching order. */
const WORDS_TEXT = `
tap pin map pan man mat tin ant
dog cat pig mop pot cap cot top
duck sock sun cup net pen rat rock nut rug
hat bus bag bed fan leg log hen bun
bell doll jam jet jug
van web fox box wig six
zip chick fizz
ship fish shell moth ring king sink wing
rain nail bee feet sheep light boat goat coat soap
moon book foot car jar farm fork horn
church cow owl coin ear
hair chair farmer
frog crab drum flag tent nest hand lamp tree star spoon snail milk`;

/** Pictures that are only for showing a sound (not decodable yet). */
export const KEY_ONLY = ['igloo', 'orange', 'egg', 'umbrella', 'puffin', 'dress', 'yoyo', 'quilt'];

function setOf(parts: string[]): number {
  let s = Math.max(...parts.map((g) => SET_OF.get(g) ?? 0));
  // Two single consonant letters together (frog, nest, milk) is Phase 4
  for (let i = 1; i < parts.length; i++) if (parts[i].length === 1 && parts[i - 1].length === 1 && !VOWELS.has(parts[i]) && !VOWELS.has(parts[i - 1])) s = Math.max(s, 13);
  return s;
}

export const PWORDS: PWord[] = WORDS_TEXT.trim().split(/\s+/).map((w) => { const parts = split(w); return { w, parts, set: setOf(parts) }; });
export const pword = (w: string) => PWORDS.find((x) => x.w === w);

/**
 * The set school has reached, by the date, if a grown-up hasn't said:
 * a set a week from the start of September, with holidays.
 */
export function setByDate(d = new Date()): number {
  const y = d.getMonth() >= 8 ? d.getFullYear() : d.getFullYear() - 1;
  const weeks = Math.floor((d.getTime() - new Date(y, 8, 8).getTime()) / (7 * 864e5));
  if (weeks < 0) return 0;
  if (weeks < 5) return weeks;          // Autumn 1: sets 0-4
  if (weeks < 8) return 4;               // half term and review
  if (weeks < 12) return Math.min(8, weeks - 3); // Autumn 2: sets 5-8
  if (weeks < 18) return 8;              // Christmas holidays and review
  if (weeks < 22) return Math.min(12, weeks - 9); // Spring 1: sets 9-12
  if (weeks < 30) return 12;
  return 13;                             // Summer: Phase 4
}

/** The words a child can read and spell so far (at least six, borrowing from the next sets if needed). */
export function wordsUpTo(set: number): PWord[] {
  let s = set;
  let out = PWORDS.filter((w) => w.set <= s);
  while (out.length < 6 && s < SETS.length) { s++; out = PWORDS.filter((w) => w.set <= s); }
  return out;
}
/** Sounds taught up to and including this set. */
export const soundsUpTo = (set: number) => SETS.slice(0, set + 1).flatMap((s) => s.sounds);

/** The part of a word from its first vowel on ("cat" → "at"): words that share it rhyme. */
export function rime(p: PWord): string {
  const i = p.parts.findIndex((g) => VOWELS.has(g));
  return p.parts.slice(Math.max(0, i)).join('');
}

/** Short sentences to build (Sentence Factory). Words not in PWORDS are tricky words from the booklet. */
export const CAPTIONS: { text: string; pics: string[] }[] = [
  { text: 'a cat on a mat', pics: ['cat', 'mat'] },
  { text: 'a pig in a pen', pics: ['pig', 'pen'] },
  { text: 'the sun is hot', pics: ['sun'] },
  { text: 'a duck on a rock', pics: ['duck', 'rock'] },
  { text: 'a rat in a cup', pics: ['rat', 'cup'] },
  { text: 'a hen on a log', pics: ['hen', 'log'] },
  { text: 'the bus is red', pics: ['bus'] },
  { text: 'a cat in a hat', pics: ['cat', 'hat'] },
  { text: 'a bun in a bag', pics: ['bun', 'bag'] },
  { text: 'a dog on a bed', pics: ['dog', 'bed'] },
  { text: 'a fox in a box', pics: ['fox', 'box'] },
  { text: 'a jug of jam', pics: ['jug', 'jam'] },
  { text: 'a bell on a van', pics: ['bell', 'van'] },
  { text: 'a fish in a ship', pics: ['fish', 'ship'] },
  { text: 'the king has a ring', pics: ['king', 'ring'] },
  { text: 'a chick in a shell', pics: ['chick', 'shell'] },
  { text: 'a goat in a boat', pics: ['goat', 'boat'] },
  { text: 'a bee on my coat', pics: ['bee', 'coat'] },
  { text: 'I see the moon', pics: ['moon'] },
  { text: 'a cow in the rain', pics: ['cow', 'rain'] },
  { text: 'a car on a farm', pics: ['car', 'farm'] },
  { text: 'an owl in a tree', pics: ['owl', 'tree'] },
  { text: 'a frog on a log', pics: ['frog', 'log'] },
  { text: 'a snail on a drum', pics: ['snail', 'drum'] },
];
/** Words in captions that aren't sounded out: they're tricky words (taught by the booklet). */
export const CAPTION_TRICKY = new Set(['the', 'is', 'I', 'of', 'my', 'has']);

/** Which set a caption needs (its decodable words' highest set). */
export function captionSet(text: string): number {
  let s = 0;
  for (const w of text.split(' ')) { const p = pword(w); if (p) s = Math.max(s, p.set); else if (!CAPTION_TRICKY.has(w)) { try { const parts = split(w); s = Math.max(s, setOf(parts)); } catch { /* tricky */ } } }
  return s;
}

/** The recording key for a sound. */
export const soundKey = (id: string) => `sound:${id}`;
/** And of how school says to write a letter ("round the apple, down the leaf"). */
export const formKey = (letter: string) => `write:${letter}`;

/** Plays a sound: the grown-up's recording if there is one, otherwise the tablet's voice. */
export async function playSound(c: Child, id: string): Promise<void> {
  const s = soundById(id) ?? ALL_SOUNDS.find((x) => x.g === id);
  if (!s) return;
  if (await playRecording(c.key, soundKey(s.id))) return;
  await speak(s.say, { rate: 0.7 });
}

/** The sound id for a grapheme in a word (the short oo in book, foot). */
export function soundIdIn(word: string, g: string): string {
  if (g === 'oo' && ['book', 'foot', 'hook', 'look', 'cook', 'wood', 'good'].includes(word)) return 'oo2';
  return ALL_SOUNDS.find((s) => s.g === g)!.id;
}

/** Says a word sound by sound, then the whole word ("sss, u, nnn ... sun"). Stops when `on` says the child has moved on. */
export async function soundOut(c: Child, p: PWord, whole = true, onSound?: (i: number) => void, on: () => boolean = () => true): Promise<void> {
  for (let i = 0; i < p.parts.length; i++) { if (!on()) return; onSound?.(i); await playSound(c, soundIdIn(p.w, p.parts[i])); await new Promise((r) => setTimeout(r, 180)); }
  onSound?.(-1);
  if (whole && on()) await speak(p.w, { rate: 0.8 });
}

export type SoundKind = 'consonant' | 'vowel' | 'digraph' | 'trigraph';
/** What colour a sound's block is (colour-scheme.md): vowels first, then how many letters it has. */
export const soundKind = (g: string): SoundKind => (g.length > 2 ? 'trigraph' : g.length === 2 ? 'digraph' : VOWELS.has(g) ? 'vowel' : 'consonant');

/** The sound any word starts with ("their" → th), whatever else is in it: apostrophes and capitals too. */
export const startOf = (word: string): string => { const w = word.toLowerCase().replace(/[^a-z]/g, ''); return GRAPHEMES.find((g) => w.startsWith(g)) ?? w[0] ?? ''; };

/** Sounds Pipkin could have muddled this one with: a vowel for a vowel, the same number of letters if there are any. */
export function mixUps(good: string, taught: Sound[]): string[] {
  const kin = [...new Set(taught.map((x) => x.g))].filter((g) => g !== good && VOWELS.has(g) === VOWELS.has(good));
  const alike = kin.filter((g) => g.length === good.length);
  return alike.length ? alike : kin.length ? kin : ['a', 'e', 'i', 'o', 'u'].filter((x) => x !== good);
}
