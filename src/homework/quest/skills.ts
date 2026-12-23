/**
 * Maths Quest's region skills.
 *
 * Year R (mqr-): comparing amounts, position words, sorting 2-D shapes and
 * naming 3-D shapes, full and empty, and little real-life stories. All
 * answered by tapping, mostly pictures.
 *
 * Year 3 (mq3-): shopping and change, multiplying two-digit numbers, adding
 * and taking away fractions, reading jugs and scales, how long things take,
 * 3-D shapes, angles and turns, lines, pictograms, bar charts and tables.
 *
 * Every question has a clue that helps without giving the answer away.
 */
import { fractionWord, int, pick, registerSkills, shuffle, type Dir, type Question, type Rng, type Skill, type Solid, type Visual, type Where } from '../questions';
import { QUEST_3B } from './year3';
import { QUEST_RB } from './yearR';
import { shapeName } from '../rocket/pictures';

const NUM_WORDS = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];
const COLOURS = ['red', 'blue', 'yellow', 'green', 'purple', 'orange'];
function picChoices(r: Rng, items: { text: string; visual: Visual }[]): Pick<Question, 'choices' | 'choiceVisuals'> {
  const s = shuffle(r, [...items]);
  return { choices: s.map((x) => x.text), choiceVisuals: s.map((x) => x.visual) };
}
function nearIn(r: Rng, ans: number, lo: number, hi: number, step = 1): string[] {
  const set = new Set<number>([ans]);
  for (let guard = 0; set.size < 3 && guard < 100; guard++) { const v = ans + pick(r, [-2, -1, 1, 2]) * step; if (v >= lo && v <= hi) set.add(v); }
  return shuffle(r, [...set].map(String));
}

// ---------------------------------------------------------------- Year R

const mqrMore = (r: Rng): Question => {
  const a = int(r, 1, 9);
  let b = int(r, 1, 10); if (b === a) b = a === 10 ? 9 : a + 1;
  const more = r() < 0.6;
  const ans = more ? Math.max(a, b) : Math.min(a, b);
  return { skill: 'mqr-more', clue: 'Count each group, or line them up and look', text: '', say: `Fidget the fox found two piles of acorns. Which pile has ${more ? 'more' : 'fewer'}?`, answer: `${NUM_WORDS[ans]} acorns`, input: 'choice', ...picChoices(r, [a, b].map((n) => ({ text: `${NUM_WORDS[n]} acorns`, visual: { kind: 'rocks', n, item: 'acorn' } }))), hint: `${a} and ${b}: ${Math.max(a, b)} is more, ${Math.min(a, b)} is fewer` };
};
const WHERE: Where[] = ['on', 'under', 'next to', 'in', 'behind', 'in front of'];
const WHERE_CLUE: Record<Where, string> = {
  on: 'Look for the teddy sitting right at the top',
  under: 'Look for the teddy down below, with the box above it',
  'next to': 'Look for the teddy at the side',
  in: 'Look for the teddy peeping out of the top',
  behind: 'Look for the teddy partly hidden at the back',
  'in front of': 'Look for the teddy closest to you',
};
const mqrPosition = (r: Rng): Question => {
  const [w, ...others] = shuffle(r, [...WHERE]);
  return { skill: 'mqr-position', clue: WHERE_CLUE[w], text: '', say: `Find the teddy ${w} the box.`, answer: `teddy ${w} the box`, input: 'choice', ...picChoices(r, [w, ...others.slice(0, 2)].map((x) => ({ text: `teddy ${x} the box`, visual: { kind: 'position', where: x } }))), hint: `The teddy ${w} the box` };
};
const mqrOdd = (r: Rng): Question => {
  const [same, odd] = shuffle(r, ['circle', 'square', 'triangle', 'star', 'rect']);
  const cols = shuffle(r, [...COLOURS]);
  const codes = [`${cols[0]}-${same}`, `${cols[1]}-${same}`, `${cols[2]}-${odd}`];
  return { skill: 'mqr-odd', clue: 'Count the sides and corners of each one', text: '', say: 'Which shape is the odd one out?', answer: shapeName(codes[2]), input: 'choice', ...picChoices(r, codes.map((code) => ({ text: shapeName(code), visual: { kind: 'shape', code } }))), hint: `Two are ${same === 'rect' ? 'rectangle' : same}s. The ${shapeName(codes[2])} is different` };
};
const SOLID_CLUE: Partial<Record<Solid, string>> = {
  sphere: 'It is round all over and rolls every way, like a ball',
  cube: 'Every face is a square, like a dice',
  cylinder: 'It has two flat circles and rolls one way, like a tin',
  cone: 'It has one point and one flat circle, like an ice cream',
};
const mqrSolid = (r: Rng): Question => {
  const [t, ...others] = shuffle(r, ['sphere', 'cube', 'cylinder', 'cone'] as Solid[]);
  const cols = shuffle(r, [...COLOURS]);
  return { skill: 'mqr-solid', clue: SOLID_CLUE[t]!, text: '', say: `Find the ${t}.`, answer: `the ${t}`, input: 'choice', ...picChoices(r, [t, ...others.slice(0, 2)].map((x, i) => ({ text: `the ${x}`, visual: { kind: 'solid', shape: x, colour: cols[i] } }))), hint: SOLID_CLUE[t] };
};
const mqrFull = (r: Rng): Question => {
  const want = pick(r, ['full', 'empty', 'half full'] as const);
  const ml = { full: 1000, empty: 0, 'half full': 500 };
  return { skill: 'mqr-full', clue: want === 'half full' ? 'Look for water halfway up' : want === 'full' ? 'Look for water right to the top' : 'Look for no water at all', text: '', say: `Fidget needs a jug that is ${want}. Which one?`, answer: `${want} jug`, input: 'choice', ...picChoices(r, (['full', 'empty', 'half full'] as const).map((x) => ({ text: `${x} jug`, visual: { kind: 'jug', ml: ml[x], max: 1000, step: 100, plain: true } }))), hint: `The ${want} jug` };
};
const mqrStory = (r: Rng): Question => {
  if (r() < 0.5) {
    const a = int(r, 2, 6), b = int(r, 1, 10 - a);
    return { skill: 'mqr-story', clue: `Start at ${a} and count on`, text: '', say: `Fidget has ${a} acorns and finds ${b} more. How many acorns altogether now?`, answer: String(a + b), input: 'choice', choices: nearIn(r, a + b, 1, 10), visual: { kind: 'groups', a, b, item: 'acorn' }, hint: `${a} and ${b} more makes ${a + b}` };
  }
  const n = int(r, 3, 10), gone = int(r, 1, n - 1);
  return { skill: 'mqr-story', clue: 'Count the acorns that are still there', text: '', say: `Fidget had ${n} acorns and ate ${gone}. How many are left?`, answer: String(n - gone), input: 'choice', choices: nearIn(r, n - gone, 0, 10), visual: { kind: 'rocks', n, gone, item: 'acorn' }, hint: `${n} take away ${gone} leaves ${n - gone}` };
};

export const QUEST_R: Skill[] = [
  { id: 'mqr-more', stage: 1, label: 'More and fewer', gen: mqrMore },
  { id: 'mqr-position', stage: 1, label: 'Position words', gen: mqrPosition },
  { id: 'mqr-odd', stage: 1, label: 'Sort shapes: the odd one out', gen: mqrOdd },
  { id: 'mqr-solid', stage: 1, label: 'Name 3-D shapes', gen: mqrSolid },
  { id: 'mqr-full', stage: 1, label: 'Full, half full and empty', gen: mqrFull },
  { id: 'mqr-story', stage: 1, label: 'Real-life number stories', gen: mqrStory },
  ...QUEST_RB,
];

// ---------------------------------------------------------------- Year 3

const money = (p: number) => (p >= 100 ? `£${(p / 100).toFixed(2)}` : `${p}p`);
const SHOP = ['a map', 'a compass', 'a lantern', 'a telescope', 'a rope', 'a flag', 'a notebook', 'a water bottle'];
const mq3Money = (r: Rng): Question => {
  const [x, y] = shuffle(r, [...SHOP]);
  const a = int(r, 6, 39) * 5, b = int(r, 3, 19) * 5;
  if (r() < 0.5) return { skill: 'mq3-money', clue: 'Add the pounds first, then the pence', text: '', ask: `${cap(x)} costs ${money(a)} and ${y} costs ${money(b)}. How much altogether, in pence?`, say: `${cap(x)} costs ${money(a)} and ${y} costs ${money(b)}. How much altogether, in pence?`, answer: String(a + b), input: 'pad', hint: `${a}p + ${b}p = ${a + b}p, which is ${money(a + b)}` };
  const pay = a < 100 ? pick(r, [100, 200]) : a < 200 ? pick(r, [200, 500]) : 500;
  return { skill: 'mq3-money', clue: 'Count on from the cost up to the money you paid', text: '', ask: `${cap(x)} costs ${money(a)}. You pay with ${money(pay)}. How much change, in pence?`, say: `${cap(x)} costs ${money(a)}. You pay with ${money(pay)}. How much change, in pence?`, answer: String(pay - a), input: 'pad', hint: `${pay}p − ${a}p = ${pay - a}p` };
};
const mq3Mult2 = (r: Rng): Question => {
  const a = int(r, 12, 32), b = pick(r, [2, 3, 4, 5, 8]);
  const t = Math.floor(a / 10) * 10, o = a % 10;
  return { skill: 'mq3-mult2', clue: `Split ${a} into tens and ones. Multiply each part by ${b}, then add`, text: `${a} × ${b}`, say: `What is ${a} times ${b}?`, answer: String(a * b), input: 'pad', hint: `${t} × ${b} = ${t * b} and ${o} × ${b} = ${o * b}. ${t * b} + ${o * b} = ${a * b}` };
};
const mq3FracAdd = (r: Rng): Question => {
  const d = pick(r, [4, 5, 6, 7, 8, 10]);
  const add = r() < 0.6;
  let a: number, b: number, n: number;
  if (add) { a = int(r, 1, d - 2); b = int(r, 1, d - 1 - a); n = a + b; } else { a = int(r, 2, d - 1); b = int(r, 1, a - 1); n = a - b; }
  const ans = `${n}/${d}`;
  const opts = new Set<string>([ans, `${n}/${d * 2}`]);
  for (const k of [-1, 1, 2]) if (n + k > 0 && n + k < d) opts.add(`${n + k}/${d}`);
  const choices = shuffle(r, [...opts].slice(0, 3).includes(ans) ? [...opts].slice(0, 3) : [ans, ...[...opts].filter((x) => x !== ans).slice(0, 2)]);
  const word = (k: number) => `${k} ${fractionWord(d, k)}`;
  return { skill: 'mq3-fracadd', clue: 'The bottom number stays the same. Only the top numbers change', text: `${a}/${d} ${add ? '+' : '−'} ${b}/${d}`, ask: `What is ${word(a)} ${add ? 'add' : 'take away'} ${word(b)}?`, say: `What is ${word(a)} ${add ? 'add' : 'take away'} ${word(b)}?`, answer: ans, input: 'choice', choices, visual: { kind: 'fraction', num: a, den: d }, hint: `${a} ${add ? '+' : '−'} ${b} = ${n}, so ${a}/${d} ${add ? '+' : '−'} ${b}/${d} = ${ans}` };
};
const mq3Scale = (r: Rng): Question => {
  if (r() < 0.5) {
    const [max, step] = pick(r, [[1000, 100], [500, 50], [1000, 200]] as const);
    const ml = int(r, 1, max / step - 1) * step + (r() < 0.3 ? step / 2 : 0);
    return { skill: 'mq3-scale', clue: 'Find out what each small mark is worth, then read the level of the water', text: '', ask: 'How much water is in the jug, in millilitres?', say: 'How much water is in the jug, in millilitres?', answer: String(ml), input: 'pad', visual: { kind: 'jug', ml, max, step }, hint: `Each mark is ${step} ml. The water is at ${ml} ml` };
  }
  const [max, step] = pick(r, [[1000, 100], [500, 50], [2000, 200]] as const);
  const g = int(r, 1, max / step - 1) * step;
  return { skill: 'mq3-scale', clue: `Count along the marks from 0. Each mark is the same jump`, text: '', ask: 'How heavy are the apples, in grams?', say: 'How heavy are the apples on the scales, in grams?', answer: String(g), input: 'pad', visual: { kind: 'scales', g, max, step }, hint: `Each mark is ${step} g. The pointer is at ${g} g` };
};
const PLACES = ['the boat', 'the train', 'the bus', 'the ferry'];
const mq3Duration = (r: Rng): Question => {
  const h = int(r, 1, 11), m = int(r, 0, 6) * 5, d = int(r, 2, 11) * 5;
  const end = m + d, eh = end >= 60 ? (h % 12) + 1 : h, em = end % 60;
  const t = (hh: number, mm: number) => `${hh}:${String(mm).padStart(2, '0')}`;
  const what = pick(r, PLACES);
  return { skill: 'mq3-duration', clue: 'Count on in fives from the leaving time to the arriving time', text: '', ask: `${cap(what)} leaves at ${t(h, m)} and arrives at ${t(eh, em)}. How many minutes does the journey take?`, say: `${cap(what)} leaves at ${t(h, m)} and arrives at ${t(eh, em)}. How many minutes does the journey take?`, answer: String(d), input: 'pad', hint: `From ${t(h, m)} to ${t(eh, em)} is ${d} minutes` };
};
const FACTS: Record<string, { faces: number; edges: number; vertices: number }> = {
  cube: { faces: 6, edges: 12, vertices: 8 }, cuboid: { faces: 6, edges: 12, vertices: 8 },
  pyramid: { faces: 5, edges: 8, vertices: 5 }, prism: { faces: 5, edges: 9, vertices: 6 },
};
const SOLID_NAME: Record<Solid, string> = { cube: 'cube', cuboid: 'cuboid', cylinder: 'cylinder', cone: 'cone', sphere: 'sphere', pyramid: 'square-based pyramid', prism: 'triangular prism' };
const mq3Solid = (r: Rng): Question => {
  const colour = pick(r, COLOURS);
  if (r() < 0.4) {
    const [t, ...others] = shuffle(r, Object.keys(SOLID_NAME) as Solid[]);
    return { skill: 'mq3-solid', clue: 'Look at the shape of its faces, and whether it has curved surfaces', text: '', ask: 'What is this 3-D shape called?', say: 'What is this 3-D shape called?', answer: SOLID_NAME[t], input: 'choice', choices: shuffle(r, [SOLID_NAME[t], ...others.slice(0, 2).map((x) => SOLID_NAME[x])]), visual: { kind: 'solid', shape: t, colour }, hint: `It is a ${SOLID_NAME[t]}` };
  }
  const t = pick(r, Object.keys(FACTS) as Solid[]);
  const what = pick(r, ['faces', 'edges', 'vertices'] as const);
  const clue = { faces: 'Count the flat surfaces. The dashed lines show the hidden ones', edges: 'Count every line where two faces meet, dashed ones too', vertices: 'Count the corners, including the hidden ones' }[what];
  return { skill: 'mq3-solid', clue, text: '', ask: `How many ${what} does a ${SOLID_NAME[t]} have?`, say: `How many ${what} does a ${SOLID_NAME[t]} have?`, answer: String(FACTS[t][what]), input: 'pad', visual: { kind: 'solid', shape: t, colour }, hint: `A ${SOLID_NAME[t]} has ${FACTS[t].faces} faces, ${FACTS[t].edges} edges and ${FACTS[t].vertices} vertices` };
};
const ANGLE_WORDS = ['a right angle', 'less than a right angle', 'greater than a right angle'];
const mq3Angle = (r: Rng): Question => {
  const deg = pick(r, [30, 45, 60, 90, 90, 120, 135, 150]);
  const ans = deg === 90 ? ANGLE_WORDS[0] : deg < 90 ? ANGLE_WORDS[1] : ANGLE_WORDS[2];
  return { skill: 'mq3-angle', clue: 'Imagine the corner of a book in the angle. Does it fit exactly?', text: '', ask: 'Is this angle a right angle, less than a right angle, or greater than a right angle?', say: 'Is this angle a right angle, less than a right angle, or greater than a right angle?', answer: ans, input: 'choice', choices: [...ANGLE_WORDS], visual: { kind: 'angle', deg }, hint: deg === 90 ? 'A square corner is a right angle' : deg < 90 ? 'It is narrower than a square corner' : 'It is wider than a square corner' };
};
const DIRS: Dir[] = ['north', 'east', 'south', 'west'];
const TURN_NAME = { 1: 'a quarter turn', 2: 'a half turn', 3: 'a three-quarter turn' } as const;
const mq3Turn = (r: Rng): Question => {
  const facing = pick(r, DIRS), quarters = pick(r, [1, 2, 3] as const), clockwise = r() < 0.6;
  if (r() < 0.25) return { skill: 'mq3-turn', clue: 'A quarter turn is one right angle', text: '', ask: `How many right angles are in ${TURN_NAME[quarters]}?`, say: `How many right angles are in ${TURN_NAME[quarters]}?`, answer: String(quarters), input: 'pad', visual: { kind: 'compass', facing, turn: { quarters, clockwise } }, hint: `${TURN_NAME[quarters]} is ${quarters} right angle${quarters > 1 ? 's' : ''}` };
  const end = DIRS[(DIRS.indexOf(facing) + (clockwise ? quarters : 4 - quarters)) % 4];
  return { skill: 'mq3-turn', clue: `Follow the blue arrow ${clockwise ? 'the way clock hands go' : 'the opposite way to clock hands'}, one right angle at a time`, text: '', ask: `The arrow faces ${facing}. It makes ${TURN_NAME[quarters]} ${clockwise ? 'clockwise' : 'anticlockwise'}. Which way does it face now?`, say: `The arrow faces ${facing}. It makes ${TURN_NAME[quarters]} ${clockwise ? 'clockwise' : 'anticlockwise'}. Which way does it face now?`, answer: end, input: 'choice', choices: [...DIRS], visual: { kind: 'compass', facing, turn: { quarters, clockwise } }, hint: `From ${facing}, ${TURN_NAME[quarters]} ${clockwise ? 'clockwise' : 'anticlockwise'} ends facing ${end}` };
};
const mq3Lines = (r: Rng): Question => {
  if (r() < 0.5) {
    const pair = pick(r, ['parallel', 'perpendicular'] as const);
    return { skill: 'mq3-lines', clue: 'Would the lines ever meet if they kept going? Do they make a square corner?', text: '', ask: 'Are these lines parallel or perpendicular?', say: 'Are these lines parallel or perpendicular?', answer: pair, input: 'choice', choices: ['parallel', 'perpendicular'], visual: { kind: 'lines', pair }, hint: pair === 'parallel' ? 'They stay the same distance apart and never meet' : 'They meet at a right angle' };
  }
  const pair = pick(r, ['horizontal', 'vertical'] as const);
  return { skill: 'mq3-lines', clue: 'Is it flat like the sea, or straight up like a mast?', text: '', ask: 'Is this line horizontal or vertical?', say: 'Is this line horizontal or vertical?', answer: pair, input: 'choice', choices: ['horizontal', 'vertical'], visual: { kind: 'lines', pair }, hint: pair === 'horizontal' ? 'Flat, side to side' : 'Straight up and down' };
};
const PICTO = {
  fish: { rows: ['Red boat', 'Blue boat', 'Green boat', 'Yellow boat'], one: (a: string) => `How many fish did the ${a.toLowerCase()} catch?`, more: (a: string, b: string) => `How many more fish did the ${a.toLowerCase()} catch than the ${b.toLowerCase()}?` },
  shell: { rows: ['Gull Beach', 'Crab Cove', 'Shell Bay', 'Kite Point'], one: (a: string) => `How many shells were found at ${a}?`, more: (a: string, b: string) => `How many more shells were found at ${a} than at ${b}?` },
  star: { rows: ['Monday', 'Tuesday', 'Wednesday', 'Thursday'], one: (a: string) => `How many starfish were spotted on ${a}?`, more: (a: string, b: string) => `How many more starfish were spotted on ${a} than on ${b}?` },
};
const mq3Picto = (r: Rng): Question => {
  const each = pick(r, [2, 5, 10]);
  // The picture always matches what is counted: fish caught, shells found, starfish spotted
  const icon = pick(r, ['fish', 'shell', 'star'] as const);
  const t = PICTO[icon];
  const labels = shuffle(r, [...t.rows]).slice(0, int(r, 3, 4));
  // Whole pictures, or a half picture when it stands for a whole number
  const unit = each === 5 ? 5 : each / 2;
  const ok = labels.map((label) => ({ label, count: int(r, 1, each === 5 ? 8 : 12) * unit }));
  const v: Visual = { kind: 'pictogram', rows: ok, each, icon };
  const [a, b] = shuffle(r, [...ok]);
  if (r() < 0.5 || a.count === b.count) return { skill: 'mq3-picto', clue: 'Count the pictures. The key shows what one picture stands for, and half a picture is half of that', text: '', ask: t.one(a.label), say: `Look at the pictogram. ${t.one(a.label)}`, answer: String(a.count), input: 'pad', visual: v, hint: `${a.label}: ${a.count}` };
  const [hi, lo] = a.count > b.count ? [a, b] : [b, a];
  return { skill: 'mq3-picto', clue: 'Work out both amounts first, using the key', text: '', ask: t.more(hi.label, lo.label), say: `Look at the pictogram. ${t.more(hi.label, lo.label)}`, answer: String(hi.count - lo.count), input: 'pad', visual: v, hint: `${hi.count} − ${lo.count} = ${hi.count - lo.count}` };
};
const TRIPS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
const mq3Bar = (r: Rng): Question => {
  const step = pick(r, [2, 5, 10]);
  const days = TRIPS.slice(0, int(r, 3, 5));
  const bars = days.map((label) => ({ label, value: int(r, 1, 9) * step }));
  const v: Visual = { kind: 'barchart', bars, step };
  const [a, b] = shuffle(r, [...bars]);
  const k = int(r, 0, 2);
  if (k === 0) return { skill: 'mq3-bar', clue: 'Go across from the top of the bar to the number scale', text: '', ask: `How many boats sailed on ${a.label}?`, say: `The bar chart shows how many boats sailed each day. How many sailed on ${a.label}?`, answer: String(a.value), input: 'pad', visual: v, hint: `The ${a.label} bar reaches ${a.value}` };
  if (k === 1) return { skill: 'mq3-bar', clue: 'Read both bars, then add them', text: '', ask: `How many boats sailed on ${a.label} and ${b.label} altogether?`, say: `How many boats sailed on ${a.label} and ${b.label} altogether?`, answer: String(a.value + b.value), input: 'pad', visual: v, hint: `${a.value} + ${b.value} = ${a.value + b.value}` };
  const [hi, lo] = a.value >= b.value ? [a, b] : [b, a];
  return { skill: 'mq3-bar', clue: 'Read both bars, then find the difference', text: '', ask: `How many more boats sailed on ${hi.label} than on ${lo.label}?`, say: `How many more boats sailed on ${hi.label} than on ${lo.label}?`, answer: String(hi.value - lo.value), input: 'pad', visual: v, hint: `${hi.value} − ${lo.value} = ${hi.value - lo.value}` };
};
const ISLANDS = ['Gull Rock', 'Palm Isle', 'Crab Cove', 'Shell Bay', 'Kite Point'];
const mq3Table = (r: Rng): Question => {
  const names = shuffle(r, [...ISLANDS]).slice(0, 4);
  const rows = names.map((n) => [n, String(int(r, 12, 95))] as [string, string]);
  const v: Visual = { kind: 'table', head: ['Island', 'Visitors'], rows };
  const [a, b] = shuffle(r, [...rows]);
  if (r() < 0.5) return { skill: 'mq3-table', clue: 'Find both islands in the table, then add', text: '', ask: `How many visitors went to ${a[0]} and ${b[0]} altogether?`, say: `How many visitors went to ${a[0]} and ${b[0]} altogether?`, answer: String(+a[1] + +b[1]), input: 'pad', visual: v, hint: `${a[1]} + ${b[1]} = ${+a[1] + +b[1]}` };
  const [hi, lo] = +a[1] >= +b[1] ? [a, b] : [b, a];
  return { skill: 'mq3-table', clue: 'Find both islands in the table, then find the difference', text: '', ask: `How many more visitors went to ${hi[0]} than ${lo[0]}?`, say: `How many more visitors went to ${hi[0]} than ${lo[0]}?`, answer: String(+hi[1] - +lo[1]), input: 'pad', visual: v, hint: `${hi[1]} − ${lo[1]} = ${+hi[1] - +lo[1]}` };
};
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);

export const QUEST_3: Skill[] = [
  { id: 'mq3-money', stage: 3, label: 'Shopping and change', gen: mq3Money },
  { id: 'mq3-mult2', stage: 3, label: 'Two-digit times one-digit', gen: mq3Mult2 },
  { id: 'mq3-fracadd', stage: 3, label: 'Add and take away fractions', gen: mq3FracAdd },
  { id: 'mq3-scale', stage: 3, label: 'Read jugs and scales', gen: mq3Scale },
  { id: 'mq3-duration', stage: 3, label: 'How long things take', gen: mq3Duration },
  { id: 'mq3-solid', stage: 3, label: '3-D shapes: faces, edges and vertices', gen: mq3Solid },
  { id: 'mq3-angle', stage: 3, label: 'Right angles', gen: mq3Angle },
  { id: 'mq3-turn', stage: 3, label: 'Turns and directions', gen: mq3Turn },
  { id: 'mq3-lines', stage: 3, label: 'Parallel, perpendicular, horizontal and vertical', gen: mq3Lines },
  { id: 'mq3-picto', stage: 3, label: 'Pictograms', gen: mq3Picto },
  { id: 'mq3-bar', stage: 3, label: 'Bar charts', gen: mq3Bar },
  { id: 'mq3-table', stage: 3, label: 'Tables', gen: mq3Table },
  ...QUEST_3B,
];

registerSkills([...QUEST_R, ...QUEST_3]);
