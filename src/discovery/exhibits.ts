/**
 * The Discovery Museum's exhibits. Each Discovery pack becomes an exhibit in
 * a gallery, with six stages: Meet, Explore (the pack's cards), Investigate
 * (find the parts, then make a prediction), Experiment (change something and
 * see), Create (put in order, sort, or design) and Discover (the pack's quiz).
 *
 * Everything a stage says comes from the pack's own cards, so the facts keep
 * their sources; `checkExhibit` makes sure of it. A pack with no exhibit here
 * still appears in the museum (in New Arrivals) with Meet, Explore and Discover.
 */
import * as P from './pics';
import { SCENES, SPOT_R, W, H, type Scene } from './scenes';
import type { DiscoveryPack } from './types';
import { SCIENCE_EXHIBITS } from './exhibits2';
import { BATCH2_EXHIBITS } from './exhibits3';
import { BATCH3_EXHIBITS } from './exhibits4';
import { miniGame } from './minigames';

/** Said two ways: Ezra (short, spoken) and Ebony-Rose (Year 3). */
export interface Two { young: string; older: string }

export type GalleryId = 'plants' | 'animals' | 'body' | 'space' | 'science' | 'earth' | 'past';
export const GALLERIES: { id: GalleryId; young: string; older: string; colour: string }[] = [
  { id: 'plants', young: 'Garden Room', older: 'Plant Lab', colour: '#7BC74D' },
  { id: 'animals', young: 'Animal House', older: 'Animal World', colour: '#F5A524' },
  { id: 'body', young: 'All About Me', older: 'Human Body', colour: '#F2729B' },
  { id: 'space', young: 'Sky Room', older: 'Space Gallery', colour: '#8B5CF6' },
  { id: 'science', young: 'Science Corner', older: 'Science Lab', colour: '#3BA7E8' },
  { id: 'earth', young: 'Rocks and Weather', older: 'Planet Earth', colour: '#D9774B' },
  { id: 'past', young: 'Toys Long Ago', older: 'Toys Through Time', colour: '#D9A066' },
];

export interface Predict { q: Two; options: { label: string; pic: string }[]; answer: number; result: Two; card: number; evidence: string }

export type LabId = 'grow' | 'hide' | 'tail' | 'daynight' | 'octopus' | 'phases' | 'planets' | 'shadow' | 'magnet' | 'rockmaker' | 'weather' | 'seeds' | 'arm' | 'senses' | 'materials' | 'bee' | 'legs' | 'plate' | 'season' | 'soil' | 'oldnew';
export interface Experiment { lab: LabId; how: Two; found: Two; card: number; evidence: string }

export type Create =
  | { kind: 'order'; title: string; ask: Two; steps: { label: string; pic: string }[]; young?: number[] }
  | { kind: 'sort'; title: string; ask: Two; /** Said after a wrong box. */ hint: Two; bins: [string, string]; items: { label: string; pic: string; bin: 0 | 1; young?: boolean }[] }
  | { kind: 'design'; title: string; ask: Two; design: 'tiger' | 'octopus' };

export interface Exhibit {
  pack: string;
  gallery: GalleryId;
  /** What the toy says when its case opens. */
  greet: Two;
  meet: Two;
  /** Parts to find in the scene, by id: fewer for Ezra. */
  find: { young: string[]; older: string[] };
  predict: Predict;
  experiment: Experiment;
  /** The Challenge level's extra question, answered by what the experiment found out. */
  why: { q: string; options: string[]; answer: number; evidence: string };
  create: Create;
  /** Mini games to play here, by id (see minigames.ts). */
  miniGames?: string[];
}

/** The six stages, in order. */
export const STAGES = ['meet', 'explore', 'investigate', 'experiment', 'create', 'discover'] as const;
export type Stage = typeof STAGES[number];
export const STAGE_NAMES: Record<Stage, string> = { meet: 'Meet', explore: 'Explore', investigate: 'Investigate', experiment: 'Experiment', create: 'Create', discover: 'Discover' };
export const STAGE_ABOUT: Record<Stage, Two> = {
  meet: { young: 'Say hello!', older: 'Discover the subject' },
  explore: { young: 'Look and listen', older: 'Pictures and facts' },
  investigate: { young: 'Find and guess', older: 'Observe and predict' },
  experiment: { young: 'Try it out', older: 'Change something and see' },
  create: { young: 'Make it', older: 'Build, sort or design' },
  discover: { young: 'Quiz time', older: 'Show what you learned' },
};

/** Planet pictures for ordering, from the pack's drawings. */
const PLANET_STEPS = [
  { label: 'Mercury', pic: P.PIC_MERCURY }, { label: 'Venus', pic: P.svg('<circle cx="32" cy="32" r="18" fill="#D9A066" stroke="#2F3B52" stroke-width="3"/><path d="M18 26h28M16 36h32" stroke="#D9A066" stroke-width="3"/>') },
  { label: 'Earth', pic: P.PIC_EARTH }, { label: 'Mars', pic: P.PIC_MARS }, { label: 'Jupiter', pic: P.PIC_JUPITER },
  { label: 'Saturn', pic: P.PIC_SATURN }, { label: 'Uranus', pic: P.svg('<circle cx="32" cy="32" r="18" fill="#9EE6C9" stroke="#2F3B52" stroke-width="3"/>') }, { label: 'Neptune', pic: P.PIC_NEPTUNE },
];
/** Moon shapes for ordering: how much is lit, from the right. */
export function moonShape(lit: number): string {
  // lit 0 (new) .. 1 (full); the lit edge grows from the right, as seen from the UK
  const r = 22, c = 32;
  if (lit <= 0.02) return P.svg(`<circle cx="${c}" cy="${c}" r="${r}" fill="#2B2F6B" stroke="#2F3B52" stroke-width="3"/>`);
  if (lit >= 0.98) return P.svg(`<circle cx="${c}" cy="${c}" r="${r}" fill="#FFF1A8" stroke="#2F3B52" stroke-width="3"/>`);
  const k = Math.abs(1 - 2 * lit) * r; // half-width of the terminator ellipse
  const sweep = lit < 0.5 ? 0 : 1;
  return P.svg(`<circle cx="${c}" cy="${c}" r="${r}" fill="#2B2F6B" stroke="#2F3B52" stroke-width="3"/><path d="M${c} ${c - r}A${r} ${r} 0 0 1 ${c} ${c + r}A${k.toFixed(1)} ${r} 0 0 ${sweep} ${c} ${c - r}z" fill="#FFF1A8"/><circle cx="${c}" cy="${c}" r="${r}" fill="none" stroke="#2F3B52" stroke-width="3"/>`);
}

/** Primates for sorting: with a tail (monkeys) or without (apes). */
function primate(fur: string, tail: 'long' | 'curl' | 'none', big = false): string {
  const t = tail === 'long' ? `<path d="M40 44C52 48 58 40 58 30" fill="none" stroke="${fur}" stroke-width="5" stroke-linecap="round"/>`
    : tail === 'curl' ? `<path d="M40 44C56 46 60 32 52 28C46 26 46 34 52 34" fill="none" stroke="${fur}" stroke-width="5" stroke-linecap="round"/>` : '';
  const s = big ? 1.15 : 1;
  return P.svg(`<g transform="translate(32 34) scale(${s}) translate(-32 -34)">${t}<ellipse cx="32" cy="42" rx="11" ry="13" fill="${fur}" stroke="#2F3B52" stroke-width="2.5"/><path d="M22 38l-6 14M42 38l6 14M27 54l-2 6M37 54l2 6" stroke="${fur}" stroke-width="5" stroke-linecap="round"/><circle cx="32" cy="22" r="11" fill="${fur}" stroke="#2F3B52" stroke-width="2.5"/><ellipse cx="32" cy="25" rx="7" ry="6" fill="#FFC2A1"/><circle cx="29" cy="21" r="1.6" fill="#2F3B52"/><circle cx="35" cy="21" r="1.6" fill="#2F3B52"/></g>`);
}

export const EXHIBITS: Exhibit[] = [
  {
    pack: 'sunflowers', gallery: 'plants',
    greet: { young: 'Hello up there! I love the Sun!', older: 'Good morning! I am facing the Sun. How tall do you think I will grow?' },
    meet: { young: "Hello! I'm Curio. Let's find out about sunflowers, the flowers that love the Sun!", older: "Welcome to the Plant Lab! I'm Curio, your guide. Today we're studying sunflowers: how they grow, and why they follow the Sun." },
    find: { young: ['petals', 'stem', 'leaf'], older: ['middle', 'petals', 'stem', 'leaf'] },
    predict: {
      q: { young: 'One seed goes in a dark cupboard. One goes by a sunny window. Which grows big?', older: 'We plant one seed in a dark cupboard and one by a sunny window, and water both. Which do you predict will grow strong and tall?' },
      options: [{ label: 'The sunny window', pic: P.PIC_DAY }, { label: 'The dark cupboard', pic: P.PIC_NIGHT }],
      answer: 0, card: 4, evidence: 'needs water and a sunny spot',
      result: { young: 'The sunny one grows big! Seeds need water and sunshine.', older: 'The one by the window grows strong and tall. A sunflower needs water and a sunny spot to grow.' },
    },
    experiment: {
      lab: 'grow', card: 4, evidence: 'needs water and a sunny spot',
      how: { young: 'Choose water or no water, and sunny or dark. Then tap Wait a week!', older: 'Change the water and the light, then wait a week at a time. Try at least two different ways.' },
      found: { young: 'Sunflowers need water and sunshine to grow big and strong.', older: 'A sunflower needs water and a sunny spot to grow strong and tall. Without both, it cannot grow well.' },
    },
    why: { q: 'Why did the sunflower in the dark cupboard grow so badly?', options: ['It had no sunny spot', 'It had too much water', 'Sunflowers only grow at night'], answer: 0, evidence: 'a sunny spot' },
    create: {
      kind: 'order', title: 'My sunflower life cycle',
      ask: { young: 'Put the sunflower in order, from seed to flower.', older: "Build the sunflower's life cycle: put each stage in order." },
      steps: [{ label: 'A seed', pic: P.PIC_SEED }, { label: 'A little sprout', pic: P.PIC_SPROUT }, { label: 'A tall stem', pic: P.PIC_SUNFLOWER_TALL }, { label: 'The flower opens', pic: P.PIC_SUNFLOWER }, { label: 'New seeds', pic: P.PIC_SEEDS }],
      young: [0, 1, 3],
    },
  },
  {
    pack: 'tigers', gallery: 'animals',
    greet: { young: 'Um, hello! Do you like my stripes?', older: 'Oh, hello. I was hiding. Did my stripes fool you?' },
    meet: { young: "Hello! I'm Curio. Let's meet the tiger, the biggest cat in the world!", older: "Welcome to Animal World! I'm Curio. Our first animal is the tiger: the largest wild cat, with a stripy coat that's one of a kind." },
    find: { young: ['stripes', 'tail', 'paws'], older: ['stripes', 'belly', 'tail', 'paws'] },
    predict: {
      q: { young: 'The tiger comes to a river. What will it do?', older: 'A tiger reaches a wide river. Most cats hate water. What do you predict the tiger will do?' },
      options: [{ label: 'Swim across', pic: P.PIC_TIGER_SWIM }, { label: 'Run away', pic: P.PIC_FOOTPRINT }],
      answer: 0, card: 2, evidence: 'very good swimmers',
      result: { young: 'It swims across! Tigers are great swimmers.', older: 'It swims across! Unlike most cats, tigers like water and are very good swimmers.' },
    },
    experiment: {
      lab: 'hide', card: 1, evidence: 'hide in tall grass',
      how: { young: 'Pick a place for the tiger. Can you still see it?', older: 'Move the tiger to different places. Where is it hardest to spot?' },
      found: { young: 'Stripes help tigers hide in long grass.', older: "A tiger's stripes help it hide in tall grass and reeds while it creeps up on its prey. On open ground it is easy to see." },
    },
    why: { q: 'Why was the tiger hard to spot in the tall grass?', options: ['Its stripes help it hide', 'It was very small', 'It was fast asleep'], answer: 0, evidence: 'stripes help it hide' },
    create: { kind: 'design', title: 'My one-of-a-kind tiger', design: 'tiger', ask: { young: 'Give your tiger its own stripes!', older: "Every tiger's stripes are different. Design a stripe pattern no other tiger has." } },
  },
  {
    pack: 'monkeys', gallery: 'animals',
    greet: { young: 'Ooh ooh! Come and swing with me!', older: "Ooh ooh! Watch what I can do. Let's swing through the trees!" },
    meet: { young: "Hello! I'm Curio. Let's swing into the trees and meet the monkeys!", older: "Welcome back to Animal World! Today: monkeys. They live in troops, eat fruit, and some have tails that can hold on like a hand." },
    find: { young: ['tail', 'hand', 'food'], older: ['tail', 'hand', 'face', 'food'] },
    predict: {
      q: { young: 'A spider monkey lets go with its hands. Will it fall?', older: 'A spider monkey lets go of the branch with both hands. What do you predict will happen?' },
      options: [{ label: 'It holds on with its tail', pic: P.PIC_MONKEY_TAIL }, { label: 'It falls down', pic: P.PIC_FOOTPRINT }],
      answer: 0, card: 2, evidence: 'can hold on to things',
      result: { young: 'It holds on with its tail!', older: 'It hangs on with its tail! A spider monkey has a prehensile tail that can hold on to things.' },
    },
    experiment: {
      lab: 'tail', card: 2, evidence: 'can hold on to things',
      how: { young: 'Pick a tail. Then tap Let go!', older: 'Choose a tail, then make the monkey let go with its hands. Try both tails.' },
      found: { young: 'Some monkeys hold on with their tails!', older: 'Some monkeys, like spider monkeys, have a prehensile tail that can hold on to things. A short tail cannot grip.' },
    },
    why: { q: 'Why did the monkey with the short tail drop down?', options: ['A short tail cannot grip', 'Its arms were too long', 'Short tails are heavier'], answer: 0, evidence: 'a short tail cannot grip' },
    create: {
      kind: 'sort', title: 'Monkey or ape?', bins: ['Monkey (has a tail)', 'Ape (no tail)'],
      ask: { young: 'Monkeys have tails. Apes do not. Sort them!', older: 'Sort the primates. Look for a tail: monkeys have one, apes do not.' },
      hint: { young: 'Look for a tail. Can you see one?', older: 'Look for a tail. Monkeys have one, and apes do not.' },
      items: [
        { label: 'Spider monkey', pic: primate('#23324A', 'curl'), bin: 0, young: true },
        { label: 'Capuchin monkey', pic: primate('#A86B3C', 'long'), bin: 0, young: true },
        { label: 'Gorilla', pic: primate('#2F3B52', 'none', true), bin: 1, young: true },
        { label: 'Chimpanzee', pic: primate('#23324A', 'none'), bin: 1, young: true },
        { label: 'Orangutan', pic: primate('#D9774B', 'none', true), bin: 1 },
        { label: 'Squirrel monkey', pic: primate('#D9A066', 'long'), bin: 0 },
      ],
    },
  },
  {
    pack: 'hamsters', gallery: 'animals',
    greet: { young: 'Yawn! Is it night yet?', older: 'Yawn! Who woke me up in the daytime? I am busy at night, you know.' },
    meet: { young: "Hello! I'm Curio. Let's meet the hamster. It has a secret in its cheeks!", older: "Welcome to Animal World! Today: hamsters. Small rodents with stretchy cheek pouches, teeth that never stop growing, and a busy night life." },
    find: { young: ['cheek', 'ear', 'nose'], older: ['cheek', 'ear', 'nose', 'teeth'] },
    predict: {
      q: { young: "It's daytime. What is the hamster doing?", older: 'It is the middle of the afternoon. What do you predict a pet hamster is doing?' },
      options: [{ label: 'Sleeping', pic: P.PIC_BED }, { label: 'Running about', pic: P.PIC_FOOTPRINT }],
      answer: 0, card: 2, evidence: 'sleep in the day',
      result: { young: "It's asleep! Hamsters sleep in the day.", older: 'It is fast asleep. Hamsters are nocturnal: they sleep in the day and are busy at night.' },
    },
    experiment: {
      lab: 'daynight', card: 2, evidence: 'sleep in the day',
      how: { young: 'Change the time. What does the hamster do?', older: 'Change the time of day and watch the hamster. Try at least three times.' },
      found: { young: 'Hamsters sleep in the day and play at night.', older: 'Hamsters are nocturnal: they sleep in the day and are busy at night. So let a pet hamster sleep in the daytime.' },
    },
    why: { q: 'Why was the hamster asleep in the afternoon?', options: ['Hamsters are nocturnal', 'It was too cold', 'It had eaten too much'], answer: 0, evidence: 'hamsters are nocturnal' },
    create: {
      kind: 'order', title: "A hamster's night",
      ask: { young: "Put the hamster's night in order.", older: "Put a hamster's busy night in order." },
      steps: [{ label: 'It wakes up at night', pic: P.PIC_NIGHT }, { label: 'It fills its cheek pouches', pic: P.PIC_HAMSTER_CHEEKS }, { label: 'It carries food to its burrow', pic: P.PIC_HAMSTER_BURROW }, { label: 'It sleeps in the day', pic: P.PIC_BED }],
      young: [0, 1, 3],
    },
  },
  {
    pack: 'octopuses', gallery: 'animals',
    greet: { young: 'Ta-da! Look at my eight arms!', older: 'Ta-da! Eight arms and three hearts. Beat that!' },
    meet: { young: "Hello! I'm Curio. Let's dive under the sea and meet the octopus!", older: "Welcome to the deep end of Animal World! Today: the octopus. Eight arms, three hearts, no bones, and skin that can change colour." },
    find: { young: ['arm', 'eye', 'ink'], older: ['arm', 'suckers', 'eye', 'ink'] },
    predict: {
      q: { young: 'The octopus gets a fright. What will it squirt?', older: 'An octopus is in danger. What do you predict it will do to escape?' },
      options: [{ label: 'Dark ink', pic: P.PIC_INK }, { label: 'Bubbles', pic: P.PIC_WAVES }],
      answer: 0, card: 2, evidence: 'squirts a cloud of dark',
      result: { young: 'It squirts dark ink, then swims away!', older: 'It squirts a cloud of dark ink, which hides it while it makes a quick escape.' },
    },
    experiment: {
      lab: 'octopus', card: 4, evidence: 'blend in with rocks and sand',
      how: { young: 'Pick a colour for the octopus. Can the fish find it?', older: 'Choose a place, then change the octopus to the right colour so the fish can not spot it.' },
      found: { young: 'An octopus can change colour to match the rocks.', older: 'Octopuses can change the colour of their skin in a flash, to blend in with rocks and sand.' },
    },
    why: { q: 'Why does an octopus change colour?', options: ['To blend in with rocks and sand', 'To keep itself warm', 'To swim faster'], answer: 0, evidence: 'to blend in with rocks and sand' },
    create: { kind: 'design', title: 'My colour-change octopus', design: 'octopus', ask: { young: 'Make your own octopus!', older: 'Design your own octopus: choose its colour and its pattern.' } },
  },
  {
    pack: 'moon', gallery: 'space',
    greet: { young: 'Shh! I just put on my pyjamas.', older: 'Hello from the sky! I look different every night. Which shape is your favourite?' },
    meet: { young: "Hello! I'm Curio. Let's fly up and find out about the Moon!", older: "Welcome to the Space Gallery! I'm Curio. Today we're studying the Moon: why it shines, why it seems to change shape, and why it's covered in craters." },
    find: { young: ['crater', 'earth'], older: ['crater', 'earth', 'footprints'] },
    predict: {
      q: { young: 'Does the Moon make its own light?', older: 'The Moon shines brightly at night. Do you predict it makes its own light?' },
      options: [{ label: 'No, the Sun lights it', pic: P.PIC_SUN }, { label: 'Yes, like a lamp', pic: P.PIC_MOON }],
      answer: 0, card: 1, evidence: "doesn't make its own light",
      result: { young: 'No! The Sun lights it up.', older: "No. The Moon doesn't make its own light. We see it because it reflects light from the Sun." },
    },
    experiment: {
      lab: 'phases', card: 2, evidence: 'lights up different parts of it',
      how: { young: 'Move the Moon round the Earth. Watch its shape!', older: 'Move the Moon around its orbit. Watch how its shape looks from Earth. Try at least four places.' },
      found: { young: 'The Sun lights up different parts. So the Moon seems to change shape.', older: 'As the Moon travels around the Earth, the Sun lights up different parts of it, so our view changes. These shapes are called phases.' },
    },
    why: { q: 'Why does the Moon seem to change shape?', options: ['The Sun lights up different parts of it', 'Clouds cover bits of it', 'The Moon shrinks and grows'], answer: 0, evidence: 'the sun lights up different parts of it' },
    create: {
      kind: 'order', title: 'My Moon diary',
      ask: { young: 'Put the Moon shapes in order, thin to round.', older: 'Make a Moon diary: put the phases in order, from a thin crescent to full.' },
      steps: [{ label: 'Crescent', pic: moonShape(0.2) }, { label: 'Half', pic: moonShape(0.5) }, { label: 'Nearly full', pic: moonShape(0.78) }, { label: 'Full', pic: moonShape(1) }],
      young: [0, 1, 3],
    },
  },
  {
    pack: 'planets', gallery: 'space',
    greet: { young: 'Whee! Round and round the Sun!', older: 'All eight of us are here, going round and round the Sun. Hop aboard!' },
    meet: { young: "Hello! I'm Curio. Let's zoom off and visit the planets!", older: "Welcome to the Space Gallery! Today we're touring the solar system: the Sun, and the eight planets that travel around it." },
    find: { young: ['sun', 'earth', 'saturn'], older: ['sun', 'earth', 'jupiter', 'saturn'] },
    predict: {
      q: { young: 'Which is bigger, Earth or Jupiter?', older: 'Which do you predict is bigger: Earth, or Jupiter?' },
      options: [{ label: 'Jupiter', pic: P.PIC_JUPITER }, { label: 'Earth', pic: P.PIC_EARTH }],
      answer: 0, card: 2, evidence: 'largest planet',
      result: { young: 'Jupiter! It is the biggest planet.', older: 'Jupiter! It is the largest planet in our solar system.' },
    },
    experiment: {
      lab: 'planets', card: 1, evidence: 'small and rocky',
      how: { young: 'Tap a planet. Is it rocky, or made of gas?', older: 'Visit the planets one by one. Which are rocky, and which are gas giants? Visit at least four.' },
      found: { young: 'Planets near the Sun are rocky. The far ones are giant balls of gas.', older: 'The four planets nearest the Sun are small and rocky. Jupiter, Saturn, Uranus and Neptune are huge gas giants.' },
    },
    why: { q: 'Why could you not stand on Jupiter?', options: ['It is a gas giant, not rocky', 'It is too small', 'It is too close to the Sun'], answer: 0, evidence: 'gas giants' },
    miniGames: ['planet-hop'],
    create: {
      kind: 'order', title: 'My solar system model',
      ask: { young: 'Put the planets in order from the Sun.', older: 'Build a model of the solar system: put the eight planets in order, starting nearest the Sun.' },
      steps: PLANET_STEPS, young: [0, 1, 2, 3],
    },
  },
  ...SCIENCE_EXHIBITS,
  ...BATCH2_EXHIBITS,
  ...BATCH3_EXHIBITS,
];

export const exhibitFor = (packId: string) => EXHIBITS.find((e) => e.pack === packId);
export const sceneFor = (packId: string): Scene | undefined => SCENES[packId];

/** The steps a child uses (Ezra's can be fewer). */
export const orderSteps = (c: Extract<Create, { kind: 'order' }>, young: boolean) => (young && c.young ? c.young.map((k) => c.steps[k]) : c.steps);
export const sortItems = (c: Extract<Create, { kind: 'sort' }>, young: boolean) => (young ? c.items.filter((x) => x.young) : c.items);

const plain = (s: string) => s.replace(/\*\*/g, '').toLowerCase().replace(/[’']/g, "'");
const LINKISH = /https?:|www\.|\.com\b|\.org\b|\.uk\b|\.gov\b|<a\b/i;
const UNSAFE_SVG = /<script|<image|<foreignObject|href=|\bon\w+=|url\(/i;

/** Everything wrong with an exhibit (empty when it's fine to show the children). */
export function checkExhibit(e: Exhibit, packs: DiscoveryPack[]): string[] {
  const bad: string[] = [];
  const say = (m: string) => bad.push(`${e.pack}: ${m}`);
  const p = packs.find((x) => x.id === e.pack);
  if (!p) return [`${e.pack}: no pack with this id`];
  const onCard = (k: number, ev: string) => { const c = p.cards[k]; return !!c && plain([c.older.title, ...c.older.text, c.older.wow].join(' ')).includes(plain(ev)); };
  const sc = SCENES[e.pack];
  if (!sc) say('needs a scene to investigate');
  else {
    for (const id of [...e.find.young, ...e.find.older]) if (!sc.spots.some((s) => s.id === id)) say(`scene has no part "${id}"`);
    sc.spots.forEach((a, i) => {
      if (a.x < SPOT_R / 2 || a.x > W - SPOT_R / 2 || a.y < SPOT_R / 2 || a.y > H - SPOT_R / 2) say(`part "${a.id}" is off the picture`);
      sc.spots.slice(i + 1).forEach((b) => { if (Math.hypot(a.x - b.x, a.y - b.y) < SPOT_R * 2) say(`parts "${a.id}" and "${b.id}" are too close to tap apart`); });
    });
    if (e.find.young.length < 2 || e.find.older.length < 3) say('needs 2 parts for Ezra and 3 for Ebony-Rose to find');
  }
  const pr = e.predict;
  if (pr.options.length < 2 || pr.options.length > 3 || !pr.options[pr.answer]) say('prediction has bad options');
  if (!onCard(pr.card, pr.evidence)) say(`the prediction's answer isn't on card ${pr.card}`);
  if (!onCard(e.experiment.card, e.experiment.evidence)) say(`the experiment's finding isn't on card ${e.experiment.card}`);
  if (e.why.options.length !== 3 || !e.why.options[e.why.answer]) say('the why question needs three options');
  if (!plain(e.experiment.found.older).includes(plain(e.why.evidence))) say("the why question isn't answered by what the experiment found");
  for (const id of e.miniGames ?? []) if (miniGame(id)?.pack !== e.pack) say(`no mini game "${id}" for this pack`);
  const cr = e.create;
  if (cr.kind === 'order') {
    if (cr.steps.length < 3 || cr.steps.length > 8) say('order needs 3 to 8 steps');
    if (orderSteps(cr, true).length < 3 || orderSteps(cr, true).length > 4) say("Ezra's order needs 3 or 4 steps");
  }
  if (cr.kind === 'sort') {
    if (!cr.hint?.young || !cr.hint.older) say('sort needs a hint for both children');
    for (const young of [true, false]) { const xs = sortItems(cr, young); if (xs.length < 4 || !xs.some((x) => x.bin === 0) || !xs.some((x) => x.bin === 1)) say(`sort needs at least 4 items in both groups${young ? ' for Ezra' : ''}`); }
  }
  if (!e.greet?.young || !e.greet.older || e.greet.young.split(/\s+/).length > 12) say("needs a hello for both children (12 words at most for Ezra)");
  const words: string[] = [e.greet?.young ?? '', e.greet?.older ?? '', e.meet.young, e.meet.older, pr.q.young, pr.q.older, pr.result.young, pr.result.older, ...pr.options.map((o) => o.label), e.experiment.how.young, e.experiment.how.older, e.experiment.found.young, e.experiment.found.older, cr.ask.young, cr.ask.older, cr.title, e.why.q, ...e.why.options];
  if (cr.kind === 'order') words.push(...cr.steps.map((s) => s.label));
  if (cr.kind === 'sort') words.push(cr.hint.young, cr.hint.older, ...cr.bins, ...cr.items.map((s) => s.label));
  words.forEach((t) => { if (LINKISH.test(t)) say(`no links in what the children see: "${t}"`); });
  // Ezra hears these: keep every sentence short
  [e.meet.young, pr.q.young, pr.result.young, e.experiment.how.young, e.experiment.found.young, cr.ask.young, ...(cr.kind === 'sort' ? [cr.hint.young] : [])].forEach((t) => t.split(/(?<=[.!?])\s+/).forEach((sn) => { if (sn.split(/\s+/).length > 14) say(`Ezra's sentence is too long: "${sn}"`); }));
  const pics = [...pr.options.map((o) => o.pic), ...(cr.kind === 'order' ? cr.steps.map((s) => s.pic) : []), ...(cr.kind === 'sort' ? cr.items.map((s) => s.pic) : [])];
  pics.forEach((s, i) => { if (!s.startsWith('<svg') || UNSAFE_SVG.test(s)) say(`picture ${i} is not a safe drawing`); });
  return bad;
}
