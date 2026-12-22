/**
 * Maths Quest's regions. Year R explores a small, friendly map of five places;
 * Year 3 explores eight. Each region has Rowan the map-maker's story, a worked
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
  // ---------------------------------------------------------------- Year 3: eight regions
  // The ids hold the children's saved discoveries, so they stay even where a region's name and topic have changed.
  {
    id: 'valley', name: 'Clocktower Valley', short: 'Clocktower', look: ['#86CC63', '#8B5CF6'], part: { id: 'compass', name: 'the golden compass' },
    ...Y3({
      about: 'Telling the time, 24-hour clocks, calendars and how long things take',
      story: 'Tock the owl looks after the tallest clock in the valley. Tock needs a helper who can read any clock, from Roman numerals to 24-hour time!',
      skills: ['y3-time', 'y3-roman', 'mq3-duration', 'mq3-24h', 'mq3-calendar'], extra: ['y3-word', 'r-steps2'],
      example: { visual: { kind: 'tower', h: 16, m: 30 }, steps: [
        { say: 'Look at the clock tower. The sun is up, and the clock says half past 4.' },
        { text: '4:30 pm', say: 'It is after midday, so we write 4:30 pm.' },
        { text: '12 + 4 = 16', say: 'A 24-hour clock keeps counting after 12. 4 hours past 12 is 16.' },
        { text: '16:30', say: 'So the 24-hour clock shows 16:30!' },
      ] },
    }),
  },
  {
    id: 'harbour', name: 'Market Harbour', short: 'Market Harbour', look: ['#7DD3FC', '#E5484D'], part: { id: 'bell', name: 'the ship\'s bell' },
    ...Y3({
      about: 'Pounds and pence, spending and change',
      story: 'Mrs Bustle the hen runs the busiest stall in the harbour. Add up the prices, give the right change, and see what your money can buy!',
      skills: ['mq3-money', 'y3-money', 'mq3-budget'], extra: ['y3-word', 'r-steps2', 'mq3-duration'],
      example: { visual: { kind: 'table', head: ['Stall', 'Price'], rows: [['Kite', '£1.20'], ['Apple', '45p'], ['Bell', '£1.80']] }, steps: [
        { say: 'Fidget has £2 to spend. Can Fidget buy the kite and the apple?' },
        { text: '£1.20 + 45p', say: 'Add the two prices: £1.20 add 45p.' },
        { text: '£1.65', say: 'That makes £1.65. It is less than £2, so yes!' },
        { text: '£2.00 − £1.65 = 35p', say: 'Count up from £1.65 to £2. The change is 35p.' },
      ] },
    }),
  },
  {
    id: 'mwoods', name: 'Puzzle Woods', short: 'Puzzle Woods', look: ['#86CC63', '#2EC4B6'], part: { id: 'lantern', name: 'the woodland lantern' },
    ...Y3({
      about: 'Word problems, two-step problems, clues and logic',
      story: 'Pippa the tortoise hides a puzzle behind every tree. Go slowly, read each clue, and draw a picture if it helps.',
      skills: ['y3-word', 'mq3-logic'], extra: ['n3-twostep', 'r-steps2', 'r-mystery', 'mq3-budget'],
      example: { visual: { kind: 'shape', code: 'red-circle' }, steps: [
        { say: 'Three boats sail in a line: red, blue and green. The red boat is behind the blue boat. The green boat is behind the red boat. Which is first?' },
        { text: 'blue, red', say: 'Clue one: red is behind blue. So blue goes in front of red.' },
        { text: 'blue, red, green', say: 'Clue two: green is behind red. So green goes at the back.' },
        { text: 'blue is first', say: 'Check both clues again. They are both true, so the blue boat is first!' },
      ] },
    }),
  },
  {
    id: 'ffalls', name: 'Jug Falls', short: 'Jug Falls', look: ['#9EE6C9', '#3BA7E8'], part: { id: 'shell', name: 'the rainbow shell' },
    ...Y3({
      about: 'Mass and capacity: reading scales and jugs, kilograms and litres',
      story: 'Old Barometer the badger measures the water at Jug Falls every day. Read the jugs and the scales, and mind what each little mark is worth!',
      skills: ['mq3-scale', 'y3-measure', 'mq3-mass'], extra: ['y3-word', 'r-steps2', 'mq3-logic'],
      example: { visual: { kind: 'jug', ml: 700, max: 1000, step: 100 }, steps: [
        { say: 'How much water is in the jug? First, look at the scale.' },
        { text: '0, 200, 400...', say: 'The numbers go up in 200s, with one small mark between each. So each mark is 100.' },
        { text: '700 ml', say: 'The water is one mark past 600. That is 700 millilitres.' },
      ] },
    }),
  },
  {
    id: 'mountain', name: 'Measure Mountain', short: 'Measure Mountain', look: ['#B9AE9A', '#66768D'], part: { id: 'telescope', name: 'the brass telescope' },
    ...Y3({
      about: 'Length: rulers, perimeter, metres, centimetres and millimetres',
      story: 'Old Barometer\'s cousin climbs Measure Mountain with a tape measure and a coil of rope. How long is the path, and how far is it round the camp?',
      skills: ['n3-ruler', 'y3-perimeter', 'mq3-length'], extra: ['y3-word', 'r-steps2', 'mq3-mass'],
      example: { visual: { kind: 'rect', w: 9, h: 3, unit: 'm' }, steps: [
        { say: 'Here is the camp. It is 9 metres long and 3 metres wide. How far is it all the way round?' },
        { text: '9 + 3 + 9 + 3', say: 'The perimeter is every side added up: 9 add 3 add 9 add 3.' },
        { text: '24 m', say: 'That makes 24 metres of rope to go round the camp.' },
        { text: '1 m = 100 cm', say: 'And remember: 1 metre is 100 centimetres.' },
      ] },
    }),
  },
  {
    id: 'city', name: 'Shape City', short: 'Shape City', look: ['#C9A7FF', '#8B5CF6'], part: { id: 'crown', name: 'the city crown' },
    ...Y3({
      about: '3-D shapes, right angles, parallel and perpendicular lines',
      story: 'The Shape Builders are putting up a new bridge in Shape City! They need someone who knows about solid shapes, square corners and straight lines.',
      skills: ['mq3-solid', 'mq3-angle', 'mq3-lines'], extra: ['y3-word', 'r-steps2', 'y3-perimeter'],
      example: { visual: { kind: 'angle', deg: 90 }, steps: [
        { say: 'This is a right angle. It is a square corner, like the corner of a book.' },
        { visual: { kind: 'angle', deg: 45 }, say: 'This one is narrower. It is less than a right angle.' },
        { visual: { kind: 'angle', deg: 135 }, say: 'This one is wider. It is greater than a right angle.' },
        { visual: { kind: 'lines', pair: 'perpendicular' }, say: 'And when two lines meet at a right angle, we call them perpendicular.' },
      ] },
    }),
  },
  {
    id: 'cove', name: 'Compass Cove', short: 'Compass Cove', look: ['#7DD3FC', '#2EC4B6'], part: { id: 'anchor', name: 'the silver anchor' },
    ...Y3({
      about: 'Turns, compass directions and following a route',
      story: 'Captain Ripple the otter is setting sail from Compass Cove. Turn the right way, count the squares, and bring the boat safely to land!',
      skills: ['mq3-turn', 'mq3-route'], extra: ['y3-word', 'r-steps2', 'mq3-angle'],
      example: { visual: { kind: 'seachart', size: 5, boat: [1, 0], face: 'north', spots: [[3, 2], [1, 4], [4, 2], [0, 2]] }, steps: [
        { say: 'The boat faces north, which is up the chart. It sails 2 squares.' },
        { text: '2 squares north', say: 'Count each square: 1, 2.' },
        { visual: { kind: 'compass', facing: 'north', turn: { quarters: 1, clockwise: true } }, say: 'Now it makes a quarter turn clockwise. That is one right angle, so it faces east.' },
        { visual: { kind: 'seachart', size: 5, boat: [1, 2], face: 'east', spots: [[3, 2], [1, 4], [4, 2], [0, 2]] }, text: '2 squares east', say: 'It sails 2 more squares, and lands at square A!' },
      ] },
    }),
  },
  {
    id: 'island', name: 'Data Island', short: 'Data Island', look: ['#D9C9A8', '#F5A524'], part: { id: 'chest', name: 'the treasure chest' },
    ...Y3({
      about: 'Pictograms, bar charts and tables',
      story: 'Chartie the parrot writes down everything the explorers see on Data Island. Read the charts and tables to find the treasure!',
      skills: ['mq3-picto', 'mq3-bar', 'mq3-table', 'mq3-chart2'], extra: ['y3-word', 'mq3-logic', 'mq3-route'],
      example: { visual: { kind: 'pictogram', rows: [{ label: 'crabs', count: 6 }, { label: 'gulls', count: 9 }], each: 2, icon: 'shell' }, steps: [
        { say: 'This pictogram shows what the explorers saw. Look at the key first.' },
        { text: '1 picture = 2', say: 'Each picture stands for 2, so half a picture stands for 1.' },
        { text: 'crabs: 2, 4, 6', say: 'Crabs: count in twos, 2, 4, 6. They saw 6 crabs.' },
        { text: 'gulls: 8 + 1 = 9', say: 'Gulls: 4 whole pictures is 8, and a half picture is 1 more. 9 gulls!' },
      ] },
    }),
  },
];
