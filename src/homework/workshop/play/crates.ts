/** What's in the crates for Crate Sort: facts missed before come first, and the three bins always hold the right answers. */
import { factKey, int, pick, shuffle, type Question, type Rng, type Visual } from '../../questions';

export interface Crate { q: Question; answer: number; /** The sum on the front (readers). */ text: string; /** Trays of things (the youngest) or an array. */ trays?: { n: number; each: number }; visual?: Visual }
export interface Load { bins: number[]; crates: Crate[] }
export interface CrateOpts { young: boolean; tables: number[]; upTo: number; /** Missed facts, like "3x8". */ due: string[]; /** The Doubler is built. */ doubles: boolean; /** The Splitter is built. */ divides: boolean }

/** Equal groups with no more than ten things altogether: how many trays, and how many in each. */
const GROUPS: [number, number][] = [[2, 2], [2, 3], [2, 4], [2, 5], [3, 2], [3, 3], [4, 2], [5, 2]];
export const LOADS_R = [3, 3, 2], LOADS_3 = [4, 3, 3];
const pair = (k: string) => k.split('x').map(Number) as [number, number];

function groups(n: number, each: number, o: CrateOpts): Crate {
  const answer = n * each, say = `${n} boxes, with ${each} cogs in each. How many cogs?`;
  return { answer, text: '', trays: { n, each }, q: { skill: n === 2 && o.doubles ? 'twr-double' : each === 2 ? 'twr-pairs' : 'twr-groups', factKey: factKey(n, each), text: '', say, answer: String(answer), input: 'choice', hint: Array(n).fill(each).join(' + ') } };
}
function sum(r: Rng, t: number, b: number, form: 'times' | 'array' | 'divide'): Crate {
  const product = t * b, base = { factKey: factKey(t, b), input: 'pad' as const, fact: true, hint: `${b} lots of ${t} = ${product}` };
  if (form === 'divide') return { answer: b, text: `${product} ÷ ${t}`, q: { ...base, skill: 'tw3-split', text: `${product} ÷ ${t}`, say: `What is ${product} divided by ${t}?`, answer: String(b) } };
  const [x, y] = r() < 0.5 ? [t, b] : [b, t], q: Question = { ...base, skill: `tt-${t}`, text: `${x} × ${y}`, say: `What is ${x} times ${y}?`, answer: String(product) };
  return form === 'array' ? { answer: product, text: '', visual: { kind: 'array', rows: Math.min(x, y), cols: Math.max(x, y) }, q: { ...q, text: '', say: `${Math.min(x, y)} rows of ${Math.max(x, y)}. How many dots?` } } : { answer: product, text: q.text, q };
}

export function makeLoads(r: Rng, o: CrateOpts): Load[] {
  const asc = (xs: Iterable<number>) => [...xs].sort((a, b) => a - b);
  if (o.young) {
    const due = o.due.map(pair).flatMap(([a, b]) => GROUPS.filter(([n, e]) => (n === a && e === b) || (n === b && e === a)).slice(0, 1));
    let queue = [...due, ...shuffle(r, GROUPS.filter((g) => !due.includes(g)))];
    return LOADS_R.map((size) => {
      const crates: Crate[] = [], bins = new Set<number>();
      while (crates.length < size) {
        // Every crate in a load goes in a bin of its own
        let i = queue.findIndex(([n, e]) => !bins.has(n * e));
        if (i < 0) { queue = [...queue, ...shuffle(r, GROUPS)]; i = queue.findIndex(([n, e]) => !bins.has(n * e)); }
        const [n, e] = queue.splice(i, 1)[0];
        bins.add(n * e); crates.push(groups(n, e, o));
      }
      while (bins.size < 3) bins.add(pick(r, [4, 6, 8, 9, 10]));
      return { bins: asc(bins), crates };
    });
  }
  const tables = o.tables.length ? o.tables : [2, 5, 10];
  const due = shuffle(r, o.due.map(pair).flatMap(([a, b]): [number, number][] => (tables.includes(a) && b >= 1 && b <= o.upTo ? [[a, b]] : tables.includes(b) && a >= 1 && a <= o.upTo ? [[b, a]] : [])));
  const used = new Set<string>();
  return LOADS_3.map((size) => {
    // One table to a load, and neighbours in it, so the bins can't be told apart by size alone
    const first = due.shift(), t = first?.[0] ?? pick(r, tables), at = first?.[1] ?? int(r, 2, o.upTo);
    const bs = new Set([at]);
    for (let i = 0; i < due.length && bs.size < 3;) { if (due[i][0] === t && !bs.has(due[i][1])) bs.add(due.splice(i, 1)[0][1]); else i++; }
    const near = shuffle(r, Array.from({ length: o.upTo - 1 }, (_, i) => i + 2)).sort((a, b) => Math.abs(a - at) - Math.abs(b - at) + (used.has(`${t}x${a}`) ? 4 : 0) - (used.has(`${t}x${b}`) ? 4 : 0));
    for (const b of near) if (bs.size < 3) bs.add(b);
    bs.forEach((b) => used.add(`${t}x${b}`));
    const divide = o.divides && r() < 0.4, crates = [...bs].map((b) => sum(r, t, b, divide ? 'divide' : t * b <= 30 && r() < 0.3 ? 'array' : 'times'));
    // One more for a bin that's already there
    for (const b of [...bs].slice(0, size - 3)) crates.push(divide ? sum(r, pick(r, tables), b, 'divide') : sum(r, t, b, 'times'));
    return { bins: asc(crates.slice(0, 3).map((c) => c.answer)), crates };
  });
}
