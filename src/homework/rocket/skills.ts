/**
 * Number Rocket's planet skills. Year R (nr-) secures numbers to 10 with
 * pictures first and picture answers where reading would get in the way;
 * Year 3 (n3-) builds place value, column methods, estimating and checking,
 * tenths and measuring. Planets also reuse the older skills where they fit, so
 * a child's mastery is shared.
 */
import { fractionWord, int, near, pick, registerSkills, shuffle, type Question, type Rng, type Skill, type Thing, type Visual } from '../questions';
import { shapeName } from './pictures';

/** "1 rock", "3 rocks", "2 more rocks": never "1 rocks". */
const rocks = (n: number, more = ''): string => `${n} ${more ? `${more} ` : ''}${n === 1 ? 'rock' : 'rocks'}`;

/** Answer choices near the answer, kept between lo and hi. */
function nearIn(r: Rng, ans: number, lo: number, hi: number): string[] {
  const set = new Set<number>([ans]);
  for (let guard = 0; set.size < 3 && guard < 100; guard++) { const v = ans + pick(r, [-2, -1, 1, 2]); if (v >= lo && v <= hi) set.add(v); }
  return shuffle(r, [...set].map(String));
}

const NUM_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const COLOURS = ['red', 'blue', 'yellow', 'green', 'purple', 'orange'];

/** Picture choices: the choice text is the answer (read aloud), each with its picture. */
function picChoices(r: Rng, items: { text: string; visual: Visual }[]): Pick<Question, 'choices' | 'choiceVisuals'> {
  const s = shuffle(r, [...items]);
  return { choices: s.map((x) => x.text), choiceVisuals: s.map((x) => x.visual) };
}

// ---------------------------------------------------------------- Year R

const nrCount = (r: Rng): Question => {
  const n = int(r, 1, 10);
  return { skill: 'nr-count', clue: 'Touch each rock once as you count', text: '', say: 'Beep found some moon rocks. How many rocks?', answer: String(n), input: 'choice', choices: nearIn(r, n, 1, 10), visual: { kind: 'rocks', n }, hint: `Touch each rock as you count. There are ${n}` };
};
const nrDice = (r: Rng): Question => {
  const n = int(r, 1, 6);
  return { skill: 'nr-dice', clue: 'Look at the pattern of spots. Have you seen it on a dice?', text: '', say: 'Quick look! How many spots on the dice?', answer: String(n), input: 'choice', choices: nearIn(r, n, 1, 10), visual: { kind: 'dice', n, flash: r() < 0.5 }, hint: n <= 3 ? `You can see ${n} without counting` : `${n} spots, like this on every dice`, fact: true };
};
const nrFrame = (r: Rng): Question => {
  const n = int(r, 1, 10);
  return { skill: 'nr-frame', clue: n > 5 ? 'A full row is 5. Count on from 5' : 'Count the counters in the top row', text: '', say: 'How many counters in the ten frame?', answer: String(n), input: 'choice', choices: nearIn(r, n, 1, 10), visual: { kind: 'tenframe', n }, hint: n > 5 ? `A full row is 5, then ${n - 5} more makes ${n}` : `${n} in the top row` };
};
const nrFingers = (r: Rng): Question => {
  const n = int(r, 1, 10);
  return { skill: 'nr-fingers', clue: n > 5 ? 'One whole hand is 5. Count on from 5' : 'Count each finger that is up', text: '', say: 'Captain Nova holds up some fingers. How many?', answer: String(n), input: 'choice', choices: nearIn(r, n, 1, 10), visual: { kind: 'fingers', n }, hint: n > 5 ? `One whole hand is 5, and ${n - 5} more makes ${n}` : `${n} fingers` };
};
const nrMatch = (r: Rng): Question => {
  const n = int(r, 1, 10);
  const others = new Set<number>();
  while (others.size < 2) { const m = Math.max(1, Math.min(10, n + pick(r, [-2, -1, 1, 2]))); if (m !== n) others.add(m); }
  return { skill: 'nr-match', clue: 'Count the counters in each frame', text: String(n), say: `Find the ten frame with ${n}.`, answer: NUM_WORDS[n], input: 'choice', ...picChoices(r, [n, ...others].map((m) => ({ text: NUM_WORDS[m], visual: { kind: 'tenframe', n: m } }))), hint: `${n} counters` };
};
const nrCombine = (r: Rng): Question => {
  const a = int(r, 1, 6), b = int(r, 1, 10 - a);
  return { skill: 'nr-combine', clue: `Start at ${a} and count on ${b} more`, text: `${a} + ${b}`, say: `${rocks(a)} and ${rocks(b, 'more')}. How many altogether?`, answer: String(a + b), input: 'choice', choices: nearIn(r, a + b, 1, 10), visual: { kind: 'groups', a, b }, hint: `Start at ${a} and count on ${b}: that makes ${a + b}` };
};
const nrOneMore = (r: Rng): Question => {
  const n = int(r, 1, 9);
  return { skill: 'nr-onemore', clue: 'One more is the next number when you count', text: `${n} + 1`, say: `${n === 1 ? 'There is 1 rock' : `There are ${rocks(n)}`}. One more lands! How many now?`, answer: String(n + 1), input: 'choice', choices: nearIn(r, n + 1, 1, 10), visual: { kind: 'groups', a: n, b: 1 }, hint: `One more than ${n} is the next number: ${n + 1}` };
};
const nrBonds5 = (r: Rng): Question => {
  const have = int(r, 0, 5);
  return { skill: 'nr-bonds5', clue: 'Count the empty boxes', text: `${have} + ? = 5`, say: `How many more counters fill the five frame?`, answer: String(5 - have), input: 'choice', choices: nearIn(r, 5 - have, 0, 5), visual: { kind: 'tenframe', n: have, of: 5 }, hint: `Count the empty boxes: ${5 - have}`, fact: true };
};
const nrTakeAway = (r: Rng): Question => {
  const n = int(r, 2, 10), k = int(r, 1, Math.min(4, n - 1));
  return { skill: 'nr-takeaway', clue: 'Count the rocks that are still there', text: `${n} − ${k}`, say: `${rocks(n)}. ${k} ${k === 1 ? "floats" : "float"} away! How many are left?`, answer: String(n - k), input: 'choice', choices: nearIn(r, n - k, 0, 10), visual: { kind: 'rocks', n, gone: k }, hint: `Count the rocks still there: ${n - k}` };
};
const nrOneLess = (r: Rng): Question => {
  const n = int(r, 2, 10);
  return { skill: 'nr-oneless', clue: 'One less is the number before', text: `${n} − 1`, say: `${rocks(n)}. One floats away. How many now?`, answer: String(n - 1), input: 'choice', choices: nearIn(r, n - 1, 0, 10), visual: { kind: 'rocks', n, gone: 1 }, hint: `One less than ${n} is the number before: ${n - 1}` };
};
const nrLost = (r: Rng): Question => {
  const have = int(r, 3, 9);
  return { skill: 'nr-lost', clue: 'Count the empty boxes', text: `${have} + ? = 10`, say: `Beep's box holds 10 rocks, but some are lost. How many are missing?`, answer: String(10 - have), input: 'choice', choices: nearIn(r, 10 - have, 1, 10), visual: { kind: 'tenframe', n: have }, hint: `Count the empty boxes: ${have} and ${10 - have} make 10`, fact: true };
};
function patternOf(r: Rng): { items: string[]; next: string; unit: string[] } {
  const [c1, c2, c3] = shuffle(r, [...COLOURS]).slice(0, 3);
  const shapes = shuffle(r, ['circle', 'square', 'triangle', 'star']);
  const sameShape = r() < 0.5;
  const a = `${c1}-${shapes[0]}`, b = sameShape ? `${c2}-${shapes[0]}` : `${c1}-${shapes[1]}`, c = `${c3}-${shapes[2]}`;
  const unit = pick(r, [[a, b], [a, b], [a, a, b], [a, b, b], [a, b, c]]);
  const len = unit.length === 2 ? int(r, 4, 5) : int(r, 4, 6);
  const items = Array.from({ length: len }, (_, i) => unit[i % unit.length]);
  return { items, next: unit[len % unit.length], unit };
}
const nrPattern = (r: Rng): Question => {
  const p = patternOf(r);
  const options = [...new Set([p.next, ...p.unit, ...shuffle(r, ['red-circle', 'blue-square', 'green-triangle', 'yellow-star'])])].slice(0, 3);
  if (!options.includes(p.next)) options[0] = p.next;
  return { skill: 'nr-pattern', clue: 'Say the pattern out loud. What comes after?', text: '', say: 'Look at the pattern. What comes next?', answer: shapeName(p.next), input: 'choice', visual: { kind: 'pattern', items: p.items }, ...picChoices(r, options.map((code) => ({ text: shapeName(code), visual: { kind: 'shape', code } }))), hint: `The pattern goes ${p.unit.map(shapeName).join(', ')}, then starts again` };
};
const nrLine = (r: Rng): Question => {
  const gap = int(r, 1, 9);
  return { skill: 'nr-line', clue: `Count along: what comes after ${gap - 1}?`, text: '', say: 'Which number is hiding on the number line?', answer: String(gap), input: 'choice', choices: nearIn(r, gap, 0, 10), visual: { kind: 'numberline', min: 0, max: 10, step: 1, labels: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((n) => n !== gap), gap }, hint: `It comes after ${gap - 1} and before ${gap + 1}` };
};
const nrShare = (r: Rng): Question => {
  const each = int(r, 1, 5);
  return { skill: 'nr-share', clue: 'Give one to each alien, then one more each', text: '', say: `Share ${rocks(each * 2)} fairly between 2 aliens. How many does each alien get?`, answer: String(each), input: 'choice', choices: nearIn(r, each, 1, 10), visual: { kind: 'share', total: each * 2, groups: 2 }, hint: `Give one each, then one each again: ${each} each` };
};
const nrDouble = (r: Rng): Question => {
  const n = int(r, 1, 5);
  return { skill: 'nr-double', clue: 'Count both groups together', text: `${n} + ${n}`, say: `Both aliens have ${n} ${n === 1 ? 'rock' : 'rocks'}. How many altogether? That's double ${n}.`, answer: String(n * 2), input: 'choice', choices: nearIn(r, n * 2, 1, 10), visual: { kind: 'groups', a: n, b: n }, hint: `Double ${n} is ${n * 2}`, fact: true };
};
const nrFair = (r: Rng): Question => {
  const a = int(r, 1, 5), fair = r() < 0.5, b = fair ? a : Math.max(1, a + pick(r, [-2, -1, 1, 2]));
  const yes = a === b;
  return { skill: 'nr-fair', clue: 'Count each group. Are they the same?', text: '', say: 'Is it fair? Do both aliens have the same?', answer: yes ? 'Yes' : 'No', input: 'choice', choices: ['Yes', 'No'], visual: { kind: 'groups', a, b }, hint: yes ? `Both have ${a}. That's fair` : `One has ${a} and one has ${b}. Not fair` };
};
const nrSize = (r: Rng): Question => {
  const item = pick(r, ['rocket', 'tower', 'snake'] as const);
  const [c1, c2, c3] = shuffle(r, [...COLOURS]);
  const sizes = shuffle(r, [int(r, 1, 2), int(r, 4, 5), int(r, 7, 8)]);
  const three = r() < 0.5;
  const cols = three ? [c1, c2, c3] : [c1, c2];
  const sz = three ? sizes : sizes.slice(0, 2);
  const big = r() < 0.6;
  const target = cols[sz.indexOf(big ? Math.max(...sz) : Math.min(...sz))];
  const word = item === 'tower' ? (big ? 'tallest' : 'shortest') : item === 'snake' ? (big ? 'longest' : 'shortest') : big ? 'tallest' : 'shortest';
  const word2 = three ? word : { tallest: 'taller', shortest: 'shorter', longest: 'longer' }[word]!;
  return { skill: 'nr-size', clue: item === 'snake' ? 'Look at where each snake ends' : 'Look at the top of each one', text: '', say: `Which ${item} is ${word2}?`, answer: `${target} ${item}`, input: 'choice', ...picChoices(r, cols.map((c, i) => ({ text: `${c} ${item}`, visual: { kind: 'thing', item, colour: c, size: sz[i] } }))), hint: `Look at the ends: the ${target} ${item} is ${word2}` };
};
const nrHeavy = (r: Rng): Question => {
  const [left, right] = shuffle(r, [...COLOURS]).slice(0, 2);
  const heavy = r() < 0.5 ? 'left' : 'right';
  const heavier = r() < 0.6;
  const target = (heavy === 'left') === heavier ? left : right;
  return { skill: 'nr-heavy', clue: 'The heavier crate pulls its side down', text: '', say: `Which crate is ${heavier ? 'heavier' : 'lighter'}?`, answer: `${target} crate`, input: 'choice', visual: { kind: 'balance', left, right, heavy }, choices: [`${left} crate`, `${right} crate`], hint: heavier ? 'The heavier crate pulls its side down' : 'The lighter crate goes up' };
};
const nrShape = (r: Rng): Question => {
  const shapes = shuffle(r, ['circle', 'square', 'triangle', 'star', 'rect']).slice(0, 3);
  const cols = shuffle(r, [...COLOURS]);
  const target = shapes[0];
  const name = target === 'rect' ? 'rectangle' : target;
  return { skill: 'nr-shape', clue: 'Count the sides and corners', text: '', say: `Find the ${name}.`, answer: shapeName(`${cols[0]}-${target}`), input: 'choice', ...picChoices(r, shapes.map((s, i) => ({ text: shapeName(`${cols[i]}-${s}`), visual: { kind: 'shape', code: `${cols[i]}-${s}` } }))), hint: { circle: 'A circle is round all the way', square: 'A square has 4 sides all the same', triangle: 'A triangle has 3 sides', star: 'A star has 5 points', rect: 'A rectangle has 4 sides, two long and two short' }[target] };
};

/** Moon Base: a ten and some more. The more sure of it they are, the more a mixed-up twin (13 and 31) is there to trick them. */
const nrTeens = (r: Rng, level = 3): Question => {
  const more = int(r, 1, 9), n = 10 + more;
  const choices = nearIn(r, n, 11, 19);
  if (level >= 4 && more > 1) choices[choices.findIndex((x) => x !== String(n))] = String(more * 10 + 1);
  return { skill: 'nr-teens', clue: 'One frame is full, and that is ten. Count on from ten', text: '', say: 'Dome the hamster stacks her rocks in tens. How many has she got?', answer: String(n), input: 'choice', choices, visual: { kind: 'tenframe', n, of: 20 }, hint: `10 and ${more} more makes ${n}` };
};
const nrTo20 = (r: Rng): Question => {
  const after = r() < 0.6, n = int(r, 11, 19), ans = after ? n + 1 : n - 1;
  return { skill: 'nr-to20', clue: after ? 'Point to the arrow and hop forward one' : 'Point to the arrow and hop back one', text: '', say: `What number comes ${after ? 'after' : 'before'} ${n}?`, answer: String(ans), input: 'choice', choices: nearIn(r, ans, 10, 20), visual: { kind: 'numberline', min: 10, max: 20, step: 1, labels: Array.from({ length: 11 }, (_, i) => 10 + i).filter((x) => x !== ans), gap: ans, arrow: n }, hint: `Count along: ${after ? `${n}, ${ans}` : `${ans}, ${n}`}` };
};

/** Story Comet: little spoken stories about things a four-year-old knows. Every number is 2 or more, so the words always sound right. */
const NR_ADD: { item?: Thing; say(a: number, b: number): string }[] = [
  { say: (a, b) => `Beep has ${a} rocks. He finds ${b} more. How many rocks now?` },
  { item: 'duck', say: (a, b) => `${a} ducks are on the pond. ${b} more ducks swim over. How many ducks now?` },
  { item: 'car', say: (a, b) => `${a} toy cars are on the rug. You bring ${b} more. How many cars now?` },
  { item: 'apple', say: (a, b) => `You pick ${a} apples. Captain Nova picks ${b} more. How many apples altogether?` },
  { item: 'biscuit', say: (a, b) => `There are ${a} biscuits on the plate. We bake ${b} more. How many biscuits now?` },
  { item: 'fish', say: (a, b) => `${a} fish are by the rock. ${b} more fish swim up. How many fish now?` },
];
const NR_TAKE: { item?: Thing; say(n: number, g: number): string }[] = [
  { item: 'duck', say: (n, g) => `${n} ducks sit on a cardboard fence. ${g} fly away. How many are left?` },
  { item: 'apple', say: (n, g) => `There are ${n} apples in the bowl. We eat ${g}. How many are left?` },
  { item: 'car', say: (n, g) => `${n} cars are in the car park. ${g} drive away. How many are left?` },
  { item: 'biscuit', say: (n, g) => `Beep has ${n} biscuits. He gives ${g} to his friends. How many are left?` },
  { item: 'acorn', say: (n, g) => `A squirrel has ${n} acorns. She hides ${g}. How many are left?` },
  { say: (n, g) => `Captain Nova has ${n} moon rocks. ${g} float away. How many are left?` },
];
export const STORY_COUNT = NR_ADD.length + NR_TAKE.length;
const nrStory = (r: Rng): Question => {
  if (r() < 0.5) {
    const t = pick(r, NR_ADD), a = int(r, 2, 7), b = int(r, 2, 10 - a);
    return { skill: 'nr-story', clue: `Start at ${a} and count on`, text: '', say: t.say(a, b), answer: String(a + b), input: 'choice', choices: nearIn(r, a + b, 1, 10), visual: { kind: 'groups', a, b, item: t.item }, hint: `${a} and ${b} more makes ${a + b}` };
  }
  const t = pick(r, NR_TAKE), n = int(r, 4, 10), gone = int(r, 2, n - 1);
  return { skill: 'nr-story', clue: 'Count the ones that are still there', text: '', say: t.say(n, gone), answer: String(n - gone), input: 'choice', choices: nearIn(r, n - gone, 1, 10), visual: { kind: 'rocks', n, gone, item: t.item }, hint: `${n} take away ${gone} leaves ${n - gone}` };
};

export const NOVA_R: Skill[] = [
  { id: 'nr-count', stage: 1, label: 'Count moon rocks to 10', gen: nrCount },
  { id: 'nr-dice', stage: 1, label: 'Dice patterns (see it at a glance)', gen: nrDice },
  { id: 'nr-frame', stage: 1, label: 'Ten frames', gen: nrFrame },
  { id: 'nr-fingers', stage: 1, label: 'Finger patterns', gen: nrFingers },
  { id: 'nr-match', stage: 1, label: 'Match numerals to amounts', gen: nrMatch },
  { id: 'nr-combine', stage: 1, label: 'Combine two groups', gen: nrCombine },
  { id: 'nr-onemore', stage: 1, label: 'One more (to 10)', gen: nrOneMore },
  { id: 'nr-bonds5', stage: 1, label: 'Fill the five frame', gen: nrBonds5 },
  { id: 'nr-takeaway', stage: 1, label: 'Take away (to 10)', gen: nrTakeAway },
  { id: 'nr-oneless', stage: 1, label: 'One less (to 10)', gen: nrOneLess },
  { id: 'nr-lost', stage: 1, label: 'Missing to make 10', gen: nrLost },
  { id: 'nr-pattern', stage: 1, label: 'Repeating patterns', gen: nrPattern },
  { id: 'nr-line', stage: 1, label: 'Number line to 10', gen: nrLine },
  { id: 'nr-share', stage: 1, label: 'Share fairly between 2', gen: nrShare },
  { id: 'nr-double', stage: 1, label: 'Doubles to 10', gen: nrDouble },
  { id: 'nr-fair', stage: 1, label: 'Equal or not equal', gen: nrFair },
  { id: 'nr-size', stage: 1, label: 'Longer, taller, shorter', gen: nrSize },
  { id: 'nr-heavy', stage: 1, label: 'Heavier and lighter', gen: nrHeavy },
  { id: 'nr-shape', stage: 1, label: 'Name 2-D shapes', gen: nrShape },
  { id: 'nr-teens', stage: 2, label: 'Teen numbers: ten and some more', gen: nrTeens },
  { id: 'nr-to20', stage: 2, label: 'Before and after, 10 to 20', gen: nrTo20 },
  { id: 'nr-story', stage: 1, label: 'Number stories to 10', gen: nrStory },
];

// ---------------------------------------------------------------- Year 3

const n3Partition = (r: Rng): Question => {
  const h = int(r, 1, 9), t = int(r, 0, 9), o = int(r, 0, 9), n = h * 100 + t * 10 + o;
  const form = int(r, 0, 2);
  if (form === 0) return { skill: 'n3-partition', clue: 'Hundreds first, then tens, then ones', text: `${h * 100} + ${t * 10} + ${o}`, ask: 'What number is this?', say: `What is ${h * 100} add ${t * 10} add ${o}?`, answer: String(n), input: 'pad', visual: { kind: 'blocks', hundreds: h, tens: t, ones: o }, hint: `${h} hundreds, ${t} tens and ${o} ones make ${n}` };
  const which = form === 1 ? 'tens' : 'hundreds';
  const ans = which === 'tens' ? t * 10 : h * 100;
  const parts = which === 'tens' ? `${h * 100} + ? + ${o}` : `? + ${t * 10} + ${o}`;
  return { skill: 'n3-partition', clue: 'Hundreds first, then tens, then ones', text: `${n} = ${parts}`, ask: 'What is missing?', say: `${n} is ${which === 'tens' ? `${h * 100}, add what, add ${o}` : `what, add ${t * 10}, add ${o}`}?`, answer: String(ans), input: 'pad', hint: `The ${which === 'tens' ? t : h} in ${n} is worth ${ans}` };
};
const n3Compare = (r: Rng): Question => {
  const base = int(r, 1, 8) * 100;
  const nums = new Set<number>();
  while (nums.size < 3) nums.add(base + int(r, 0, 1) * 100 + int(r, 0, 9) * 10 + int(r, 0, 9));
  const list = shuffle(r, [...nums]);
  const big = r() < 0.5;
  const ans = big ? Math.max(...list) : Math.min(...list);
  return { skill: 'n3-compare', clue: 'Compare the hundreds first, then the tens', text: list.join('   '), ask: `Which is the ${big ? 'largest' : 'smallest'}?`, say: `Which is the ${big ? 'largest' : 'smallest'} number?`, answer: String(ans), input: 'choice', choices: list.map(String), hint: 'Compare the hundreds first, then the tens, then the ones' };
};
const n3Line = (r: Rng): Question => {
  const step = pick(r, [100, 50]);
  const at = step * int(r, 1, 1000 / step - 1);
  const choices = near(r, at / step, 3, 2, 1).map((x) => String(+x * step)).filter((x) => +x < 1000);
  const uniq = [...new Set([String(at), ...choices])].slice(0, 3);
  while (uniq.length < 3) { const v = String(step * int(r, 1, 1000 / step - 1)); if (!uniq.includes(v)) uniq.push(v); }
  return { skill: 'n3-line', clue: 'Count the marks from the start, or back from the middle', text: '', ask: 'Which number is the arrow pointing to?', say: 'Which number is the arrow pointing to?', answer: String(at), input: 'choice', choices: shuffle(r, uniq), visual: { kind: 'numberline', min: 0, max: 1000, step, labels: [0, 500, 1000], arrow: at }, hint: `Each mark is ${step}. Count on from 0 or back from 500` };
};
const n3ColAdd = (r: Rng): Question => {
  const a = int(r, 120, 599), b = int(r, 105, 399);
  return { skill: 'n3-coladd', clue: 'Ones first. If they make 10 or more, carry a ten', text: `${a} + ${b}`, ask: 'Add in columns: ones first.', say: `Add ${a} and ${b}. Start with the ones.`, answer: String(a + b), input: 'pad', visual: { kind: 'column', a, b, op: '+' }, hint: `Ones ${a % 10} + ${b % 10}, then tens, then hundreds: ${a + b}` };
};
const n3Estimate = (r: Rng): Question => {
  const a = int(r, 11, 69) * 10 + int(r, 0, 9), b = int(r, 11, 39) * 10 + int(r, 0, 9);
  const ra = Math.round(a / 100) * 100, rb = Math.round(b / 100) * 100, est = ra + rb;
  const choices = shuffle(r, [est, est - 100, est + 100, est + 200].filter((x) => x > 0).map(String)).slice(0, 3);
  if (!choices.includes(String(est))) choices[0] = String(est);
  return { skill: 'n3-estimate', clue: 'Round each number to the nearest 100 first', text: `${a} + ${b} ≈ ?`, ask: 'Estimate: round each number to the nearest 100, then add.', say: `Estimate ${a} add ${b}. Round to the nearest hundred.`, answer: String(est), input: 'choice', choices, hint: `${a} is about ${ra}, ${b} is about ${rb}, so about ${est}` };
};
const n3Crystals = (r: Rng): Question => {
  const need = int(r, 150, 950), have = int(r, 40, need - 20);
  return { skill: 'n3-crystals', clue: 'Count on from what it has to what it needs, or subtract', text: `${have} + ? = ${need}`, ask: `The space station needs ${need} energy crystals. It has ${have}. How many more does it need?`, say: `The space station needs ${need} energy crystals. It has ${have}. How many more?`, answer: String(need - have), input: 'pad', hint: `${need} − ${have} = ${need - have}. Check: ${have} + ${need - have} = ${need}` };
};
const n3ColSub = (r: Rng): Question => {
  let a = int(r, 300, 989);
  // No zero in the tens, so an exchange never has to reach past the tens (that comes later)
  if (Math.floor(a / 10) % 10 === 0) a += 10;
  const b = int(r, 102, a - 100);
  return { skill: 'n3-colsub', clue: 'Ones first. If the top digit is smaller, exchange a ten', text: `${a} − ${b}`, ask: 'Subtract in columns: ones first.', say: `Subtract ${b} from ${a}. Start with the ones.`, answer: String(a - b), input: 'pad', visual: { kind: 'column', a, b, op: '−' }, hint: `Ones first. If the top digit is smaller, exchange a ten. ${a} − ${b} = ${a - b}` };
};
const n3Check = (r: Rng): Question => {
  const a = int(r, 300, 900), b = int(r, 100, a - 100), c = a - b;
  const right = `${c} + ${b}`;
  return { skill: 'n3-check', clue: 'Adding undoes subtracting', text: `${a} − ${b} = ${c}`, ask: 'Which sum checks this answer?', say: `${a} subtract ${b} is ${c}. Which sum checks it?`, answer: right, input: 'choice', choices: shuffle(r, [right, `${c} − ${b}`, `${a} + ${b}`]), hint: `Adding is the opposite of subtracting: ${c} + ${b} = ${a}` };
};
const n3Missing = (r: Rng): Question => {
  const b = int(r, 1, 4) * 100 + int(r, 0, 9) * 10, c = int(r, 100, 500);
  return { skill: 'n3-missing', clue: 'Work backwards: add instead of taking away', text: `? − ${b} = ${c}`, ask: 'What is the missing number?', say: `What number, take away ${b}, leaves ${c}?`, answer: String(b + c), input: 'pad', hint: `Work backwards: ${c} + ${b} = ${b + c}` };
};
const n3Rule = (r: Rng): Question => {
  const step = pick(r, [3, 4, 8, 50, 100]);
  const down = r() < 0.3;
  const start = down ? step * int(r, 6, 12) : step * int(r, 0, 6);
  const seq = [0, 1, 2, 3].map((i) => start + (down ? -i : i) * step);
  const right = `${down ? 'take away' : 'add'} ${step}`;
  const same = down ? 'take away' : 'add', flip = down ? 'add' : 'take away';
  const alt = { 3: 4, 4: 8, 8: 4, 50: 100, 100: 50 }[step]!;
  const others = shuffle(r, [...new Set([`${flip} ${step}`, `${same} ${alt}`, `${same} ${step * 2}`])].filter((x) => x !== right)).slice(0, 2);
  return { skill: 'n3-rule', clue: `Find the difference between ${seq[0]} and ${seq[1]}`, text: seq.join(', '), ask: 'What is the rule?', say: `${seq.join(', ')}. What is the rule?`, answer: right, input: 'choice', choices: shuffle(r, [right, ...others]), hint: `${seq[0]} to ${seq[1]} is ${down ? 'down' : 'up'} ${step}` };
};
const n3Scale = (r: Rng): Question => {
  const t = pick(r, [2, 3, 4, 5, 8]), b = int(r, 2, 9);
  const tens = r() < 0.5;
  const [x, y] = tens ? [t * 10, b] : [t, b * 10];
  return { skill: 'n3-scale', clue: `What is ${t} × ${b}? Now make it ten times bigger`, text: `${x} × ${y}`, ask: `${t} × ${b} = ${t * b}. So what is ${x} × ${y}?`, say: `${t} times ${b} is ${t * b}. So what is ${x} times ${y}?`, answer: String(x * y), input: 'pad', hint: `Ten times bigger: ${t * b} × 10 = ${x * y}` };
};
const n3Tenths = (r: Rng): Question => {
  const n = int(r, 1, 9);
  const opts = shuffle(r, [n, n === 9 ? 7 : n + 1, n === 1 ? 3 : n - 1]).map((k) => `${k}/10`);
  return { skill: 'n3-tenths', clue: 'Count the shaded parts. How many parts are there altogether?', text: '', ask: 'What fraction is shaded?', say: 'What fraction of the bar is shaded?', answer: `${n}/10`, input: 'choice', choices: [...new Set(opts)].length === 3 ? opts : [`${n}/10`, `${n === 9 ? 8 : n + 1}/10`], visual: { kind: 'fraction', num: n, den: 10 }, hint: `The bar has 10 equal parts and ${n} are shaded: ${n}/10` };
};
const n3CompFrac = (r: Rng): Question => {
  const [d1, d2] = shuffle(r, [2, 3, 4, 5, 8, 10]).slice(0, 2);
  const big = r() < 0.5;
  const ans = big ? Math.min(d1, d2) : Math.max(d1, d2);
  return { skill: 'n3-compfrac', clue: 'More parts means each part is smaller', text: `1/${d1}   1/${d2}`, ask: `Which is ${big ? 'bigger' : 'smaller'}?`, say: `Which is ${big ? 'bigger' : 'smaller'}: one ${fractionWord(d1, 1)} or one ${fractionWord(d2, 1)}?`, answer: `1/${ans}`, input: 'choice', choices: [`1/${d1}`, `1/${d2}`], visual: { kind: 'fractions', list: [[1, d1], [1, d2]] }, hint: 'The more parts you cut, the smaller each part is' };
};
const n3Ruler = (r: Rng): Question => {
  const max = pick(r, [10, 15]);
  const length = int(r, 3, max - 1);
  return { skill: 'n3-ruler', clue: 'Start at 0. Where does the point end?', text: '', ask: 'How long is the pencil, in centimetres?', say: 'How long is the pencil, in centimetres?', answer: String(length), input: 'pad', visual: { kind: 'ruler', length, max }, hint: `It starts at 0 and ends at ${length}, so it is ${length} cm` };
};

/** Moon Base: sums in your head. Up to level 3 only one digit changes; from level 4 it crosses into the next ten or hundred. */
const n3Mental = (r: Rng, level = 3): Question => {
  const cross = level >= 4 && r() < 0.7;
  for (;;) {
    const a = int(r, 110, 989), p = pick(r, cross ? [1, 10] : [1, 10, 100]), add = r() < 0.55;
    const d = Math.floor(a / p) % 10, k = int(r, cross ? 2 : 1, 9), b = k * p, ans = add ? a + b : a - b;
    if (ans < 100 || ans > 999 || d === 0 || cross !== (add ? d + k > 10 : k > d) || (add && d + k === 10)) continue;
    const name = { 1: 'ones', 10: 'tens', 100: 'hundreds' }[p]!, one = name.slice(0, -1), op = add ? '+' : '−';
    const some = (n: number) => `${n} ${n === 1 ? one : name}`;
    const hop = (add ? 10 - d : d) * p, mid = add ? a + hop : a - hop;
    return {
      skill: 'n3-mental', clue: cross ? `Which digits change? Jump to the ${p === 1 ? 'nearest ten' : 'nearest hundred'} first` : 'Which digit changes?', text: `${a} ${op} ${b}`,
      say: `Do it in your head: ${a} ${add ? 'add' : 'take away'} ${b}.`, answer: String(ans), input: 'pad',
      visual: { kind: 'blocks', hundreds: Math.floor(a / 100), tens: Math.floor(a / 10) % 10, ones: a % 10 },
      hint: cross ? `${a} ${op} ${hop} = ${mid}, then ${mid} ${op} ${b - hop} = ${ans}` : `Only the ${name} change. ${some(d)} ${add ? 'and' : 'take away'} ${some(k)} ${add ? 'make' : 'leaves'} ${some(add ? d + k : d - k)}: ${ans}`,
    };
  }
};
/** Bond Belt: the partner that makes 100 or 1,000, in two hops. */
const n3Bonds100 = (r: Rng): Question => {
  const big = r() < 0.5, total = big ? 1000 : 100, ten = total / 10, unit = total / 20;
  const a = int(r, 1, 19) * unit, next = Math.ceil(a / ten) * ten, ans = total - a, two = next !== a && next !== total;
  const min = Math.floor(a / ten) * ten, near10 = ((next - a) / (total - min)) * 548 > 52 && ((total - next) / (total - min)) * 548 > 60;
  const choices = nearIn(r, ans / unit, 1, 19).map((x) => String(Number(x) * unit));
  return {
    skill: 'n3-bonds100', clue: two ? `Jump to the next ${big ? 'hundred' : 'ten'} first` : `Count on in ${big ? 'hundreds' : 'tens'}`, text: `? + ${a} = ${total}`, say: `What goes with ${a} to make ${total}?`,
    answer: String(ans), input: 'choice', choices, visual: { kind: 'numberline', min, max: total, step: ten, labels: [a, ...(two && near10 ? [next] : []), total], jumps: two ? [a, next, total] : [a, total] },
    hint: two ? `${a} + ${next - a} = ${next}, and ${next} + ${total - next} = ${total}. ${next - a} + ${total - next} = ${ans}` : `${a} + ${ans} = ${total}`,
  };
};
/** Story Comet: two things happen, one after the other. */
type Story2 = (a: number, b: number, c: number) => string;
const STORIES: { ops: '+−' | '−+' | '++'; tell: Story2[] }[] = [
  { ops: '+−', tell: [
    (a, b, c) => `The crew packs ${a} snacks, then ${b} more. They eat ${c}. How many are left?`,
    (a, b, c) => `A library has ${a} books. It buys ${b} more, then lends out ${c}. How many books are on the shelves?`,
    (a, b, c) => `${a} people are on a train. ${b} get on, then ${c} get off. How many are on the train now?`,
    (a, b, c) => `Ali has ${a} stickers. A friend gives Ali ${b} more. Then Ali swaps ${c} away. How many stickers now?`,
    (a, b, c) => `A baker makes ${a} rolls, then another ${b}. The shop sells ${c}. How many rolls are left?`,
  ] },
  { ops: '−+', tell: [
    (a, b, c) => `The fuel tank holds ${a} litres. The rocket uses ${b} litres, then ${c} litres are put back. How much fuel is there now?`,
    (a, b, c) => `There are ${a} seats free at a show. ${b} are taken, then ${c} people cancel. How many seats are free now?`,
    (a, b, c) => `A farm has ${a} eggs. It sells ${b}, then collects ${c} more. How many eggs are there now?`,
    (a, b, c) => `Beep has ${a} bolts. He uses ${b} to mend a robot, then finds ${c} in a drawer. How many bolts now?`,
    (a, b, c) => `${a} children are in the park. ${b} go home, then ${c} arrive. How many children are there now?`,
  ] },
  { ops: '++', tell: [
    (a, b, c) => `Captain Nova flies ${a} km, then ${b} km, then ${c} km. How far is that altogether?`,
    (a, b, c) => `A museum has ${a} visitors on Friday, ${b} on Saturday and ${c} on Sunday. How many visitors altogether?`,
    (a, b, c) => `A box has ${a} red bricks, ${b} blue bricks and ${c} yellow bricks. How many bricks altogether?`,
    (a, b, c) => `Mia reads ${a} pages in May, ${b} in June and ${c} in July. How many pages altogether?`,
    (a, b, c) => `The comet passes ${a} stars, then ${b} more, then another ${c}. How many stars does it pass?`,
  ] },
];
export const TWOSTEP_COUNT = STORIES.reduce((n, s) => n + s.tell.length, 0);
const n3TwoStep = (r: Rng): Question => {
  const { ops, tell } = pick(r, STORIES);
  const a = ops === '−+' ? int(r, 250, 780) : int(r, 105, 390), b = int(r, 3, 25) * 10;
  const mid = ops === '−+' ? a - Math.min(b, a - 100) : a + b, bb = Math.abs(mid - a);
  const c = ops === '+−' ? int(r, 21, Math.min(190, mid - 20)) : int(r, 21, 199), ans = ops === '+−' ? mid - c : mid + c;
  const said = pick(r, tell)(a, bb, c);
  return { skill: 'n3-twostep', clue: 'What happens first? Then what?', text: '', ask: said, say: said, answer: String(ans), input: 'pad', hint: `First ${a} ${ops[0]} ${bb} = ${mid}. Then ${mid} ${ops[1]} ${c} = ${ans}` };
};

export const NOVA_3: Skill[] = [
  { id: 'n3-partition', stage: 3, label: 'Partition three-digit numbers', gen: n3Partition },
  { id: 'n3-compare', stage: 3, label: 'Compare and order to 1,000', gen: n3Compare },
  { id: 'n3-line', stage: 3, label: 'Number lines to 1,000', gen: n3Line },
  { id: 'n3-coladd', stage: 3, label: 'Column addition', gen: n3ColAdd },
  { id: 'n3-estimate', stage: 3, label: 'Estimate answers', gen: n3Estimate },
  { id: 'n3-crystals', stage: 3, label: 'How many more? (missing number problems)', gen: n3Crystals },
  { id: 'n3-colsub', stage: 3, label: 'Column subtraction', gen: n3ColSub },
  { id: 'n3-check', stage: 3, label: 'Check with the inverse', gen: n3Check },
  { id: 'n3-missing', stage: 3, label: 'Missing number subtraction', gen: n3Missing },
  { id: 'n3-rule', stage: 3, label: 'Find the rule in a sequence', gen: n3Rule },
  { id: 'n3-scale', stage: 3, label: 'Use facts ten times bigger', gen: n3Scale },
  { id: 'n3-tenths', stage: 3, label: 'Tenths', gen: n3Tenths },
  { id: 'n3-compfrac', stage: 3, label: 'Compare unit fractions', gen: n3CompFrac },
  { id: 'n3-ruler', stage: 3, label: 'Measure with a ruler', gen: n3Ruler },
  { id: 'n3-mental', stage: 3, label: 'Mental maths: ones, tens and hundreds', gen: n3Mental },
  { id: 'n3-bonds100', stage: 3, label: 'Bonds to 100 and 1,000', gen: n3Bonds100 },
  { id: 'n3-twostep', stage: 3, label: 'Two-step stories', gen: n3TwoStep },
];

registerSkills([...NOVA_R, ...NOVA_3]);
