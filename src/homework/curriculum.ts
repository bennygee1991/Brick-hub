/**
 * Where each skill sits in the English curriculum, for the grown-ups' page.
 * Statements are short paraphrases "based on" the EYFS Early Learning Goals and
 * the National Curriculum programmes of study, not quotations. They tell a
 * grown-up what a skill is for; they are not a judgement of the child.
 */
export type Year = 'EYFS' | 'Y1' | 'Y2' | 'Y3' | 'Y4' | 'Y5' | 'Y6';
export type Area = 'Number' | 'Numerical patterns' | 'Place value' | 'Addition and subtraction' | 'Multiplication and division' | 'Fractions' | 'Measurement' | 'Reasoning' | 'Spatial reasoning' | 'Geometry' | 'Statistics';

export interface Tag { year: Year; area: Area; statement: string; prereq?: string[] }

export const CURRICULUM: Record<string, Tag> = {
  // Number Rocket (Year R and up)
  'r-count10': { year: 'EYFS', area: 'Number', statement: 'Count objects reliably to 10' },
  'r-subitise': { year: 'EYFS', area: 'Number', statement: 'Recognise small amounts (to 5) without counting' },
  'r-more': { year: 'EYFS', area: 'Numerical patterns', statement: 'Compare amounts: more than, fewer than', prereq: ['r-count10'] },
  'r-bonds5': { year: 'EYFS', area: 'Number', statement: 'Recall number bonds to 5', prereq: ['r-subitise'] },
  'r-onemore': { year: 'Y1', area: 'Number', statement: 'Find one more and one less than a number', prereq: ['r-count10'] },
  'r-bonds10': { year: 'EYFS', area: 'Number', statement: 'Recall number bonds to 10', prereq: ['r-bonds5'] },
  'r-after': { year: 'Y1', area: 'Place value', statement: 'Count to 100, forwards and backwards', prereq: ['r-onemore'] },
  'r-double': { year: 'EYFS', area: 'Numerical patterns', statement: 'Recall double facts', prereq: ['r-bonds10'] },
  'r-half': { year: 'Y1', area: 'Fractions', statement: 'Find half of an amount', prereq: ['r-double'] },
  'r-share': { year: 'EYFS', area: 'Numerical patterns', statement: 'Share amounts equally', prereq: ['r-count10'] },
  'r-add20': { year: 'Y1', area: 'Addition and subtraction', statement: 'Add one-digit and two-digit numbers within 20', prereq: ['r-bonds10'] },
  'r-sub20': { year: 'Y1', area: 'Addition and subtraction', statement: 'Subtract within 20', prereq: ['r-bonds10'] },
  'r-steps': { year: 'Y1', area: 'Numerical patterns', statement: 'Count in steps of 2, 5 and 10', prereq: ['r-after'] },
  'r-missing': { year: 'Y1', area: 'Addition and subtraction', statement: 'Solve missing number problems such as 7 = ? − 9', prereq: ['r-add20', 'r-sub20'] },
  'r-t2510': { year: 'Y2', area: 'Multiplication and division', statement: 'Recall the 2, 5 and 10 times tables', prereq: ['r-steps'] },
  'r-tensones': { year: 'Y2', area: 'Place value', statement: 'Know the value of each digit in a two-digit number', prereq: ['r-after'] },
  'r-add2': { year: 'Y2', area: 'Addition and subtraction', statement: 'Add two-digit numbers', prereq: ['r-add20', 'r-tensones'] },
  'r-sub2': { year: 'Y2', area: 'Addition and subtraction', statement: 'Subtract two-digit numbers', prereq: ['r-sub20', 'r-tensones'] },
  'r-quarter': { year: 'Y2', area: 'Fractions', statement: 'Find a half and a quarter of an amount', prereq: ['r-half'] },
  'r-t348': { year: 'Y3', area: 'Multiplication and division', statement: 'Recall the 3, 4 and 8 times tables', prereq: ['r-t2510'] },
  'r-place': { year: 'Y3', area: 'Place value', statement: 'Know the value of each digit in a three-digit number', prereq: ['r-tensones'] },
  'r-div348': { year: 'Y3', area: 'Multiplication and division', statement: 'Divide using the 3, 4 and 8 times tables', prereq: ['r-t348'] },
  'r-word': { year: 'Y3', area: 'Reasoning', statement: 'Solve one-step word problems', prereq: ['r-add2', 'r-sub2'] },
  'r-tall': { year: 'Y4', area: 'Multiplication and division', statement: 'Recall times tables up to 12 × 12', prereq: ['r-t348'] },
  'r-divall': { year: 'Y4', area: 'Multiplication and division', statement: 'Recall division facts up to 12 × 12', prereq: ['r-tall'] },
  'r-squares': { year: 'Y5', area: 'Multiplication and division', statement: 'Recognise square numbers', prereq: ['r-tall'] },
  'r-multiples': { year: 'Y5', area: 'Multiplication and division', statement: 'Find factors and multiples', prereq: ['r-tall'] },
  'r-mult21': { year: 'Y4', area: 'Multiplication and division', statement: 'Multiply a two-digit number by a one-digit number', prereq: ['r-tall'] },
  'r-fracof': { year: 'Y3', area: 'Fractions', statement: 'Find fractions of amounts', prereq: ['r-quarter'] },
  'r-mystery': { year: 'Y6', area: 'Reasoning', statement: 'Reason about unknown numbers from clues', prereq: ['r-multiples'] },
  'r-pyramid': { year: 'Y3', area: 'Reasoning', statement: 'Add mentally, including two-digit numbers, in a puzzle', prereq: ['r-add2'] },
  'r-steps2': { year: 'Y4', area: 'Reasoning', statement: 'Solve two-step problems', prereq: ['r-word'] },
  'r-make': { year: 'Y5', area: 'Reasoning', statement: 'Combine operations to reach a target', prereq: ['r-steps2'] },

  // Maths Quest (Year 3)
  'y3-place': { year: 'Y3', area: 'Place value', statement: 'Know the value of each digit in a three-digit number' },
  'y3-moreless': { year: 'Y3', area: 'Place value', statement: 'Find 10 or 100 more or less than a number', prereq: ['y3-place'] },
  'y3-count': { year: 'Y3', area: 'Numerical patterns', statement: 'Count from 0 in multiples of 4, 8, 50 and 100' },
  'y3-add': { year: 'Y3', area: 'Addition and subtraction', statement: 'Add numbers with up to three digits, using columns', prereq: ['y3-place'] },
  'y3-sub': { year: 'Y3', area: 'Addition and subtraction', statement: 'Subtract numbers with up to three digits, using columns', prereq: ['y3-place'] },
  'y3-t348': { year: 'Y3', area: 'Multiplication and division', statement: 'Recall the 3, 4 and 8 times tables', prereq: ['y3-count'] },
  'y3-div': { year: 'Y3', area: 'Multiplication and division', statement: 'Divide using the 3, 4 and 8 times tables', prereq: ['y3-t348'] },
  'y3-fracof': { year: 'Y3', area: 'Fractions', statement: 'Find fractions of a set of objects' },
  'y3-fraceq': { year: 'Y3', area: 'Fractions', statement: 'Recognise equivalent fractions with small denominators', prereq: ['y3-fracof'] },
  'y3-money': { year: 'Y3', area: 'Measurement', statement: 'Add and subtract amounts of money and give change' },
  'y3-time': { year: 'Y3', area: 'Measurement', statement: 'Tell the time from an analogue clock' },
  'y3-roman': { year: 'Y3', area: 'Measurement', statement: 'Read Roman numerals I to XII on a clock' },
  'y3-perimeter': { year: 'Y3', area: 'Measurement', statement: 'Measure the perimeter of simple 2-D shapes' },
  'y3-measure': { year: 'Y3', area: 'Measurement', statement: 'Compare and convert lengths, masses and capacities' },
  'y3-word': { year: 'Y3', area: 'Reasoning', statement: 'Solve problems using number facts and place value', prereq: ['y3-add', 'y3-sub'] },

  // Number Rocket planets, Year R
  'nr-count': { year: 'EYFS', area: 'Number', statement: 'Count objects reliably to 10' },
  'nr-dice': { year: 'EYFS', area: 'Number', statement: 'Subitise (recognise quantities without counting) up to 5 and beyond with patterns', prereq: ['nr-count'] },
  'nr-frame': { year: 'EYFS', area: 'Number', statement: 'Use a ten frame to see numbers to 10 as 5 and a bit', prereq: ['nr-count'] },
  'nr-fingers': { year: 'EYFS', area: 'Number', statement: 'Show and recognise numbers to 10 on fingers', prereq: ['nr-count'] },
  'nr-match': { year: 'EYFS', area: 'Number', statement: 'Link the numeral with its cardinal number value', prereq: ['nr-frame'] },
  'nr-combine': { year: 'EYFS', area: 'Number', statement: 'Combine two groups and find how many altogether', prereq: ['nr-count'] },
  'nr-onemore': { year: 'EYFS', area: 'Numerical patterns', statement: 'Find one more than a number to 10', prereq: ['nr-count'] },
  'nr-bonds5': { year: 'EYFS', area: 'Number', statement: 'Recall number bonds to 5', prereq: ['nr-frame'] },
  'nr-takeaway': { year: 'EYFS', area: 'Number', statement: 'Take away a small number and find how many are left', prereq: ['nr-count'] },
  'nr-oneless': { year: 'EYFS', area: 'Numerical patterns', statement: 'Find one less than a number to 10', prereq: ['nr-onemore'] },
  'nr-lost': { year: 'EYFS', area: 'Number', statement: 'Recall number bonds to 10', prereq: ['nr-bonds5'] },
  'nr-pattern': { year: 'EYFS', area: 'Numerical patterns', statement: 'Continue and copy repeating patterns' },
  'nr-line': { year: 'EYFS', area: 'Numerical patterns', statement: 'Know the order of numbers to 10 on a number line', prereq: ['nr-count'] },
  'nr-share': { year: 'EYFS', area: 'Numerical patterns', statement: 'Share quantities equally between two', prereq: ['nr-count'] },
  'nr-double': { year: 'EYFS', area: 'Numerical patterns', statement: 'Recall double facts to 10', prereq: ['nr-combine'] },
  'nr-fair': { year: 'EYFS', area: 'Numerical patterns', statement: 'Compare quantities: equal or not equal', prereq: ['nr-count'] },
  'nr-size': { year: 'EYFS', area: 'Measurement', statement: 'Compare length and height: longer, taller, shorter' },
  'nr-heavy': { year: 'EYFS', area: 'Measurement', statement: 'Compare weight: heavier and lighter' },
  'nr-teens': { year: 'EYFS', area: 'Number', statement: 'Count beyond 10: see teen numbers as a ten and some more', prereq: ['nr-frame'] },
  'nr-to20': { year: 'EYFS', area: 'Number', statement: 'Count to 20 and beyond, knowing what comes before and after', prereq: ['nr-line'] },
  'nr-story': { year: 'EYFS', area: 'Number', statement: 'Solve simple number problems told as stories', prereq: ['nr-combine', 'nr-takeaway'] },
  'nr-shape': { year: 'EYFS', area: 'Measurement', statement: 'Recognise and name common 2-D shapes' },

  // Number Rocket planets, Year 3
  'n3-partition': { year: 'Y3', area: 'Place value', statement: 'Partition three-digit numbers into hundreds, tens and ones' },
  'n3-compare': { year: 'Y3', area: 'Place value', statement: 'Compare and order numbers up to 1,000', prereq: ['n3-partition'] },
  'n3-line': { year: 'Y3', area: 'Place value', statement: 'Read numbers on a number line to 1,000', prereq: ['n3-partition'] },
  'n3-coladd': { year: 'Y3', area: 'Addition and subtraction', statement: 'Add numbers with up to three digits using columnar addition', prereq: ['n3-partition'] },
  'n3-estimate': { year: 'Y3', area: 'Addition and subtraction', statement: 'Estimate the answer to a calculation', prereq: ['n3-line'] },
  'n3-crystals': { year: 'Y3', area: 'Addition and subtraction', statement: 'Solve missing number problems', prereq: ['n3-coladd'] },
  'n3-colsub': { year: 'Y3', area: 'Addition and subtraction', statement: 'Subtract numbers with up to three digits using columnar subtraction', prereq: ['n3-partition'] },
  'n3-check': { year: 'Y3', area: 'Addition and subtraction', statement: 'Use inverse operations to check answers', prereq: ['n3-colsub'] },
  'n3-missing': { year: 'Y3', area: 'Addition and subtraction', statement: 'Solve missing number problems using the inverse', prereq: ['n3-check'] },
  'n3-rule': { year: 'Y3', area: 'Numerical patterns', statement: 'Find the rule in a sequence (multiples of 3, 4, 8, 50 and 100)' },
  'n3-scale': { year: 'Y3', area: 'Multiplication and division', statement: 'Use known facts to multiply by multiples of 10', prereq: ['y3-t348'] },
  'n3-tenths': { year: 'Y3', area: 'Fractions', statement: 'Count up and down in tenths; recognise tenths of a whole' },
  'n3-compfrac': { year: 'Y3', area: 'Fractions', statement: 'Compare unit fractions' },
  'n3-mental': { year: 'Y3', area: 'Addition and subtraction', statement: 'Add and subtract ones, tens and hundreds mentally with a three-digit number', prereq: ['y3-moreless'] },
  'n3-bonds100': { year: 'Y3', area: 'Addition and subtraction', statement: 'Use number facts to find what makes 100 and 1,000', prereq: ['n3-line'] },
  'n3-twostep': { year: 'Y3', area: 'Addition and subtraction', statement: 'Solve problems with more than one step, choosing to add or subtract', prereq: ['n3-mental', 'y3-word'] },
  'n3-ruler': { year: 'Y3', area: 'Measurement', statement: 'Measure lengths in centimetres' },
  // Maths Quest
  'mqr-more': { year: 'EYFS', area: 'Number', statement: 'Compare quantities: more than and fewer than' },
  'mqr-position': { year: 'EYFS', area: 'Spatial reasoning', statement: 'Describe position with words such as on, under, next to, behind and in front of' },
  'mqr-odd': { year: 'EYFS', area: 'Spatial reasoning', statement: 'Sort and compare 2-D shapes' },
  'mqr-solid': { year: 'EYFS', area: 'Spatial reasoning', statement: 'Recognise and name 3-D shapes such as a sphere, cube, cylinder and cone' },
  'mqr-full': { year: 'EYFS', area: 'Measurement', statement: 'Compare capacity: full, half full and empty' },
  'mqr-story': { year: 'EYFS', area: 'Number', statement: 'Solve simple real-life problems by adding and taking away' },
  'mq3-money': { year: 'Y3', area: 'Measurement', statement: 'Add and subtract amounts of money to give change' },
  'mq3-mult2': { year: 'Y3', area: 'Multiplication and division', statement: 'Multiply a two-digit number by a one-digit number' },
  'mq3-fracadd': { year: 'Y3', area: 'Fractions', statement: 'Add and subtract fractions with the same denominator within one whole' },
  'mq3-scale': { year: 'Y3', area: 'Measurement', statement: 'Measure mass (g) and volume (ml) by reading scales' },
  'mq3-duration': { year: 'Y3', area: 'Measurement', statement: 'Compare durations of events in minutes' },
  'mq3-solid': { year: 'Y3', area: 'Geometry', statement: 'Recognise 3-D shapes and describe their faces, edges and vertices' },
  'mq3-angle': { year: 'Y3', area: 'Geometry', statement: 'Identify right angles, and angles greater or less than a right angle' },
  'mq3-turn': { year: 'Y3', area: 'Geometry', statement: 'Recognise angles as a property of shape or a description of a turn' },
  'mq3-lines': { year: 'Y3', area: 'Geometry', statement: 'Identify horizontal, vertical, parallel and perpendicular lines' },
  'mq3-picto': { year: 'Y3', area: 'Statistics', statement: 'Interpret pictograms with scales' },
  'mq3-bar': { year: 'Y3', area: 'Statistics', statement: 'Interpret bar charts and solve one-step and two-step questions' },
  'mq3-table': { year: 'Y3', area: 'Statistics', statement: 'Interpret tables and answer comparison and sum questions' },
  // Times Tables workshop
  'twr-pairs': { year: 'EYFS', area: 'Number', statement: 'Count in twos using pairs of objects' },
  'twr-groups': { year: 'EYFS', area: 'Number', statement: 'Count equal groups of objects' },
  'twr-equal': { year: 'EYFS', area: 'Number', statement: 'Recognise when groups are equal' },
  'twr-double': { year: 'EYFS', area: 'Number', statement: 'Automatically recall double facts up to 5 + 5' },
  'twr-share': { year: 'EYFS', area: 'Number', statement: 'Share quantities equally' },
  'twr-twice': { year: 'EYFS', area: 'Number', statement: 'Understand "twice as many" as doubling', prereq: ['twr-double'] },
  'twr-count': { year: 'EYFS', area: 'Numerical patterns', statement: 'Count in 2s, 5s and 10s' },
  'twr-oddeven': { year: 'EYFS', area: 'Numerical patterns', statement: 'Explore evens and odds within numbers up to 10' },
  'twr-family': { year: 'EYFS', area: 'Numerical patterns', statement: 'Link double facts and halves within 10', prereq: ['twr-double'] },
  'tw3-groups': { year: 'Y3', area: 'Multiplication and division', statement: 'Link equal groups, repeated addition and multiplication' },
  'tw3-array': { year: 'Y3', area: 'Multiplication and division', statement: 'Use arrays and the commutative property of multiplication' },
  'tw3-double': { year: 'Y3', area: 'Multiplication and division', statement: 'Use doubling to connect the 2, 4 and 8 times tables' },
  'tw3-split': { year: 'Y3', area: 'Multiplication and division', statement: 'Recall division facts for the 2, 3, 4, 5, 8 and 10 times tables' },
  'tw3-dial': { year: 'Y3', area: 'Multiplication and division', statement: 'Solve missing number problems in multiplication and division' },
  'tw3-orders': { year: 'Y3', area: 'Multiplication and division', statement: 'Solve problems involving multiplication and division, including scaling' },
  'tw3-multiples': { year: 'Y2', area: 'Multiplication and division', statement: 'Recognise multiples of 2, 5 and 10, and odd and even numbers' },
  'tw3-family': { year: 'Y3', area: 'Multiplication and division', statement: 'Write the related multiplication and division facts for the tables they know' },
};

// Times tables: the year each table is expected to be known
const TABLE_YEAR: Record<number, Year> = { 1: 'Y2', 2: 'Y2', 5: 'Y2', 10: 'Y2', 3: 'Y3', 4: 'Y3', 8: 'Y3', 6: 'Y4', 7: 'Y4', 9: 'Y4', 11: 'Y4', 12: 'Y4' };
for (let t = 1; t <= 12; t++) CURRICULUM[`tt-${t}`] = { year: TABLE_YEAR[t], area: 'Multiplication and division', statement: `Recall the ${t} times table` };

export const YEAR_NAMES: Record<Year, string> = { EYFS: 'Reception', Y1: 'Year 1', Y2: 'Year 2', Y3: 'Year 3', Y4: 'Year 4', Y5: 'Year 5', Y6: 'Year 6' };

export const tagFor = (skill: string): Tag | undefined => CURRICULUM[skill];
