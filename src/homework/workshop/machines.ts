/**
 * The Invention Workshop's eight machines, each with a Year R side and a Year 3
 * side: Tilly's story, a worked example Cog shows step by step, the skills
 * practised together and alone, and an Extra mission. Each machine done gives
 * a robot part.
 */
import type { Side, Station } from '../worlds/world';
import './skills';

export type MachineId = 'packer' | 'press' | 'doubler' | 'splitter' | 'dial' | 'orders' | 'socks' | 'family';

export interface Machine extends Station {
  id: MachineId;
  /** Body colour, trim colour. */
  look: [string, string];
  R: Side;
  '3': Side;
}

export const MACHINES: Machine[] = [
  {
    id: 'packer', name: 'The Group Packer', short: 'Packer', look: ['#F5A524', '#A86B3C'], part: { id: 'body', name: 'the robot body' },
    R: {
      about: 'Equal groups and counting in pairs',
      goals: ['Make equal groups, and spot them', 'Count in pairs'],
      story: 'The Group Packer puts things in boxes. Every box must have the same! Can you help Cog count them?',
      skills: ['twr-groups', 'twr-pairs', 'twr-equal'], extra: ['twr-count'],
      example: { visual: { kind: 'boxes', counts: [2, 2, 2], item: 'cog' }, steps: [
        { say: 'Look! The Group Packer made 3 boxes. Each box has 2 cogs.' },
        { say: 'Every box has the same. These are equal groups.' },
        { say: 'Let\'s count them all.', count: true },
        { text: '2, 4, 6', say: 'We can count in twos: 2, 4, 6. There are 6 cogs!' },
      ] },
    },
    '3': {
      about: 'Equal groups, repeated adding and multiplying',
      goals: ['See multiplying as equal groups, and as adding again and again', 'Know the 3 and 4 times tables'],
      story: 'The Group Packer fills boxes with the same number of cogs. Show how groups, adding and multiplying are all the same thing!',
      skills: ['tw3-groups', 'tt-3', 'tt-4'], extra: ['tw3-orders', 'tt-8'],
      example: { visual: { kind: 'boxes', counts: [4, 4, 4], item: 'cog' }, steps: [
        { text: '3 boxes of 4', say: 'The machine made 3 boxes with 4 cogs in each.' },
        { text: '4 + 4 + 4 = 12', say: 'We could add them: 4 add 4 add 4 is 12.' },
        { text: '3 × 4 = 12', say: 'Or multiply: 3 lots of 4 is 3 times 4, which is 12.' },
        { text: '12 ÷ 3 = 4', say: 'And back again: 12 cogs shared into 3 boxes is 4 in each. Multiplying and dividing are partners!' },
      ] },
    },
  },
  {
    id: 'press', name: 'The Array Press', short: 'Array Press', look: ['#3BA7E8', '#2F3B52'], part: { id: 'head', name: 'the robot head' },
    R: {
      about: 'Counting in 2s, 5s and 10s',
      goals: ['Count in 2s, 5s and 10s, row by row'],
      story: 'The Array Press stamps things out in neat rows. The pattern belt counts in twos, fives and tens. Can you keep up?',
      skills: ['twr-count', 'twr-pairs'], extra: ['twr-groups'],
      example: { visual: { kind: 'array', rows: 2, cols: 5 }, steps: [
        { say: 'The Array Press made 2 rows. Each row has 5 dots.' },
        { say: 'Let\'s count every dot.', count: true },
        { text: '5, 10', say: 'Or count in fives, a row at a time: 5, 10. Ten dots!' },
      ] },
    },
    '3': {
      about: 'Arrays, and turning multiplications round',
      goals: ['Read rows and columns as a multiplication', 'Know that 3 × 4 and 4 × 3 are the same', 'Know the 2, 5 and 10 times tables'],
      story: 'The Array Press stamps out rows and columns. Turn an array round and the answer stays the same. That makes facts twice as easy!',
      skills: ['tw3-array', 'tt-5', 'tt-10', 'tt-2'], extra: ['tw3-groups', 'tt-8'],
      example: { visual: { kind: 'array', rows: 3, cols: 5 }, steps: [
        { text: '3 rows of 5', say: 'This array has 3 rows, with 5 in each row.' },
        { text: '3 × 5 = 15', say: '3 rows of 5 is 3 times 5, which is 15.' },
        { text: '5 × 3 = 15', visual: { kind: 'array', rows: 5, cols: 3 }, say: 'Turn it round: now it\'s 5 rows of 3. Still 15!' },
        { text: '3 × 5 = 5 × 3', say: 'So if you know 3 times 5, you know 5 times 3 too.' },
      ] },
    },
  },
  {
    id: 'doubler', name: 'The Doubler', short: 'Doubler', look: ['#7BC74D', '#5DB143'], part: { id: 'arms', name: 'the robot arms' },
    R: {
      about: 'Doubling, and twice as many',
      goals: ['Double small numbers', 'Understand “twice as many”'],
      story: 'Whatever goes into the Doubler comes out twice! Put some bolts in and see how many come out.',
      skills: ['twr-double', 'twr-twice'], extra: ['twr-pairs'],
      example: { visual: { kind: 'boxes', counts: [3], item: 'bolt' }, steps: [
        { say: 'Here are 3 bolts. Into the Doubler they go!' },
        { visual: { kind: 'boxes', counts: [3, 3], item: 'bolt' }, say: 'Whirr! Now there are 3 and 3 more, the same again.' },
        { say: 'Let\'s count them.', count: true },
        { text: '3 + 3 = 6', say: 'Double 3 is 6!' },
      ] },
    },
    '3': {
      about: 'Doubling and halving: the 2, 4 and 8 tables',
      goals: ['Use doubling and halving to join up the 2, 4 and 8 times tables'],
      story: 'The Doubler links the 2, 4 and 8 times tables. Double a 2 times fact and you get the 4 times fact. Double again for the 8s!',
      skills: ['tw3-double', 'tt-2', 'tt-4', 'tt-8'], extra: ['n3-scale'],
      example: { visual: { kind: 'array', rows: 2, cols: 6 }, steps: [
        { text: '2 × 6 = 12', say: '2 times 6 is 12.' },
        { text: '4 × 6 = 24', visual: { kind: 'array', rows: 4, cols: 6 }, say: 'Double it! 4 times 6 is double 12, which is 24.' },
        { text: '8 × 6 = 48', say: 'Double again! 8 times 6 is double 24, which is 48.' },
        { text: '48 → 24 → 12', say: 'And halving goes back the other way: half of 48 is 24, half of 24 is 12.' },
      ] },
    },
  },
  {
    id: 'splitter', name: 'The Splitter', short: 'Splitter', look: ['#F2729B', '#5B3FA8'], part: { id: 'legs', name: 'the robot legs' },
    R: {
      about: 'Sharing fairly',
      goals: ['Share fairly between 2, 3 or 4'],
      story: 'The Splitter shares things out fairly, so every box gets the same. Can you share like the Splitter?',
      skills: ['twr-share', 'twr-equal'], extra: ['twr-groups'],
      example: { visual: { kind: 'share', total: 6, groups: 2 }, steps: [
        { say: 'We have 6 bolts and 2 boxes. Let\'s share them fairly.' },
        { visual: { kind: 'boxes', counts: [1, 1], item: 'bolt' }, say: 'One for this box, one for that box.' },
        { visual: { kind: 'boxes', counts: [2, 2], item: 'bolt' }, say: 'One more each.' },
        { visual: { kind: 'boxes', counts: [3, 3], item: 'bolt' }, say: 'And one more each. All gone!' },
        { text: '3', say: 'Each box has 3. That\'s fair!' },
      ] },
    },
    '3': {
      about: 'Division facts: sharing and grouping',
      goals: ['Divide by sharing, and by making groups', 'Know division facts for the 2, 3, 4, 5, 8 and 10 times tables'],
      story: 'The Splitter divides. Every division has a multiplication hiding inside it. Find it and the answer is easy!',
      skills: ['tw3-split', 'y3-div'], extra: ['r-div348', 'tw3-orders'],
      example: { visual: { kind: 'boxes', counts: [5, 5, 5, 5], item: 'cog' }, steps: [
        { text: '20 ÷ 4', say: 'The Splitter has 20 cogs to split into 4 boxes.' },
        { text: '? × 4 = 20', say: 'Think: what times 4 makes 20?' },
        { text: '5 × 4 = 20', say: '5 times 4 is 20.' },
        { text: '20 ÷ 4 = 5', say: 'So 20 divided by 4 is 5. Each box gets 5.' },
      ] },
    },
  },
  {
    id: 'dial', name: 'The Mystery Dial', short: 'Mystery Dial', look: ['#8B5CF6', '#C9A7FF'], part: { id: 'antenna', name: 'the robot antenna' },
    R: {
      about: 'Counting patterns and doubles',
      goals: ['Carry on a counting pattern', 'Spot a double'],
      story: 'The Mystery Dial hides a number on the pattern belt. Count along and find it!',
      skills: ['twr-count', 'twr-double'], extra: ['twr-twice'],
      example: { visual: { kind: 'numberline', min: 0, max: 20, step: 2, labels: [0, 2, 4, 8, 10, 12, 14, 16, 18, 20], gap: 6 }, steps: [
        { say: 'The belt counts in twos. One number is hiding!' },
        { text: '2, 4, ...', say: 'Let\'s count: 2, 4...' },
        { text: '6', say: '6! The hiding number is 6. Then 8, 10.' },
      ] },
    },
    '3': {
      about: 'Missing numbers in multiplication and division',
      goals: ['Find the missing number, such as ? × 4 = 20'],
      story: 'The Mystery Dial hides one number in a fact. Use the facts you know to crack the code!',
      skills: ['tw3-dial', 'tt-3', 'tt-8'], extra: ['tw3-split', 'n3-missing'],
      example: { visual: { kind: 'array', rows: 3, cols: 8 }, steps: [
        { text: '? × 8 = 24', say: 'Something times 8 makes 24. What is it?' },
        { text: '8, 16, 24', say: 'Count in eights: 8, 16, 24. That\'s 3 eights.' },
        { text: '3 × 8 = 24', say: 'So the missing number is 3. 3 times 8 is 24!' },
      ] },
    },
  },
  {
    id: 'orders', name: 'Factory Orders', short: 'Orders', look: ['#E5484D', '#FFF8EC'], part: { id: 'wheels', name: 'the robot wheels' },
    R: {
      about: 'Groups, doubles and sharing in stories',
      goals: ['Use groups, doubles and sharing in a picture story'],
      story: 'Orders are coming in! Robots need wheels, and friends want to share. Let\'s fill every order.',
      skills: ['twr-pairs', 'twr-twice', 'twr-share', 'twr-groups'], extra: ['twr-count', 'twr-double'],
      example: { visual: { kind: 'boxes', counts: [2, 2, 2, 2], item: 'wheel' }, steps: [
        { say: 'An order for 4 robots. Each robot needs 2 wheels.' },
        { say: 'Let\'s count the wheels.', count: true },
        { text: '2, 4, 6, 8', say: 'In twos: 2, 4, 6, 8. We need 8 wheels!' },
      ] },
    },
    '3': {
      about: 'Multiplication and division problems',
      goals: ['Solve multiplying and dividing problems', 'Understand “4 times as many”'],
      story: 'Factory orders! Read each order carefully. Is it groups of things, or sharing out? Then choose times or divide.',
      skills: ['tw3-orders', 'y3-word'], extra: ['tw3-dial', 'n3-scale'],
      example: { visual: { kind: 'boxes', counts: [4, 4, 4, 4, 4, 4], item: 'wheel' }, steps: [
        { text: '6 robots, 4 wheels each', say: 'Order: 6 robots, and each needs 4 wheels. How many wheels?' },
        { text: '6 lots of 4', say: 'Equal groups! That\'s 6 lots of 4.' },
        { text: '6 × 4 = 24', say: '6 times 4 is 24. We need 24 wheels.' },
        { text: '24 ÷ 6 = 4', say: 'Check it backwards: 24 shared between 6 robots is 4 each. Correct!' },
      ] },
    },
  },
  {
    id: 'socks', name: 'The Sock Sorter', short: 'Sock Sorter', look: ['#2EC4B6', '#9EE6C9'], part: { id: 'jetpack', name: 'the robot jet-pack' },
    R: {
      about: 'Odd and even: pairs and a leftover',
      goals: ['Tell odd from even by making pairs'],
      story: 'The Sock Sorter pegs socks in pairs on the washing line. Is there an odd sock left over?',
      skills: ['twr-oddeven', 'twr-pairs'], extra: ['twr-count', 'twr-double'],
      example: { visual: { kind: 'socks', n: 7 }, steps: [
        { say: 'Here are some socks. Let\'s count them.', count: true },
        { visual: { kind: 'socks', n: 7, paired: true }, say: 'Now let\'s peg them in pairs. Every sock needs a partner!' },
        { say: 'Look at the end. One sock is all alone!' },
        { text: '7', say: '3 pairs and 1 left over. 7 is odd!' },
      ] },
    },
    '3': {
      about: 'Multiples of 2, 5 and 10; odd and even to 100',
      goals: ['Spot numbers in the 2, 5 and 10 times tables', 'Tell odd from even, up to 100'],
      story: 'The Sock Sorter only accepts socks with the right numbers. Which ones are multiples?',
      skills: ['tw3-multiples', 'tt-2', 'tt-5', 'tt-10'], extra: ['r-multiples', 'y3-count'],
      example: { visual: { kind: 'socks', n: 10, paired: true }, steps: [
        { text: '2, 4, 6, 8, 10', say: 'Count the socks in pairs: 2, 4, 6, 8, 10. These are multiples of 2. They are all even.' },
        { text: '46 is even', say: 'Big numbers work the same way. Just look at the last digit. 46 ends in 6, so it is even.' },
        { text: '5, 10, 15, 20', visual: { kind: 'array', rows: 4, cols: 5 }, say: 'Multiples of 5 are 5, 10, 15, 20. They always end in 5 or 0.' },
        { text: '10, 20, 30, 40', visual: { kind: 'array', rows: 4, cols: 10 }, say: 'Multiples of 10 always end in 0. So 20 is a multiple of 2, of 5 and of 10!' },
      ] },
    },
  },
  {
    id: 'family', name: 'The Fact Family Fountain', short: 'Fountain', look: ['#7DD3FC', '#FFFFFF'], part: { id: 'heart', name: 'the robot heart lamp' },
    R: {
      about: 'Doubles and halves belong together',
      goals: ['See that doubles and halves belong together'],
      story: 'The fountain splashes doubles one way and halves the other. They\'re a family!',
      // Only Reception skills here: 'r-half' (Year 1, to 20) is typed and has no picture
      skills: ['twr-family', 'twr-double'], extra: ['twr-share', 'twr-twice'],
      example: { visual: { kind: 'boxes', counts: [3], item: 'cog' }, steps: [
        { say: 'Here are 3 cogs.' },
        { text: '3 + 3 = 6', visual: { kind: 'boxes', counts: [3, 3], item: 'cog' }, say: 'Splash! Double 3 is 6.' },
        { say: 'Let\'s count them.', count: true },
        { text: '6 → 3', visual: { kind: 'boxes', counts: [3], item: 'cog' }, say: 'Splash back the other way! Half of 6 is 3. Doubles and halves are a family!' },
      ] },
    },
    '3': {
      about: 'Fact families: four facts from three numbers',
      goals: ['Find all four facts from three numbers', 'Use a known fact to work out a new one'],
      story: 'Each fountain has four spouts. Fill them all with one fact family!',
      skills: ['tw3-family', 'tw3-dial', 'tw3-split'], extra: ['n3-scale', 'r-divall'],
      example: { visual: { kind: 'family', a: 3, b: 8, product: 24 }, steps: [
        { text: '3, 8 and 24', say: 'These three numbers are a family: 3, 8 and 24. The biggest goes at the top.' },
        { text: '3 × 8 = 24', say: 'The first spout: 3 times 8 is 24.' },
        { text: '8 × 3 = 24', say: 'Turn it round for the second spout: 8 times 3 is 24.' },
        { text: '24 ÷ 3 = 8', say: 'Now start at the top and divide: 24 divided by 3 is 8.' },
        { text: '24 ÷ 8 = 3', say: 'And the last spout: 24 divided by 8 is 3. Four facts from three numbers!' },
      ] },
    },
  },
];
