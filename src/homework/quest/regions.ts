/**
 * Maths Quest's regions. Year R explores a small, friendly map of five places;
 * Year 3 explores seven. Each region has Rowan the map-maker's story, a worked
 * example that Fidget the fox shows step by step, guided and independent
 * practice, and a real-world Quest problem. Finishing a region adds its
 * discovery to the treasure map.
 *
 * A Quest (`extra`) never repeats the region's own skills: it mixes story
 * problems with one thing from the region before.
 *
 * One home for each topic, so nothing is taught twice:
 * - Number Rocket: number, place value, adding, taking away, patterns, fractions,
 *   number bonds, mental maths and number stories.
 * - Maths Quest: measures, shape and position, time, money, statistics and
 *   problems with several steps.
 * - Times Tables Workshop: multiplying and dividing.
 */
import type { Side, Station } from '../worlds/world';
import '../rocket/skills';
import '../workshop/skills';
import './skills';

export interface Region extends Station {
  /** Land colour, accent colour. */
  look: [string, string];
}

const R = (side: Side) => ({ R: side });
const Y3 = (side: Side) => ({ '3': side });

export const REGIONS: Region[] = [
  // ---------------------------------------------------------------- Year R: five friendly places
  {
    id: 'meadow', name: 'Counting Meadow', short: 'Meadow', look: ['#86CC63', '#5DB143'], part: { id: 'acorn', name: 'the golden acorn' },
    ...R({
      about: 'Counting, matching amounts, more and fewer',
      story: 'Welcome to Counting Meadow! Fidget has been collecting acorns. Can you help count them?',
      skills: ['nr-count', 'nr-match', 'mqr-more'], extra: ['mqr-story', 'nr-onemore'],
      example: { visual: { kind: 'rocks', n: 6, item: 'acorn' }, steps: [
        { say: 'Fidget has a pile of acorns. Let\'s count them, touching each one once.' },
        { say: 'Ready?', count: true },
        { text: '6', say: 'The last number we said was 6. So there are 6 acorns!' },
        { visual: { kind: 'groups', a: 6, b: 4, item: 'acorn' }, say: 'Here is another pile, with 4. 6 is more than 4. 4 is fewer than 6.' },
      ] },
    }),
  },
  {
    id: 'village', name: 'Shape Village', short: 'Shape Village', look: ['#FFC2A1', '#D9774B'], part: { id: 'key', name: 'the village key' },
    ...R({
      about: 'Naming and sorting flat and solid shapes',
      story: 'Shape Village is built from shapes! Every house has squares, triangles and circles. Can you spot them?',
      skills: ['nr-shape', 'mqr-odd', 'mqr-solid'], extra: ['mqr-story', 'mqr-more'],
      example: { visual: { kind: 'shape', code: 'red-triangle' }, steps: [
        { say: 'This is a triangle. It has 3 straight sides and 3 corners.' },
        { visual: { kind: 'shape', code: 'blue-square' }, say: 'This is a square. It has 4 sides, all the same length.' },
        { visual: { kind: 'solid', shape: 'sphere', colour: 'green' }, say: 'Some shapes are solid, like a ball. A ball shape is called a sphere. It rolls every way!' },
      ] },
    }),
  },
  {
    id: 'pwoods', name: 'Pattern Woods', short: 'Pattern Woods', look: ['#5DB143', '#D9A066'], part: { id: 'feather', name: 'the bright feather' },
    ...R({
      about: 'Repeating patterns and counting patterns',
      story: 'In Pattern Woods the birds sing in patterns, and the flowers grow in patterns too. What comes next?',
      skills: ['nr-pattern', 'nr-line', 'twr-count'], extra: ['mqr-story', 'mqr-odd'],
      example: { visual: { kind: 'pattern', items: ['red-circle', 'blue-square', 'red-circle', 'blue-square', 'red-circle'] }, steps: [
        { say: 'Look: red circle, blue square, red circle, blue square, red circle.' },
        { say: 'The pattern repeats: circle, square, circle, square.' },
        { visual: { kind: 'shape', code: 'blue-square' }, say: 'So after the red circle comes a blue square!' },
      ] },
    }),
  },
  {
    id: 'sfalls', name: 'Sharing Falls', short: 'Sharing Falls', look: ['#7DD3FC', '#3BA7E8'], part: { id: 'pearl', name: 'the river pearl' },
    ...R({
      about: 'Sharing fairly and equal groups',
      story: 'At Sharing Falls the otters share their fish fairly, so everyone gets the same. Can you share like the otters?',
      skills: ['nr-share', 'nr-fair', 'twr-share'], extra: ['mqr-story', 'nr-pattern'],
      example: { visual: { kind: 'share', total: 6, groups: 2 }, steps: [
        { say: 'We have 6 fish and 2 otters. Let\'s share them fairly.' },
        { visual: { kind: 'groups', a: 1, b: 1, item: 'fish' }, say: 'One for you, one for you.' },
        { visual: { kind: 'groups', a: 2, b: 2, item: 'fish' }, say: 'One more each.' },
        { visual: { kind: 'groups', a: 3, b: 3, item: 'fish' }, text: '3', say: 'And one more each. All gone! Each otter has 3. That\'s fair!' },
      ] },
    }),
  },
  {
    id: 'mmountain', name: 'Measuring Mountain', short: 'Little Mountain', look: ['#B9AE9A', '#A86B3C'], part: { id: 'crystal', name: 'the mountain crystal' },
    ...R({
      about: 'Taller and shorter, heavier and lighter, full and empty, position words',
      story: 'Measuring Mountain is the biggest place on the map! Let\'s compare sizes and weights on the way up.',
      skills: ['nr-size', 'nr-heavy', 'mqr-full', 'mqr-position'], extra: ['mqr-story', 'nr-fair'],
      example: { visual: { kind: 'balance', left: 'red', right: 'blue', heavy: 'left' }, steps: [
        { say: 'Two crates on a balance. Which one is heavier?' },
        { say: 'The red side has gone down. The heavier crate pulls its side down.' },
        { visual: { kind: 'position', where: 'on' }, say: 'And here, the teddy is on the box. On means right on top!' },
      ] },
    }),
  },
  // ---------------------------------------------------------------- Year 3: seven regions
  {
    id: 'valley', name: 'Number Valley', short: 'Number Valley', look: ['#86CC63', '#8B5CF6'], part: { id: 'compass', name: 'the golden compass' },
    ...Y3({
      about: 'Place value to 1,000, comparing, ordering, 10 and 100 more or less',
      story: 'Number Valley\'s stones are carved with three-digit numbers. Each digit has a job: hundreds, tens and ones. Let\'s read the valley!',
      skills: ['y3-place', 'n3-partition', 'n3-compare', 'n3-line', 'y3-moreless'], extra: ['y3-roman', 'y3-count'],
      example: { visual: { kind: 'blocks', hundreds: 3, tens: 4, ones: 6 }, steps: [
        { text: '346', say: 'This stone says 346. Let\'s see what each digit is worth.' },
        { text: '300 + 40 + 6', say: '3 hundreds is 300, 4 tens is 40, and 6 ones is 6.' },
        { text: '346 + 10 = 356', say: '10 more changes the tens digit: 356.' },
        { text: '346 + 100 = 446', say: '100 more changes the hundreds digit: 446.' },
      ] },
    }),
  },
  {
    id: 'harbour', name: 'Addition Harbour', short: 'Harbour', look: ['#7DD3FC', '#E5484D'], part: { id: 'bell', name: 'the ship\'s bell' },
    ...Y3({
      about: 'Adding and subtracting, column methods, estimating, checking, money',
      story: 'Boats come and go at Addition Harbour, and the harbour master needs help counting cargo. Estimate first, then work it out!',
      skills: ['n3-coladd', 'n3-colsub', 'n3-estimate', 'n3-check', 'mq3-money'], extra: ['y3-word', 'r-steps2', 'y3-moreless'],
      example: { visual: { kind: 'column', a: 248, b: 135, op: '+' }, steps: [
        { text: '248 + 135', say: 'A boat has 248 crates and another has 135. How many altogether?' },
        { text: '≈ 250 + 130 = 380', say: 'Estimate first: about 250 add 130, so about 380.' },
        { visual: { kind: 'column', a: 248, b: 135, op: '+', done: 1 }, text: '8 + 5 = 13', say: 'Ones: 8 add 5 is 13. Write 3, carry 1 ten.' },
        { visual: { kind: 'column', a: 248, b: 135, op: '+', done: 3 }, text: '383', say: 'Tens: 4 add 3 add the 1 we carried is 8. Hundreds: 2 add 1 is 3. The answer is 383, close to our estimate!' },
      ] },
    }),
  },
  {
    id: 'mwoods', name: 'Multiplication Woods', short: 'Times Woods', look: ['#5DB143', '#2EC4B6'], part: { id: 'lantern', name: 'the woodland lantern' },
    ...Y3({
      about: '3, 4 and 8 tables, division, two-digit times one-digit',
      story: 'In Multiplication Woods the trees grow in rows. Count them quickly by multiplying, and split big numbers to make them easy.',
      skills: ['y3-t348', 'y3-div', 'mq3-mult2', 'tw3-orders'], extra: ['y3-word', 'r-steps2', 'mq3-money'],
      example: { visual: { kind: 'array', rows: 4, cols: 8 }, steps: [
        { text: '23 × 4', say: '23 rows of trees with 4 in each row. How many trees?' },
        { text: '20 × 4 = 80', say: 'Split 23 into 20 and 3. 20 times 4 is 80.' },
        { text: '3 × 4 = 12', say: '3 times 4 is 12.' },
        { text: '80 + 12 = 92', say: 'Add them: 80 add 12 is 92 trees!' },
      ] },
    }),
  },
  {
    id: 'ffalls', name: 'Fraction Falls', short: 'Fraction Falls', look: ['#9EE6C9', '#3BA7E8'], part: { id: 'shell', name: 'the rainbow shell' },
    ...Y3({
      about: 'Fractions of amounts, equivalent fractions, tenths, adding fractions',
      story: 'The water at Fraction Falls splits into equal streams. Every stream is a fraction of the river!',
      skills: ['y3-fracof', 'y3-fraceq', 'n3-tenths', 'n3-compfrac', 'mq3-fracadd'], extra: ['y3-word', 'r-steps2', 'mq3-mult2'],
      example: { visual: { kind: 'fraction', num: 2, den: 7 }, steps: [
        { text: '2/7 + 3/7', say: 'The river splits into 7 equal streams. 2 sevenths go left, then 3 more sevenths join them.' },
        { visual: { kind: 'fraction', num: 5, den: 7 }, text: '2 + 3 = 5', say: 'The bottom number stays 7: they are still sevenths. Add the tops: 2 add 3 is 5.' },
        { text: '5/7', say: 'So 2 sevenths add 3 sevenths is 5 sevenths.' },
      ] },
    }),
  },
  {
    id: 'mountain', name: 'Measure Mountain', short: 'Measure Mountain', look: ['#B9AE9A', '#66768D'], part: { id: 'telescope', name: 'the brass telescope' },
    ...Y3({
      about: 'Length, mass and capacity, reading scales, time and durations',
      story: 'Climbing Measure Mountain needs supplies! Read the jugs and scales, and plan the time each part of the climb takes.',
      skills: ['mq3-scale', 'y3-measure', 'n3-ruler', 'y3-time', 'mq3-duration'], extra: ['y3-word', 'r-steps2', 'y3-fracof'],
      example: { visual: { kind: 'jug', ml: 700, max: 1000, step: 100 }, steps: [
        { say: 'How much water is in the jug? First, look at the scale.' },
        { text: '0, 200, 400...', say: 'The numbers go up in 200s, with one small mark between each. So each mark is 100.' },
        { text: '700 ml', say: 'The water is one mark past 600. That is 700 millilitres.' },
      ] },
    }),
  },
  {
    id: 'city', name: 'Shape City', short: 'Shape City', look: ['#C9A7FF', '#8B5CF6'], part: { id: 'crown', name: 'the city crown' },
    ...Y3({
      about: 'Perimeter, 3-D shapes, right angles, turns, parallel and perpendicular lines',
      story: 'Shape City needs a new bridge! Its builders need to know about right angles, straight lines and the distance all the way round.',
      skills: ['y3-perimeter', 'mq3-solid', 'mq3-angle', 'mq3-turn', 'mq3-lines'], extra: ['y3-word', 'r-steps2', 'mq3-scale'],
      example: { visual: { kind: 'rect', w: 9, h: 3, unit: 'm' }, steps: [
        { say: 'Here is the plan for the bridge deck. It is 9 metres long and 3 metres wide.' },
        { text: '9 + 3 + 9 + 3', say: 'The perimeter is the distance all the way round: 9 add 3 add 9 add 3.' },
        { text: '24 m', say: 'That makes 24 metres of railing for the bridge!' },
        { visual: { kind: 'angle', deg: 90 }, say: 'And every corner of the deck is a right angle, a square corner.' },
      ] },
    }),
  },
  {
    id: 'island', name: 'Data Island', short: 'Data Island', look: ['#D9C9A8', '#F5A524'], part: { id: 'chest', name: 'the treasure chest' },
    ...Y3({
      about: 'Pictograms, bar charts and tables',
      story: 'On Data Island the explorers write down everything they see. Read their charts and tables to find the treasure!',
      skills: ['mq3-picto', 'mq3-bar', 'mq3-table'], extra: ['y3-word', 'r-mystery', 'y3-perimeter'],
      example: { visual: { kind: 'pictogram', rows: [{ label: 'crabs', count: 6 }, { label: 'gulls', count: 9 }], each: 2, icon: 'shell' }, steps: [
        { say: 'This pictogram shows what the explorers saw. Look at the key first.' },
        { text: '1 picture = 2', say: 'Each picture stands for 2, so half a picture stands for 1.' },
        { text: 'crabs: 2, 4, 6', say: 'Crabs: count in twos, 2, 4, 6. They saw 6 crabs.' },
        { text: 'gulls: 8 + 1 = 9', say: 'Gulls: 4 whole pictures is 8, and a half picture is 1 more. 9 gulls!' },
      ] },
    }),
  },
];
