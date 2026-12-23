/**
 * Year 3's story Quests: two to four steps each, and every step is used to
 * work out the last one. Written answers are whole numbers, or one of three
 * choices when there is a time, a direction or a shape to pick.
 */
import type { Dir, Question, Rng, Solid, Visual } from '../questions';
import type { FriendId } from './friends';
import { int, money, pick, quest, shuffle, type QuestStory, type QuestTemplate, type Step } from './questKit';

const num = (card: string, skill: string, say: string, n: number, clue: string, hint: string, visual?: Visual): Step =>
  ({ card, q: { skill, text: '', ask: say, say, answer: String(n), input: 'pad', clue, hint, visual } });
/** The right answer comes first in the list. */
const one = (r: Rng, card: string, skill: string, say: string, xs: string[], clue: string, hint: string, visual?: Visual): Step => {
  const wrong = [...new Set(xs.slice(1))].filter((x) => x !== xs[0]).slice(0, 2);
  return { card, q: { skill, text: '', ask: say, say, answer: xs[0], input: 'choice', choices: shuffle(r, [xs[0], ...wrong]), clue, hint, visual } as Question };
};
const Q = (region: string, friend: FriendId, all: Record<string, (r: Rng) => QuestStory>): QuestTemplate[] =>
  Object.entries(all).map(([id, intro]) => ({ id: `3-${region}-${id}`, region, track: '3', friend, intro }));
const five = (r: Rng, lo: number, hi: number) => int(r, lo / 5, hi / 5) * 5;
const tens = (r: Rng, lo: number, hi: number) => int(r, lo / 10, hi / 10) * 10;
const cap = (t: string) => t[0].toUpperCase() + t.slice(1);

// ---------------------------------------------------------------- Clocktower Valley
const two = (n: number) => String(n).padStart(2, '0');
const t24 = (m: number) => `${two(Math.floor(m / 60) % 24)}:${two(m % 60)}`;
const t12 = (m: number) => `${Math.floor(m / 60) % 12 || 12}:${two(m % 60)} ${Math.floor(m / 60) % 24 >= 12 ? 'pm' : 'am'}`;
/** Reads either kind of time back into minutes. */
const mins = (t: string) => { const [, h, m, half] = t.match(/^(\d+):(\d+)(?: (am|pm))?$/)!; return ((half ? +h % 12 + (half === 'pm' ? 12 : 0) : +h) * 60) + +m; };
const tower = (m: number): Visual => ({ kind: 'tower', h: Math.floor(m / 60) % 24, m: m % 60 });
const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const PAST = 'Count on in easy jumps: first to the next hour, then the rest';
/** Written as it is on the clock, but said a letter at a time. */
const roman = (letters: string, n: number): Step => {
  const s = num(`Read ${letters}`, 'y3-roman', `Which number is ${letters} in Roman numerals?`, n, 'I is one and V is five. A smaller one in front means take it away', `${letters} is ${n}`);
  return { ...s, q: { ...s.q, say: `Which number is ${letters.split('').join(' ')} in Roman numerals?` } };
};
const VALLEY = Q('valley', 'tock', {
  ferry: (r) => {
    const s = int(r, 13, 18) * 60 + five(r, 5, 45), d = five(r, 20, 50), e = s + d;
    return quest(`The ferry leaves the valley at ${t24(s)}, and the trip takes ${d} minutes. What time do we arrive?`, [
      one(r, `${t24(s)} in 12-hour time`, 'mq3-24h', `What is ${t24(s)} in 12-hour time?`, [t12(s), t12(s - 720), t12(s - 120)], 'Hours after 12 are in the afternoon. Count back 12 hours', `${t24(s)} is ${t12(s)}`, tower(s)),
      one(r, `Add ${d} minutes`, 'mq3-duration', `Now add ${d} minutes to ${t12(s)}. What time do we arrive?`, [t12(e), t12(e + 10), t12(e - 5)], PAST, `${d} minutes after ${t12(s)} is ${t12(e)}`),
    ], (_, [x]) => t12(mins(x) + d));
  },
  bread: (r) => {
    const s = int(r, 8, 10) * 60 + five(r, 0, 30), b = five(r, 25, 45), c = five(r, 10, 20), e = s + b + c;
    return quest(`Tock puts the bread in the oven at ${t12(s)}. It bakes for ${b} minutes, then cools for ${c} minutes. When can we eat it?`, [
      num('Bake and cool', 'mq3-duration', 'How many minutes is that altogether, to bake and to cool?', b + c, 'Two jobs, one after the other, so add them', `${b} + ${c} = ${b + c}`),
      one(r, 'When is it ready?', 'mq3-duration', `Now count on from ${t12(s)}. When can we eat the bread?`, [t12(e), t12(e - c), t12(e + 10)], PAST, `${b + c} minutes after ${t12(s)} is ${t12(e)}`, tower(s)),
    ], ([m]) => t12(s + m));
  },
  shows: (r) => {
    const s1 = int(r, 13, 14) * 60 + five(r, 0, 20), d1 = five(r, 35, 55), s2 = 16 * 60 + five(r, 0, 20), d2 = five(r, 15, 30);
    return quest(`There are two puppet shows. The first goes from ${t12(s1)} to ${t12(s1 + d1)}. The second goes from ${t12(s2)} to ${t12(s2 + d2)}. How much longer is the first show?`, [
      num('The first show', 'mq3-duration', `How many minutes is it from ${t12(s1)} to ${t12(s1 + d1)}?`, d1, 'Count up in fives from the start to the end', `It lasts ${d1} minutes`),
      num('The second show', 'mq3-duration', `How many minutes is it from ${t12(s2)} to ${t12(s2 + d2)}?`, d2, 'Count up in fives from the start to the end', `It lasts ${d2} minutes`),
      num('How much longer?', 'mq3-duration', 'How many minutes longer is the first show?', d1 - d2, 'How much longer means find the difference', `${d1} − ${d2} = ${d1 - d2}`),
    ], ([x, y]) => x - y);
  },
  trip: (r) => {
    const w = int(r, 2, 6), d = int(r, 1, 6);
    return quest(`Rowan's next trip is in ${w} weeks and ${d} ${d === 1 ? 'day' : 'days'}. How many days is that?`, [
      num('Weeks into days', 'mq3-calendar', `How many days are there in ${w} weeks?`, w * 7, 'Think of Monday to Sunday, then count that many lots', `${w} × 7 = ${w * 7}`),
      num('Add the extra days', 'mq3-calendar', `Now add the extra ${d === 1 ? 'day' : `${d} days`}. How many days altogether?`, w * 7 + d, 'Take your last answer and count on', `${w * 7} + ${d} = ${w * 7 + d}`),
    ], ([x]) => x + d);
  },
  egg: (r) => {
    const m = int(r, 2, 6), s = pick(r, [10, 20, 30, 40]);
    return quest(`Tock's sand timer runs for ${m} minutes and ${s} seconds. How many seconds is that?`, [
      num('Minutes into seconds', 'mq3-calendar', `How many seconds are there in ${m} minutes?`, m * 60, 'The second hand goes all the way round once for each minute', `${m} × 60 = ${m * 60}`),
      num('Add the rest', 'mq3-calendar', `Now add the extra ${s} seconds. How many seconds altogether?`, m * 60 + s, 'Take your last answer and count on in tens', `${m * 60} + ${s} = ${m * 60 + s}`),
    ], ([x]) => x + s);
  },
  fair: (r) => {
    const i = int(r, 0, 6), w = int(r, 2, 4), d = int(r, 1, 3), day = (n: number) => WEEK[n % 7];
    return quest(`Today is ${WEEK[i]}. The valley fair is in ${w * 7 + d} days. What day of the week is the fair?`, [
      num('Take out whole weeks', 'mq3-calendar', `${w} whole weeks is ${w * 7} days. How many extra days are there in ${w * 7 + d} days?`, d, 'Find the difference between the two numbers of days', `${w * 7 + d} − ${w * 7} = ${d}`),
      one(r, 'What day is the fair?', 'mq3-calendar', `After whole weeks it is ${WEEK[i]} again. Count on the extra days. What day is the fair?`, [day(i + d), day(i + d + 1), day(i + d + 6)], 'Say the days in order, one for each extra day', `${d} ${d === 1 ? 'day' : 'days'} after ${WEEK[i]} is ${day(i + d)}`),
    ], ([x]) => WEEK[(i + x) % 7]);
  },
  roman: (r) => {
    const h = int(r, 2, 8), k = int(r, 2, 4), R = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII'];
    return quest(`On the old tower the short hand points to ${R[h]}, and the long hand points to XII. The gate opens ${k} hours later. When does it open?`, [
      roman(R[h], h),
      one(r, `${k} hours later`, 'mq3-duration', `The clock says that hour exactly. What time is it ${k} hours later?`, [`${h + k} o'clock`, `${h + k + 1} o'clock`, `${h + k - 1} o'clock`], 'The short hand moves on one number for each hour', `${h} + ${k} = ${h + k}`),
    ], ([x]) => `${x + k} o'clock`);
  },
  leave: (r) => {
    const at = int(r, 14, 17) * 60, w = five(r, 15, 25), p = five(r, 5, 15), go = at - w - p;
    return quest(`The band starts at ${t24(at)}. We need ${p} minutes to find our coats and ${w} minutes to walk there. When must we get ready?`, [
      num('How long do we need?', 'mq3-duration', 'How many minutes do we need altogether?', w + p, 'Two jobs, one after the other, so add them', `${p} + ${w} = ${w + p}`),
      one(r, 'Count back', 'mq3-24h', `Count back from ${t24(at)}. When must we get ready?`, [t24(go), t24(go + p), t24(at + w + p)], 'Earlier means going back. An hour has 60 minutes', `${w + p} minutes before ${t24(at)} is ${t24(go)}`, tower(at)),
    ], ([x]) => t24(at - x));
  },
});

// ---------------------------------------------------------------- Market Harbour
const STALL = ['kite', 'whistle', 'ribbon', 'sponge', 'pencil', 'bun', 'lemon', 'bell'];
const table = (rows: [string, number][]): Visual => ({ kind: 'table', head: ['Stall', 'Price'], rows: rows.map(([n, p]) => [cap(n), money(p)]) });
const HARBOUR = Q('harbour', 'bustle', {
  change: (r) => {
    const [x, y] = shuffle(r, [...STALL]), p = five(r, 45, 180), q = five(r, 30, 150), v = table([[x, p], [y, q]]);
    return quest(`You buy a ${x} and a ${y} from Mrs Bustle, and pay with a £5 note. How much change do you get?`, [
      num('Add the prices', 'mq3-money', 'How many pence do the two things cost altogether?', p + q, 'One pound is a hundred pence. Add the pounds, then the pence', `${p} + ${q} = ${p + q}`, v),
      num('Work out the change', 'mq3-money', `£5 is 500 pence. How many pence change do you get?`, 500 - p - q, 'Count up from what you spent to five hundred', `500 − ${p + q} = ${500 - p - q}`),
    ], ([t]) => 500 - t);
  },
  buns: (r) => {
    const n = int(r, 3, 6), p = pick(r, [20, 25, 30]);
    return quest(`Buns cost ${p}p each. You buy ${n} buns for everyone on the boat, and pay with a £2 coin. How much change do you get?`, [
      num(`${n} buns`, 'mq3-money', `How many pence do ${n} buns cost?`, n * p, 'Lots of the same price, so multiply', `${n} × ${p} = ${n * p}`),
      num('Work out the change', 'mq3-money', '£2 is 200 pence. How many pence change do you get?', 200 - n * p, 'Count up from what you spent to two hundred', `200 − ${n * p} = ${200 - n * p}`, { kind: 'coins', pence: [200] }),
    ], ([t]) => 200 - t);
  },
  save: (r) => {
    const w = int(r, 3, 8), k = int(r, 2, 4), have = int(r, 1, 5), cost = have + w * k;
    return quest(`Rowan is saving for a £${cost} telescope. Rowan has £${have}, and saves £${k} every week. How many weeks will it take?`, [
      num('How much more?', 'mq3-money', 'How many more pounds does Rowan need?', cost - have, 'Take away what Rowan has from the price', `${cost} − ${have} = ${cost - have}`),
      num('How many weeks?', 'mq3-budget', `Rowan saves £${k} a week. How many weeks to save that much?`, w, `Count up in ${k}s until you get there`, `${cost - have} ÷ ${k} = ${w}`),
    ], ([m]) => m / k);
  },
  baskets: (r) => {
    const [a, b, c, d] = shuffle(r, [...STALL]), p = five(r, 100, 150), q = five(r, 50, 90), x = five(r, 40, 80), y = five(r, 20, 50);
    return quest(`One basket has a ${a} and a ${b}. The other has a ${c} and a ${d}. How much more does the first basket cost?`, [
      num('The first basket', 'mq3-money', `How many pence are the ${a} and the ${b}?`, p + q, 'Find both prices in the table, then add', `${p} + ${q} = ${p + q}`, table([[a, p], [b, q]])),
      num('The second basket', 'mq3-money', `How many pence are the ${c} and the ${d}?`, x + y, 'Find both prices in the table, then add', `${x} + ${y} = ${x + y}`, table([[c, x], [d, y]])),
      num('How much more?', 'mq3-budget', 'How many pence more does the first basket cost?', p + q - x - y, 'How much more means find the difference', `${p + q} − ${x + y} = ${p + q - x - y}`),
    ], ([m, n]) => m - n);
  },
  sales: (r) => {
    const n = int(r, 3, 8), m = int(r, 2, 6), p = pick(r, [2, 3, 4]), q = pick(r, [5, 10]);
    return quest(`Mrs Bustle sold ${n} shells at £${p} each and ${m} bells at £${q} each. How much money did she take?`, [
      num('The shells', 'mq3-money', `How many pounds for ${n} shells at £${p} each?`, n * p, 'Lots of the same price, so multiply', `${n} × ${p} = ${n * p}`),
      num('The bells', 'mq3-money', `How many pounds for ${m} bells at £${q} each?`, m * q, 'Lots of the same price, so multiply', `${m} × ${q} = ${m * q}`),
      num('Altogether', 'mq3-money', 'How many pounds did she take altogether?', n * p + m * q, 'Add your last two answers', `${n * p} + ${m * q} = ${n * p + m * q}`),
    ], ([x, y]) => x + y);
  },
  purse: (r) => {
    const pence = shuffle(r, [100, 50, 20, 10, 5]).slice(0, 4).sort((a, b) => b - a), sum = pence.reduce((a, b) => a + b, 0), p = five(r, 15, sum - 10), x = pick(r, STALL);
    return quest(`Fidget tips out a purse, and wants to buy a ${x} for ${money(p)}. How much will be left?`, [
      num('Count the coins', 'y3-money', 'How many pence are in the purse?', sum, 'Start with the coin that is worth the most', `${pence.join(' + ')} = ${sum}`, { kind: 'coins', pence }),
      num('Take away the price', 'y3-money', `The ${x} costs ${p} pence. How many pence are left?`, sum - p, 'Take the price away from your last answer', `${sum} − ${p} = ${sum - p}`),
    ], ([t]) => t - p);
  },
  half: (r) => {
    const h = five(r, 15, 60), n = int(r, 2, 3), x = pick(r, STALL);
    return quest(`Half-price day! A ${x} is usually ${money(h * 2)}. How much do ${n} of them cost today?`, [
      num('Find the new price', 'mq3-budget', `How many pence is half of ${h * 2}p?`, h, 'Share the tens into two, then the ones', `Half of ${h * 2} is ${h}`),
      num(`Buy ${n}`, 'mq3-budget', `How many pence do ${n} cost today?`, n * h, 'Use the new price, not the old one', `${n} × ${h} = ${n * h}`),
    ], ([x1]) => x1 * n);
  },
  share: (r) => {
    const n = pick(r, [2, 4, 5]), each = tens(r, 60, 90), tot = n * each, a = tens(r, 50, tot - 50);
    return quest(`${n} friends share the bill for lunch. The soup is ${money(a)} and the bread is ${money(tot - a)}. How much does each friend pay?`, [
      num('Add the bill', 'mq3-money', 'How many pence is the whole bill?', tot, 'One pound is a hundred pence. Add the two prices', `${a} + ${tot - a} = ${tot}`, { kind: 'table', head: ['Lunch', 'Price'], rows: [['Soup', money(a)], ['Bread', money(tot - a)]] }),
      num(`Share by ${n}`, 'mq3-budget', `Share it between ${n} friends. How many pence does each one pay?`, each, 'Work it out with the tens first, then make it ten times bigger', `${tot} ÷ ${n} = ${each}`),
    ], ([t]) => t / n);
  },
});

// ---------------------------------------------------------------- Puzzle Woods
const MWOODS = Q('mwoods', 'pippa', {
  conkers: (r) => {
    const n = int(r, 3, 8), k = pick(r, [3, 4, 5, 8]), g = int(r, 2, n * k - 3);
    return quest(`Pippa fills ${n} bags with ${k} conkers in each. Then she gives ${g} conkers to Fidget. How many does she have left?`, [
      num('All the conkers', 'y3-word', `How many conkers are in ${n} bags of ${k}?`, n * k, 'Lots of the same number, so multiply', `${n} × ${k} = ${n * k}`),
      num('Give some away', 'y3-word', `She gives away ${g}. How many are left?`, n * k - g, 'Giving away means take away', `${n * k} − ${g} = ${n * k - g}`),
    ], ([t]) => t - g);
  },
  share: (r) => {
    const n = pick(r, [3, 4, 5, 8]), each = int(r, 3, 9), keep = int(r, 2, 9), tot = n * each + keep;
    return quest(`Pippa has ${tot} acorns. She keeps ${keep}, and shares the rest between ${n} squirrels. How many does each squirrel get?`, [
      num('Take out Pippa\'s', 'y3-word', `She keeps ${keep}. How many are left to share?`, tot - keep, 'Take away the ones she keeps', `${tot} − ${keep} = ${tot - keep}`),
      num(`Share by ${n}`, 'y3-word', `Share them between ${n} squirrels. How many each?`, each, `Count up in ${n}s until you get there`, `${tot - keep} ÷ ${n} = ${each}`),
    ], ([t]) => t / n);
  },
  think: (r) => {
    const x = int(r, 3, 9), k = pick(r, [3, 4, 5]), p = int(r, 2, 9);
    return quest(`Pippa says: "I think of a number. I multiply it by ${k}, then add ${p}. I get ${x * k + p}. What was my number?"`, [
      num('Undo the adding', 'mq3-logic', `Work backwards. Before she added ${p}, what did she have?`, x * k, 'The opposite of adding is taking away', `${x * k + p} − ${p} = ${x * k}`),
      num('Undo the multiplying', 'mq3-logic', `Before she multiplied by ${k}, what was her number?`, x, 'The opposite of multiplying is dividing', `${x * k} ÷ ${k} = ${x}`),
    ], ([t]) => t / k);
  },
  legs: (r) => {
    const s = int(r, 2, 8), h = int(r, 2, 9);
    return quest(`There are ${s} sheep and ${h} hens in the woodland field. How many legs is that?`, [
      num('Sheep legs', 'y3-word', `A sheep has 4 legs. How many legs do ${s} sheep have?`, s * 4, 'Count in fours', `${s} × 4 = ${s * 4}`),
      num('Hen legs', 'y3-word', `A hen has 2 legs. How many legs do ${h} hens have?`, h * 2, 'Count in twos', `${h} × 2 = ${h * 2}`),
      num('All the legs', 'y3-word', 'How many legs altogether?', s * 4 + h * 2, 'Add your last two answers', `${s * 4} + ${h * 2} = ${s * 4 + h * 2}`),
    ], ([x, y]) => x + y);
  },
  towers: (r) => {
    const b = int(r, 12, 30), x = int(r, 3, 9), y = int(r, 2, 8);
    return quest(`The blue tower has ${b} bricks. The red tower has ${x} more than the blue one. The green tower has ${y} fewer than the red one. How many bricks are in the green tower?`, [
      num('The red tower', 'mq3-logic', `How many bricks are in the red tower?`, b + x, 'Start with the blue tower. The red one is taller', `${b} + ${x} = ${b + x}`),
      num('The green tower', 'mq3-logic', 'How many bricks are in the green tower?', b + x - y, 'Start with the red tower. The green one is shorter', `${b + x} − ${y} = ${b + x - y}`),
    ], ([t]) => t - y);
  },
  baskets: (r) => {
    const a = int(r, 14, 40), d = int(r, 5, 15);
    return quest(`Fidget picked ${a} blackberries. Rowan picked ${d} more than Fidget. How many did they pick together?`, [
      num('Rowan\'s basket', 'y3-word', 'How many did Rowan pick?', a + d, 'Rowan picked more than Fidget, so add', `${a} + ${d} = ${a + d}`),
      num('Both baskets', 'y3-word', 'How many did they pick together?', a + a + d, 'Add Fidget\'s basket and Rowan\'s basket', `${a} + ${a + d} = ${a + a + d}`),
    ], ([t]) => t + a);
  },
  book: (r) => {
    const p = pick(r, [5, 10, 20]), d = int(r, 3, 7), left = int(r, 11, 60), tot = p * d + left;
    return quest(`Pippa's puzzle book has ${tot} pages. She reads ${p} pages a day for ${d} days. How many pages are still to read?`, [
      num('Pages so far', 'y3-word', `How many pages has she read in ${d} days?`, p * d, 'Lots of the same number, so multiply', `${d} × ${p} = ${p * d}`),
      num('Pages left', 'y3-word', 'How many pages are still to read?', left, 'Take what she has read from the whole book', `${tot} − ${p * d} = ${left}`),
    ], ([t]) => tot - t);
  },
  lock: (r) => {
    const t = int(r, 2, 4), k = pick(r, [3, 4, 5]), p = int(r, 1, 9 - t);
    return quest(`A treehouse door has a two-digit code. The first digit is ${t * k} ÷ ${k}. The second digit is ${p} more than the first. What is the code?`, [
      num('The first digit', 'mq3-logic', `What is ${t * k} ÷ ${k}?`, t, `Count up in ${k}s until you get there`, `${t * k} ÷ ${k} = ${t}`),
      num('The second digit', 'mq3-logic', `What is ${p} more than that?`, t + p, 'Count on from the first digit', `${t} + ${p} = ${t + p}`),
      num('The whole code', 'mq3-logic', 'Put the two digits together. What is the code?', t * 10 + t + p, 'The first digit goes in the tens place', `The code is ${t * 10 + t + p}`),
    ], ([x, y]) => x * 10 + y);
  },
});

// ---------------------------------------------------------------- Jug Falls
const jug = (ml: number): Visual => ({ kind: 'jug', ml, max: 1000, step: 100 }), scales = (g: number): Visual => ({ kind: 'scales', g, max: 1000, step: 100 });
const JUGC = 'Look at the scale. What is each small mark worth?';
const FFALLS = Q('ffalls', 'barometer', {
  pour: (r) => {
    const a = int(r, 5, 9) * 100, b = int(r, 1, 3) * 100;
    return quest(`Old Barometer fills a jug at the falls, and pours ${b} ml on the flowers. How much water is left?`, [
      num('Read the jug', 'mq3-scale', 'How many millilitres are in the jug?', a, JUGC, `The water is at ${a} ml`, jug(a)),
      num('Pour some out', 'y3-measure', `Pour out ${b} ml. How many millilitres are left?`, a - b, 'Pouring out means take away', `${a} − ${b} = ${a - b}`),
    ], ([t]) => t - b);
  },
  bottles: (r) => {
    const l = int(r, 1, 3), b = pick(r, [100, 200, 250, 500]);
    return quest(`There are ${l} ${l === 1 ? 'litre' : 'litres'} of lemonade. How many ${b} ml bottles can we fill?`, [
      num('Litres into millilitres', 'y3-measure', `How many millilitres are in ${l} ${l === 1 ? 'litre' : 'litres'}?`, l * 1000, 'One litre is a thousand millilitres', `${l} × 1000 = ${l * 1000}`),
      num('Fill the bottles', 'y3-measure', `Each bottle holds ${b} ml. How many bottles can we fill?`, l * 1000 / b, 'First find how many bottles make one litre', `${1000 / b} bottles make 1 litre, so ${l * 1000 / b} bottles`),
    ], ([t]) => t / b);
  },
  parcel: (r) => {
    const a = int(r, 2, 6) * 100, b = int(r, 1, 3) * 100;
    return quest(`A parcel is on the scales. Old Barometer adds a book that weighs ${b} g. The basket can hold 1 kg. How much more could it hold?`, [
      num('Read the scales', 'mq3-scale', 'How many grams does the parcel weigh?', a, JUGC, `The needle is at ${a} g`, scales(a)),
      num('Add the book', 'mq3-mass', `Add the ${b} g book. How many grams now?`, a + b, 'Adding something makes it heavier', `${a} + ${b} = ${a + b}`),
      num('Up to 1 kilogram', 'mq3-mass', 'How many more grams would make 1 kg?', 1000 - a - b, 'One kilogram is a thousand grams. Count up in hundreds', `1000 − ${a + b} = ${1000 - a - b}`),
    ], ([, t]) => 1000 - t);
  },
  cake: (r) => {
    const f = tens(r, 110, 240), s = tens(r, 50, 100);
    return quest(`A cake needs ${f} g of flour and ${s} g of sugar. We are making 2 cakes. How much flour and sugar is that altogether?`, [
      num('One cake', 'mq3-mass', 'How many grams of flour and sugar are in one cake?', f + s, 'Add the hundreds, then the tens', `${f} + ${s} = ${f + s}`),
      num('Two cakes', 'mq3-mass', 'How many grams for 2 cakes?', (f + s) * 2, 'Double your last answer', `Double ${f + s} is ${(f + s) * 2}`),
    ], ([t]) => t * 2);
  },
  backpack: (r) => {
    const g = int(r, 2, 8) * 100, out = int(r, 3, 9) * 100;
    return quest(`Rowan's backpack weighs 1 kg and ${g} g. Rowan takes out a map book that weighs ${out} g. How heavy is it now?`, [
      num('All in grams', 'mq3-mass', `How many grams is 1 kg and ${g} g?`, 1000 + g, 'One kilogram is a thousand grams', `1000 + ${g} = ${1000 + g}`),
      num('Take out the book', 'mq3-mass', `Take out ${out} g. How many grams is it now?`, 1000 + g - out, 'Taking out makes it lighter', `${1000 + g} − ${out} = ${1000 + g - out}`),
    ], ([t]) => t - out);
  },
  jugs: (r) => {
    const a = int(r, 6, 9) * 100, b = int(r, 1, 5) * 100;
    return quest('Fidget and Rowan each fill a jug at the falls. How much more water does Rowan have?', [
      num('Rowan\'s jug', 'mq3-scale', 'How many millilitres does Rowan have?', a, JUGC, `The water is at ${a} ml`, jug(a)),
      num('Fidget\'s jug', 'mq3-scale', 'How many millilitres does Fidget have?', b, JUGC, `The water is at ${b} ml`, jug(b)),
      num('How much more?', 'y3-measure', 'How many more millilitres does Rowan have?', a - b, 'How much more means find the difference', `${a} − ${b} = ${a - b}`),
    ], ([x, y]) => x - y);
  },
  cups: (r) => {
    const n = int(r, 3, 8), c = pick(r, [100, 200]);
    return quest(`A big bottle holds 2 litres of juice. We pour ${n} cups, with ${c} ml in each. How much juice is left?`, [
      num('All the cups', 'y3-measure', `How many millilitres are in ${n} cups of ${c} ml?`, n * c, 'Lots of the same amount, so multiply', `${n} × ${c} = ${n * c}`),
      num('What is left?', 'y3-measure', '2 litres is 2000 ml. How many millilitres are left?', 2000 - n * c, 'Take what we poured from the whole bottle', `2000 − ${n * c} = ${2000 - n * c}`),
    ], ([t]) => 2000 - t);
  },
  tins: (r) => {
    const n = pick(r, [2, 3, 4]), g = int(r, 1, Math.floor(9 / n)) * 100, m = n + int(r, 1, 3);
    return quest(`${n} tins that are all the same are on the scales. How much would ${m} tins weigh?`, [
      num('Read the scales', 'mq3-scale', `How many grams do the ${n} tins weigh?`, n * g, JUGC, `The needle is at ${n * g} g`, scales(n * g)),
      num('Just one tin', 'mq3-mass', 'How many grams does one tin weigh?', g, `Share the weight between the ${n} tins`, `${n * g} ÷ ${n} = ${g}`),
      num(`${m} tins`, 'mq3-mass', `So how many grams do ${m} tins weigh?`, m * g, 'Lots of one tin, so multiply', `${m} × ${g} = ${m * g}`),
    ], ([, t]) => t * m);
  },
});

// ---------------------------------------------------------------- Measure Mountain
const MOUNTAIN = Q('mountain', 'barometer', {
  camp: (r) => {
    const w = int(r, 6, 12), h = int(r, 2, 5), p = 2 * (w + h), spare = int(r, 3, 15);
    return quest(`The camp is a rectangle, ${w} metres long and ${h} metres wide. Old Barometer has ${p + spare} metres of rope to go round it. How much rope will be left?`, [
      num('Round the camp', 'y3-perimeter', 'How many metres is it all the way round the camp?', p, 'Add up all four sides', `${w} + ${h} + ${w} + ${h} = ${p}`, { kind: 'rect', w, h, unit: 'm' }),
      num('Rope left over', 'mq3-length', `There are ${p + spare} metres of rope. How many metres are left?`, spare, 'Take away the rope that goes round the camp', `${p + spare} − ${p} = ${spare}`),
    ], ([t]) => p + spare - t);
  },
  flags: (r) => {
    const s = pick(r, [4, 5, 6, 8, 10]), n = int(r, 2, 4);
    return quest(`Each mountain flag is a square with sides of ${s} cm. How much ribbon goes round the edges of ${n} flags?`, [
      num('Round one flag', 'y3-perimeter', 'How many centimetres is it round one flag?', 4 * s, 'A square has four sides, all the same', `4 × ${s} = ${4 * s}`, { kind: 'rect', w: s, h: s, unit: 'cm' }),
      num(`${n} flags`, 'mq3-length', `How many centimetres of ribbon for ${n} flags?`, 4 * s * n, 'Lots of the same length, so multiply', `${n} × ${4 * s} = ${4 * s * n}`),
    ], ([t]) => t * n);
  },
  pencil: (r) => {
    const l = int(r, 3, 11), mm = int(r, 1, 9);
    return quest(`Fidget measures a pencil. Old Barometer's pencil is ${mm} mm longer. How long is Old Barometer's pencil, in millimetres?`, [
      num('Read the ruler', 'n3-ruler', 'How many centimetres long is Fidget\'s pencil?', l, 'Start at 0, and look where the point ends', `It ends at ${l}`, { kind: 'ruler', length: l, max: 12 }),
      num('Change to millimetres', 'mq3-length', 'How many millimetres is that?', l * 10, 'One centimetre is ten millimetres', `${l} × 10 = ${l * 10}`),
      num('Add the extra', 'mq3-length', `Add ${mm} mm. How many millimetres long is the other pencil?`, l * 10 + mm, 'Longer means add', `${l * 10} + ${mm} = ${l * 10 + mm}`),
    ], ([, t]) => t + mm);
  },
  rope: (r) => {
    const m = int(r, 2, 5), cut = five(r, 30, 95);
    return quest(`Old Barometer has a ${m} metre rope. He cuts off ${cut} cm to tie up his tent. How long is the rope now?`, [
      num('Change to centimetres', 'mq3-length', `How many centimetres are in ${m} metres?`, m * 100, 'One metre is a hundred centimetres', `${m} × 100 = ${m * 100}`),
      num('Cut some off', 'mq3-length', `Cut off ${cut} cm. How many centimetres are left?`, m * 100 - cut, 'Cutting off means take away', `${m * 100} − ${cut} = ${m * 100 - cut}`),
    ], ([t]) => t - cut);
  },
  planks: (r) => {
    const m = int(r, 1, 3), n = pick(r, [2, 4, 5, 10]);
    return quest(`A ${m} metre plank is cut into ${n} equal steps for the mountain path. How long is each step?`, [
      num('Change to centimetres', 'mq3-length', `How many centimetres long is the ${m} metre plank?`, m * 100, 'One metre is a hundred centimetres', `${m} × 100 = ${m * 100}`),
      num(`Cut into ${n}`, 'mq3-length', `Cut it into ${n} equal steps. How many centimetres is each one?`, m * 100 / n, 'Equal parts, so divide', `${m * 100} ÷ ${n} = ${m * 100 / n}`),
    ], ([t]) => t / n);
  },
  path: (r) => {
    const a = tens(r, 120, 250), b = tens(r, 110, 220), left = tens(r, 50, 200);
    return quest(`The path to the top is ${a + b + left} metres long. We walk ${a} metres, have a rest, then walk ${b} metres more. How far is there still to go?`, [
      num('How far so far?', 'mq3-length', 'How many metres have we walked?', a + b, 'Two walks, one after the other, so add', `${a} + ${b} = ${a + b}`),
      num('How far to go?', 'mq3-length', `The path is ${a + b + left} metres. How many metres are left?`, left, 'Take what we have walked from the whole path', `${a + b + left} − ${a + b} = ${left}`),
    ], ([t]) => a + b + left - t);
  },
  garden: (r) => {
    const w = int(r, 6, 12), h = int(r, 2, 5), p = 2 * (w + h);
    return quest(`It is ${p} metres all the way round a rectangle garden. The long sides are ${w} metres each. How long is one short side?`, [
      num('The two long sides', 'y3-perimeter', `How many metres are the two long sides together?`, 2 * w, 'There are two of them, both the same', `2 × ${w} = ${2 * w}`),
      num('The two short sides', 'y3-perimeter', `Take that from ${p}. How many metres are the two short sides together?`, 2 * h, 'All the way round, take away the long sides', `${p} − ${2 * w} = ${2 * h}`),
      num('One short side', 'y3-perimeter', 'So how many metres is one short side?', h, 'Share it between the two short sides', `${2 * h} ÷ 2 = ${h}`),
    ], ([, t]) => t / 2);
  },
  climbers: (r) => {
    const a = int(r, 3, 8), d = int(r, 3, 6), b = a + int(r, 1, 4);
    return quest(`Fidget climbs ${a} metres every minute. Rowan climbs ${b} metres every minute. After ${d} minutes, how far ahead is Rowan?`, [
      num('Fidget\'s climb', 'mq3-length', `How many metres does Fidget climb in ${d} minutes?`, a * d, 'The same every minute, so multiply', `${d} × ${a} = ${a * d}`),
      num('Rowan\'s climb', 'mq3-length', `How many metres does Rowan climb in ${d} minutes?`, b * d, 'The same every minute, so multiply', `${d} × ${b} = ${b * d}`),
      num('How far ahead?', 'mq3-length', 'How many metres ahead is Rowan?', (b - a) * d, 'How far ahead means find the difference', `${b * d} − ${a * d} = ${(b - a) * d}`),
    ], ([x, y]) => y - x);
  },
});

// ---------------------------------------------------------------- Shape City
const FACTS: Partial<Record<Solid, { faces: number; edges: number; vertices: number }>> = { cube: { faces: 6, edges: 12, vertices: 8 }, cuboid: { faces: 6, edges: 12, vertices: 8 }, pyramid: { faces: 5, edges: 8, vertices: 5 }, prism: { faces: 5, edges: 9, vertices: 6 } };
const SOLID: Partial<Record<Solid, string>> = { cube: 'cube', cuboid: 'cuboid', pyramid: 'square-based pyramid', prism: 'triangular prism' };
type Part = 'faces' | 'edges' | 'vertices';
const HOW: Record<Part, string> = { faces: 'Count the flat surfaces. The dashed lines show the hidden ones', edges: 'Count every line where two faces meet, dashed ones too', vertices: 'Count the corners, including the hidden ones' };
const fact = (card: string, s: Solid, p: Part, colour: string) => num(card, 'mq3-solid', `How many ${p} does a ${SOLID[s]} have?`, FACTS[s]![p], HOW[p], `A ${SOLID[s]} has ${FACTS[s]![p]} ${p}`, { kind: 'solid', shape: s, colour });
const CITY = Q('city', 'beavers', {
  straws: (r) => {
    const s = pick(r, ['cube', 'prism', 'pyramid'] as Solid[]), n = FACTS[s]!.edges, have = int(r, 2, n - 2);
    return quest(`The beavers are making a ${SOLID[s]} out of straws, one for each edge. They have ${have} straws. How many more do they need?`, [
      fact('Count the edges', s, 'edges', 'yellow'),
      num('How many more?', 'mq3-solid', `They have ${have} straws. How many more do they need?`, n - have, 'Take what they have from what they need', `${n} − ${have} = ${n - have}`),
    ], ([t]) => t - have);
  },
  clay: (r) => {
    const [a, b] = shuffle(r, ['cube', 'prism', 'pyramid'] as Solid[]), x = FACTS[a]!.vertices, y = FACTS[b]!.vertices;
    return quest(`Every vertex of a model needs one ball of clay. The beavers are making a ${SOLID[a]} and a ${SOLID[b]}. How many balls of clay do they need?`, [
      fact('The first model', a, 'vertices', 'green'), fact('The second model', b, 'vertices', 'orange'),
      num('All the clay', 'mq3-solid', 'How many balls of clay altogether?', x + y, 'Add your last two answers', `${x} + ${y} = ${x + y}`),
    ], ([m, n]) => m + n);
  },
  paint: (r) => {
    const s = pick(r, ['cuboid', 'pyramid', 'prism'] as Solid[]), k = int(r, 2, 5), n = FACTS[s]!.faces;
    return quest(`A new building is shaped like a ${SOLID[s]}. Every face needs ${k} pots of paint. How many pots is that?`, [
      fact('Count the faces', s, 'faces', 'purple'),
      num('All the paint', 'mq3-solid', `Each face needs ${k} pots. How many pots altogether?`, n * k, 'Lots of the same number, so multiply', `${n} × ${k} = ${n * k}`),
    ], ([t]) => t * k);
  },
  windows: (r) => {
    const n = int(r, 3, 9), done = int(r, 3, n * 4 - 5);
    return quest(`Shape City Tower has ${n} rectangle windows. The beavers check every right angle, and they have done ${done}. How many are left to check?`, [
      num('One window', 'mq3-angle', 'How many right angles are in one rectangle?', 4, 'A right angle is a square corner. Count the corners', 'All its corners are right angles', { kind: 'shape', code: 'blue-rect' }),
      num(`${n} windows`, 'mq3-angle', `How many right angles are in ${n} windows?`, n * 4, 'Lots of the same number, so multiply', `${n} × 4 = ${n * 4}`),
      num('How many are left?', 'mq3-angle', `They have checked ${done}. How many are left?`, n * 4 - done, 'Take away the ones they have done', `${n * 4} − ${done} = ${n * 4 - done}`),
    ], ([, t]) => t - done);
  },
  tiles: (r) => {
    const h = int(r, 2, 5), t = int(r, 2, 6);
    return quest(`The city path has ${h} hexagon tiles and ${t} triangle tiles. How many sides is that altogether?`, [
      num('The hexagons', 'mq3-solid', `A hexagon has 6 sides. How many sides do ${h} hexagons have?`, h * 6, 'Count up in sixes', `${h} × 6 = ${h * 6}`),
      num('The triangles', 'mq3-solid', `How many sides do ${t} triangles have?`, t * 3, 'How many sides does one triangle have? Count up in those', `${t} × 3 = ${t * 3}`),
      num('Altogether', 'mq3-solid', 'How many sides altogether?', h * 6 + t * 3, 'Add your last two answers', `${h * 6} + ${t * 3} = ${h * 6 + t * 3}`),
    ], ([x, y]) => x + y);
  },
  mystery: (r) => {
    const [clue, s] = pick(r, [['It has 6 faces, and every one is a square.', 'cube'], ['It has 5 faces. One is a square and four are triangles.', 'pyramid'], ['It has 5 faces. Two are triangles and three are rectangles.', 'prism']] as [string, Solid][]);
    const names = [SOLID[s]!, ...shuffle(r, (['cube', 'pyramid', 'prism'] as Solid[]).filter((x) => x !== s)).map((x) => SOLID[x]!)], p = pick(r, ['edges', 'vertices'] as Part[]);
    return quest(`The beavers found a mystery block. ${clue} How many ${p} does it have?`, [
      one(r, 'Name the block', 'mq3-solid', `${clue} What is it?`, names, 'Picture each one in your head, and count its faces', `It is a ${SOLID[s]}`),
      num(`Count the ${p}`, 'mq3-solid', `How many ${p} does it have?`, FACTS[s]![p], p === 'edges' ? 'Count round the bottom, then the ones going up, then any round the top' : 'Count the corners at the bottom, then the corners at the top', `A ${SOLID[s]} has ${FACTS[s]![p]} ${p}`),
    ], (_, [x]) => FACTS[(Object.keys(SOLID) as Solid[]).find((k) => SOLID[k] === x)!]![p]);
  },
  sticks: (r) => {
    const s = pick(r, ['cube', 'prism', 'pyramid'] as Solid[]), n = FACTS[s]!.edges, p = pick(r, [2, 5, 10]);
    return quest(`The beavers build a ${SOLID[s]} from sticks. They need one for each edge, and sticks cost ${p}p each. How much will it cost?`, [
      fact('Count the edges', s, 'edges', 'red'),
      num('Buy the sticks', 'mq3-solid', `Sticks cost ${p}p each. How many pence is that?`, n * p, 'Lots of the same price, so multiply', `${n} × ${p} = ${n * p}`),
    ], ([t]) => t * p);
  },
  compare: (r) => {
    const p = pick(r, ['edges', 'vertices'] as Part[]), a: Solid = pick(r, ['cube', 'cuboid'] as Solid[]), b: Solid = pick(r, ['pyramid', 'prism'] as Solid[]), x = FACTS[a]![p], y = FACTS[b]![p];
    return quest(`Two new towers are going up. One is a ${SOLID[a]}, and one is a ${SOLID[b]}. How many more ${p} does the ${SOLID[a]} have?`, [
      fact(`The ${SOLID[a]}`, a, p, 'blue'), fact('The other tower', b, p, 'yellow'),
      num('How many more?', 'mq3-solid', `How many more ${p} does the ${SOLID[a]} have?`, x - y, 'How many more means find the difference', `${x} − ${y} = ${x - y}`),
    ], ([m, n]) => m - n);
  },
});

// ---------------------------------------------------------------- Compass Cove
const DIRS: Dir[] = ['north', 'east', 'south', 'west'], STEP: Record<Dir, [number, number]> = { north: [0, 1], east: [1, 0], south: [0, -1], west: [-1, 0] };
const TURN = { 1: 'a quarter turn', 2: 'a half turn', 3: 'a three-quarter turn' } as const;
const turned = (d: Dir, q: number, cw: boolean) => DIRS[(DIRS.indexOf(d) + (cw ? q : 4 - q)) % 4];
const turnStep = (r: Rng, card: string, say: string, d: Dir, q: 1 | 2 | 3, cw: boolean): Step => {
  const e = turned(d, q, cw);
  return one(r, card, 'mq3-turn', say, [e, ...shuffle(r, DIRS.filter((x) => x !== e))], `Go ${cw ? 'the way clock hands go' : 'the opposite way to clock hands'}, one right angle at a time`, `From ${d}, ${TURN[q]} ${cw ? 'clockwise' : 'anticlockwise'} is ${e}`, { kind: 'compass', facing: d, turn: { quarters: q, clockwise: cw } });
};
const sail = (story: (d: Dir, t: string, n: number) => string, q: 1 | 2 | 3, cw: boolean) => (r: Rng) => {
  const N = 5;
  for (;;) {
    const from: [number, number] = [int(r, 0, 4), int(r, 0, 4)], d = pick(r, DIRS), e = turned(d, q, cw), n = int(r, 2, 3);
    const go = (x: Dir, k: number): [number, number] => [from[0] + STEP[x][0] * k, from[1] + STEP[x][1] * k], ok = (p: number[]) => p.every((v) => v >= 0 && v < N);
    if (!ok(go(e, n))) continue;
    const spots = [go(e, n)];
    // Every other way it might have gone, then anywhere else
    for (const p of shuffle(r, [...DIRS.filter((x) => x !== e).map((x) => go(x, n)), go(e, n - 1), go(e, n + 1)])) if (spots.length < 4 && ok(p)) spots.push(p);
    if (spots.length < 4) continue;
    const put = shuffle(r, [...spots]), name = (i: number) => `square ${'ABCD'[i]}`, end = put.indexOf(spots[0]);
    const rest = shuffle(r, [0, 1, 2, 3].filter((i) => i !== end)).map(name);
    return quest(story(d, `${TURN[q]} ${cw ? 'clockwise' : 'anticlockwise'}`, n), [
      turnStep(r, 'Turn the boat', `The boat faces ${d}. It makes ${TURN[q]} ${cw ? 'clockwise' : 'anticlockwise'}. Which way does it face now?`, d, q, cw),
      one(r, `Sail ${n} squares`, 'mq3-route', `Now sail ${n} squares ${e}. Where do you land?`, [name(end), ...rest], 'Follow it with your finger, one square at a time', `${n} squares ${e} is ${name(end)}`, { kind: 'seachart', size: N, boat: from, face: e, spots: put }),
    ], (_, [x]) => name(put.findIndex((p) => p.join() === go(x as Dir, n).join())));
  }
};
const COVE = Q('cove', 'ripple', {
  shell: sail((d, t, n) => `Captain Ripple's boat faces ${d}. It makes ${t}, then sails ${n} squares to find a shell. Which square is it in?`, 1, true),
  buoy: sail((d, t, n) => `A buoy has floated off! The boat faces ${d}, makes ${t}, then sails ${n} squares. Which square is the buoy in?`, 1, false),
  harbour: sail((d, t, n) => `Time to go home. The boat faces ${d}, makes ${t}, then sails ${n} squares. Which square is home?`, 2, true),
  turns: (r) => {
    const a = pick(r, [1, 2, 3] as const), b = pick(r, [1, 2] as const), d = pick(r, DIRS);
    return quest(`Captain Ripple turns the wheel. First the boat makes ${TURN[a]}, then ${TURN[b]} more. How many right angles is that?`, [
      num('The first turn', 'mq3-turn', `How many right angles are in ${TURN[a]}?`, a, 'A quarter turn is one right angle', `${cap(TURN[a])} is ${a} right angle${a > 1 ? 's' : ''}`, { kind: 'compass', facing: d, turn: { quarters: a, clockwise: true } }),
      num('Both turns', 'mq3-turn', `Now add ${TURN[b]}. How many right angles altogether?`, a + b, 'Work out the second turn, then add', `${a} + ${b} = ${a + b}`),
    ], ([t]) => t + b);
  },
  spin: (r) => {
    const d = pick(r, DIRS), a = pick(r, [1, 2, 3] as const), b = pick(r, [1, 2] as const), m = turned(d, a, true);
    return quest(`The lighthouse lamp faces ${d}. It makes ${TURN[a]} clockwise, then ${TURN[b]} anticlockwise. Which way does it face at the end?`, [
      turnStep(r, 'The first turn', `From ${d}, make ${TURN[a]} clockwise. Which way does it face?`, d, a, true),
      turnStep(r, 'The second turn', `Now make ${TURN[b]} anticlockwise. Which way does it face at the end?`, m, b, false),
    ], (_, [x]) => turned(x as Dir, b, false));
  },
  voyage: (r) => {
    const e = int(r, 2, 6), n = int(r, 2, 6), k = pick(r, [2, 5, 10]);
    return quest(`Captain Ripple sails ${e} squares east and ${n} squares north. Every square is ${k} kilometres. How long is the voyage?`, [
      num('Count the squares', 'mq3-route', 'How many squares is that altogether?', e + n, 'Two parts of the journey, so add', `${e} + ${n} = ${e + n}`),
      num('Into kilometres', 'mq3-route', `Each square is ${k} kilometres. How many kilometres is the voyage?`, (e + n) * k, 'Lots of the same distance, so multiply', `${e + n} × ${k} = ${(e + n) * k}`),
    ], ([t]) => t * k);
  },
  back: (r) => {
    const s = int(r, 2, 6), w = int(r, 2, 6);
    return quest(`The island is ${s} squares south and ${w} squares west. Captain Ripple sails there, and back again the same way. How many squares is that?`, [
      num('There', 'mq3-route', 'How many squares is it to the island?', s + w, 'Two parts of the journey, so add', `${s} + ${w} = ${s + w}`),
      num('And back', 'mq3-route', 'How many squares is it there and back?', 2 * (s + w), 'The way back is just as long', `Double ${s + w} is ${2 * (s + w)}`),
    ], ([t]) => t * 2);
  },
  water: (r) => {
    const a = int(r, 2, 5), b = int(r, 2, 5), left = int(r, 3, 12), tank = (a + b) * 2 + left;
    return quest(`The boat has ${tank} litres of fuel, and uses 2 litres for every square. It sails ${a} squares north, then ${b} squares east. How much fuel is left?`, [
      num('Count the squares', 'mq3-route', 'How many squares does it sail?', a + b, 'Two parts of the journey, so add', `${a} + ${b} = ${a + b}`),
      num('Fuel used', 'mq3-route', '2 litres for every square. How many litres does it use?', (a + b) * 2, 'Double the number of squares', `${a + b} × 2 = ${(a + b) * 2}`),
      num('Fuel left', 'mq3-route', `It started with ${tank} litres. How many litres are left?`, left, 'Take away the fuel it used', `${tank} − ${(a + b) * 2} = ${left}`),
    ], ([, t]) => tank - t);
  },
});

// ---------------------------------------------------------------- Data Island
const DAYS: [string, string][] = [['Mon', 'Monday'], ['Tue', 'Tuesday'], ['Wed', 'Wednesday'], ['Thu', 'Thursday']];
const chart = (r: Rng) => {
  const step = pick(r, [2, 5, 10]), k = shuffle(r, [1, 2, 3, 4, 5, 6, 7, 8, 9]).slice(0, 4), v = k.map((x) => x * step), order = v.map((_, i) => i).sort((x, y) => v[y] - v[x]);
  return { v, order, day: (i: number) => DAYS[i][1], pic: { kind: 'barchart', bars: DAYS.map(([label], i) => ({ label, value: v[i] })), step } as Visual };
};
const READ = 'Go across from the top of the bar to the number scale';
const bar = (card: string, day: string, n: number, pic: Visual, what = 'boats sailed') => num(card, 'mq3-bar', `Look at the chart. How many ${what} on ${day}?`, n, READ, `The bar for ${day} reaches ${n}`, pic);
const PLACES = ['Gull Rock', 'Palm Isle', 'Crab Cove', 'Shell Bay'];
const ISLAND = Q('island', 'chartie', {
  boats: (r) => {
    const c = chart(r), [a, b] = shuffle(r, [0, 1, 2, 3]);
    return quest(`Chartie counted the boats every day. How many sailed on ${c.day(a)} and ${c.day(b)} altogether?`, [bar(`Read ${c.day(a)}`, c.day(a), c.v[a], c.pic), bar(`Read ${c.day(b)}`, c.day(b), c.v[b], c.pic), num('Add them', 'mq3-chart2', 'How many boats is that altogether?', c.v[a] + c.v[b], 'Add your last two answers', `${c.v[a]} + ${c.v[b]} = ${c.v[a] + c.v[b]}`)], ([x, y]) => x + y);
  },
  busiest: (r) => {
    const c = chart(r), hi = c.order[0], lo = c.order[3];
    return quest('Chartie wants to know about the busiest day and the quietest day. How many more boats sailed on the busiest day?', [
      one(r, 'The busiest day', 'mq3-bar', 'Which day had the most boats?', [c.day(hi), c.day(lo), c.day(c.order[1])], 'Look for the tallest bar', `The tallest bar is ${c.day(hi)}`, c.pic),
      bar('How many that day?', c.day(hi), c.v[hi], c.pic),
      num('How many more?', 'mq3-chart2', `The quietest day was ${c.day(lo)}. How many more boats sailed on ${c.day(hi)}?`, c.v[hi] - c.v[lo], 'Read the shortest bar, then find the difference', `${c.v[hi]} − ${c.v[lo]} = ${c.v[hi] - c.v[lo]}`, c.pic),
    ], ([, n]) => n - Math.min(...c.v));
  },
  shells: (r) => {
    const each = pick(r, [2, 10]), [a, b] = shuffle(r, [...PLACES]), n = int(r, 3, 8) * each, m = int(r, 1, 7) * each + each / 2;
    const v: Visual = { kind: 'pictogram', rows: [{ label: a, count: n }, { label: b, count: m }], each, icon: 'shell' };
    const how = 'Look at the key. What is one picture worth, and what is half a picture worth?';
    return quest(`The explorers found shells at ${a} and ${b}. How many did they find altogether?`, [
      num(a, 'mq3-picto', `How many shells were found at ${a}?`, n, how, `${n / each} × ${each} = ${n}`, v), num(b, 'mq3-picto', `How many shells were found at ${b}?`, m, how, `${(m - each / 2) / each} × ${each}, and ${each / 2} more, is ${m}`, v),
      num('Altogether', 'mq3-picto', 'How many shells altogether?', n + m, 'Add your last two answers', `${n} + ${m} = ${n + m}`),
    ], ([x, y]) => x + y);
  },
  visitors: (r) => {
    const [a, b, c] = shuffle(r, [...PLACES]), x = int(r, 12, 40), y = int(r, 12, 40), z = x + y + int(r, 3, 20);
    const v: Visual = { kind: 'table', head: ['Island', 'Visitors'], rows: shuffle(r, [[a, String(x)], [b, String(y)], [c, String(z)]]) };
    return quest(`Did more people visit ${c} than ${a} and ${b} put together? How many more?`, [
      num('Add the two', 'mq3-table', `How many people visited ${a} and ${b} altogether?`, x + y, 'Find both in the table, then add', `${x} + ${y} = ${x + y}`, v),
      num('How many more?', 'mq3-table', `How many more people visited ${c}?`, z - x - y, `Find ${c} in the table, then find the difference`, `${z} − ${x + y} = ${z - x - y}`, v),
    ], ([t]) => z - t);
  },
  tickets: (r) => {
    const c = chart(r), a = pick(r, [0, 1, 2, 3]), p = pick(r, [2, 3, 5]);
    return quest(`Tickets for the lookout cost £${p} each. How much money did Chartie take on ${c.day(a)}?`, [
      bar(`Read ${c.day(a)}`, c.day(a), c.v[a], c.pic, 'tickets were sold'), num('Work out the money', 'mq3-chart2', `Each ticket is £${p}. How many pounds is that?`, c.v[a] * p, 'Lots of the same price, so multiply', `${c.v[a]} × ${p} = ${c.v[a] * p}`),
    ], ([t]) => t * p);
  },
  goal: (r) => {
    const c = chart(r), tot = c.v[0] + c.v[1], more = tens(r, 10, 50);
    return quest(`Chartie wants to spot ${tot + more} crabs. The chart shows how many Chartie has seen on Monday and Tuesday. How many more does Chartie need?`, [
      bar('Read Monday', 'Monday', c.v[0], c.pic, 'crabs were seen'), bar('Read Tuesday', 'Tuesday', c.v[1], c.pic, 'crabs were seen'),
      num('Both days', 'mq3-chart2', 'How many crabs is that altogether?', tot, 'Add your last two answers', `${c.v[0]} + ${c.v[1]} = ${tot}`),
      num('How many more?', 'mq3-chart2', `Chartie wants ${tot + more}. How many more crabs?`, more, 'Count up, or find the difference', `${tot + more} − ${tot} = ${more}`),
    ], ([, , t]) => tot + more - t);
  },
  teams: (r) => {
    const n = int(r, 5, 12), [a, b] = shuffle(r, [...PLACES]), x = int(r, 6, n * 4 - 5);
    const v: Visual = { kind: 'table', head: ['Island', 'Explorers'], rows: [[a, String(x)], [b, String(n * 4 - x)]] };
    return quest('All the explorers from both islands are making teams of 4. How many teams will there be?', [
      num('All the explorers', 'mq3-table', 'How many explorers are there altogether?', n * 4, 'Find both numbers in the table, then add', `${x} + ${n * 4 - x} = ${n * 4}`, v),
      num('Teams of 4', 'mq3-table', 'How many teams of 4 can they make?', n, 'Count up in fours until you get there', `${n * 4} ÷ 4 = ${n}`),
    ], ([t]) => t / 4);
  },
  fish: (r) => {
    const each = pick(r, [2, 5, 10]), n = int(r, 4, 9), g = int(r, 2, n * each - 3);
    const v: Visual = { kind: 'pictogram', rows: [{ label: 'Red boat', count: n * each }, { label: 'Blue boat', count: int(r, 1, 8) * each }], each, icon: 'fish' };
    return quest(`The red boat gave ${g} of its fish to the seals. How many fish did it have left?`, [
      num('Read the pictogram', 'mq3-picto', 'How many fish did the red boat catch?', n * each, 'Look at the key. What is one picture worth?', `${n} × ${each} = ${n * each}`, v),
      num('Feed the seals', 'mq3-picto', `It gave away ${g}. How many fish are left?`, n * each - g, 'Giving away means take away', `${n * each} − ${g} = ${n * each - g}`),
    ], ([t]) => t - g);
  },
});

export const QUESTS_3: QuestTemplate[] = [...VALLEY, ...HARBOUR, ...MWOODS, ...FFALLS, ...MOUNTAIN, ...CITY, ...COVE, ...ISLAND];
