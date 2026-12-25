/**
 * One home for each topic, so nothing is taught twice:
 * - Number Rocket: number, place value, adding, taking away, patterns, fractions,
 *   number bonds, mental maths and number stories.
 * - Maths Quest: measures, shape and position, time, money, statistics and
 *   problems with several steps.
 * - Times Tables Workshop: multiplying and dividing.
 *
 * Number Rocket's eight planets, each with a Year R side and a Year 3 side: the
 * story Captain Nova tells, a worked example Beep shows step by step, the
 * skills practised together and alone, and an optional Extra mission, one small
 * step harder than its own skills and never the same ones again. Each
 * planet mended gives a rocket part.
 */
import type { Side, StationRecord } from '../worlds/world';
export { PASS, trackOf, type Example, type ExampleStep, type Track } from '../worlds/world';

export type PlanetId = 'number' | 'add' | 'sub' | 'pattern' | 'fraction' | 'measure' | 'bonds' | 'stories';
export type PlanetSide = Side;

export interface Planet {
  id: PlanetId;
  name: string;
  /** Planet colours: base, stripe or crater, glow. */
  look: [string, string, string];
  rings?: boolean;
  short: string;
  part: { id: string; name: string };
  R: PlanetSide;
  '3': PlanetSide;
}

export const PLANETS: Planet[] = [
  {
    id: 'number', name: 'Number Planet', short: 'Number', look: ['#7DD3FC', '#3BA7E8', '#FFFFFF'], part: { id: 'nose', name: 'the nose cone' },
    R: {
      about: 'Counting to 10, dice patterns, ten frames, fingers',
      goals: ['Count up to 10 things carefully, one at a time', 'See how many there are, up to 5, without counting', 'Match a number to the right amount'],
      story: 'Oh no! Beep dropped the moon rocks all over Number Planet. Can you help count them?',
      skills: ['nr-count', 'nr-dice', 'nr-frame', 'nr-fingers', 'nr-match'], extra: ['r-onemore', 'r-more'],
      example: { visual: { kind: 'rocks', n: 6 }, steps: [
        { say: "Beep found some moon rocks. Let's count them together. We touch each rock once." },
        { say: '', count: true },
        { text: '6 rocks', say: 'The last number we say tells us how many. There are 6 rocks!' },
      ] },
    },
    '3': {
      about: 'Place value to 1,000: hundreds, tens and ones, comparing, number lines',
      goals: ['Read, write and put in order numbers to 1,000', 'Know what each digit is worth', 'Find 10 or 100 more or less'],
      story: "The Number Planet's crystal counter has scrambled! Help Beep read the big numbers and put them in order.",
      skills: ['y3-place', 'n3-partition', 'n3-compare', 'n3-line', 'y3-moreless'], extra: ['n3-estimate', 'r-pyramid'],
      example: { visual: { kind: 'blocks', hundreds: 3, tens: 4, ones: 7 }, steps: [
        { text: '3 hundreds, 4 tens, 7 ones', say: 'Here are 3 hundreds, 4 tens and 7 ones.' },
        { text: '300 + 40 + 7 = 347', say: '300 add 40 add 7 makes 347.' },
        { text: 'The 4 is worth 40', say: 'The 4 is in the tens place, so it is worth 40, not 4.' },
      ] },
    },
  },
  {
    id: 'add', name: 'Addition Planet', short: 'Addition', look: ['#86CC63', '#5DB143', '#9EE6C9'], part: { id: 'window', name: 'the window' },
    R: {
      about: 'Putting groups together, one more, filling five',
      goals: ['Put two groups together and say how many', 'Find one more', 'Know the pairs that make 5'],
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
      goals: ['Add three-digit numbers in columns', 'Estimate first, then work it out', 'Solve “how many more” problems'],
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
    id: 'sub', name: 'Subtraction Planet', short: 'Subtraction', look: ['#FFC2A1', '#F5A524', '#FFF1A8'], part: { id: 'fins', name: 'the fins' },
    R: {
      about: 'Taking away, one less, missing to make 10',
      goals: ['Take some away and say how many are left', 'Find one less', 'Find what is missing to make 10'],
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
      goals: ['Take away in columns, exchanging a ten or a hundred', 'Check with the opposite sum', 'Find the missing number'],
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
    id: 'pattern', name: 'Pattern Planet', short: 'Pattern', look: ['#C9A7FF', '#8B5CF6', '#FFFFFF'], rings: true, part: { id: 'boosters', name: 'the boosters' },
    R: {
      about: 'Repeating patterns, the order of numbers to 10',
      goals: ['Carry on a pattern that repeats', 'Make a repeating pattern', 'Put the numbers to 10 in order'],
      story: "Pattern Planet's lights blink in patterns. Can you work out what comes next?",
      skills: ['nr-pattern', 'nr-line'], extra: ['r-steps', 'r-after'],
      example: { visual: { kind: 'pattern', items: ['red-circle', 'blue-square', 'red-circle', 'blue-square'] }, steps: [
        { say: 'Look: red circle, blue square, red circle, blue square.' },
        { say: 'It keeps going round and round, like a song. Red circle, blue square.' },
        { text: 'red circle', say: 'So next comes a red circle!', visual: { kind: 'shape', code: 'red-circle' } },
      ] },
    },
    '3': {
      about: 'Counting in 4s, 8s, 50s and 100s, sequence rules, tables facts',
      goals: ['Count in 4s, 8s, 50s and 100s', 'Find the rule in a row of numbers', 'Use times-ten facts'],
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
    id: 'fraction', name: 'Fraction Planet', short: 'Fraction', look: ['#F2729B', '#E5484D', '#FFC2A1'], part: { id: 'engine', name: 'the engine' },
    R: {
      about: 'Sharing fairly, doubles, equal or not',
      goals: ['Share fairly between 2 and between 3', 'Double numbers, up to 10', 'Tell equal from not equal'],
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
      goals: ['Know tenths', 'Find a fraction of an amount', 'Spot fractions that are the same size, and compare others'],
      story: 'The space pizza oven is cutting slices! Work out the fractions so every crew member gets the right share.',
      skills: ['n3-tenths', 'y3-fracof', 'y3-fraceq', 'n3-compfrac'], extra: ['y3-div', 'r-divall'],
      example: { visual: { kind: 'fraction', num: 3, den: 10 }, steps: [
        { text: '10 equal parts', say: 'This bar is cut into 10 equal parts. Each part is one tenth.' },
        { text: '3 shaded = 3/10', say: '3 parts are shaded. That is 3 tenths.' },
        { text: '10/10 = 1 whole', say: 'And 10 tenths make one whole bar.' },
      ] },
    },
  },
  {
    // Was Measure Planet. The id and the part stay, so a flag already won is still won.
    id: 'measure', name: 'Moon Base', short: 'Moon Base', look: ['#CBD5E1', '#66768D', '#FFF1A8'], part: { id: 'flag', name: 'the flag' },
    R: {
      about: 'Numbers to 20: a ten and some more',
      goals: ['Know 11 to 20 as a ten and some more', 'Count to 20', 'Find one more and one less, to 20'],
      story: 'Dome the hamster lives on Moon Base. She stacks her moon rocks in tens. How many has she got?',
      skills: ['nr-teens', 'r-onemore', 'nr-to20'], extra: ['r-after', 'r-tensones'],
      example: { visual: { kind: 'tenframe', n: 13, of: 20 }, steps: [
        { say: "Dome has filled one whole frame. That's 10!", visual: { kind: 'tenframe', n: 10, of: 20 } },
        { say: '... and some more. Count them with me.', visual: { kind: 'tenframe', n: 3 }, count: true },
        { text: '10 and 3 make 13', say: '10 and 3 make 13!', visual: { kind: 'tenframe', n: 13, of: 20 } },
      ] },
    },
    '3': {
      about: 'Mental maths: add and take away ones, tens and hundreds',
      goals: ['Add and take away ones, tens and hundreds in the head', 'Find 10 and 100 more or less'],
      story: "Moon Base's computer is broken, so the crew does sums in their heads!",
      skills: ['n3-mental', 'y3-moreless'], extra: ['r-add2', 'r-sub2', 'n3-estimate'],
      example: { visual: { kind: 'blocks', hundreds: 4, tens: 5, ones: 6 }, steps: [
        { text: '456 + 30', say: 'Here is 456. We want to add 30, and that is 3 tens.' },
        { text: '5 tens + 3 tens = 8 tens', say: 'Only the tens change. 5 tens and 3 tens make 8 tens.', visual: { kind: 'blocks', hundreds: 4, tens: 8, ones: 6 } },
        { text: '456 + 30 = 486', say: 'The hundreds and the ones stay the same. 486!' },
      ] },
    },
  },
  {
    id: 'bonds', name: 'Bond Belt', short: 'Bond Belt', look: ['#D9C9A8', '#A86B3C', '#F5A524'], part: { id: 'radio', name: 'the radio dish' },
    R: {
      about: 'Number bonds to 10 and doubles',
      goals: ['Know the pairs that make 10', 'Know doubles'],
      story: 'The Asteroid Twins always travel in pairs that make 10. Help them find their partners!',
      skills: ['r-bonds10', 'nr-lost', 'r-double'], extra: ['r-add20', 'r-missing'],
      example: { visual: { kind: 'tenframe', n: 7, of: 10 }, steps: [
        { say: 'There are 7 rocks in this frame. The frame holds 10.' },
        { say: 'How many empty spaces? Count them with me.', visual: { kind: 'bond', have: 7, total: 10 }, count: true },
        { text: '7 and 3 make 10', say: '3 spaces. So 7 and 3 make 10. They are partners!' },
      ] },
    },
    '3': {
      about: 'Bonds to 100 and to 1,000, related facts',
      goals: ['Know the pairs that make 100, and hundreds that make 1,000', 'Use one fact to find others: 3 + 7, 30 + 70, 300 + 700'],
      story: "The asteroid belt's rocks join in hundreds. Find the missing partner to make 100 or 1,000!",
      skills: ['n3-bonds100', 'n3-scale', 'n3-crystals'], extra: ['r-make', 'r-pyramid'],
      example: { visual: { kind: 'numberline', min: 60, max: 100, step: 10, labels: [65, 100] }, steps: [
        { text: '65 + ? = 100', say: 'What goes with 65 to make 100?' },
        { text: '65 + 5 = 70', say: 'First, jump to the next ten. 65 add 5 is 70.', visual: { kind: 'numberline', min: 60, max: 100, step: 10, labels: [65, 70, 100], jumps: [65, 70] } },
        { text: '70 + 30 = 100', say: 'Now jump from 70 to 100. That is 30.', visual: { kind: 'numberline', min: 60, max: 100, step: 10, labels: [65, 70, 100], jumps: [65, 70, 100] } },
        { text: '65 + 35 = 100', say: '5 and 30 make 35. So 65 and 35 are partners!' },
      ] },
    },
  },
  {
    id: 'stories', name: 'Story Comet', short: 'Story Comet', look: ['#2EC4B6', '#9EE6C9', '#FFF1A8'], part: { id: 'seats', name: 'the crew seats' },
    R: {
      about: 'Number stories: adding and taking away in real life',
      goals: ['Follow a number story with pictures', 'Choose whether to add or to take away'],
      story: 'The Storyteller Comet carries stories in its tail. Listen, and work out what happens!',
      skills: ['nr-story', 'mqr-story', 'nr-combine'], extra: ['r-add20', 'r-sub20'],
      example: { visual: { kind: 'rocks', n: 5, item: 'duck' }, steps: [
        { say: 'Here is a story. 5 ducks sit on a cardboard fence.' },
        { say: '2 ducks fly away!', visual: { kind: 'rocks', n: 5, gone: 2, item: 'duck' } },
        { say: 'Count the ducks that are left.', count: true },
        { text: '3 ducks', say: '3 ducks are left. The end!' },
      ] },
    },
    '3': {
      about: 'Two-step problems: choose add or subtract',
      goals: ['Solve problems with two steps', 'Choose whether to add or to take away'],
      story: "Each picture card in the comet's tail is a puzzle in two steps. Solve both steps to light the card!",
      skills: ['n3-twostep', 'y3-word', 'r-steps2'], extra: ['r-mystery', 'n3-check'],
      example: { visual: { kind: 'numberline', min: 200, max: 400, step: 50, labels: [200, 300, 400] }, steps: [
        { text: '245 snacks, 130 more, 98 eaten', say: 'The crew packs 245 snacks, then 130 more. They eat 98. How many are left?' },
        { text: 'First: 245 + 130 = 375', say: 'What happens first? They pack more, so we add. 245 add 130 is 375.', visual: { kind: 'numberline', min: 200, max: 400, step: 50, labels: [200, 300, 400], jumps: [245, 375] } },
        { text: 'Then: 375 − 98 = 277', say: 'Then what? They eat some, so we take away. 375 take away 98 is 277.', visual: { kind: 'numberline', min: 200, max: 400, step: 50, labels: [200, 300, 400], jumps: [375, 277] } },
        { text: '277 snacks left', say: '277 snacks are left. Two steps, one answer!' },
      ] },
    },
  },
];

/** What a child has done on one planet (kept in their homework progress). */
export type PlanetRecord = StationRecord;
