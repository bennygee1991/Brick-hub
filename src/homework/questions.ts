/**
 * Question makers. Every skill makes endless fresh questions from a random
 * source, so practice never runs out and tests can use a seeded one.
 *
 * Number Rocket (Ezra) climbs 8 stages from Reception counting to Year 5 and
 * puzzles; Year 3 Maths (Ebony-Rose) follows the Year 3 programme of study.
 * British English and UK money throughout.
 */

export type Visual =
  | { kind: 'dots'; n: number; flash?: boolean }
  | { kind: 'compare'; a: number; b: number }
  | { kind: 'bond'; have: number; total: number }
  | { kind: 'array'; rows: number; cols: number }
  | { kind: 'share'; total: number; groups: number }
  | { kind: 'blocks'; hundreds: number; tens: number; ones: number }
  | { kind: 'clock'; h: number; m: number }
  | { kind: 'fraction'; num: number; den: number }
  | { kind: 'coins'; pence: number[]; /** One dot for each penny under the value, for Ezra. */ dots?: boolean }
  | { kind: 'rect'; w: number; h: number; unit: string }
  | { kind: 'pyramid'; left: number; right: number }
  // Number Rocket
  | { kind: 'rocks'; n: number; gone?: number; item?: Thing }
  | { kind: 'tenframe'; n: number; of?: 5 | 10 | 20 }
  | { kind: 'dice'; n: number; flash?: boolean }
  | { kind: 'fingers'; n: number }
  | { kind: 'groups'; a: number; b: number; item?: Thing }
  | { kind: 'pattern'; items: string[] }
  | { kind: 'shape'; code: string }
  | { kind: 'thing'; item: 'rocket' | 'tower' | 'snake'; colour: string; size: number }
  | { kind: 'balance'; left: string; right: string; heavy: 'left' | 'right' }
  | { kind: 'numberline'; min: number; max: number; step: number; labels: number[]; gap?: number; arrow?: number; /** Hops drawn above the line, from each number to the next. */ jumps?: number[] }
  | { kind: 'column'; a: number; b: number; op: '+' | '−'; done?: number }
  | { kind: 'fractions'; list: [number, number][] }
  | { kind: 'ruler'; length: number; max: number }
  // Times Tables workshop: boxes of cogs, bolts or wheels (a box can be a mystery "?")
  | { kind: 'boxes'; counts: number[]; item: 'cog' | 'bolt' | 'wheel'; hide?: number; /** How many boxes side by side before starting a new row (all of them, if not given). */ perRow?: number }
  // Socks on a washing line (paired: two to a peg), and three numbers that belong together (one can be a mystery "?")
  | { kind: 'socks'; n: number; paired?: boolean }
  | { kind: 'family'; a: number; b: number; product: number; hide?: 'a' | 'b' | 'product' }
  // Maths Quest
  | { kind: 'solid'; shape: Solid; colour: string }
  | { kind: 'angle'; deg: number }
  | { kind: 'compass'; facing: Dir; turn?: { quarters: 1 | 2 | 3; clockwise: boolean } }
  | { kind: 'lines'; pair: 'parallel' | 'perpendicular' | 'horizontal' | 'vertical' | 'neither' }
  | { kind: 'pictogram'; rows: { label: string; count: number }[]; each: number; icon: 'fish' | 'shell' | 'star' }
  | { kind: 'barchart'; bars: { label: string; value: number }[]; step: number }
  | { kind: 'table'; head: [string, string]; rows: [string, string][] }
  | { kind: 'jug'; ml: number; max: number; step: number; plain?: boolean }
  | { kind: 'scales'; g: number; max: number; step: number }
  | { kind: 'position'; where: Where }
  | { kind: 'bits'; items: Bit[]; /** The colour of the hoop round them. */ hoop?: string }
  | { kind: 'rows'; top: [Thing, number]; bottom: [Thing, number] }
  | { kind: 'stumps'; /** Along from the left, back from the front. */ at: [number, number]; hops?: Hop[]; treats?: { at: [number, number]; item: Thing }[] }
  | { kind: 'cards'; scenes: (Scene | 'home' | 'stars' | null)[] }
  | { kind: 'sky'; part: 'morning' | 'afternoon' | 'night' }
  | { kind: 'price'; item: Thing; p: number }
  | { kind: 'tower'; /** 0 to 23. */ h: number; m: number }
  | { kind: 'seachart'; size: number; boat: [number, number]; face?: Dir; /** Squares A, B, C, D, counted from the bottom left. */ spots: [number, number][] };

/** What Number Rocket's counting pictures show instead of moon rocks, in other worlds. */
export type Thing = 'acorn' | 'fish' | 'apple' | 'duck' | 'car' | 'biscuit';
export interface Bit { kind: 'ball' | 'leaf' | 'button' | 'flower'; colour: string; big: boolean }
export interface Hop { way: 'forwards' | 'backwards' | 'left' | 'right'; n: number }
export type Scene = 'wake' | 'breakfast' | 'school' | 'bed' | 'seed' | 'shoot' | 'bloom' | 'egg' | 'crack' | 'chick' | 'brick' | 'wall' | 'house';
export type Solid = 'cube' | 'cuboid' | 'cylinder' | 'cone' | 'sphere' | 'pyramid' | 'prism';
export type Dir = 'north' | 'east' | 'south' | 'west';
export type Where = 'on' | 'under' | 'next to' | 'in' | 'behind' | 'in front of';

export interface Question {
  skill: string;
  /** Shown big: the maths itself. */
  text: string;
  /** Read aloud. */
  say: string;
  /** The question written out, for children who read (shown above the sum). */
  ask?: string;
  /** Highlight this character of `text` (e.g. the digit a place-value question is about). */
  mark?: number;
  answer: string;
  input: 'choice' | 'pad' | 'letters';
  choices?: string[];
  /** Picture answers: drawn instead of the choice text (same order as choices; the text is read out). */
  choiceVisuals?: Visual[];
  visual?: Visual;
  /** Shown after a second wrong try, to explain the answer. */
  hint?: string;
  /** A nudge that never gives the answer away (shown after a first wrong try at the lower levels and in Together). */
  clue?: string;
  /** A fact to know by heart (counts answer speed for mastery). */
  fact?: boolean;
  /** Times tables fact, as "7x4" (table x multiplier), so a miss can come back. */
  factKey?: string;
}

export type Rng = () => number;

export function seeded(seed: number): Rng {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const int = (r: Rng, lo: number, hi: number) => lo + Math.floor(r() * (hi - lo + 1));
export const pick = <T>(r: Rng, xs: readonly T[]): T => xs[Math.floor(r() * xs.length)];
export const shuffle = <T>(r: Rng, xs: T[]): T[] => {
  for (let i = xs.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [xs[i], xs[j]] = [xs[j], xs[i]]; }
  return xs;
};

/** Three or four number choices near the answer, all different, none below zero. */
export function near(r: Rng, ans: number, count = 3, spread = 3, min = 0): string[] {
  const set = new Set<number>([ans]);
  let guard = 0;
  while (set.size < count && guard++ < 200) {
    const d = int(r, 1, spread) * (r() < 0.5 ? -1 : 1);
    const v = ans + d;
    if (v >= min) set.add(v);
  }
  for (let v = ans + 1; set.size < count; v++) set.add(v);
  return shuffle(r, [...set].map(String));
}

const times = (a: number, b: number): Question['say'] => `What is ${a} times ${b}?`;
const pounds = (p: number) => (p >= 100 ? `£${(p / 100).toFixed(2)}` : `${p}p`);

export interface Skill {
  id: string;
  /** Number Rocket stage (1 to 8), or 3 for Year 3 Maths. */
  stage: number;
  /** Short name for the grown-ups' report. */
  label: string;
  /** `level` (1 to 5) is where the child is in this subject, for the few skills that grow with them. */
  gen(r: Rng, level?: number): Question;
}

// ---------------------------------------------------------------- Number Rocket (Ezra)

export const ROCKET: Skill[] = [
  // 1 Launch pad (Reception)
  { id: 'r-count10', stage: 1, label: 'Count to 10', gen: (r) => { const n = int(r, 1, 10); return { skill: 'r-count10', text: '', say: 'How many dots?', answer: String(n), input: 'choice', choices: near(r, n, 3, 2, 1), visual: { kind: 'dots', n } }; } },
  { id: 'r-subitise', stage: 1, label: 'See it in a flash (to 5)', gen: (r) => { const n = int(r, 1, 5); return { skill: 'r-subitise', text: '', say: 'Quick! How many dots did you see?', answer: String(n), input: 'choice', choices: near(r, n, 3, 2, 1), visual: { kind: 'dots', n, flash: true }, fact: true }; } },
  { id: 'r-more', stage: 1, label: 'More or fewer', gen: (r) => { const a = int(r, 1, 9); let b = int(r, 1, 9); if (b === a) b = a < 9 ? a + 1 : a - 1; return { skill: 'r-more', text: '', say: 'Which has more?', answer: String(Math.max(a, b)), input: 'choice', choices: [String(a), String(b)], visual: { kind: 'compare', a, b } }; } },
  { id: 'r-bonds5', stage: 1, label: 'Number bonds to 5', gen: (r) => { const have = int(r, 0, 5); return { skill: 'r-bonds5', text: `${have} + ? = 5`, say: `${have} and how many more make 5?`, answer: String(5 - have), input: 'choice', choices: near(r, 5 - have, 3, 2), visual: { kind: 'bond', have, total: 5 }, fact: true }; } },
  { id: 'r-onemore', stage: 1, label: 'One more, one less (to 20)', gen: (r) => { const n = int(r, 1, 19); const up = r() < 0.5; const ans = up ? n + 1 : n - 1; return { skill: 'r-onemore', text: up ? `${n} + 1` : `${n} − 1`, say: `What is one ${up ? 'more' : 'less'} than ${n}?`, answer: String(ans), input: 'choice', choices: near(r, ans, 3, 2) }; } },
  // 2 Lift-off (Reception stretch)
  { id: 'r-bonds10', stage: 2, label: 'Number bonds to 10', gen: (r) => { const have = int(r, 0, 10); return { skill: 'r-bonds10', text: `${have} + ? = 10`, say: `${have} and how many more make 10?`, answer: String(10 - have), input: 'pad', visual: { kind: 'bond', have, total: 10 }, fact: true }; } },
  { id: 'r-after', stage: 2, label: 'Count to 100', gen: (r) => { const n = int(r, 10, 99); const after = r() < 0.65; const ans = after ? n + 1 : n - 1; return { skill: 'r-after', text: after ? `${n}, ?` : `?, ${n}`, say: `What number comes ${after ? 'after' : 'before'} ${n}?`, answer: String(ans), input: 'pad' }; } },
  { id: 'r-double', stage: 2, label: 'Doubles to 20', gen: (r) => { const n = int(r, 1, 10); return { skill: 'r-double', text: `${n} + ${n}`, say: `What is double ${n}?`, answer: String(n * 2), input: 'pad', visual: { kind: 'array', rows: 2, cols: n }, fact: true }; } },
  { id: 'r-half', stage: 2, label: 'Halves to 20', gen: (r) => { const n = int(r, 1, 10) * 2; return { skill: 'r-half', text: `half of ${n}`, say: `What is half of ${n}?`, answer: String(n / 2), input: 'pad', visual: { kind: 'share', total: n, groups: 2 }, fact: true }; } },
  { id: 'r-share', stage: 2, label: 'Sharing equally', gen: (r) => { const g = int(r, 2, 4), each = int(r, 1, 5); return { skill: 'r-share', text: `${g * each} shared by ${g}`, say: `Share ${g * each} sweets between ${g} friends. How many each?`, answer: String(each), input: 'pad', visual: { kind: 'share', total: g * each, groups: g } }; } },
  // 3 Orbit (Year 1)
  { id: 'r-add20', stage: 3, label: 'Add within 20', gen: (r) => { const a = int(r, 1, 15), b = int(r, 1, 20 - a); return { skill: 'r-add20', text: `${a} + ${b}`, say: `What is ${a} add ${b}?`, answer: String(a + b), input: 'pad', fact: true }; } },
  { id: 'r-sub20', stage: 3, label: 'Take away within 20', gen: (r) => { const a = int(r, 5, 20), b = int(r, 1, a); return { skill: 'r-sub20', text: `${a} − ${b}`, say: `What is ${a} take away ${b}?`, answer: String(a - b), input: 'pad', fact: true }; } },
  { id: 'r-steps', stage: 3, label: 'Count in 2s, 5s and 10s', gen: (r) => { const s = pick(r, [2, 5, 10]); const start = s * int(r, 0, 6); const gap = int(r, 1, 3); const seq = [0, 1, 2, 3].map((i) => start + i * s); const ans = seq[gap]; return { skill: 'r-steps', text: seq.map((v, i) => (i === gap ? '?' : v)).join(', '), say: `Counting in ${s}s. What is the missing number?`, answer: String(ans), input: 'pad' }; } },
  { id: 'r-missing', stage: 3, label: 'Missing numbers', gen: (r) => { const a = int(r, 1, 10), b = int(r, 1, 10); return { skill: 'r-missing', text: `${a} + ? = ${a + b}`, say: `${a} add what makes ${a + b}?`, answer: String(b), input: 'pad' }; } },
  // 4 Moon (Year 2)
  { id: 'r-t2510', stage: 4, label: '2, 5 and 10 times tables', gen: (r) => tableQ(r, pick(r, [2, 5, 10]), 'r-t2510', true) },
  { id: 'r-tensones', stage: 4, label: 'Tens and ones', gen: (r) => { const t = int(r, 1, 9), o = int(r, 0, 9); return { skill: 'r-tensones', text: '', say: 'What number do the blocks make?', answer: String(t * 10 + o), input: 'pad', visual: { kind: 'blocks', hundreds: 0, tens: t, ones: o }, hint: `${t} tens and ${o} ones` }; } },
  { id: 'r-add2', stage: 4, label: 'Add two-digit numbers', gen: (r) => { const a = int(r, 11, 60), b = r() < 0.5 ? int(r, 1, 9) : int(r, 1, 3) * 10; return { skill: 'r-add2', text: `${a} + ${b}`, say: `What is ${a} add ${b}?`, answer: String(a + b), input: 'pad' }; } },
  { id: 'r-sub2', stage: 4, label: 'Take away two-digit numbers', gen: (r) => { const a = int(r, 20, 99), b = r() < 0.5 ? int(r, 1, 9) : int(r, 1, Math.floor(a / 10)) * 10; return { skill: 'r-sub2', text: `${a} − ${b}`, say: `What is ${a} take away ${b}?`, answer: String(a - b), input: 'pad' }; } },
  { id: 'r-quarter', stage: 4, label: 'Halves and quarters', gen: (r) => { const q = r() < 0.5; const n = q ? int(r, 1, 6) * 4 : int(r, 1, 12) * 2; return { skill: 'r-quarter', text: `${q ? '¼' : '½'} of ${n}`, say: `What is a ${q ? 'quarter' : 'half'} of ${n}?`, answer: String(q ? n / 4 : n / 2), input: 'pad', visual: { kind: 'share', total: n, groups: q ? 4 : 2 } }; } },
  // 5 Mars (Year 3)
  { id: 'r-t348', stage: 5, label: '3, 4 and 8 times tables', gen: (r) => tableQ(r, pick(r, [3, 4, 8]), 'r-t348', false) },
  { id: 'r-place', stage: 5, label: 'Place value to 1,000', gen: (r) => { const hu = int(r, 1, 9), t = int(r, 0, 9), o = int(r, 0, 9); return { skill: 'r-place', text: '', say: 'What number do the blocks make?', answer: String(hu * 100 + t * 10 + o), input: 'pad', visual: { kind: 'blocks', hundreds: hu, tens: t, ones: o }, hint: `${hu} hundreds, ${t} tens and ${o} ones` }; } },
  { id: 'r-div348', stage: 5, label: 'Dividing by 3, 4 and 8', gen: (r) => divQ(r, pick(r, [3, 4, 8]), 'r-div348') },
  { id: 'r-word', stage: 5, label: 'Word problems', gen: (r) => wordQ(r, 'r-word') },
  // 6 Jupiter (Year 4)
  { id: 'r-tall', stage: 6, label: 'All times tables to 12', gen: (r) => tableQ(r, int(r, 2, 12), 'r-tall', false) },
  { id: 'r-divall', stage: 6, label: 'Division facts to 12', gen: (r) => divQ(r, int(r, 2, 12), 'r-divall') },
  // 7 Saturn (Year 5 stretch)
  { id: 'r-squares', stage: 7, label: 'Square numbers', gen: (r) => { const n = int(r, 2, 12); return { skill: 'r-squares', text: `${n} × ${n}`, say: `What is ${n} squared? That's ${n} times ${n}.`, answer: String(n * n), input: 'pad', fact: true }; } },
  { id: 'r-multiples', stage: 7, label: 'Factors and multiples', gen: (r) => { const t = int(r, 3, 9); const yes = r() < 0.5; const n = yes ? t * int(r, 2, 12) : t * int(r, 2, 11) + int(r, 1, t - 1); return { skill: 'r-multiples', text: `Is ${n} in the ${t} times table?`, say: `Is ${n} in the ${t} times table?`, answer: yes ? 'Yes' : 'No', input: 'choice', choices: ['Yes', 'No'] }; } },
  { id: 'r-mult21', stage: 7, label: 'Two-digit times one-digit', gen: (r) => { const a = int(r, 12, 49), b = int(r, 2, 6); return { skill: 'r-mult21', text: `${a} × ${b}`, say: times(a, b), answer: String(a * b), input: 'pad', hint: `${Math.floor(a / 10) * 10} × ${b} = ${Math.floor(a / 10) * 10 * b}, and ${a % 10} × ${b} = ${(a % 10) * b}` }; } },
  { id: 'r-fracof', stage: 7, label: 'Fractions of amounts', gen: (r) => fracOfQ(r, 'r-fracof') },
  // 8 Deep space (puzzles)
  { id: 'r-mystery', stage: 8, label: 'Mystery numbers', gen: (r) => { const a = int(r, 2, 12), b = int(r, 2, 12); return { skill: 'r-mystery', text: `? × ${b} = ${a * b}`, say: `What times ${b} makes ${a * b}?`, answer: String(a), input: 'pad' }; } },
  { id: 'r-pyramid', stage: 8, label: 'Number pyramids', gen: (r) => { const left = int(r, 3, 40), right = int(r, 3, 40); return { skill: 'r-pyramid', text: '', say: 'Each brick is the two bricks below it added together. What goes on top?', answer: String(left + right), input: 'pad', visual: { kind: 'pyramid', left, right } }; } },
  { id: 'r-steps2', stage: 8, label: 'Two-step puzzles', gen: (r) => { const a = int(r, 2, 9), b = int(r, 2, 9), c = int(r, 1, 20); return { skill: 'r-steps2', text: `${a} × ${b} + ${c}`, say: `What is ${a} times ${b}, add ${c}?`, answer: String(a * b + c), input: 'pad', hint: `${a} × ${b} = ${a * b}, then add ${c}` }; } },
  { id: 'r-make', stage: 8, label: 'Make the target', gen: (r) => { const target = int(r, 12, 40); const a = int(r, 2, target - 2); const ans = `${a} + ${target - a}`; const wrong = new Set<string>(); let guard = 0; while (wrong.size < 2 && guard++ < 50) { const x = int(r, 1, target); const y = int(r, 1, target); if (x + y !== target) wrong.add(`${x} + ${y}`); } return { skill: 'r-make', text: `Make ${target}`, say: `Which two numbers add up to ${target}?`, answer: ans, input: 'choice', choices: shuffle(r, [ans, ...wrong]) }; } },
];

export function tableQ(r: Rng, t: number, skill: string, pictures: boolean): Question {
  const b = int(r, 1, 12);
  const [x, y] = r() < 0.5 ? [t, b] : [b, t];
  return {
    skill, text: `${x} × ${y}`, say: times(x, y), answer: String(x * y), input: 'pad', fact: true,
    visual: pictures && x * y <= 40 ? { kind: 'array', rows: Math.min(x, y), cols: Math.max(x, y) } : undefined,
    hint: `${b} lots of ${t} = ${x * y}`,
  };
}

function divQ(r: Rng, t: number, skill: string): Question {
  const b = int(r, 1, 12);
  return { skill, text: `${t * b} ÷ ${t}`, say: `What is ${t * b} divided by ${t}?`, answer: String(b), input: 'pad', fact: true, hint: `${b} × ${t} = ${t * b}` };
}

export function fracOfQ(r: Rng, skill: string): Question {
  const den = pick(r, [2, 3, 4, 5, 10]);
  const num = int(r, 1, den - 1);
  const each = int(r, 2, 10);
  const n = den * each;
  const frac = `${num}/${den}`;
  return { skill, text: `${frac} of ${n}`, ask: `What is ${num === 1 && den === 2 ? 'half' : `${num} ${fractionWord(den, num)}`} of ${n}?`, say: `What is ${num === 1 && den === 2 ? 'half' : `${num} ${fractionWord(den, num)}`} of ${n}?`, answer: String(num * each), input: 'pad', visual: { kind: 'fraction', num, den }, hint: `${n} ÷ ${den} = ${each}, then × ${num} = ${num * each}` };
}

const THINGS = ['stickers', 'marbles', 'conkers', 'shells', 'bricks', 'sweets', 'pencils', 'stamps'];
function wordQ(r: Rng, skill: string): Question {
  const q = storyQ(r);
  // Year 3 reads the story itself, so the sum isn't given away; Number Rocket hears it and sees the sum
  return skill === 'y3-word' ? { ...q, skill, ask: q.say, text: '', hint: `${q.text} = ${q.answer}` } : { ...q, skill };
}

function storyQ(r: Rng): Question {
  const thing = pick(r, THINGS);
  const kind = int(r, 0, 3);
  if (kind === 0) { const a = int(r, 12, 60), b = int(r, 5, 30); return { skill: '', text: `${a} + ${b}`, say: `Sam has ${a} ${thing}. Gran gives Sam ${b} more. How many now?`, answer: String(a + b), input: 'pad' }; }
  if (kind === 1) { const a = int(r, 30, 90), b = int(r, 5, a - 5); return { skill: '', text: `${a} − ${b}`, say: `There are ${a} ${thing}. ${b} roll away. How many are left?`, answer: String(a - b), input: 'pad' }; }
  if (kind === 2) { const g = pick(r, [3, 4, 5, 8]), e = int(r, 2, 10); return { skill: '', text: `${g} × ${e}`, say: `There are ${g} bags with ${e} ${thing} in each. How many altogether?`, answer: String(g * e), input: 'pad' }; }
  const g = pick(r, [2, 3, 4, 5]), e = int(r, 2, 10);
  return { skill: '', text: `${g * e} ÷ ${g}`, say: `${g * e} ${thing} are shared between ${g} friends. How many each?`, answer: String(e), input: 'pad' };
}

// ---------------------------------------------------------------- Year 3 Maths (Ebony-Rose)

const DIGIT_NAMES = ['hundreds', 'tens', 'ones'] as const;

export const YEAR3: Skill[] = [
  { id: 'y3-place', stage: 3, label: 'Place value to 1,000', gen: (r) => { const n = int(r, 101, 999); const s = String(n); const i = int(r, 0, 2); const d = Number(s[i]); const val = d * [100, 10, 1][i]; return { skill: 'y3-place', text: `${n}`, mark: i, ask: `What is the ${DIGIT_NAMES[i]} digit worth?`, say: `In ${n}, what is the ${DIGIT_NAMES[i]} digit worth?`, answer: String(val), input: 'pad', hint: `The ${d} is in the ${DIGIT_NAMES[i]} place, so it is worth ${val}` }; } },
  { id: 'y3-moreless', stage: 3, label: '10 or 100 more or less', gen: (r) => { const n = int(r, 110, 890); const step = pick(r, [10, 100]); const up = r() < 0.5; const ans = up ? n + step : n - step; return { skill: 'y3-moreless', text: `${step} ${up ? 'more' : 'less'} than ${n}`, say: `What is ${step} ${up ? 'more' : 'less'} than ${n}?`, answer: String(ans), input: 'pad' }; } },
  { id: 'y3-count', stage: 3, label: 'Count in 4s, 8s, 50s and 100s', gen: (r) => { const s = pick(r, [4, 8, 50, 100]); const start = s * int(r, 0, 8); const gap = int(r, 1, 3); const seq = [0, 1, 2, 3, 4].map((i) => start + i * s); return { skill: 'y3-count', text: seq.map((v, i) => (i === gap ? '?' : v)).join(', '), ask: `Counting in ${s}s. What is missing?`, say: `Counting in ${s}s. What is missing?`, answer: String(seq[gap]), input: 'pad' }; } },
  { id: 'y3-add', stage: 3, label: 'Add three-digit numbers', gen: (r) => { const a = int(r, 100, 699); const b = pick(r, [int(r, 1, 9), int(r, 1, 9) * 10, int(r, 1, 3) * 100, int(r, 100, 299)]); return { skill: 'y3-add', text: `${a} + ${b}`, say: `What is ${a} add ${b}?`, answer: String(a + b), input: 'pad' }; } },
  { id: 'y3-sub', stage: 3, label: 'Subtract three-digit numbers', gen: (r) => { const a = int(r, 300, 999); const b = pick(r, [int(r, 1, 9), int(r, 1, 9) * 10, int(r, 1, 2) * 100, int(r, 100, a - 100)]); return { skill: 'y3-sub', text: `${a} − ${b}`, say: `What is ${a} subtract ${b}?`, answer: String(a - b), input: 'pad' }; } },
  { id: 'y3-t348', stage: 3, label: '3, 4 and 8 times tables', gen: (r) => tableQ(r, pick(r, [3, 4, 8]), 'y3-t348', false) },
  { id: 'y3-div', stage: 3, label: 'Dividing by 3, 4 and 8', gen: (r) => divQ(r, pick(r, [3, 4, 8]), 'y3-div') },
  { id: 'y3-fracof', stage: 3, label: 'Fractions of amounts', gen: (r) => fracOfQ(r, 'y3-fracof') },
  { id: 'y3-fraceq', stage: 3, label: 'Equivalent fractions', gen: (r) => { const den = pick(r, [2, 3, 4, 5]); const num = int(r, 1, den - 1); const k = int(r, 2, 4); return { skill: 'y3-fraceq', text: `${num}/${den} = ?/${den * k}`, say: `${num} ${fractionWord(den, num)} is the same as how many ${fractionWord(den * k, 2)}?`, answer: String(num * k), input: 'pad', visual: { kind: 'fraction', num, den }, hint: `${den} × ${k} = ${den * k}, so ${num} × ${k} = ${num * k}` }; } },
  { id: 'y3-money', stage: 3, label: 'Money and change', gen: (r) => { const from = pick(r, [100, 200, 500]); const cost = int(r, 3, from / 5 - 1) * 5; const coins: number[] = []; let left = cost; for (const c of [200, 100, 50, 20, 10, 5]) while (left >= c) { coins.push(c); left -= c; } return { skill: 'y3-money', text: `${pounds(from)} − ${pounds(cost)}`, ask: `A comic costs ${pounds(cost)}. You pay with ${pounds(from)}. How much change, in pence?`, say: `A comic costs ${pounds(cost)}. You pay with ${pounds(from)}. How much change, in pence?`, answer: String(from - cost), input: 'pad', visual: { kind: 'coins', pence: coins }, hint: `${from}p − ${cost}p = ${from - cost}p` }; } },
  { id: 'y3-time', stage: 3, label: 'Telling the time', gen: (r) => { const h = int(r, 1, 12); const m = pick(r, [0, 15, 30, 45, int(r, 1, 11) * 5]); const ans = timeWords(h, m); const wrong = new Set<string>(); let guard = 0; while (wrong.size < 3 && guard++ < 60) { const w = timeWords(r() < 0.5 ? h : int(r, 1, 12), r() < 0.5 ? m : pick(r, [0, 15, 30, 45, int(r, 1, 11) * 5])); if (w !== ans) wrong.add(w); } return { skill: 'y3-time', text: '', ask: 'What time does the clock show?', say: 'What time does the clock show?', answer: ans, input: 'choice', choices: shuffle(r, [ans, ...wrong]), visual: { kind: 'clock', h, m } }; } },
  { id: 'y3-roman', stage: 3, label: 'Roman numerals to XII', gen: (r) => { const n = int(r, 1, 12); return { skill: 'y3-roman', text: roman(n), ask: 'Which number is this Roman numeral?', say: `Which number is the Roman numeral ${roman(n).split('').join(' ')}?`, answer: String(n), input: 'pad' }; } },
  { id: 'y3-perimeter', stage: 3, label: 'Perimeter', gen: (r) => { const w = int(r, 2, 12), h = int(r, 2, 9); return { skill: 'y3-perimeter', text: '', ask: 'How far is it all the way round, in centimetres?', say: 'How far is it all the way round this rectangle, in centimetres?', answer: String(2 * (w + h)), input: 'pad', visual: { kind: 'rect', w, h, unit: 'cm' }, hint: `${w} + ${h} + ${w} + ${h} = ${2 * (w + h)}` }; } },
  { id: 'y3-measure', stage: 3, label: 'Length, mass and capacity', gen: (r) => { const [big, small, k] = pick(r, [['m', 'cm', 100], ['kg', 'g', 1000], ['l', 'ml', 1000], ['cm', 'mm', 10]] as const); const n = int(r, 1, 9); const half = k >= 100 && r() < 0.3; const amount = half ? `${n}½` : String(n); const ans = half ? n * k + k / 2 : n * k; return { skill: 'y3-measure', text: `${amount} ${big} = ? ${small}`, say: `How many ${small === 'ml' ? 'millilitres' : small === 'g' ? 'grams' : small === 'cm' ? 'centimetres' : 'millimetres'} are in ${amount} ${big === 'l' ? 'litres' : big === 'kg' ? 'kilograms' : big === 'm' ? 'metres' : 'centimetres'}?`, answer: String(ans), input: 'pad', hint: `1 ${big} = ${k} ${small}` }; } },
  { id: 'y3-word', stage: 3, label: 'Word problems', gen: (r) => wordQ(r, 'y3-word') },
];

const ORDINALS: Record<number, string> = { 2: 'half', 3: 'third', 4: 'quarter', 5: 'fifth', 6: 'sixth', 7: 'seventh', 8: 'eighth', 9: 'ninth', 10: 'tenth', 12: 'twelfth', 15: 'fifteenth', 16: 'sixteenth', 20: 'twentieth' };
/** "third" / "thirds", "half" / "halves": how a fraction is said out loud. */
export function fractionWord(den: number, count: number): string {
  const w = ORDINALS[den] ?? `${den}th`;
  if (count === 1) return w;
  return w === 'half' ? 'halves' : `${w}s`;
}

export function roman(n: number): string {
  const table: [number, string][] = [[10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
  let out = '';
  for (const [v, s] of table) while (n >= v) { out += s; n -= v; }
  return out;
}

export function timeWords(h: number, m: number): string {
  const next = (h % 12) + 1;
  if (m === 0) return `${h} o'clock`;
  if (m === 15) return `quarter past ${h}`;
  if (m === 30) return `half past ${h}`;
  if (m === 45) return `quarter to ${next}`;
  return m < 30 ? `${m} past ${h}` : `${60 - m} to ${next}`;
}

// ---------------------------------------------------------------- the Times Tables area

export interface TablesOpts {
  /** Highest multiplier: 10, or 12 when a grown-up switches it on. */
  upTo?: number;
  /** Dots to count (for the youngest). */
  pictures?: boolean;
  /** Also ask "4 × ? = 28" and "? × 7 = 28". */
  missing?: boolean;
  /** Facts to bring back more often, as "7x4". */
  focus?: string[];
}

export const factKey = (t: number, b: number) => `${t}x${b}`;

/**
 * One question for the Times Tables area. Multiplication only: never any
 * division (that belongs to Number Rocket and Year 3 Maths).
 */
export function tablesQ(r: Rng, tables: number[], o: TablesOpts = {}): Question {
  const upTo = o.upTo ?? 10;
  let t = pick(r, tables.length ? tables : [2]);
  let b = int(r, 1, upTo);
  // Missed facts from these tables come back more often
  const focus = (o.focus ?? []).map((f) => f.split('x').map(Number)).filter(([ft, fb]) => tables.includes(ft) && fb >= 1 && fb <= upTo);
  if (focus.length && r() < 0.35) [t, b] = pick(r, focus);
  const [x, y] = r() < 0.5 ? [t, b] : [b, t];
  const ans = t * b;
  const base = { skill: `tt-${t}`, fact: true, factKey: factKey(t, b), input: 'pad' as const, hint: `${b} lots of ${t} = ${ans}` };
  const pic = o.pictures && ans <= 40 && ans > 0 ? { kind: 'array' as const, rows: Math.min(x, y), cols: Math.max(x, y) } : undefined;
  const form = o.missing ? r() : 1;
  if (form < 0.15) return { ...base, text: `${x} × ? = ${ans}`, say: `${x} times what makes ${ans}?`, answer: String(y), visual: undefined };
  if (form < 0.3) return { ...base, text: `? × ${y} = ${ans}`, say: `What times ${y} makes ${ans}?`, answer: String(x), visual: undefined };
  return { ...base, text: `${x} × ${y}`, say: times(x, y), answer: String(ans), visual: pic };
}

/** The tables a grown-up can show or hide: 1 to 10. */
export const PICKER_TABLES = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

export const TABLE_SKILLS: Skill[] = Array.from({ length: 12 }, (_, i) => i + 1).map((t) => ({ id: `tt-${t}`, stage: 0, label: `${t} times table`, gen: (r: Rng) => tablesQ(r, [t], { missing: true, upTo: 12 }) }));

// ---------------------------------------------------------------- spellings

/** Cleans up a grown-up's typed list: one word or short phrase per line or comma. */
export function parseSpellings(text: string): string[] {
  const out: string[] = [];
  for (const raw of text.split(/[\n,;]+/)) {
    const w = raw.trim().replace(/\s+/g, ' ').replace(/[^\p{L}'\- ]/gu, '').slice(0, 30);
    if (w && !out.some((x) => x.toLowerCase() === w.toLowerCase())) out.push(w);
  }
  return out.slice(0, 30);
}

export function spellingQ(word: string): Question {
  return { skill: `sp-${word.toLowerCase()}`, text: word, say: word, answer: word, input: 'letters' };
}

export const ALL_SKILLS: Skill[] = [...ROCKET, ...YEAR3, ...TABLE_SKILLS];
export const skillById = (id: string) => ALL_SKILLS.find((s) => s.id === id);
/** More skills (Number Rocket's planets) join the list when their module loads. */
export function registerSkills(list: Skill[]): void { for (const s of list) if (!skillById(s.id)) ALL_SKILLS.push(s); }
