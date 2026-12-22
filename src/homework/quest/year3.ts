/**
 * Year 3 skills added when Maths Quest got its own line-up: 24-hour times,
 * calendars, spending a budget, puzzles, masses, lengths, routes on a sea chart
 * and two-step questions about a bar chart. Money is always written £1.20 or 45p.
 */
import { int, pick, shuffle, type Dir, type Question, type Rng, type Skill, type Visual } from '../questions';

const money = (p: number) => (p >= 100 ? `£${(p / 100).toFixed(2)}` : `${p}p`);
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);
const two = (n: number) => String(n).padStart(2, '0');
/** Written and spoken the same. */
const ask = (t: string) => ({ text: '', ask: t, say: t });

// ---------------------------------------------------------------- Time
const mq324h = (r: Rng): Question => {
  const h24 = int(r, 1, 23), m = pick(r, [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
  const h = h24 % 12 || 12, pm = h24 >= 12;
  const as24 = (x: number) => `${two((x + 24) % 24)}:${two(m)}`, as12 = (x: number, p: boolean) => `${x}:${two(m)} ${p ? 'pm' : 'am'}`;
  const visual: Visual = { kind: 'tower', h: h24, m };
  if (r() < 0.55) {
    const wrong = shuffle(r, [as24(h24 + 12), as24(h24 + 10), as24(h24 + 2), as24(h24 - 2)].filter((x) => x !== as24(h24))).slice(0, 2);
    return { skill: 'mq3-24h', ...ask(`It is ${as12(h, pm)}. What would a 24-hour clock show?`), clue: pm ? 'After midday the hours keep counting: 1 in the afternoon is hour 13' : 'Before midday the hours look the same, with two digits', answer: as24(h24), input: 'choice', choices: shuffle(r, [as24(h24), ...wrong]), visual, hint: `${as12(h, pm)} is ${as24(h24)}` };
  }
  const h2 = (h + 1) % 12 + 1;
  return { skill: 'mq3-24h', ...ask(`The 24-hour clock shows ${as24(h24)}. What time is that?`), clue: pm ? 'Hours from 13 on are after midday. Count back 12 hours' : 'This is before midday, so it is a morning time', answer: as12(h, pm), input: 'choice', choices: shuffle(r, [as12(h, pm), as12(h, !pm), as12(h2, pm)]), visual, hint: `${as24(h24)} is ${as12(h, pm)}` };
};
const MONTHS: [string, number][] = [['January', 31], ['March', 31], ['April', 30], ['May', 31], ['June', 30], ['July', 31], ['August', 31], ['September', 30], ['October', 31], ['November', 30]];
const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const ordinal = (n: number) => `${n}${n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] ?? 'th'}`;
const mq3Calendar = (r: Rng): Question => {
  const k = int(r, 0, 4);
  if (k === 0) { const [mo, n] = pick(r, MONTHS); return { skill: 'mq3-calendar', ...ask(`How many days are there in ${mo}?`), clue: 'Use your knuckles: months on a knuckle are the long ones, months in a dip are shorter', answer: String(n), input: 'choice', choices: ['28', '30', '31'], hint: `${mo} has ${n} days` }; }
  if (k === 1) { const n = int(r, 1, 5); return { skill: 'mq3-calendar', ...ask(n === 1 ? 'How many seconds are there in 1 minute?' : `How many seconds are there in ${n} minutes?`), clue: 'The second hand passes 12 numbers in one minute, and each gap is five seconds', answer: String(n * 60), input: 'pad', hint: `${n} × 60 = ${n * 60}` }; }
  if (k === 2) { const leap = r() < 0.5; return { skill: 'mq3-calendar', ...ask(leap ? 'How many days are there in a leap year?' : 'How many days are there in a year that is not a leap year?'), clue: 'A leap year has one extra day, at the end of February', answer: leap ? '366' : '365', input: 'choice', choices: ['356', '365', '366'], hint: 'An ordinary year has 365 days. A leap year has 366' }; }
  if (k === 3) { const w = int(r, 2, 8); return { skill: 'mq3-calendar', ...ask(`How many days are there in ${w} weeks?`), clue: 'Think of Monday to Sunday, then count that many lots', answer: String(w * 7), input: 'pad', hint: `${w} × 7 = ${w * 7}` }; }
  const d = int(r, 1, 9), i = int(r, 0, 6), on = pick(r, [7, 8, 9, 14]);
  const ans = WEEK[(i + on) % 7];
  const wrong = shuffle(r, WEEK.filter((x) => x !== ans)).slice(0, 2);
  return { skill: 'mq3-calendar', ...ask(`The ${ordinal(d)} of the month is a ${WEEK[i]}. What day is the ${ordinal(d + on)}?`), clue: 'Seven days later is always the same day of the week. Then count on any extra days', answer: ans, input: 'choice', choices: shuffle(r, [ans, ...wrong]), hint: `${on} days after ${WEEK[i]} is ${ans}` };
};

// ---------------------------------------------------------------- Money
const STALL = ['kite', 'apple', 'whistle', 'ribbon', 'sponge', 'pencil', 'shell', 'bun', 'lemon', 'bell'];
const mq3Budget = (r: Rng): Question => {
  const names = shuffle(r, [...STALL]).slice(0, 4);
  if (r() < 0.5) {
    const have = pick(r, [100, 200, 300]);
    // Two things that fit together, and two dear things: only the first pair can be bought
    const a = int(r, 3, have / 10 - 5) * 5, b = int(r, 1, (have - a) / 5) * 5;
    const dear = [0, 1].map(() => have - Math.min(a, b) + int(r, 1, 8) * 5);
    const items = [[names[0], a], [names[1], b], [names[2], dear[0]], [names[3], dear[1]]] as [string, number][];
    const pair = (x: number, y: number) => `${items[x][0]} and ${items[y][0]}`;
    return { skill: 'mq3-budget', ...ask(`You have ${money(have)}. Which two things can you buy?`), clue: 'Add up each pair. Is the total more than you have?', answer: pair(0, 1), input: 'choice', choices: shuffle(r, [pair(0, 1), pair(0, 2), pair(1, 3)]), visual: { kind: 'table', head: ['Stall', 'Price'], rows: shuffle(r, items.map(([n, p]) => [cap(n), money(p)] as [string, string])) }, hint: `${money(a)} + ${money(b)} = ${money(a + b)}` };
  }
  const items = names.map((n) => [n, int(r, 6, 40) * 5] as [string, number]);
  const [[n1, a], [n2, b]] = items;
  return { skill: 'mq3-budget', ...ask(`You buy the ${n1} and the ${n2}, and pay with a £5 note. How much change do you get, in pence?`), clue: 'First add the two prices. Then count up to five pounds', answer: String(500 - a - b), input: 'pad', visual: { kind: 'table', head: ['Stall', 'Price'], rows: shuffle(r, items.map(([n, p]) => [cap(n), money(p)] as [string, string])) }, hint: `${money(a)} + ${money(b)} = ${money(a + b)}. £5.00 − ${money(a + b)} = ${money(500 - a - b)}` };
};

// ---------------------------------------------------------------- Puzzles
const mq3Logic = (r: Rng): Question => {
  const k = int(r, 0, 2);
  if (k === 0) {
    const [a, b, c] = shuffle(r, ['red', 'blue', 'green', 'yellow']); // a leads, then b, then c
    const place = int(r, 0, 2), ans = `the ${[a, b, c][place]} boat`;
    const facts = shuffle(r, [pick(r, [`The ${b} boat is behind the ${a} boat.`, `The ${a} boat is in front of the ${b} boat.`]), pick(r, [`The ${c} boat is behind the ${b} boat.`, `The ${b} boat is in front of the ${c} boat.`])]);
    return { skill: 'mq3-logic', ...ask(`Three boats sail in a line. ${facts.join(' ')} Which boat is ${['first', 'in the middle', 'last'][place]}?`), clue: 'Draw three boats in a line, and move them until every sentence is true', answer: ans, input: 'choice', choices: shuffle(r, [a, b, c].map((x) => `the ${x} boat`)), hint: `In order: ${a}, ${b}, ${c}` };
  }
  if (k === 1) {
    const n = pick(r, [3, 4, 5]), unit = n === 4 ? 4 : n * 2, fits = (x: number) => x % unit === 0;
    const good = unit * int(r, Math.ceil(21 / unit), n === 5 ? 8 : 9);
    const wrong = new Set<number>();
    for (let g = 0; wrong.size < 2 && g < 200; g++) { const v = good + int(r, -9, 9); if (v > 20 && !fits(v)) wrong.add(v); }
    return { skill: 'mq3-logic', ...ask(`Which number is even and in the ${n} times table?`), clue: 'Cross out any number that breaks one of the two rules', answer: String(good), input: 'choice', choices: shuffle(r, [good, ...wrong].map(String)), hint: `${good} is even, and ${n} × ${good / n} = ${good}` };
  }
  const [q, ans, wrong, hint] = pick(r, [
    ['What if you cut a square in half from corner to corner? What shape is each piece?', 'a triangle', ['a rectangle', 'a circle'], 'Each piece has three sides'],
    ['What if you cut a square in half straight down the middle? What shape is each piece?', 'a rectangle', ['a triangle', 'a pentagon'], 'Each piece has four sides, two long and two short'],
    ['What if you push two squares together, side by side? What shape do they make?', 'a rectangle', ['a hexagon', 'a square'], 'It has four sides, two long and two short'],
    ['What if you double an odd number? What kind of number do you always get?', 'an even number', ['an odd number', 'it changes'], 'Two of the same number always pair up'],
    ['What if you add two odd numbers? What kind of number do you always get?', 'an even number', ['an odd number', 'it changes'], 'The two left over make a pair'],
    ['What if you add an odd number and an even number? What kind of number do you always get?', 'an odd number', ['an even number', 'it changes'], 'One is always left over'],
  ] as [string, string, string[], string][]);
  return { skill: 'mq3-logic', ...ask(q), clue: 'Try it! Draw it, or test it with small amounts', answer: ans, input: 'choice', choices: shuffle(r, [ans, ...wrong]), hint };
};

// ---------------------------------------------------------------- Measures
const mq3Mass = (r: Rng): Question => {
  const k = int(r, 0, 2);
  if (k === 2) { const kg = int(r, 1, 5), g = int(r, 1, 9) * 100; return { skill: 'mq3-mass', ...ask(`A sack weighs ${kg} kg and ${g} g. How many grams is that altogether?`), clue: 'One kilogram is a thousand grams', answer: String(kg * 1000 + g), input: 'pad', hint: `${kg} kg is ${kg * 1000} g, and ${g} g more makes ${kg * 1000 + g} g` }; }
  const [max, step] = pick(r, [[1000, 100], [500, 50], [2000, 200]] as const);
  const n = int(r, 3, max / step - 3), g = n * step, move = int(r, 1, 2) * step;
  const out = k === 0;
  return { skill: 'mq3-mass', ...ask(out ? `The scales show the apples. Take out ${move} g. How many grams are left?` : `The scales show the apples. Put in ${move} g more. How many grams now?`), clue: `Read the scales first. What is each mark worth? Then ${out ? 'take away' : 'add'}`, answer: String(out ? g - move : g + move), input: 'pad', visual: { kind: 'scales', g, max, step }, hint: `${g} ${out ? '−' : '+'} ${move} = ${out ? g - move : g + move}` };
};
const mq3Length = (r: Rng): Question => {
  const k = int(r, 0, 3);
  if (k === 0) { const m = int(r, 1, 4), c = int(r, 1, 19) * 5; return { skill: 'mq3-length', ...ask(`A rope is ${m} m ${c} cm long. How many centimetres is that?`), clue: 'One metre is a hundred centimetres', answer: String(m * 100 + c), input: 'pad', hint: `${m} m is ${m * 100} cm, and ${c} cm more makes ${m * 100 + c} cm` }; }
  if (k === 1) { const c = int(r, 2, 12), mm = int(r, 1, 9); return { skill: 'mq3-length', ...ask(`A twig is ${c} cm ${mm} mm long. How many millimetres is that?`), clue: 'One centimetre is ten millimetres', answer: String(c * 10 + mm), input: 'pad', hint: `${c} cm is ${c * 10} mm, and ${mm} mm more makes ${c * 10 + mm} mm` }; }
  if (k === 2) { const a = int(r, 3, 18) * 5, b = int(r, 3, 18) * 5; return { skill: 'mq3-length', ...ask(`One ladder is ${a} cm long. Another is ${b} cm long. How long are they end to end, in centimetres?`), clue: 'End to end means add. Add the tens, then the ones', answer: String(a + b), input: 'pad', hint: `${a} + ${b} = ${a + b}` }; }
  const m = int(r, 1, 3), long = r() < 0.5;
  const s = shuffle(r, [{ t: `${m} m`, cm: m * 100 }, { t: `${m * 100 + int(r, 2, 9) * 10} cm`, cm: 0 }, { t: `${m * 100 - int(r, 2, 9) * 10} cm`, cm: 0 }]).map((x) => ({ t: x.t, cm: x.cm || parseInt(x.t, 10) }));
  const best = s.reduce((a, b) => ((long ? b.cm > a.cm : b.cm < a.cm) ? b : a));
  return { skill: 'mq3-length', ...ask(`Which length is the ${long ? 'longest' : 'shortest'}?`), clue: 'Change them all to centimetres first, then compare', answer: best.t, input: 'choice', choices: s.map((x) => x.t), hint: s.map((x) => `${x.t} is ${x.cm} cm`).join(', ') };
};

// ---------------------------------------------------------------- Finding the way
const DIRS: Dir[] = ['north', 'east', 'south', 'west'];
const STEP: Record<Dir, [number, number]> = { north: [0, 1], east: [1, 0], south: [0, -1], west: [-1, 0] };
const mq3Route = (r: Rng): Question => {
  const N = 5, inside = (p: number[]) => p.every((v) => v >= 0 && v < N);
  const go = (p: number[], d: Dir, n: number) => [p[0] + STEP[d][0] * n, p[1] + STEP[d][1] * n];
  for (;;) {
    const from = [int(r, 0, N - 1), int(r, 0, N - 1)], d1 = pick(r, DIRS), n1 = int(r, 1, 3), n2 = int(r, 1, 3), cw = r() < 0.5, turning = r() < 0.5;
    const i = DIRS.indexOf(d1), d2 = DIRS[(i + (cw ? 1 : 3)) % 4], other = DIRS[(i + (cw ? 3 : 1)) % 4];
    const end = go(go(from, d1, n1), d2, n2);
    if (!inside(end)) continue;
    const key = (p: number[]) => p.join(), used = new Set([key(from), key(end)]), spots = [end];
    for (const p of [go(go(from, d1, n1), other, n2), go(go(from, d1, n2), d2, n1), go(end, d2, 1), go(end, d1, 1), go(end, other, 1), go(end, d1, -1)]) if (spots.length < 4 && inside(p) && !used.has(key(p))) { used.add(key(p)); spots.push(p); }
    if (spots.length < 4) continue;
    const placed = shuffle(r, spots), name = (j: number) => `square ${'ABCD'[j]}`;
    const sq = (n: number) => `${n} square${n > 1 ? 's' : ''}`;
    const t = turning ? `Sail ${sq(n1)} ${d1}. Make a quarter turn ${cw ? 'clockwise' : 'anticlockwise'} and sail ${sq(n2)}. Where do you land?` : `Sail ${sq(n1)} ${d1}, then ${sq(n2)} ${d2}. Where do you land?`;
    return { skill: 'mq3-route', ...ask(t), clue: turning ? 'A quarter turn is one right angle. Follow it with your finger' : 'Follow it with your finger, one step at a time', answer: name(placed.indexOf(end)), input: 'choice', choices: placed.map((_, j) => name(j)), visual: { kind: 'seachart', size: N, boat: from as [number, number], face: turning ? d1 : undefined, spots: placed as [number, number][] }, hint: `${sq(n1)} ${d1}, then ${sq(n2)} ${d2}` };
  }
};

// ---------------------------------------------------------------- Charts
const DAYS: [string, string][] = [['Mon', 'Monday'], ['Tue', 'Tuesday'], ['Wed', 'Wednesday'], ['Thu', 'Thursday'], ['Fri', 'Friday']];
const mq3Chart2 = (r: Rng): Question => {
  const step = pick(r, [2, 5, 10]), days = DAYS.slice(0, int(r, 4, 5)), order = shuffle(r, days.map((_, i) => i));
  const val = days.map(() => int(r, 1, 9) * step);
  val[order[1]] = int(r, 1, 3) * step; val[order[2]] = int(r, 1, 3) * step; val[order[0]] = int(r, 7, 9) * step;
  const [a, b, c] = order.map((i) => ({ day: days[i][1], n: val[i] }));
  const visual: Visual = { kind: 'barchart', bars: days.map(([label], i) => ({ label, value: val[i] })), step };
  if (r() < 0.6) return { skill: 'mq3-chart2', ...ask(`How many more boats sailed on ${a.day} than on ${b.day} and ${c.day} together?`), clue: 'Two steps: add the two smaller bars, then find the difference', answer: String(a.n - b.n - c.n), input: 'pad', visual, hint: `${b.n} + ${c.n} = ${b.n + c.n}, and ${a.n} − ${b.n + c.n} = ${a.n - b.n - c.n}` };
  return { skill: 'mq3-chart2', ...ask(`How many boats sailed on ${a.day}, ${b.day} and ${c.day} altogether?`), clue: 'Two steps: add two of the bars, then add the other one', answer: String(a.n + b.n + c.n), input: 'pad', visual, hint: `${a.n} + ${b.n} + ${c.n} = ${a.n + b.n + c.n}` };
};

export const QUEST_3B: Skill[] = [
  { id: 'mq3-24h', stage: 3, label: '12-hour and 24-hour times', gen: mq324h },
  { id: 'mq3-calendar', stage: 3, label: 'Days, weeks, months and years', gen: mq3Calendar },
  { id: 'mq3-budget', stage: 3, label: 'Spending within a budget', gen: mq3Budget },
  { id: 'mq3-logic', stage: 3, label: 'Logic puzzles', gen: mq3Logic },
  { id: 'mq3-mass', stage: 3, label: 'Masses in grams and kilograms', gen: mq3Mass },
  { id: 'mq3-length', stage: 3, label: 'Lengths in metres, centimetres and millimetres', gen: mq3Length },
  { id: 'mq3-route', stage: 3, label: 'Follow a route on a grid', gen: mq3Route },
  { id: 'mq3-chart2', stage: 3, label: 'Two-step bar chart questions', gen: mq3Chart2 },
];
