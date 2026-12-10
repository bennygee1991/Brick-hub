/**
 * Number Rocket's six planets, each with a Year R side and a Year 3 side: the
 * story Captain Nova tells, a worked example Beep shows step by step, the
 * skills practised together and alone, and an optional Extra mission. Each
 * planet mended gives a rocket part.
 */
import type { Visual } from '../questions';

export type Track = 'R' | '3';
export type PlanetId = 'number' | 'add' | 'sub' | 'pattern' | 'fraction' | 'measure';

export interface ExampleStep {
  /** Written big (readers) and said. */
  text?: string;
  say: string;
  /** Change the picture for this step. */
  visual?: Visual;
  /** Count the picture's items out loud, lighting each one. */
  count?: boolean;
}
export interface Example { visual: Visual; steps: ExampleStep[] }

export interface PlanetSide {
  /** What this planet is about, in a few words (for grown-ups and readers). */
  about: string;
  /** Captain Nova's mission, said when the planet opens. */
  story: string;
  skills: string[];
  extra: string[];
  example: Example;
}

export interface Planet {
  id: PlanetId;
  name: string;
  /** Planet colours: base, stripe or crater, glow. */
  look: [string, string, string];
  rings?: boolean;
  part: { id: string; name: string };
  R: PlanetSide;
  '3': PlanetSide;
}

export const PLANETS: Planet[] = [
  {
    id: 'number', name: 'Number Planet', look: ['#7CC6FE', '#3B82C4', '#BFE6FF'], part: { id: 'nose', name: 'the nose cone' },
    R: {
      about: 'Counting to 10, dice patterns, ten frames, fingers',
      story: 'Oh no! Beep dropped the moon rocks all over Number Planet. Can you help count them?',
      skills: ['nr-count', 'nr-dice', 'nr-frame', 'nr-fingers', 'nr-match'], extra: ['r-onemore', 'r-subitise'],
      example: { visual: { kind: 'rocks', n: 6 }, steps: [
        { say: "Beep found some moon rocks. Let's count them together. We touch each rock once." },
        { say: '', count: true },
        { text: '6 rocks', say: 'The last number we say tells us how many. There are 6 rocks!' },
      ] },
    },
    '3': {
      about: 'Place value to 1,000: hundreds, tens and ones, comparing, number lines',
      story: "The Number Planet's crystal counter has scrambled! Help Beep read the big numbers and put them in order.",
      skills: ['y3-place', 'n3-partition', 'n3-compare', 'n3-line', 'y3-moreless'], extra: ['r-pyramid', 'y3-roman'],
      example: { visual: { kind: 'blocks', hundreds: 3, tens: 4, ones: 7 }, steps: [
        { text: '3 hundreds, 4 tens, 7 ones', say: 'Here are 3 hundreds, 4 tens and 7 ones.' },
        { text: '300 + 40 + 7 = 347', say: '300 add 40 add 7 makes 347.' },
        { text: 'The 4 is worth 40', say: 'The 4 is in the tens place, so it is worth 40, not 4.' },
      ] },
    },
  },
  {
    id: 'add', name: 'Addition Planet', look: ['#8EE07A', '#4E9A2C', '#D9F7CF'], part: { id: 'window', name: 'the window' },
    R: {
      about: 'Putting groups together, one more, filling five',
      story: 'On Addition Planet, rocks love to join together. How many are there when they meet?',
      skills: ['nr-combine', 'nr-onemore', 'nr-bonds5'], extra: ['r-bonds10', 'r-add20'],
      example: { visual: { kind: 'groups', a: 3, b: 2 }, steps: [
        { say: 'Captain Nova has 3 rocks. Beep has 2 rocks.' },
        { say: "Let's put them together and count them all.", count: true },
        { text: '3 + 2 = 5', say: '3 and 2 make 5 altogether!' },
      ] },
    },
    '3': {
      about: 'Column addition, estimating, how many more',
      story: 'The space station needs energy crystals! Add them up in columns, and estimate first so you can check.',
      skills: ['n3-coladd', 'n3-estimate', 'n3-crystals', 'y3-add'], extra: ['r-steps2', 'y3-word'],
      example: { visual: { kind: 'column', a: 248, b: 136, op: '+', done: 0 }, steps: [
        { text: '248 + 136 is about 250 + 150 = 400', say: 'First, estimate. 248 is about 250, and 136 is about 150. So the answer is about 400.' },
        { text: 'Ones: 8 + 6 = 14', say: 'Start with the ones. 8 add 6 is 14. Write the 4, and carry 1 ten.', visual: { kind: 'column', a: 248, b: 136, op: '+', done: 1 } },
        { text: 'Tens: 4 + 3 + 1 = 8', say: 'Now the tens. 4 add 3, add the 1 we carried, is 8.', visual: { kind: 'column', a: 248, b: 136, op: '+', done: 2 } },
        { text: 'Hundreds: 2 + 1 = 3', say: 'Then the hundreds. 2 add 1 is 3. The answer is 384.', visual: { kind: 'column', a: 248, b: 136, op: '+', done: 3 } },
        { text: '384 is close to 400', say: 'Check: 384 is close to our estimate of 400. Brilliant!' },
      ] },
    },
  },
  {
    id: 'sub', name: 'Subtraction Planet', look: ['#FFB27A', '#E06C2B', '#FFE3CC'], part: { id: 'fins', name: 'the fins' },
    R: {
      about: 'Taking away, one less, missing to make 10',
      story: "Whoosh! On Subtraction Planet the wind blows rocks away. Help Beep see how many are left.",
      skills: ['nr-takeaway', 'nr-oneless', 'nr-lost'], extra: ['r-bonds10', 'r-sub20'],
      example: { visual: { kind: 'rocks', n: 5 }, steps: [
        { say: "There are 5 rocks. Let's count them.", count: true },
        { say: 'Whoosh! 2 rocks float away.', visual: { kind: 'rocks', n: 5, gone: 2 } },
        { say: 'Now count the rocks that are left.', count: true },
        { text: '5 − 2 = 3', say: '5 take away 2 leaves 3.' },
      ] },
    },
    '3': {
      about: 'Column subtraction with exchanging, checking with the inverse',
      story: 'The fuel tanks are leaking! Work out what is left with column subtraction, then check it by adding.',
      skills: ['n3-colsub', 'n3-check', 'n3-missing', 'y3-sub'], extra: ['y3-money', 'y3-word'],
      example: { visual: { kind: 'column', a: 532, b: 215, op: '−', done: 0 }, steps: [
        { text: 'Ones: 2 − 5? Not enough!', say: 'Start with the ones. 2 take away 5? There are not enough ones.' },
        { text: 'Exchange a ten: 12 − 5 = 7', say: 'So we exchange one ten for ten ones. Now it is 12 take away 5, which is 7.', visual: { kind: 'column', a: 532, b: 215, op: '−', done: 1 } },
        { text: 'Tens: 2 − 1 = 1', say: 'The tens: there are 2 tens left, take away 1 is 1.', visual: { kind: 'column', a: 532, b: 215, op: '−', done: 2 } },
        { text: 'Hundreds: 5 − 2 = 3', say: 'The hundreds: 5 take away 2 is 3. The answer is 317.', visual: { kind: 'column', a: 532, b: 215, op: '−', done: 3 } },
        { text: 'Check: 317 + 215 = 532', say: 'Check by adding back: 317 add 215 is 532. It works!' },
      ] },
    },
  },
  {
    id: 'pattern', name: 'Pattern Planet', look: ['#C9A7FF', '#7C4DDB', '#EBDDFF'], rings: true, part: { id: 'boosters', name: 'the boosters' },
    R: {
      about: 'Repeating patterns, the order of numbers to 10',
      story: "Pattern Planet's lights blink in patterns. Can you work out what comes next?",
      skills: ['nr-pattern', 'nr-line'], extra: ['r-steps', 'nr-onemore'],
      example: { visual: { kind: 'pattern', items: ['red-circle', 'blue-square', 'red-circle', 'blue-square'] }, steps: [
        { say: 'Look: red circle, blue square, red circle, blue square.' },
        { say: 'It keeps going round and round, like a song. Red circle, blue square.' },
        { text: 'red circle', say: 'So next comes a red circle!', visual: { kind: 'shape', code: 'red-circle' } },
      ] },
    },
    '3': {
      about: 'Counting in 4s, 8s, 50s and 100s, sequence rules, tables facts',
      story: 'The star beacons flash in number patterns. Crack the rules to switch them on!',
      skills: ['y3-count', 'n3-rule', 'y3-t348', 'n3-scale'], extra: ['r-tall', 'r-multiples'],
      example: { visual: { kind: 'numberline', min: 0, max: 48, step: 8, labels: [0, 8, 16, 24, 32, 40, 48] }, steps: [
        { text: '16, 24, 32, ?', say: 'Look at 16, 24, 32. What is happening?' },
        { text: '16 → 24 is + 8', say: 'From 16 to 24 is 8 more. From 24 to 32 is 8 more too.' },
        { text: 'Rule: add 8. 32 + 8 = 40', say: 'The rule is add 8. So the next number is 40.' },
      ] },
    },
  },
  {
    id: 'fraction', name: 'Fraction Planet', look: ['#FF9EC4', '#D9467E', '#FFE0EC'], part: { id: 'engine', name: 'the engine' },
    R: {
      about: 'Sharing fairly, doubles, equal or not',
      story: 'The aliens on Fraction Planet always share fairly. Help them make it the same for everyone!',
      skills: ['nr-share', 'nr-double', 'nr-fair'], extra: ['r-half', 'r-share'],
      example: { visual: { kind: 'share', total: 6, groups: 2 }, steps: [
        { say: 'Two aliens want to share 6 rocks fairly.' },
        { say: 'Give one rock to each alien. Then one more each. Then one more each.' },
        { text: '3 and 3', say: 'Each alien gets 3. Fair shares are the same!' },
      ] },
    },
    '3': {
      about: 'Tenths, fractions of amounts, equivalent fractions, comparing',
      story: 'The space pizza oven is cutting slices! Work out the fractions so every crew member gets the right share.',
      skills: ['n3-tenths', 'y3-fracof', 'y3-fraceq', 'n3-compfrac'], extra: ['y3-div', 'r-fracof'],
      example: { visual: { kind: 'fraction', num: 3, den: 10 }, steps: [
        { text: '10 equal parts', say: 'This bar is cut into 10 equal parts. Each part is one tenth.' },
        { text: '3 shaded = 3/10', say: '3 parts are shaded. That is 3 tenths.' },
        { text: '10/10 = 1 whole', say: 'And 10 tenths make one whole bar.' },
      ] },
    },
  },
  {
    id: 'measure', name: 'Measure Planet', look: ['#FFD95A', '#C99A00', '#FFF3BF'], rings: true, part: { id: 'flag', name: 'the flag' },
    R: {
      about: 'Longer, taller, shorter, heavier, lighter, shapes',
      story: 'Everything on Measure Planet comes in different sizes. Help Beep compare them!',
      skills: ['nr-size', 'nr-heavy', 'nr-shape'], extra: ['nr-size', 'r-more'],
      example: { visual: { kind: 'balance', left: 'red', right: 'blue', heavy: 'left' }, steps: [
        { say: 'Two crates sit on a balance, like a see-saw.' },
        { say: 'The heavier crate pulls its side down. The lighter one goes up.' },
        { text: 'red crate', say: 'The red crate is lower, so the red crate is heavier!' },
      ] },
    },
    '3': {
      about: 'Measuring in cm, converting units, perimeter, time',
      story: 'The crew must measure everything before lift-off. Grab the ruler and the clock!',
      skills: ['n3-ruler', 'y3-measure', 'y3-perimeter', 'y3-time'], extra: ['y3-money', 'y3-roman'],
      example: { visual: { kind: 'ruler', length: 7, max: 10 }, steps: [
        { text: 'Start at 0', say: 'Line the end of the pencil up with the 0 on the ruler.' },
        { text: 'It ends at 7', say: 'Look where the point ends. It is at 7.' },
        { text: '7 cm', say: 'So the pencil is 7 centimetres long.' },
      ] },
    },
  },
];

export const trackOf = (yearGroup: string): Track => (yearGroup === 'R' || yearGroup === '1' || yearGroup === '2' ? 'R' : '3');

/** What a child has done on one planet (kept in their homework progress). */
export interface PlanetRecord { watched?: boolean; together?: number; own?: number; extra?: number; part?: string }

export const PASS = (total: number) => Math.ceil((total * 2) / 3);
