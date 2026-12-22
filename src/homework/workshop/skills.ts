/**
 * The Times Tables workshop's machine skills.
 *
 * Year R (twr-) builds the foundations with pictures and no memorising: pairs,
 * equal groups, doubling, halving, fair sharing, "twice as many", odd and even,
 * and counting in 2s, 5s and 10s. Year 3 (tw3-) connects groups, repeated addition,
 * multiplication and division for the 2, 3, 4, 5, 8 and 10 tables: arrays and
 * turning them round, doubling and halving, division facts, missing numbers
 * and factory orders (word problems).
 *
 * Every question has a clue that helps without giving the answer away.
 */
import { int, pick, registerSkills, shuffle, type Question, type Rng, type Skill } from '../questions';

/** Number choices near the answer in steps (so wrong answers are believable), kept between lo and hi. */
function nearStep(r: Rng, ans: number, step: number, lo: number, hi: number, n = 3): string[] {
  const set = new Set<number>([ans]);
  for (let guard = 0; set.size < n && guard < 100; guard++) { const v = ans + pick(r, [-2, -1, 1, 2]) * step; if (v >= lo && v <= hi) set.add(v); }
  return shuffle(r, [...set].map(String));
}
const ITEMS = ['cog', 'bolt'] as const;
const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

// ---------------------------------------------------------------- Year R

const twrPairs = (r: Rng): Question => {
  const n = int(r, 2, 5);
  return { skill: 'twr-pairs', clue: 'Every robot has 2 wheels. Count them in twos', text: '', say: `Cog is fitting wheels. These ${n} robots each need 2 wheels. How many wheels?`, answer: String(n * 2), input: 'choice', choices: nearStep(r, n * 2, 2, 2, 10), visual: { kind: 'boxes', counts: Array(n).fill(2), item: 'wheel' }, hint: `Count in twos: ${Array.from({ length: n }, (_, i) => (i + 1) * 2).join(', ')}` };
};
const twrGroups = (r: Rng): Question => {
  const boxes = int(r, 2, 3), each = int(r, 1, boxes === 2 ? 5 : 3), item = pick(r, ITEMS);
  return { skill: 'twr-groups', clue: `Every box has the same. Count every ${item}, box by box`, text: '', say: `${boxes} boxes with ${plural(each, item)} in each. How many ${item}s altogether?`, answer: String(boxes * each), input: 'choice', choices: nearStep(r, boxes * each, 1, 1, 10), visual: { kind: 'boxes', counts: Array(boxes).fill(each), item }, hint: `${Array(boxes).fill(each).join(' + ')} = ${boxes * each}` };
};
const twrEqual = (r: Rng): Question => {
  const boxes = int(r, 2, 3), each = int(r, 1, 4), same = r() < 0.5, item = pick(r, ITEMS);
  const counts = Array(boxes).fill(each);
  if (!same) { const k = int(r, 0, boxes - 1); counts[k] = each + pick(r, each > 1 ? [-1, 1] : [1, 2]); }
  return { skill: 'twr-equal', clue: 'Count each box. Do they all have the same?', text: '', say: 'Are these equal groups? Does every box have the same?', answer: same ? 'Yes' : 'No', input: 'choice', choices: ['Yes', 'No'], visual: { kind: 'boxes', counts, item }, hint: same ? `Every box has ${each}. They are equal` : `The boxes have ${counts.join(', ')}. Not equal` };
};
const twrDouble = (r: Rng): Question => {
  const n = int(r, 1, 5), item = pick(r, ITEMS);
  return { skill: 'twr-double', clue: 'The Doubler makes another box the same. Count both boxes', text: `${n} + ${n}`, say: `The Doubler machine doubles ${plural(n, item)}. How many now?`, answer: String(n * 2), input: 'choice', choices: nearStep(r, n * 2, 1, 1, 10), visual: { kind: 'boxes', counts: [n, n], item }, hint: `Double ${n} is ${n * 2}`, fact: true };
};
const twrShare = (r: Rng): Question => {
  const g = pick(r, [2, 2, 3]), each = int(r, 1, g === 2 ? 5 : 3);
  return { skill: 'twr-share', clue: 'Give one to each box, then one more each, until they are all gone', text: '', say: `Share ${each * g} bolts fairly into ${g} boxes. How many in each box?`, answer: String(each), input: 'choice', choices: nearStep(r, each, 1, 1, 10), visual: { kind: 'share', total: each * g, groups: g }, hint: `One each, again and again: ${each} in each box` };
};
const twrTwice = (r: Rng): Question => {
  const n = int(r, 1, 5), item = pick(r, ITEMS);
  return { skill: 'twr-twice', clue: `Twice as many means the same again. Count ${n}, then ${n} more`, text: '', say: `Tilly has ${plural(n, item)}. Cog has twice as many. How many does Cog have?`, answer: String(n * 2), input: 'choice', choices: nearStep(r, n * 2, 1, 1, 10), visual: { kind: 'boxes', counts: [n, n * 2], item, hide: 1 }, hint: `Twice ${n} is ${n} and ${n} more: ${n * 2}` };
};
const twrCount = (r: Rng): Question => {
  const step = pick(r, [2, 2, 5, 10]);
  const max = step * 10;
  const gap = step * int(r, 2, 9);
  const labels = Array.from({ length: 11 }, (_, i) => i * step).filter((n) => n !== gap);
  return { skill: 'twr-count', clue: `Count in ${step}s along the belt. What comes after ${gap - step}?`, text: '', say: `The pattern belt counts in ${step}s. Which number is missing?`, answer: String(gap), input: 'choice', choices: nearStep(r, gap, step, step, max - step), visual: { kind: 'numberline', min: 0, max, step, labels, gap }, hint: `Counting in ${step}s: ${gap - step}, ${gap}, ${gap + step}` };
};

/** Pictures of what the words mean, so nobody has to read them: one sock left over, or all in pairs. */
const LEFT_OVER = { kind: 'socks' as const, n: 3, paired: true }, ALL_PAIRS = { kind: 'socks' as const, n: 4, paired: true };
const twrOddEven = (r: Rng): Question => {
  const n = int(r, 2, 10), odd = n % 2 === 1, pairs = Math.floor(n / 2), asks = r() < 0.5;
  return {
    skill: 'twr-oddeven', clue: 'Put the socks in twos. Does every sock get a partner?', text: '',
    say: asks ? 'Look at the socks on the line. Is there a sock with no partner?' : `${n} socks. One left over is odd. All in pairs is even. Which is it?`,
    answer: asks ? (odd ? 'Yes' : 'No') : odd ? 'Odd' : 'Even', input: 'choice', choices: asks ? ['Yes', 'No'] : ['Odd', 'Even'], choiceVisuals: [LEFT_OVER, ALL_PAIRS],
    visual: { kind: 'socks', n }, hint: odd ? `${plural(pairs, 'pair')} and 1 left over. ${n} is odd` : `${plural(pairs, 'pair')} and none left over. ${n} is even`,
  };
};
const twrFamily = (r: Rng): Question => {
  const n = int(r, 1, 5), item = pick(r, ITEMS), visual = { kind: 'boxes' as const, counts: [n, n], item };
  if (r() < 0.6) return { skill: 'twr-family', clue: 'The two boxes are the same. Count what is in just one box', text: '', say: `Double ${n} is ${n * 2}. So half of ${n * 2} is...?`, answer: String(n), input: 'choice', choices: nearStep(r, n, 1, 1, 10), visual, hint: `Half of ${n * 2} is ${n}. Double ${n} is ${n * 2}` };
  return { skill: 'twr-family', clue: 'Put the two boxes back together. Count them all', text: '', say: `Half of ${n * 2} is ${n}. So double ${n} is...?`, answer: String(n * 2), input: 'choice', choices: nearStep(r, n * 2, 1, 1, 10), visual, hint: `Double ${n} is ${n * 2}. Half of ${n * 2} is ${n}` };
};

export const WORKSHOP_R: Skill[] = [
  { id: 'twr-pairs', stage: 1, label: 'Count in pairs', gen: twrPairs },
  { id: 'twr-groups', stage: 1, label: 'Equal groups', gen: twrGroups },
  { id: 'twr-equal', stage: 1, label: 'Equal or not equal groups', gen: twrEqual },
  { id: 'twr-double', stage: 1, label: 'Doubling to 10', gen: twrDouble },
  { id: 'twr-share', stage: 1, label: 'Sharing fairly', gen: twrShare },
  { id: 'twr-twice', stage: 1, label: 'Twice as many', gen: twrTwice },
  { id: 'twr-count', stage: 1, label: 'Count in 2s, 5s and 10s', gen: twrCount },
  { id: 'twr-oddeven', stage: 1, label: 'Odd and even', gen: twrOddEven },
  { id: 'twr-family', stage: 1, label: 'Doubles and halves together', gen: twrFamily },
];

// ---------------------------------------------------------------- Year 3

const Y3_TABLES = [2, 3, 4, 5, 8, 10];
/** A fact from the tables (the two numbers differ, so a clue naming one never names the answer). */
const fact = (r: Rng, tables = Y3_TABLES) => { const t = pick(r, tables); let b = int(r, 2, 10); if (b === t) b = b === 10 ? 9 : b + 1; return { t, b }; };

const tw3Groups = (r: Rng): Question => {
  const { t, b } = { t: pick(r, [2, 3, 4, 5]), b: int(r, 2, 5) };
  const item = pick(r, ITEMS);
  const kind = int(r, 0, 2);
  const visual = { kind: 'boxes' as const, counts: Array(b).fill(t), item };
  if (kind === 0) return { skill: 'tw3-groups', clue: `${b} boxes, ${t} in each. Count in ${t}s`, text: '', ask: `${b} boxes of ${t} ${item}s. How many ${item}s?`, say: `${b} boxes of ${t} ${item}s. How many ${item}s altogether?`, answer: String(b * t), input: 'pad', visual, hint: `${b} × ${t} = ${b * t}` };
  const add = Array(b).fill(t).join(' + ');
  if (kind === 1) {
    const wrong = shuffle(r, [...new Set([Array(t).fill(b + 1).join(' + '), Array(b + 1).fill(t).join(' + '), Array(b).fill(t + 1).join(' + '), Array(b - 1).fill(t).join(' + ')])].filter((x) => x !== add)).slice(0, 2);
    return { skill: 'tw3-groups', clue: 'How many boxes? How many in each box?', text: '', ask: 'Which adding sum matches the boxes?', say: 'Which adding sum matches the boxes?', answer: add, input: 'choice', choices: shuffle(r, [add, ...wrong]), visual, hint: `${b} boxes of ${t}: ${add}` };
  }
  const right = `${b} × ${t}`;
  const wrong = shuffle(r, [...new Set([`${b} + ${t}`, `${b + 1} × ${t}`, `${b} × ${t + 1}`])].filter((x) => x !== right)).slice(0, 2);
  return { skill: 'tw3-groups', clue: 'Count the boxes first, then what is in one box', text: '', ask: `${add}. Which multiplication is the same?`, say: `${add}. Which multiplication is the same?`, answer: right, input: 'choice', choices: shuffle(r, [right, ...wrong]), visual, hint: `${b} lots of ${t} is ${right}` };
};
const tw3Array = (r: Rng): Question => {
  const rows = int(r, 2, 5), cols = pick(r, [2, 3, 4, 5, 8].filter((c) => c !== rows));
  if (r() < 0.5) {
    const right = `${rows} × ${cols} and ${cols} × ${rows}`;
    const wrong = shuffle(r, [`${rows} + ${cols} and ${cols} + ${rows}`, `${rows} × ${cols + 1} and ${cols + 1} × ${rows}`, `${rows + 1} × ${cols} and ${cols} × ${rows + 1}`]).slice(0, 2);
    return { skill: 'tw3-array', clue: 'Count the rows, then how many in one row', text: '', ask: 'Which two multiplications match the array?', say: 'Which two multiplications match this array?', answer: right, input: 'choice', choices: shuffle(r, [right, ...wrong]), visual: { kind: 'array', rows, cols }, hint: `${rows} rows of ${cols}, or ${cols} columns of ${rows}` };
  }
  const { t, b } = fact(r);
  return { skill: 'tw3-array', clue: 'Turn the array round. Is the answer the same?', text: `${t} × ${b} = ${t * b}`, ask: `${t} × ${b} = ${t * b}. So what is ${b} × ${t}?`, say: `${t} times ${b} is ${t * b}. So what is ${b} times ${t}?`, answer: String(t * b), input: 'pad', hint: `Turning it round gives the same answer: ${t * b}` };
};
const tw3Double = (r: Rng): Question => {
  const b = int(r, 2, 10);
  const k = int(r, 0, 2);
  if (k === 0) { const [a, c] = pick(r, [[2, 4], [4, 8]]); return { skill: 'tw3-double', clue: `${c} is double ${a}. So double the answer`, text: `${a} × ${b} = ${a * b}`, ask: `${a} × ${b} = ${a * b}. So what is ${c} × ${b}?`, say: `${a} times ${b} is ${a * b}. So what is ${c} times ${b}?`, answer: String(c * b), input: 'pad', hint: `Double ${a * b} is ${c * b}` }; }
  if (k === 1) { const n = int(r, 6, 40); return { skill: 'tw3-double', clue: 'Double the tens, double the ones, then add them', text: `double ${n}`, ask: `What is double ${n}?`, say: `What is double ${n}?`, answer: String(n * 2), input: 'pad', hint: `${n} + ${n} = ${n * 2}` }; }
  const n = int(r, 3, 25) * 2;
  return { skill: 'tw3-double', clue: 'Half the tens, half the ones, then add them', text: `half of ${n}`, ask: `What is half of ${n}?`, say: `What is half of ${n}?`, answer: String(n / 2), input: 'pad', hint: `${n / 2} + ${n / 2} = ${n}` };
};
const tw3Split = (r: Rng): Question => {
  const { t, b } = fact(r);
  if (r() < 0.5) return { skill: 'tw3-split', clue: `How many ${t}s make ${t * b}? Count in ${t}s`, text: `${t * b} ÷ ${t}`, say: `What is ${t * b} divided by ${t}?`, answer: String(b), input: 'pad', visual: t * b <= 24 ? { kind: 'share', total: t * b, groups: t } : undefined, hint: `${b} × ${t} = ${t * b}, so ${t * b} ÷ ${t} = ${b}`, fact: true };
  return { skill: 'tw3-split', clue: `Think: how many lots of ${t} make ${t * b}?`, text: `${t * b} ÷ ${t}`, ask: `The Splitter packs ${t * b} bolts into boxes of ${t}. How many boxes?`, say: `The Splitter packs ${t * b} bolts into boxes of ${t}. How many boxes does it fill?`, answer: String(b), input: 'pad', hint: `${b} boxes of ${t} is ${t * b}` };
};
const tw3Dial = (r: Rng): Question => {
  const { t, b } = fact(r);
  const k = int(r, 0, 2);
  if (k === 0) return { skill: 'tw3-dial', clue: `Count in ${t}s until you reach ${t * b}`, text: `? × ${t} = ${t * b}`, ask: 'What is the missing number on the dial?', say: `What number, times ${t}, makes ${t * b}?`, answer: String(b), input: 'pad', hint: `${b} × ${t} = ${t * b}` };
  if (k === 1) return { skill: 'tw3-dial', clue: `Use division: ${t * b} shared into ${b}`, text: `${b} × ? = ${t * b}`, ask: 'What is the missing number on the dial?', say: `${b} times what makes ${t * b}?`, answer: String(t), input: 'pad', hint: `${b} × ${t} = ${t * b}` };
  return { skill: 'tw3-dial', clue: 'Work backwards: multiply instead of dividing', text: `? ÷ ${t} = ${b}`, ask: 'What is the missing number on the dial?', say: `What number, divided by ${t}, makes ${b}?`, answer: String(t * b), input: 'pad', hint: `${b} × ${t} = ${t * b}` };
};
const ORDERS: ((r: Rng) => Question)[] = [
  (r) => { const n = int(r, 2, 9); return { skill: 'tw3-orders', clue: 'Each robot needs 4. How many lots of 4?', text: '', ask: `Each robot needs 4 wheels. How many wheels for ${n} robots?`, say: `Each robot needs 4 wheels. How many wheels for ${n} robots?`, answer: String(n * 4), input: 'pad', hint: `${n} × 4 = ${n * 4}` }; },
  (r) => { const { t, b } = fact(r, [3, 4, 5, 8, 10]); return { skill: 'tw3-orders', clue: `Share ${t * b} into ${t} equal boxes`, text: '', ask: `${t * b} springs are shared equally into ${t} boxes. How many in each box?`, say: `${t * b} springs are shared equally into ${t} boxes. How many in each box?`, answer: String(b), input: 'pad', hint: `${t * b} ÷ ${t} = ${b}` }; },
  (r) => { const { t, b } = fact(r, [3, 4, 8]); return { skill: 'tw3-orders', clue: `How many lots of ${t}?`, text: '', ask: `A crate holds ${t} cogs. Tilly fills ${b} crates. How many cogs is that?`, say: `A crate holds ${t} cogs. Tilly fills ${b} crates. How many cogs is that?`, answer: String(t * b), input: 'pad', hint: `${b} × ${t} = ${t * b}` }; },
  (r) => { const a = int(r, 2, 9), k = pick(r, [2, 3, 4, 5]); return { skill: 'tw3-orders', clue: `${k} times as tall means ${k} lots of ${a}`, text: '', ask: `A small robot is ${a} cm tall. A big robot is ${k} times as tall. How tall is the big robot, in cm?`, say: `A small robot is ${a} centimetres tall. A big robot is ${k} times as tall. How tall is it?`, answer: String(a * k), input: 'pad', hint: `${a} × ${k} = ${a * k} cm` }; },
  (r) => { const { t, b } = fact(r, [3, 4, 8]); const used = int(r, 1, t * b - 1); return { skill: 'tw3-orders', clue: 'First find how many bolts there are in all the packs, then take away the ones she uses', text: '', ask: `Tilly has ${b} packs of ${t} bolts. She uses ${used}. How many are left?`, say: `Tilly has ${b} packs of ${t} bolts. She uses ${used}. How many are left?`, answer: String(t * b - used), input: 'pad', hint: `${b} × ${t} = ${t * b}, then ${t * b} − ${used} = ${t * b - used}` }; },
];
const tw3Orders = (r: Rng): Question => pick(r, ORDERS)(r);

const ENDS: Record<number, string> = { 2: 'Every number in the 2 times table is even', 5: 'Numbers in the 5 times table always end in 5 or 0', 10: 'Numbers in the 10 times table always end in 0' };
const tw3Multiples = (r: Rng): Question => {
  const k = int(r, 0, 2);
  if (k === 0) {
    const n = int(r, 11, 100), odd = n % 2 === 1;
    return { skill: 'tw3-multiples', clue: 'Look at the last digit. Could that many socks all go in pairs?', text: String(n), ask: `Is ${n} odd or even?`, say: `Is ${n} odd or even?`, answer: odd ? 'Odd' : 'Even', input: 'choice', choices: ['Odd', 'Even'], hint: `${n} ends in ${n % 10}, so it is ${odd ? 'odd' : 'even'}` };
  }
  const four = (right: number, ok: (n: number) => boolean) => {
    const set = new Set([right]);
    while (set.size < 4) { const n = int(r, 11, 99); if (!ok(n)) set.add(n); }
    return shuffle(r, [...set].map(String));
  };
  if (k === 1) {
    const t = pick(r, [2, 5, 10]), right = t * int(r, Math.ceil(11 / t), 100 / t);
    return { skill: 'tw3-multiples', clue: ENDS[t], text: '', ask: `Which number is a multiple of ${t}?`, say: `Which number is a multiple of ${t}?`, answer: String(right), input: 'choice', choices: four(right, (n) => n % t === 0), hint: `${right / t} × ${t} = ${right}` };
  }
  // One wrong answer is in the 5s but not the 10s, so both tables have to be checked
  const right = 10 * int(r, 2, 10), five = 10 * int(r, 1, 9) + 5;
  const set = new Set([right, five]);
  while (set.size < 4) { const n = int(r, 11, 99); if (n % 10) set.add(n); }
  return { skill: 'tw3-multiples', clue: 'Numbers in the 10 times table always end in 0. Are they in the 5 times table too?', text: '', ask: 'Which number is in the 10 times table and the 5 times table?', say: 'Which number is in the 10 times table and the 5 times table?', answer: String(right), input: 'choice', choices: shuffle(r, [...set].map(String)), hint: `${right / 10} × 10 = ${right}, and ${right / 5} × 5 = ${right}` };
};
const tw3Family = (r: Rng): Question => {
  const { t, b } = fact(r), product = t * b;
  if (r() < 0.5) {
    const right = pick(r, [`${b} × ${t} = ${product}`, `${product} ÷ ${t} = ${b}`, `${product} ÷ ${b} = ${t}`]);
    // Every choice is true, so it's the three numbers that decide it
    const wrong = [`${t} + ${b} = ${t + b}`, `${b} × ${t + 1} = ${b * (t + 1)}`, `${t * (b + 1)} ÷ ${t} = ${b + 1}`];
    return { skill: 'tw3-family', clue: `Look for the same three numbers: ${t}, ${b} and ${product}`, text: `${t} × ${b} = ${product}`, ask: 'Which fact is in the same family?', say: `${t} times ${b} is ${product}. Which fact is in the same family?`, answer: right, input: 'choice', choices: shuffle(r, [right, ...wrong]), visual: { kind: 'family', a: t, b, product }, hint: `${t}, ${b} and ${product} belong together: ${right}` };
  }
  return { skill: 'tw3-family', clue: `Turn it into a multiplication: ${b} times what makes ${product}?`, text: `${product} ÷ ? = ${b}`, ask: 'What is the missing number?', say: `${product} divided by what makes ${b}?`, answer: String(t), input: 'pad', visual: { kind: 'family', a: b, b: t, product, hide: 'b' }, hint: `${b} × ${t} = ${product}, so ${product} ÷ ${t} = ${b}` };
};

export const WORKSHOP_3: Skill[] = [
  { id: 'tw3-groups', stage: 3, label: 'Groups, adding and multiplying', gen: tw3Groups },
  { id: 'tw3-array', stage: 3, label: 'Arrays and turning them round', gen: tw3Array },
  { id: 'tw3-double', stage: 3, label: 'Doubling and halving', gen: tw3Double },
  { id: 'tw3-split', stage: 3, label: 'Division facts', gen: tw3Split },
  { id: 'tw3-dial', stage: 3, label: 'Missing numbers in facts', gen: tw3Dial },
  { id: 'tw3-orders', stage: 3, label: 'Multiplication and division problems', gen: tw3Orders },
  { id: 'tw3-multiples', stage: 3, label: 'Multiples of 2, 5 and 10, odd and even', gen: tw3Multiples },
  { id: 'tw3-family', stage: 3, label: 'Fact families', gen: tw3Family },
];

registerSkills([...WORKSHOP_R, ...WORKSHOP_3]);
