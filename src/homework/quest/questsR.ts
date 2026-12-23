/**
 * Year R's story Quests: two steps each, told aloud and answered with pictures
 * or numbers up to 10. The second step always needs what the first one found.
 */
import type { Bit, Hop, Question, Rng, Scene, Solid, Thing, Visual } from '../questions';
import type { FriendId } from './friends';
import { int, pick, quest, shuffle, three, type QuestStory, type QuestTemplate, type Step } from './questKit';

const many = (t: Thing) => (t === 'fish' ? t : `${t}s`);
const some = (n: number, t: Thing) => `${n} ${n === 1 ? t : many(t)}`;
const a = (t: string) => `${/^[aeiou]/.test(t) ? 'an' : 'a'} ${t}`;
const one = (t: Thing): Visual => ({ kind: 'rocks', n: 1, item: t });
const pence = (p: number): Visual => ({ kind: 'coins', pence: [p], dots: true });
const pennies = (n: number): Visual => ({ kind: 'coins', pence: Array.from({ length: n }, () => 1) });

const num = (r: Rng, card: string, skill: string, say: string, n: number, clue: string, visual?: Visual, hint = `It is ${n}`): Step =>
  ({ card, q: { skill, text: '', say, answer: String(n), input: 'choice', choices: three(r, n), clue, visual, hint } });
/** The right picture comes first in the list. */
const pic = (r: Rng, card: string, skill: string, say: string, xs: [string, Visual][], clue: string, visual?: Visual, hint = `It is ${xs[0][0]}`): Step => {
  const s = shuffle(r, [...xs]);
  return { card, q: { skill, text: '', say, answer: xs[0][0], input: 'choice', choices: s.map((x) => x[0]), choiceVisuals: s.map((x) => x[1]), clue, visual, hint } as Question };
};
const count = (r: Rng, t: Thing, n: number) => num(r, `Count the ${many(t)}`, 'mqr-story', `How many ${many(t)} can you count?`, n, 'Touch each one as you count', { kind: 'rocks', n, item: t });
const adding = (r: Rng, card: string, say: string, x: number, y: number, t: Thing) => num(r, card, 'mqr-story', say, x + y, 'Count the first group, then keep counting', { kind: 'groups', a: x, b: y, item: t }, `${x} and ${y} more makes ${x + y}`);
const taking = (r: Rng, card: string, say: string, n: number, gone: number, t: Thing) => num(r, card, 'mqr-story', say, n - gone, 'Count the ones that are still there', { kind: 'rocks', n, gone, item: t }, `${n} take away ${gone} leaves ${n - gone}`);

const Q = (region: string, friend: FriendId, all: Record<string, (r: Rng) => QuestStory>): QuestTemplate[] =>
  Object.entries(all).map(([id, intro]) => ({ id: `r-${region}-${id}`, region, track: 'R', friend, intro }));

// ---------------------------------------------------------------- Story shapes used in more than one place
const more = (story: (x: number, y: number) => string, ask: string, t: Thing) => (r: Rng) => {
  const x = int(r, 3, 6), y = int(r, 1, 3);
  return quest(story(x, y), [count(r, t, x), adding(r, 'How many now?', ask, x, y, t)], ([n]) => n + y);
};
const fewer = (story: (n: number, g: number) => string, ask: string, t: Thing) => (r: Rng) => {
  const n = int(r, 5, 9), g = int(r, 1, 3);
  return quest(story(n, g), [count(r, t, n), taking(r, 'How many are left?', ask, n, g, t)], ([c]) => c - g);
};

// ---------------------------------------------------------------- Sorting Meadow
const need = (who: Thing, what: Thing, story: string) => (r: Rng) => {
  const n = int(r, 4, 7), have = n - int(r, 1, 3);
  return quest(story, [count(r, who, n), num(r, 'How many more?', 'mqr-tally', `There ${have === 1 ? 'is' : 'are'} only ${some(have, what)}. How many more ${many(what)} do they need?`, n - have, `Count the ${many(who)} with no line`, { kind: 'rows', top: [who, n], bottom: [what, have] })], ([c]) => c - have);
};
const COLS = ['red', 'blue', 'yellow', 'green'], KINDS: Bit['kind'][] = ['ball', 'leaf', 'button', 'flower'];
const plural = (k: Bit['kind']) => (k === 'leaf' ? 'leaves' : `${k}s`);
const MEADOW = Q('meadow', 'squirrels', {
  picnic: more((_, y) => `The Sorting Squirrels are having a picnic. They have some acorns, and then they find ${y} more.`, 'Now add the new ones. How many acorns are there altogether?', 'acorn'),
  roll: fewer((_, g) => `Oh no! The squirrels put their acorns on a hill, and ${g} rolled away.`, 'Some rolled away. How many acorns are left?', 'acorn'),
  ducks: need('duck', 'biscuit', 'The ducks have come for tea in the meadow! Every duck would like one biscuit.'),
  apples: need('fish', 'apple', 'The squirrels want to give one apple to every fish in the pond. What a silly picnic!'),
  hoop: (r) => {
    const [c1, c2] = shuffle(r, [...COLS]), kinds = shuffle(r, [...KINDS]), n = int(r, 2, 3);
    const bits = (c: string, k: number): Bit[] => kinds.slice(0, k).map((kind) => ({ kind, colour: c, big: true }));
    const thing: Bit = { kind: kinds[3], colour: c1, big: true }, name = (c: string) => `the ${c} hoop`;
    return quest(`The squirrels have found a ${c1} ${kinds[3]}. Let's put it in the right hoop, then count.`, [
      pic(r, 'Find the hoop', 'mqr-sort', `Which hoop does the ${c1} ${kinds[3]} belong in?`, [[name(c1), { kind: 'bits', items: bits(c1, n), hoop: 'orange' }], [name(c2), { kind: 'bits', items: bits(c2, 3), hoop: 'blue' }]], 'Look at the colours in each hoop', { kind: 'bits', items: [thing] }),
      num(r, 'Count the hoop', 'mqr-sort', 'We put it in. How many things are in that hoop now?', n + 1, 'Touch each thing in the hoop as you count', { kind: 'bits', items: [...bits(c1, n), thing], hoop: 'orange' }),
    ], (_, [h]) => (h === name(c1) ? n : 3) + 1);
  },
  odd: (r) => {
    const [k1, k2] = shuffle(r, [...KINDS]), n = int(r, 2, 3), cols = shuffle(r, [...COLS]);
    const good: Bit[] = cols.slice(0, n).map((colour) => ({ kind: k1, colour, big: true })), odd: Bit = { kind: k2, colour: cols[0], big: true };
    const say = (b: Bit): [string, Visual] => [`the ${b.colour} ${b.kind}`, { kind: 'bits', items: [b] }];
    return quest(`This hoop is only for ${plural(k1)}. But something else has hopped in!`, [
      pic(r, 'Find the odd one', 'mqr-sort', 'Which one does not belong?', [say(odd), say(good[0]), say(good[1])], 'What is the same about all the others?', { kind: 'bits', items: shuffle(r, [...good, odd]), hoop: 'orange' }),
      num(r, 'How many are left?', 'mqr-sort', `We took it out. How many ${plural(k1)} are left in the hoop?`, n, 'Touch each one as you count', { kind: 'bits', items: good, hoop: 'orange' }),
    ], (_, [x]) => [...good, odd].filter((b) => say(b)[0] !== x).length);
  },
  rows: (r) => {
    const [x, y] = shuffle(r, ['acorn', 'apple', 'biscuit'] as Thing[]), lo = int(r, 2, 4), d = int(r, 1, 3), swap = r() < 0.5;
    const v: Visual = { kind: 'rows', top: swap ? [y, lo] : [x, lo + d], bottom: swap ? [x, lo + d] : [y, lo] };
    return quest(`The squirrels put their ${many(x)} and ${many(y)} in two long rows.`, [
      pic(r, 'Which has more?', 'mqr-more', `Are there more ${many(x)}, or more ${many(y)}?`, [[`more ${many(x)}`, one(x)], [`more ${many(y)}`, one(y)]], 'Follow the lines. Which row has some left over?', v),
      num(r, 'How many more?', 'mqr-tally', `Yes, more ${many(x)}! How many more?`, d, 'Count only the ones with no line', v),
    ], (_, [m]) => (m === `more ${many(x)}` ? lo + d - lo : NaN));
  },
  pond: more((_, y) => `The ducks are swimming on the meadow pond. Splash! ${y === 1 ? 'One more duck jumps' : `${y} more ducks jump`} in.`, 'How many ducks are on the pond now?', 'duck'),
});

// ---------------------------------------------------------------- Shape Village
const SIDES: Record<string, number> = { triangle: 3, square: 4, rect: 4 }, SAY: Record<string, string> = { triangle: 'triangle', square: 'square', rect: 'rectangle', circle: 'circle', star: 'star' };
const shape = (c: string, s: string): [string, Visual] => [`the ${SAY[s]}`, { kind: 'shape', code: `${c}-${s}` }];
const LOOK: Record<string, string> = { triangle: 'It has three corners, like a pointy roof', square: 'All its sides are the same length', rect: 'It has two long sides and two short sides' };
const part = (want: 'triangle' | 'square' | 'rect', story: string, others: string[]) => (r: Rng) => {
  const cols = shuffle(r, [...COLS]);
  return quest(story, [
    pic(r, `Find the ${SAY[want]}`, 'nr-shape', `Which shape is a ${SAY[want]}?`, [shape(cols[0], want), shape(cols[1], others[0]), shape(cols[2], others[1])], LOOK[want]),
    num(r, 'Count its sides', 'nr-shape', `How many sides does the ${SAY[want]} have?`, SIDES[want], 'Go round the edge with your finger and count each straight side', { kind: 'shape', code: `${cols[0]}-${want}` }),
  ], (_, [s]) => SIDES[Object.keys(SAY).find((k) => `the ${SAY[k]}` === s)!]);
};
const sticks = (want: 'triangle' | 'square', story: string) => (r: Rng) => {
  const n = SIDES[want], have = int(r, 1, n - 1), col = pick(r, COLS);
  return quest(story, [
    num(r, 'Count the sides', 'nr-shape', `How many sides does a ${want} have?`, n, 'Go round the edge with your finger and count each straight side', { kind: 'shape', code: `${col}-${want}` }),
    num(r, 'How many more?', 'mqr-story', `The beavers need one stick for each side. They have ${have}. How many more sticks do they need?`, n - have, `Start at the sticks they have, and count on to all the sides`, { kind: 'shape', code: `${col}-${want}` }, `${have} and ${n - have} more makes ${n}`),
  ], ([s]) => s - have);
};
const VILLAGE = Q('village', 'beavers', {
  roof: part('triangle', 'The Shape Builders need a pointy roof for their new house.', ['circle', 'square']),
  window: part('square', 'The Shape Builders need a window with all its sides the same.', ['circle', 'triangle']),
  sign: part('rect', 'The Shape Builders need a long sign to go over the shop.', ['circle', 'triangle']),
  tent: sticks('triangle', 'The beavers are making a triangle out of sticks, for a flag.'),
  frame: sticks('square', 'The beavers are making a square picture frame out of sticks.'),
  cars: more((_, y) => `Beep beep! The beavers' toy cars bring the bricks. Then ${y === 1 ? 'one more car comes' : `${y} more cars come`}.`, 'How many toy cars are there now?', 'car'),
  oddone: (r) => {
    const [s, o] = shuffle(r, ['circle', 'square', 'triangle', 'star']), cols = shuffle(r, [...COLS]);
    const label = (c: string, x: string): [string, Visual] => [`the ${c} ${SAY[x]}`, { kind: 'shape', code: `${c}-${x}` }];
    const all = [label(cols[0], o), label(cols[1], s), label(cols[2], s)];
    return quest('The beavers sorted their shapes, but one is in the wrong box!', [
      pic(r, 'Find the odd one', 'mqr-odd', 'Which shape is the odd one out?', all, 'Look at the sides and corners of each one'),
      num(r, 'How many are left?', 'mqr-odd', `The ${SAY[o]} goes back to its own box. There were 3 shapes. How many are left?`, 2, 'Hold up 3 fingers, then fold one down', undefined, '3 take away 1 leaves 2'),
    ], (_, [x]) => all.filter((y) => y[0] !== x).length);
  },
  roller: (r) => {
    const cols = shuffle(r, [...COLS]), b = (s: Solid, i: number): [string, Visual] => [`the ${s}`, { kind: 'solid', shape: s, colour: cols[i] }];
    return quest('The beavers have two blocks, a cube and a sphere. They want to roll one down the hill, and stand on the other.', [
      pic(r, 'Which one rolls?', 'mqr-solid', 'Which block rolls every way?', [b('sphere', 0), b('cube', 1)], 'Which one is round all over, like a ball?'),
      pic(r, 'Which one is left?', 'mqr-solid', 'Off it rolls! Which block is left to stand on?', [b('cube', 1), b('sphere', 0)], 'Look for flat sides, so it stays still'),
    ], (_, [x]) => (x === 'the sphere' ? 'the cube' : 'the sphere'));
  },
});

// ---------------------------------------------------------------- Position Woods
type P = [number, number];
const VEC: Record<Hop['way'], P> = { forwards: [0, 1], backwards: [0, -1], left: [-1, 0], right: [1, 0] }, BACK: Record<Hop['way'], Hop['way']> = { forwards: 'backwards', backwards: 'forwards', left: 'right', right: 'left' };
const land = (p: P, h: Hop): P => [p[0] + VEC[h.way][0] * h.n, p[1] + VEC[h.way][1] * h.n];
const inside = (p: P) => p.every((v) => v >= 0 && v < 3), key = (p: P) => p.join();
const STUMPS: P[] = [0, 1, 2].flatMap((y) => [0, 1, 2].map((x) => [x, y] as P));
const place = ([x, y]: P) => `the ${['front', 'middle', 'back'][y]} row, ${['on the left', 'in the middle', 'on the right'][x]}`;
const hops = (n: number) => `${n} hop${n > 1 ? 's' : ''}`;
const at = (p: P, h?: Hop[]): Visual => ({ kind: 'stumps', at: p, hops: h });
const TREATS: Thing[] = ['acorn', 'apple', 'biscuit'];
const trail = (story: string, firstUpDown: boolean) => (r: Rng) => {
  for (;;) {
    const from = pick(r, STUMPS), ud = pick(r, ['forwards', 'forwards', 'backwards'] as const), lr = pick(r, ['left', 'right'] as const);
    const h1: Hop = { way: firstUpDown ? ud : lr, n: int(r, 1, 2) }, h2: Hop = { way: firstUpDown ? lr : ud, n: int(r, 1, 2) };
    const mid = land(from, h1), end = land(mid, h2);
    if (!inside(mid) || !inside(end)) continue;
    const spare = (...no: P[]) => shuffle(r, STUMPS.filter((p) => !no.some((q) => key(q) === key(p)))).slice(0, 2);
    const treats = shuffle(r, [...TREATS]), spots = [end, ...spare(from, mid, end)].map((p, i) => ({ at: p, item: treats[i] }));
    return quest(story, [
      pic(r, 'The first arrow', 'mqr-direction', `Fidget goes ${h1.way}, ${hops(h1.n)}. Where is Fidget now?`, [mid, ...spare(mid, from)].map((p) => [place(p), at(p)]), 'Put your finger on Fidget, then hop it along with the arrow', at(from, [h1])),
      pic(r, 'The second arrow', 'mqr-route', `Now Fidget goes ${h2.way}, ${hops(h2.n)}. What does Fidget find?`, treats.map((t) => [`the ${t}`, one(t)]), 'Start where Fidget is now, and hop your finger along', { kind: 'stumps', at: mid, hops: [h2], treats: spots }),
    ], (_, [m]) => { const e = key(land(STUMPS.find((p) => place(p) === m)!, h2)); return `the ${spots.find((s) => key(s.at) === e)?.item}`; });
  }
};
const home = (story: string) => (r: Rng) => {
  for (;;) {
    const from = pick(r, STUMPS), h: Hop = { way: pick(r, ['forwards', 'backwards', 'left', 'right'] as const), n: 1 }, end = land(from, h);
    if (!inside(end)) continue;
    const others = shuffle(r, STUMPS.filter((p) => key(p) !== key(end) && key(p) !== key(from))).slice(0, 2), side = h.way === 'left' || h.way === 'right' ? 'forwards' : 'left';
    const arrow = (way: Hop['way']): [string, Visual] => [way, at([1, 1], [{ way, n: 1 }])];
    return quest(story, [
      pic(r, 'Hop!', 'mqr-direction', `Fidget goes ${h.way}, 1 hop. Where is Fidget now?`, [end, ...others].map((p) => [place(p), at(p)]), 'Put your finger on Fidget, then hop it along with the arrow', at(from, [h])),
      pic(r, 'The way back', 'mqr-direction', `Fidget went ${h.way}. Which arrow takes Fidget back again?`, [arrow(BACK[h.way]), arrow(h.way), arrow(side)], 'Going back is the opposite way', at(end)),
    ], (_, [m]) => { const p = STUMPS.find((q) => place(q) === m)!; return (Object.keys(VEC) as Hop['way'][]).find((w) => key(land(p, { way: w, n: 1 })) === key(from))!; });
  }
};
const OPP = { on: 'under', under: 'on', behind: 'in front of', 'in front of': 'behind' } as const;
const teddy = (story: string, pair: ['on', 'under'] | ['behind', 'in front of']) => (r: Rng) => {
  const w = pick(r, pair), o = OPP[w], t = (x: keyof typeof OPP | 'next to'): [string, Visual] => [`teddy ${x} the box`, { kind: 'position', where: x }];
  return quest(story, [
    pic(r, 'Find the teddy', 'mqr-position', `First, the teddy is ${w} the box. Can you find it?`, [t(w), t(o), t('next to')], 'Look at the box first. Then look for the teddy'),
    pic(r, 'Find it again', 'mqr-position', `Now the teddy goes to the opposite place, ${o} the box. Can you find it?`, [t(o), t(w), t('next to')], 'It is not where it was before'),
  ], (_, [x]) => t(OPP[(Object.keys(OPP) as (keyof typeof OPP)[]).find((k) => t(k)[0] === x)!])[0]);
};
const WOODS = Q('pwoods', 'pippa', {
  snack: trail('Fidget smells a snack in Position Woods! Pippa has drawn two arrows to help.', true),
  treasure: trail('Pippa has hidden a surprise on a tree stump. Follow both arrows to find it.', false),
  home: home('Fidget is playing on the tree stumps. Can you help Fidget hop there, and then back again?'),
  hat: home('Whoosh! The wind blew Fidget one stump away. Which way is back?'),
  climb: teddy('Pippa\'s teddy is playing in the woods. It likes to climb up and hide underneath.', ['on', 'under']),
  peep: teddy('Pippa and the teddy are playing hide and seek.', ['behind', 'in front of']),
  hops: (r) => {
    const x = int(r, 1, 2), y = int(r, 1, 2), v = at([0, 0], [{ way: 'forwards', n: x }, { way: 'right', n: y }]);
    return quest('Pippa\'s map has two arrows. The dots show how many hops to do.', [
      num(r, 'The first arrow', 'mqr-direction', 'Look at the forwards arrow. How many hops is it?', x, 'Count the dots under the first arrow', v),
      num(r, 'All the hops', 'mqr-route', 'Now count the right arrow too. How many hops is that altogether?', x + y, 'Count all the dots, under both arrows', v),
    ], ([n]) => n + y);
  },
  crumbs: fewer((_, g) => `Pippa drops biscuits along the path so nobody gets lost. Fidget eats ${g} of them!`, 'Fidget ate some. How many biscuits are left on the path?', 'biscuit'),
});

// ---------------------------------------------------------------- Tick-Tock Falls
const clock = (h: number): [string, Visual] => [`${h} o'clock`, { kind: 'clock', h, m: 0 }];
const later = (story: string, by: 1 | 2, ask: string) => (r: Rng) => {
  const h = int(r, 1, 10 - by), near = shuffle(r, [1, 2, 3, 4, 5, 6, 7, 8, 9, 10].filter((x) => x !== h + by && x !== h)).slice(0, 2);
  return quest(story, [
    { card: 'Read the clock', q: { skill: 'mqr-oclock', text: '', say: 'What time does Tock\'s clock say?', answer: `${h} o'clock`, input: 'choice', choices: three(r, h).map((x) => `${x} o'clock`), clue: 'The long hand points straight up. Which number does the short red hand point to?', visual: clock(h)[1], hint: `It is ${h} o'clock` } },
    pic(r, `${by} hour${by > 1 ? 's' : ''} later`, 'mqr-oclock', ask, [clock(h + by), clock(h), clock(near[0])], by === 1 ? 'The short red hand moves on to the next number' : 'The short red hand moves on two numbers', clock(h)[1]),
  ], ([n]) => `${n + by} o'clock`);
};
const NAME: Record<Scene, string> = { wake: 'waking up', breakfast: 'eating breakfast', school: 'going to school', bed: 'going to bed', seed: 'planting a seed', shoot: 'a little shoot', bloom: 'a big flower', egg: 'an egg', crack: 'a cracking egg', chick: 'a fluffy chick', brick: 'one brick', wall: 'a little wall', house: 'a finished house' };
const card = (s: Scene): [string, Visual] => [NAME[s], { kind: 'cards', scenes: [s] }];
const inOrder = (story: string, scenes: [Scene, Scene, Scene]) => (r: Rng) => quest(story, [
  pic(r, 'What is first?', 'mqr-sequence', 'Which picture comes first?', scenes.map(card), 'Tell the story in your own words. How does it start?'),
  pic(r, 'What is next?', 'mqr-sequence', 'And what comes next, straight after that?', [card(scenes[1]), card(scenes[2]), card(scenes[0])], 'Look at the first picture. What happens after that?', { kind: 'cards', scenes: [scenes[0], null] }),
], (_, [f]) => NAME[scenes[scenes.findIndex((s) => NAME[s] === f) + 1]]);
const FALLS = Q('sfalls', 'tock', {
  tea: later('Tock always has a drink of water 1 hour after the bell. Let\'s look at the clock.', 1, 'What will the clock look like 1 hour later?'),
  swim: later('Tock\'s friends are coming for a swim in 2 hours. When will that be?', 2, 'What will the clock look like 2 hours later?'),
  flower: inOrder('Tock planted something by the waterfall, and watched it every day.', ['seed', 'shoot', 'bloom']),
  chick: inOrder('Tap, tap, tap! Something is hatching by Tock\'s clock.', ['egg', 'crack', 'chick']),
  house: inOrder('Tock watched the beavers build a toy house.', ['brick', 'wall', 'house']),
  school: inOrder('Tock says it is a school day. Hurry up, sleepyhead!', ['wake', 'breakfast', 'school']),
  sky: (r) => {
    const [p, does, other] = pick(r, [['morning', 'breakfast', 'bed'], ['night', 'bed', 'breakfast']] as ['morning' | 'night', Scene, Scene][]);
    const sky = (x: 'morning' | 'afternoon' | 'night'): [string, Visual] => [x, { kind: 'sky', part: x }];
    return quest(`Tock looks out of the clock tower. ${p === 'morning' ? 'The sun is just coming up.' : 'It is dark, and the moon is out.'}`, [
      pic(r, 'Look at the sky', 'mqr-daytime', 'What part of the day is it? Morning, afternoon or night?', [sky(p), sky('afternoon'), sky(p === 'morning' ? 'night' : 'morning')], p === 'morning' ? 'Look for the sun, low down' : 'Look for the moon and stars'),
      pic(r, 'What do we do?', 'mqr-daytime', 'So what do we do at that time of day?', [card(does), card(other)], 'Think about your own day', sky(p)[1]),
    ], (_, [x]) => NAME[x === 'morning' ? 'breakfast' : 'bed']);
  },
  bells: (r) => {
    const h = int(r, 2, 8);
    return quest('Tock\'s clock rings one bell for every hour. After that, Tock rings one extra, just for fun!', [
      { card: 'Read the clock', q: { skill: 'mqr-oclock', text: '', say: 'What time does the clock say?', answer: `${h} o'clock`, input: 'choice', choices: three(r, h).map((x) => `${x} o'clock`), clue: 'The long hand points straight up. Which number does the short red hand point to?', visual: clock(h)[1], hint: `It is ${h} o'clock` } },
      num(r, 'Count the bells', 'mqr-oclock', 'The clock rings its bells, and Tock rings 1 more. How many rings is that?', h + 1, 'Say the clock\'s number, then one more', clock(h)[1], `${h} and 1 more makes ${h + 1}`),
    ], ([n]) => n + 1);
  },
});

// ---------------------------------------------------------------- Little Mountain
const JUG = { empty: 0, 'half full': 500, full: 1000 } as const, jug = (k: keyof typeof JUG): [string, Visual] => [`the ${k} jug`, { kind: 'jug', ml: JUG[k], max: 1000, step: 100, plain: true }];
const crate = (c: string): [string, Visual] => [`the ${c} crate`, { kind: 'shape', code: `${c}-square` }];
const tallest = (story: string, item: 'tower' | 'snake', most: string) => (r: Rng) => {
  const cols = shuffle(r, [...COLS]).slice(0, 3), sizes = [int(r, 7, 8), 5, int(r, 1, 2)], all = cols.map((c, i) => [`the ${c} ${item}`, { kind: 'thing', item, colour: c, size: sizes[i] }] as [string, Visual]);
  return quest(story, [
    pic(r, `Which is ${most}?`, 'nr-size', `Which ${item} is the ${most}?`, all, `Look for the one that goes the ${item === 'tower' ? 'highest' : 'furthest'}`),
    pic(r, `Now which is ${most}?`, 'nr-size', `That one goes home for a rest. Which ${item} is the ${most} now?`, all.slice(1), 'There are only two left. Compare them'),
  ], (_, [x]) => all.filter((y) => y[0] !== x)[0][0]);
};
const water = (story: string, from: keyof typeof JUG, to: keyof typeof JUG, does: string) => (r: Rng) => quest(story, [
  pic(r, `Find the ${from} jug`, 'mqr-full', `Which jug is ${from}?`, [from, ...(Object.keys(JUG) as (keyof typeof JUG)[]).filter((k) => k !== from)].map((k) => jug(k)), 'Look at where the top of the water is'),
  pic(r, 'What now?', 'mqr-full', does, [to, ...(Object.keys(JUG) as (keyof typeof JUG)[]).filter((k) => k !== to)].map((k) => jug(k)), 'Think about how much water is in it now', jug(from)[1]),
], (_, [x]) => (x === jug(from)[0] ? jug(to)[0] : ''));
const MOUNTAIN = Q('mmountain', 'barometer', {
  tower: tallest('Old Barometer is measuring three towers on the mountain.', 'tower', 'tallest'),
  snake: tallest('Three sleepy snakes are lying in the sun. Old Barometer has his tape measure ready!', 'snake', 'longest'),
  packs: (r) => {
    const [x, y] = shuffle(r, [...COLS]), heavy = pick(r, ['left', 'right'] as const), v: Visual = { kind: 'balance', left: heavy === 'left' ? x : y, right: heavy === 'left' ? y : x, heavy };
    return quest('Old Barometer has two crates to carry up the mountain. He takes the heavy one, and you take the light one.', [
      pic(r, 'Which is heavier?', 'nr-heavy', 'Which crate is heavier?', [crate(x), crate(y)], 'The heavier crate pulls its side down', v),
      pic(r, 'Which is yours?', 'nr-heavy', 'Old Barometer takes that one. Which crate do you carry?', [crate(y), crate(x)], 'Yours is the one that went up', v),
    ], (_, [h]) => [x, y].map((c) => crate(c)[0]).find((c) => c !== h)!);
  },
  drink: water('Old Barometer has a full jug of water. Fidget is thirsty, and drinks half of it!', 'full', 'half full', 'Fidget drinks half of the water. What does the jug look like now?'),
  finish: water('There is half a jug of water left. Glug, glug! Fidget finishes it.', 'half full', 'empty', 'Fidget drinks all the rest. What does the jug look like now?'),
  fill: water('The empty jug needs filling at the mountain stream, right up to the top.', 'empty', 'full', 'We fill it right to the top. What does the jug look like now?'),
  weigh: (r) => {
    const n = int(r, 3, 6), m = int(r, 1, 3);
    return quest('Old Barometer weighs things with apples! The little bag weighs the same as these apples.', [
      num(r, 'The little bag', 'nr-heavy', 'How many apples does the little bag weigh?', n, 'Touch each apple as you count', { kind: 'rocks', n, item: 'apple' }),
      num(r, 'The big bag', 'nr-heavy', `The big bag weighs ${some(m, 'apple')} more. How many apples does the big bag weigh?`, n + m, 'Heavier means more apples. Keep counting', { kind: 'groups', a: n, b: m, item: 'apple' }, `${n} and ${m} more makes ${n + m}`),
    ], ([c]) => c + m);
  },
  camp: fewer((_, g) => `Old Barometer packed apples for the climb. At the camp, everyone was hungry, and they ate ${g}.`, 'They ate some. How many apples are left for the top of the mountain?', 'apple'),
});

// ---------------------------------------------------------------- Market Square
const GOODS: Thing[] = ['apple', 'biscuit', 'fish'];
const tag = (t: Thing, p: number): Visual => ({ kind: 'price', item: t, p });
const price = (r: Rng, t: Thing, p: number) => num(r, `What does the ${t} cost?`, 'mqr-pay', `How many pence does the ${t} cost?`, p, 'Count the dots on the price tag', tag(t, p), `The ${t} costs ${p}p`);
const payWith = (r: Rng, card: string, say: string, n: number, visual?: Visual) => pic(r, card, 'mqr-pay', say, [n, ...three(r, n, 1, 5).map(Number).filter((x) => x !== n)].map((x) => [`${x} pence`, pennies(x)]), 'Count the 1p coins in each pile', visual);
const MARKET = Q('market', 'bustle', {
  apples: (r) => {
    const n = int(r, 2, 5), t = pick(r, ['apple', 'biscuit'] as Thing[]);
    return quest(`Fidget wants to buy some ${many(t)} from Mrs Bustle. Each one costs 1p.`, [count(r, t, n), payWith(r, 'Pay for them', `Each ${t} costs 1p. Which pile of coins pays for them all?`, n, { kind: 'rocks', n, item: t })], ([c]) => `${c} pence`);
  },
  two: (r) => {
    const [x, y] = shuffle(r, [...GOODS]), p = int(r, 2, 5), q = int(r, 1, 4);
    return quest(`Fidget would like ${a(x)} and ${a(y)}, please, Mrs Bustle!`, [price(r, x, p), num(r, 'Add the other one', 'mqr-pay', `The ${y} costs ${q}p. How many pence is that altogether?`, p + q, 'Start with the first price, then count on the dots', tag(y, q), `${p} and ${q} more makes ${p + q}`)], ([c]) => c + q);
  },
  change: (r) => {
    const have = pick(r, [5, 10]), p = int(r, have === 5 ? 1 : 6, have - 1), t = pick(r, GOODS);
    return quest(`Fidget has ${have}p to spend at the market, and sees something nice.`, [price(r, t, p), num(r, 'What is left?', 'mqr-pay', `Fidget has ${have}p and spends ${p}p. How many pence are left?`, have - p, 'Count back from what Fidget had', pennies(have), `${have} take away ${p} leaves ${have - p}`)], ([c]) => have - c);
  },
  swap: (r) => {
    const n = pick(r, [2, 5, 10]), all = shuffle(r, [1, 2, 5, 10].filter((x) => x !== n)).slice(0, 2);
    return quest('Fidget\'s pocket is full of 1p coins. Mrs Bustle will swap them for one coin that is worth the same.', [
      num(r, 'Count the coins', 'mqr-piles', 'How many pence does Fidget have?', n, 'Touch each coin as you count', pennies(n)),
      pic(r, 'Find one coin', 'mqr-coins', 'Which one coin is worth the same as all of those?', [n, ...all].map((x) => [`${x}p`, pence(x)]), 'Count the dots on each coin', pennies(n)),
    ], ([c]) => `${c}p`);
  },
  cheaper: (r) => {
    const [x, y] = shuffle(r, [...GOODS]), p = int(r, 1, 4), q = p + int(r, 2, 4);
    return quest(`Mrs Bustle has ${a(x)} and ${a(y)}. Fidget would like the one that costs less.`, [
      pic(r, 'Which costs less?', 'mqr-piles', 'Which one costs less?', [[`the ${x}`, tag(x, p)], [`the ${y}`, tag(y, q)]], 'The one that costs less has fewer dots'),
      payWith(r, 'Pay for it', `Yes, the ${x}! Which pile of coins pays for it?`, p, tag(x, p)),
    ], (_, [w]) => `${w === `the ${x}` ? p : q} pence`);
  },
  till: (r) => {
    const n = int(r, 3, 6), m = int(r, 1, 3);
    return quest(`Mrs Bustle is counting her 1p coins. Then a customer gives her ${m} more.`, [
      num(r, 'Count the coins', 'mqr-piles', 'How many pence does Mrs Bustle have?', n, 'Touch each coin as you count', pennies(n)),
      num(r, 'Add the new ones', 'mqr-piles', `She gets ${m}p more. How many pence is that altogether?`, n + m, 'Start with what she had, and count on', pennies(n), `${n} and ${m} more makes ${n + m}`),
    ], ([c]) => c + m);
  },
  queue: (r) => {
    const n = int(r, 3, 7);
    return quest('A line of ducks is waiting at the stall. Every duck wants one biscuit, and biscuits cost 1p each.', [count(r, 'duck', n), num(r, 'How many pence?', 'mqr-pay', 'Every duck pays 1p. How many pence does Mrs Bustle get?', n, 'One penny for each duck', { kind: 'rows', top: ['duck', n], bottom: ['biscuit', n] })], ([c]) => c);
  },
  sold: fewer((_, g) => `Mrs Bustle puts her best apples on the stall. Then a customer buys ${g}.`, 'The customer took some. How many apples are left on the stall?', 'apple'),
});

export const QUESTS_R: QuestTemplate[] = [...MEADOW, ...VILLAGE, ...WOODS, ...FALLS, ...MOUNTAIN, ...MARKET];
