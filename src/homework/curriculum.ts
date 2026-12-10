/**
 * Where each skill sits in the English curriculum, for the grown-ups' page.
 * Statements are short paraphrases "based on" the EYFS Early Learning Goals and
 * the National Curriculum programmes of study, not quotations. They tell a
 * grown-up what a skill is for; they are not a judgement of the child.
 */
export type Year = 'EYFS' | 'Y1' | 'Y2' | 'Y3' | 'Y4' | 'Y5' | 'Y6';
export type Area = 'Number' | 'Numerical patterns' | 'Place value' | 'Addition and subtraction' | 'Multiplication and division' | 'Fractions' | 'Measurement' | 'Reasoning';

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
};

// Times tables: the year each table is expected to be known
const TABLE_YEAR: Record<number, Year> = { 1: 'Y2', 2: 'Y2', 5: 'Y2', 10: 'Y2', 3: 'Y3', 4: 'Y3', 8: 'Y3', 6: 'Y4', 7: 'Y4', 9: 'Y4', 11: 'Y4', 12: 'Y4' };
for (let t = 1; t <= 12; t++) CURRICULUM[`tt-${t}`] = { year: TABLE_YEAR[t], area: 'Multiplication and division', statement: `Recall the ${t} times table` };

export const YEAR_NAMES: Record<Year, string> = { EYFS: 'Reception', Y1: 'Year 1', Y2: 'Year 2', Y3: 'Year 3', Y4: 'Year 4', Y5: 'Year 5', Y6: 'Year 6' };

export const tagFor = (skill: string): Tag | undefined => CURRICULUM[skill];
