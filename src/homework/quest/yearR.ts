/**
 * Reception skills added when Maths Quest got its own line-up: sorting into hoops,
 * matching two rows, hopping about a woodland, the order of a day, o'clock times
 * and toy coins. Everything is spoken; every answer is a picture or a number to 10.
 */
import { int, pick, shuffle, type Bit, type Hop, type Question, type Rng, type Scene, type Skill, type Thing, type Visual } from '../questions';

const pics = (r: Rng, items: { text: string; visual: Visual }[]): Pick<Question, 'choices' | 'choiceVisuals'> => {
  const s = shuffle(r, [...items]);
  return { choices: s.map((x) => x.text), choiceVisuals: s.map((x) => x.visual) };
};
const near = (r: Rng, ans: number, lo: number, hi: number): string[] => {
  const all = Array.from({ length: hi - lo + 1 }, (_, i) => lo + i).filter((x) => x !== ans && Math.abs(x - ans) <= 3);
  return shuffle(r, [ans, ...shuffle(r, all).slice(0, 2)]).map(String);
};

// ---------------------------------------------------------------- Sorting Meadow
const COLS = ['red', 'blue', 'yellow', 'purple'], KINDS = ['ball', 'leaf', 'button', 'flower'] as const;
const bitName = (b: Bit) => `the ${b.big ? 'big' : 'little'} ${b.colour} ${b.kind}`;
const mqrSort = (r: Rng): Question => {
  // One thing on its own can't look big or little, so sorting by size is only for finding the odd one out
  const hoops = r() < 0.5, rule = pick(r, hoops ? ['colour', 'kind'] as const : ['colour', 'size', 'kind'] as const);
  const [c1, c2] = shuffle(r, [...COLS]), [k1, k2] = shuffle(r, [...KINDS]);
  /** Something that fits hoop 1 or hoop 2, with everything the rule isn't about left to chance. */
  const make = (one: boolean): Bit => ({
    colour: rule === 'colour' ? (one ? c1 : c2) : pick(r, COLS),
    kind: rule === 'kind' ? (one ? k1 : k2) : pick(r, KINDS),
    big: rule === 'size' ? one : r() < 0.5,
  });
  const some = (one: boolean, n: number) => { const out: Bit[] = []; for (let g = 0; out.length < n && g < 200; g++) { const b = make(one); if (!out.some((x) => bitName(x) === bitName(b))) out.push(b); } return out; };
  const label = (one: boolean) => (rule === 'colour' ? `${one ? c1 : c2} things` : rule === 'size' ? `${one ? 'big' : 'little'} things` : one ? plural(k1) : plural(k2));
  if (hoops) {
    const one = r() < 0.5, keys = ['colour', 'kind'] as const;
    let group = some(one, 4), other = some(!one, 3);
    // The wrong hoop must not happen to match in some other way
    while (keys.some((k) => other.every((b) => b[k] === group[3][k]))) { group = some(one, 4); other = some(!one, 3); }
    const item = group[3];
    return { skill: 'mqr-sort', clue: rule === 'colour' ? 'Look at the colours in each hoop' : 'Look at what kind of things are in each hoop', text: '', say: 'Which hoop does this belong in?', answer: `the hoop of ${label(one)}`, input: 'choice', visual: { kind: 'bits', items: [item] },
      ...pics(r, [{ text: `the hoop of ${label(one)}`, visual: { kind: 'bits', items: group.slice(0, 3), hoop: 'orange' } }, { text: `the hoop of ${label(!one)}`, visual: { kind: 'bits', items: other, hoop: 'blue' } }]), hint: `It goes with the ${label(one)}` };
  }
  const good = some(true, 3), odd = some(false, 1)[0];
  return { skill: 'mqr-sort', clue: 'What is the same about all the others?', text: '', say: `This hoop is for ${label(true)}. Which one does not belong?`, answer: bitName(odd), input: 'choice', visual: { kind: 'bits', items: shuffle(r, [...good, odd]), hoop: 'orange' }, ...pics(r, [odd, ...good.slice(0, 2)].map((b) => ({ text: bitName(b), visual: { kind: 'bits', items: [b] } }))), hint: `The hoop is for ${label(true)}` };
};
const plural = (k: string) => (k === 'leaf' ? 'leaves' : `${k}s`);
const PAIRS: [Thing, Thing][] = [['acorn', 'apple'], ['duck', 'fish'], ['biscuit', 'apple'], ['acorn', 'biscuit']];
const many = (t: Thing) => (t === 'fish' ? t : `${t}s`);
const mqrTally = (r: Rng): Question => {
  const [a, b] = shuffle(r, [...pick(r, PAIRS)]), top = int(r, 2, 6), diff = int(r, 1, Math.min(4, 7 - top));
  const [na, nb] = r() < 0.5 ? [top + diff, top] : [top, top + diff], hi = na > nb ? a : b, lo = na > nb ? b : a;
  const visual: Visual = { kind: 'rows', top: [a, na], bottom: [b, nb] };
  if (r() < 0.5) return { skill: 'mqr-tally', clue: 'Follow the lines. Which row has some left over?', text: '', say: `Look at the two rows. Are there more ${many(a)}, or more ${many(b)}?`, answer: `more ${many(hi)}`, input: 'choice', visual, ...pics(r, [a, b].map((t) => ({ text: `more ${many(t)}`, visual: { kind: 'rocks', n: 1, item: t } }))), hint: `Some ${many(hi)} have no partner, so there are more ${many(hi)}` };
  return { skill: 'mqr-tally', clue: `Count only the ${many(hi)} with no line`, text: '', say: `How many more ${many(hi)} than ${many(lo)}?`, answer: String(diff), input: 'choice', choices: near(r, diff, 1, 6), visual, hint: `${diff} ${diff === 1 ? 'is' : 'are'} left over` };
};

// ---------------------------------------------------------------- Position Woods
type P = [number, number];
const VEC: Record<Hop['way'], P> = { forwards: [0, 1], backwards: [0, -1], left: [-1, 0], right: [1, 0] };
const land = (p: P, h: Hop): P => [p[0] + VEC[h.way][0] * h.n, p[1] + VEC[h.way][1] * h.n];
const inWood = (p: P) => p.every((v) => v >= 0 && v < 3);
const same = (a: P, b: P) => a[0] === b[0] && a[1] === b[1];
const STUMPS: P[] = [0, 1, 2].flatMap((y) => [0, 1, 2].map((x) => [x, y] as P));
const stumpName = ([x, y]: P) => `the ${['front', 'middle', 'back'][y]} row, ${['on the left', 'in the middle', 'on the right'][x]}`;
const hops = (n: number) => `${n} hop${n > 1 ? 's' : ''}`;
const randomHop = (r: Rng): Hop => ({ way: pick(r, ['forwards', 'forwards', 'backwards', 'left', 'right'] as const), n: int(r, 1, 2) });
const mqrDirection = (r: Rng): Question => {
  for (;;) {
    const at = pick(r, STUMPS), hop = randomHop(r), end = land(at, hop);
    if (!inWood(end)) continue;
    const others = shuffle(r, STUMPS.filter((p) => !same(p, end) && !same(p, at))).slice(0, 2);
    return { skill: 'mqr-direction', clue: 'Put your finger on Fidget, then hop it along with the arrow', text: '', say: `Fidget goes ${hop.way}, ${hops(hop.n)}. Where is Fidget now?`, answer: stumpName(end), input: 'choice', visual: { kind: 'stumps', at, hops: [hop] }, ...pics(r, [end, ...others].map((p) => ({ text: stumpName(p), visual: { kind: 'stumps', at: p } }))), hint: `${hops(hop.n)} ${hop.way}` };
  }
};
const TREATS: Thing[] = ['acorn', 'apple', 'biscuit'];
const mqrRoute = (r: Rng): Question => {
  for (;;) {
    const at = pick(r, STUMPS), h1 = randomHop(r), mid = land(at, h1), h2 = randomHop(r), end = land(mid, h2);
    if (!inWood(mid) || !inWood(end) || VEC[h1.way][0] * VEC[h2.way][0] + VEC[h1.way][1] * VEC[h2.way][1] !== 0) continue;
    const others = shuffle(r, STUMPS.filter((p) => ![at, mid, end].some((q) => same(p, q)))).slice(0, 2);
    const treats = shuffle(r, [...TREATS]);
    return { skill: 'mqr-route', clue: 'Do one arrow at a time, and hop your finger along', text: '', say: `Hop ${h1.way} ${h1.n}, then ${h2.way} ${h2.n}. What does Fidget find?`, answer: `the ${treats[0]}`, input: 'choice', visual: { kind: 'stumps', at, hops: [h1, h2], treats: [end, ...others].map((p, i) => ({ at: p, item: treats[i] })) }, ...pics(r, treats.map((t) => ({ text: `the ${t}`, visual: { kind: 'rocks', n: 1, item: t } }))), hint: `${hops(h1.n)} ${h1.way}, then ${hops(h2.n)} ${h2.way}` };
  }
};

// ---------------------------------------------------------------- Tick-Tock Falls
const SCENE_NAME: Record<Scene, string> = { wake: 'waking up', breakfast: 'eating breakfast', school: 'going to school', bed: 'going to bed', seed: 'planting a seed', shoot: 'a little shoot', bloom: 'a big flower', egg: 'an egg', crack: 'a cracking egg', chick: 'a fluffy chick', brick: 'one brick', wall: 'a little wall', house: 'a finished house' };
const STORIES: { scenes: [Scene, Scene, Scene]; about: string }[] = [
  { scenes: ['wake', 'breakfast', 'school'], about: 'Here is a school morning.' },
  { scenes: ['seed', 'shoot', 'bloom'], about: 'Here is a flower growing.' },
  { scenes: ['egg', 'crack', 'chick'], about: 'Here is an egg hatching.' },
  { scenes: ['brick', 'wall', 'house'], about: 'Here is a toy house being built.' },
];
const card = (s: Scene) => ({ text: SCENE_NAME[s], visual: { kind: 'cards', scenes: [s] } as Visual });
const mqrSequence = (r: Rng): Question => {
  const st = pick(r, STORIES), k = int(r, 0, 2);
  if (k === 0) {
    const others = shuffle(r, STORIES.filter((x) => x !== st).flatMap((x) => x.scenes)).slice(0, 1);
    return { skill: 'mqr-sequence', clue: 'Tell the story in your own words. What happens after that?', text: '', say: `${st.about} What comes next?`, answer: SCENE_NAME[st.scenes[2]], input: 'choice', visual: { kind: 'cards', scenes: [st.scenes[0], st.scenes[1], null] }, ...pics(r, [st.scenes[2], st.scenes[0], ...others].map(card)), hint: `First ${SCENE_NAME[st.scenes[0]]}, next ${SCENE_NAME[st.scenes[1]]}, last ${SCENE_NAME[st.scenes[2]]}` };
  }
  const first = k === 1;
  return { skill: 'mqr-sequence', clue: 'Tell the story in your own words, from the start to the end', text: '', say: `${st.about} Which picture comes ${first ? 'first' : 'last'}?`, answer: SCENE_NAME[st.scenes[first ? 0 : 2]], input: 'choice', ...pics(r, st.scenes.map(card)), hint: `First ${SCENE_NAME[st.scenes[0]]}, next ${SCENE_NAME[st.scenes[1]]}, last ${SCENE_NAME[st.scenes[2]]}` };
};
const PARTS = ['morning', 'afternoon', 'night'] as const;
const DOING: [string, (typeof PARTS)[number], Scene | 'home' | 'stars'][] = [
  ['The sun comes up, and we wake up.', 'morning', 'wake'], ['We eat our breakfast.', 'morning', 'breakfast'],
  ['School is over, so we walk home.', 'afternoon', 'home'], ['We had lunch, and now we go home.', 'afternoon', 'home'],
  ['We are fast asleep.', 'night', 'bed'], ['The stars are out.', 'night', 'stars'],
];
const mqrDaytime = (r: Rng): Question => {
  const [t, part, scene] = pick(r, DOING);
  return { skill: 'mqr-daytime', clue: 'Is it light or dark? Is the sun low or high?', text: '', say: `${t} Is it morning, afternoon or night?`, answer: part, input: 'choice', visual: { kind: 'cards', scenes: [scene] }, ...pics(r, PARTS.map((p) => ({ text: p, visual: { kind: 'sky', part: p } }))), hint: { morning: 'The sun comes up at the start of the day', afternoon: 'After lunch the sun is still up', night: 'It is dark, and we sleep' }[part] };
};
const mqrOclock = (r: Rng): Question => {
  if (r() < 0.6) {
    const [a, b, c] = shuffle(r, Array.from({ length: 12 }, (_, i) => i + 1));
    return { skill: 'mqr-oclock', clue: 'Look at the short red hand. Which number does it point to?', text: '', say: `Find the clock that says ${a} o'clock.`, answer: `${a} o'clock`, input: 'choice', ...pics(r, [a, b, c].map((n) => ({ text: `${n} o'clock`, visual: { kind: 'clock', h: n, m: 0 } }))), hint: `The short hand points to ${a}, and the long hand points straight up` };
  }
  const n = int(r, 1, 10);
  return { skill: 'mqr-oclock', clue: 'The long hand points straight up. Which number does the short red hand point to?', text: '', say: 'What time does the clock say?', answer: `${n} o'clock`, input: 'choice', choices: near(r, n, 1, 10).map((x) => `${x} o'clock`), visual: { kind: 'clock', h: n, m: 0 }, hint: `It is ${n} o'clock` };
};

// ---------------------------------------------------------------- Market Square
const EZRA_COINS = [1, 2, 5, 10];
const coin = (p: number) => ({ text: `the ${p}p coin`, visual: { kind: 'coins', pence: [p], dots: true } as Visual });
const mqrCoins = (r: Rng): Question => {
  const [a, b, c] = shuffle(r, [...EZRA_COINS]);
  if (r() < 0.65) return { skill: 'mqr-coins', clue: 'Look for the number, or count the dots', text: '', say: `Mrs Bustle needs a coin worth ${a}p. Which one is it?`, answer: `the ${a}p coin`, input: 'choice', ...pics(r, [a, b, c].map(coin)), hint: `It has ${a} ${a === 1 ? 'dot' : 'dots'}` };
  const top = Math.max(a, b, c);
  return { skill: 'mqr-coins', clue: 'A little coin can be worth more than a big one. Count the dots', text: '', say: 'Which coin is worth the most?', answer: `the ${top}p coin`, input: 'choice', ...pics(r, [a, b, c].map(coin)), hint: `${top} is the biggest number here` };
};
const GOODS: Thing[] = ['apple', 'biscuit', 'duck', 'car'];
const mqrPay = (r: Rng): Question => {
  const item = pick(r, GOODS), name = item === 'duck' || item === 'car' ? `toy ${item}` : item;
  if (r() < 0.45) {
    const [a, b, c] = shuffle(r, [...EZRA_COINS]);
    return { skill: 'mqr-pay', clue: 'Count the dots on the price tag, then find the coin with the same dots', text: '', say: `The ${name} costs ${a}p. Which coin pays for it?`, answer: `the ${a}p coin`, input: 'choice', visual: { kind: 'price', item, p: a }, ...pics(r, [a, b, c].map(coin)), hint: `${a} ${a === 1 ? 'dot' : 'dots'} on the tag, and ${a} on the coin` };
  }
  const p = int(r, 2, 10), nums = near(r, p, 1, 10).map(Number);
  const pile = (n: number) => ({ text: `${n} pennies`.replace(/^1 pennies/, '1 penny'), visual: { kind: 'coins', pence: Array(n).fill(1) } as Visual });
  return { skill: 'mqr-pay', clue: 'Count the dots on the price tag, then count the coins', text: '', say: `The ${name} costs ${p}p. Which coins pay for it?`, answer: `${p} pennies`, input: 'choice', visual: { kind: 'price', item, p }, ...pics(r, nums.map(pile)), hint: `${p}p is ${p} of the 1p coins` };
};
const mqrPiles = (r: Rng): Question => {
  const [a, b] = shuffle(r, Array.from({ length: 10 }, (_, i) => i + 1)), more = r() < 0.6, ans = more ? Math.max(a, b) : Math.min(a, b);
  const pile = (n: number) => ({ text: `${n} ${n === 1 ? 'penny' : 'pennies'}`, visual: { kind: 'coins', pence: Array(n).fill(1) } as Visual });
  return { skill: 'mqr-piles', clue: 'Count each pile, one coin at a time', text: '', say: `Here are two piles of 1p coins. Which pile is worth ${more ? 'more' : 'less'}?`, answer: pile(ans).text, input: 'choice', ...pics(r, [a, b].map(pile)), hint: `${Math.max(a, b)} is more than ${Math.min(a, b)}` };
};

export const QUEST_RB: Skill[] = [
  { id: 'mqr-sort', stage: 1, label: 'Sort by colour, size or kind', gen: mqrSort },
  { id: 'mqr-tally', stage: 1, label: 'Match two rows: how many more', gen: mqrTally },
  { id: 'mqr-direction', stage: 1, label: 'Forwards, backwards, left and right', gen: mqrDirection },
  { id: 'mqr-route', stage: 1, label: 'Follow two arrows', gen: mqrRoute },
  { id: 'mqr-sequence', stage: 1, label: 'First, next and last', gen: mqrSequence },
  { id: 'mqr-daytime', stage: 1, label: 'Morning, afternoon and night', gen: mqrDaytime },
  { id: 'mqr-oclock', stage: 1, label: "O'clock times", gen: mqrOclock },
  { id: 'mqr-coins', stage: 1, label: 'Know the 1p, 2p, 5p and 10p', gen: mqrCoins },
  { id: 'mqr-pay', stage: 1, label: 'Pay for something up to 10p', gen: mqrPay },
  { id: 'mqr-piles', stage: 1, label: 'Which pile of pennies is worth more', gen: mqrPiles },
];
