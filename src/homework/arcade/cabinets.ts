/**
 * The Learning Arcade's cabinets: what each one asks. Every cabinet is built
 * from skills the children already practise elsewhere in the Hub (Number
 * Rocket's Year R skills, Year 3 maths, times tables, phonics sounds, tricky
 * words and spelling banks), so the arcade is quick practice of known things,
 * never new teaching.
 */
import { YEAR_3, YEAR_R_WORDS } from '../detective/bank';
import type { SubjectId } from '../learning';
import { near, pick, shuffle, skillById, tablesQ, type Question, type Rng } from '../questions';
import { retellWith, type Swaps } from '../retell';
import '../rocket/skills';
import { soundsUpTo } from '../spell/phonics';
import { MISTAKES } from '../spell/year3';
import { visualSvg } from '../visuals';
import { SCREENS } from './art';

export type CabinetId = 'count' | 'sounds' | 'words' | 'pattern' | 'mental' | 'tables' | 'spell' | 'meaning' | 'mixed' | 'review';
export type Mode = 'warm' | 'practice' | 'challenge';

/** A question in the arcade: a Hub question, plus a sound or word to hear, and which subject it counts towards. */
export interface ArcadeQ extends Question {
  /** Tells one missed question from another. */
  id?: string;
  /** A phonics sound to play (its id). */
  sound?: string;
  /** A word to say (the grown-up's recording if there is one). */
  hear?: string;
  subject: SubjectId;
  cabinet: CabinetId;
}

export interface Cabinet { id: CabinetId; name: string; about: string; colour: string; screen: string; subject: SubjectId }

export const YOUNG_CABINETS: Cabinet[] = [
  { id: 'count', name: 'Count & Match', about: 'How many?', colour: '#F5A524', screen: SCREENS.count, subject: 'number' },
  { id: 'sounds', name: 'Sound Pop', about: 'Hear a sound, find it', colour: '#7BC74D', screen: SCREENS.sounds, subject: 'spelling' },
  { id: 'words', name: 'Word Pop', about: 'Find the tricky word', colour: '#F2729B', screen: SCREENS.words, subject: 'tricky' },
  { id: 'pattern', name: 'Shape Parade', about: 'Shapes and patterns', colour: '#3BA7E8', screen: SCREENS.pattern, subject: 'number' },
  { id: 'review', name: 'Second-Go Claw', about: 'The ones to practise', colour: '#8B5CF6', screen: SCREENS.review, subject: 'number' },
];

export const OLDER_CABINETS: Cabinet[] = [
  { id: 'mental', name: 'Mental Maths', about: 'Add, subtract, count on', colour: '#F5A524', screen: SCREENS.mental, subject: 'number' },
  { id: 'tables', name: 'Table Pinball', about: 'Times tables facts', colour: '#3BA7E8', screen: SCREENS.tables, subject: 'tables' },
  { id: 'spell', name: 'Spelling Sprint', about: 'Spot the right spelling', colour: '#7BC74D', screen: SCREENS.spell, subject: 'spelling' },
  { id: 'meaning', name: 'Word Meanings', about: 'Which word means…?', colour: '#F2729B', screen: SCREENS.meaning, subject: 'tricky' },
  { id: 'mixed', name: 'Mixed Bag', about: 'A bit of everything', colour: '#E5484D', screen: SCREENS.mixed, subject: 'number' },
  { id: 'review', name: 'Second-Go Claw', about: 'The ones to practise', colour: '#8B5CF6', screen: SCREENS.review, subject: 'number' },
];

export const cabinetsFor = (young: boolean) => (young ? YOUNG_CABINETS : OLDER_CABINETS);

/** How many questions a round has. A timed challenge keeps going until the clock runs out. */
export const ROUND = { warm: 4, practice: 8, challenge: 12, timedSeconds: 60 };
/** Ezra's rounds are shorter. He taps a cabinet and plays; a big round is offered once he knows it. */
export const ROUND_YOUNG = { warm: 3, practice: 6, challenge: 8 };
export const roundOf = (mode: Mode, young: boolean): number => (young ? ROUND_YOUNG : ROUND)[mode];
/** The first questions of Ezra's first round of the day in a cabinet are warm-ups. */
export const WARM_FIRST = 2;

export interface Ctx {
  r: Rng;
  young: boolean;
  /** Phonics: how far school has got (Little Wandle set number). */
  phonicsSet: number;
  /** Ezra's tricky words (from his school lists). */
  tricky: string[];
  /** Ebony-Rose's tables and how far they go. */
  tables: number[];
  upTo: number;
  /** Facts missed before, as "7x4", so they come back more often. */
  focus: string[];
}

const COUNT_SKILLS = ['nr-count', 'nr-dice', 'nr-frame', 'nr-fingers', 'nr-match', 'nr-combine', 'nr-onemore', 'nr-oneless'];
export const SHAPE_SKILLS = ['nr-pattern', 'nr-pattern', 'nr-shape', 'nr-size', 'nr-heavy'];
const MENTAL_SKILLS = ['y3-add', 'y3-sub', 'y3-moreless', 'y3-count'];

/** Number Rocket's questions, told Penny's way: ducks, not Beep's moon rocks. */
const SWAPS: Swaps = [
  [/Beep found some moon rocks\. How many rocks\?/g, 'Some ducks are swimming. How many ducks?'],
  [/Captain Nova holds up/g, 'Penny holds up'],
  [/One more lands!/g, 'One more swims up!'],
  [/floats away/g, 'swims away'],
  [/float away/g, 'swim away'],
  [/moon rocks?/g, 'ducks'],
  [/\brocks\b/g, 'ducks'],
  [/\brock\b/g, 'duck'],
  [/\bBeep\b/g, 'Penny'],
];
export const pennys = (q: ArcadeQ): ArcadeQ => retellWith(q, SWAPS, 'duck');

function fromSkill(id: string, r: Rng, cabinet: CabinetId, subject: SubjectId): ArcadeQ {
  const s = skillById(id);
  if (!s) throw new Error(`No skill ${id}`);
  return pennys({ ...s.gen(r), subject, cabinet });
}

/** Three different graphemes: the sound played, and two others Ezra has been taught. */
function soundQ(ctx: Ctx): ArcadeQ {
  const { r } = ctx;
  const known = soundsUpTo(ctx.phonicsSet);
  const target = pick(r, known);
  const others = shuffle(r, known.filter((s) => s.g !== target.g)).map((s) => s.g);
  const choices = shuffle(r, [target.g, ...[...new Set(others)].slice(0, 2)]);
  return { skill: `sound-${target.id}`, text: '', say: 'Listen. Which sound is it?', answer: target.g, input: 'choice', choices, sound: target.id, hint: `${target.g}, as in ${target.key}`, clue: 'Say the sound with me', subject: 'spelling', cabinet: 'sounds' };
}

function wordQ(ctx: Ctx): ArcadeQ {
  const { r } = ctx;
  const pool = ctx.tricky.length >= 3 ? ctx.tricky : YEAR_R_WORDS;
  const w = pick(r, pool);
  // Look-alikes first: same first letter or same length, then any
  const rest = shuffle(r, pool.filter((x) => x.toLowerCase() !== w.toLowerCase()));
  rest.sort((a, b) => Number(b[0] === w[0] || b.length === w.length) - Number(a[0] === w[0] || a.length === w.length));
  return { skill: `tw-${w.toLowerCase()}`, text: '', say: `Find the word ${w}.`, answer: w, input: 'choice', choices: shuffle(r, [w, ...rest.slice(0, 2)]), hear: w, hint: `This one says ${w}`, subject: 'tricky', cabinet: 'words' };
}

export const SPELL_WORDS = Object.keys(MISTAKES);

function spellQ(ctx: Ctx): ArcadeQ {
  const w = pick(ctx.r, SPELL_WORDS);
  return { skill: `sp-${w}`, text: '', ask: 'Which spelling is right?', say: `Which is the right way to spell ${w}?`, answer: w, input: 'choice', choices: shuffle(ctx.r, [w, ...MISTAKES[w]]), hear: w, hint: `${w} is spelt ${w.split('').join(' ')}`, subject: 'spelling', cabinet: 'spell' };
}

/** Word meanings that don't give the word away. */
export const MEANING_WORDS = YEAR_3.filter((w) => w.meaning && !w.meaning.toLowerCase().includes(w.word.toLowerCase().slice(0, 5)));

function meaningQ(ctx: Ctx): ArcadeQ {
  const { r } = ctx;
  const e = pick(r, MEANING_WORDS);
  const others = shuffle(r, MEANING_WORDS.filter((x) => x.word !== e.word)).slice(0, 3).map((x) => x.word);
  return { skill: `mean-${e.word}`, text: '', ask: `Which word means: ${e.meaning}?`, say: `Which word means ${e.meaning}?`, answer: e.word, input: 'choice', choices: shuffle(r, [e.word, ...others]), hint: `${e.word} means ${e.meaning}`, subject: 'tricky', cabinet: 'meaning' };
}

/** One fresh question for a cabinet (not the Second-Go Claw, which replays missed ones). */
export function makeQ(id: CabinetId, ctx: Ctx): ArcadeQ {
  const { r } = ctx;
  switch (id) {
    case 'count': return fromSkill(pick(r, COUNT_SKILLS), r, 'count', 'number');
    case 'pattern': return fromSkill(pick(r, SHAPE_SKILLS), r, 'pattern', 'number');
    case 'sounds': return soundQ(ctx);
    case 'words': return wordQ(ctx);
    case 'mental': return fromSkill(pick(r, MENTAL_SKILLS), r, 'mental', 'number');
    case 'tables': return { ...tablesQ(r, ctx.tables, { missing: true, upTo: ctx.upTo, focus: ctx.focus }), subject: 'tables', cabinet: 'tables' };
    case 'spell': return spellQ(ctx);
    case 'meaning': return meaningQ(ctx);
    case 'mixed': return { ...makeQ(pick(r, ['mental', 'tables', 'spell', 'meaning'] as CabinetId[]), ctx), cabinet: 'mixed' };
    default: return makeQ(ctx.young ? 'count' : 'mixed', ctx);
  }
}

/** A warm-up question is easier: number answers become three choices, and only two to pick from where there are pictures. */
export function warmUp(q: ArcadeQ, r: Rng): ArcadeQ {
  const out = asChoices(q, r);
  if (out.input !== 'choice' || !out.choices || out.choices.length <= 2) return out;
  const keepAt = new Set([out.choices.indexOf(out.answer), out.choices.findIndex((c) => c !== out.answer)]);
  const idx = [...keepAt].sort((a, b) => a - b);
  return { ...out, choices: idx.map((i) => out.choices![i]), choiceVisuals: out.choiceVisuals ? idx.map((i) => out.choiceVisuals![i]) : undefined };
}

/** Number-pad questions as choices (Ezra never needs to type a number; warm-ups are gentler). */
export function asChoices(q: ArcadeQ, r: Rng): ArcadeQ {
  if (q.input === 'choice') return q;
  const n = Number(q.answer);
  if (!Number.isFinite(n)) return q;
  const spread = n >= 100 ? 10 : n >= 20 ? 3 : 2;
  return { ...q, input: 'choice', choices: near(r, n, 3, spread, 0) };
}

/** What makes a question itself: its skill, its answer and its picture. */
function idOf(q: ArcadeQ): string {
  let n = 5381;
  for (const ch of JSON.stringify([q.text, q.say, q.visual ?? null])) n = ((n * 33) ^ ch.charCodeAt(0)) >>> 0;
  return `${q.skill}|${q.answer}|${n.toString(36)}`;
}
export const withId = (q: ArcadeQ): ArcadeQ => (q.id ? q : { ...q, id: idOf(q) });
/** The same question, to tell whether a missed one has come back right. */
export const sameQ = (a: ArcadeQ, b: ArcadeQ): boolean => (a.id ?? idOf(a)) === (b.id ?? idOf(b));

const str = (x: unknown): x is string => typeof x === 'string';
/** Whether a saved question can still be asked. */
export function isArcadeQ(x: unknown): x is ArcadeQ {
  const q = x as Partial<ArcadeQ> | null;
  if (!q || typeof q !== 'object' || !str(q.skill) || !str(q.answer) || !q.answer || !str(q.say) || !str(q.text) || !str(q.cabinet) || !str(q.subject)) return false;
  if (q.input === 'choice') { if (!Array.isArray(q.choices) || !q.choices.every(str) || !q.choices.includes(q.answer)) return false; } else if (q.input !== 'pad') return false;
  try { for (const v of [q.visual, ...(q.choiceVisuals ?? [])]) if (v && !visualSvg(v)) return false; } catch { return false; }
  return true;
}
