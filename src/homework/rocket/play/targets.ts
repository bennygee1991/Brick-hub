/** What Star Catcher asks for: one thing to catch, and exactly one star that is right. */
import { int, pick, shuffle, type Question, type Rng, type Visual } from '../../questions';

export interface Star { text: string; visual?: Visual; right: boolean }
export interface Target {
  q: Question;
  /** In the bubble. Always spoken as well. */
  show: string;
  /** Dots to count in the bubble, for the youngest. */
  dots?: number;
  stars: Star[];
}

/** The skills with something to catch, for each year group. */
export const CATCH_R = ['nr-count', 'nr-dice', 'nr-frame', 'nr-match', 'nr-teens'];
export const CATCH_3 = ['y3-place', 'n3-partition', 'y3-moreless', 'y3-t348', 'n3-mental', 'n3-bonds100'];

const DIGITS = ['hundreds', 'tens', 'ones'];
/** Some different numbers from a maker, none of them the answer. */
function others(ans: number, n: number, make: () => number, ok: (v: number) => boolean = () => true): number[] {
  const out = new Set<number>();
  for (let guard = 0; out.size < n && guard < 400; guard++) { const v = make(); if (v !== ans && v > 0 && ok(v)) out.add(v); }
  return [...out];
}

export function makeTarget(r: Rng, skill: string, lanes: number): Target {
  const build = (ans: number, wrong: number[], show: string, say: string, o: { dots?: number; face?: (n: number) => Visual } = {}): Target => {
    const stars = shuffle(r, [ans, ...wrong].map((v): Star => ({ text: String(v), visual: o.face?.(v), right: v === ans })));
    return { show, dots: o.dots, stars, q: { skill, say, text: '', input: 'choice', answer: String(ans), choices: stars.map((s) => s.text) } };
  };
  const n1 = lanes - 1;
  switch (skill) {
    // ---------------------------------------------------------------- Year R
    case 'nr-dice': case 'nr-frame': case 'nr-match': {
      const top = skill === 'nr-dice' ? 6 : 10, n = int(r, 1, top);
      return build(n, others(n, n1, () => n + pick(r, [-3, -2, -1, 1, 2, 3]), (v) => v <= top), String(n), `Catch ${n}!`, { face: skill === 'nr-dice' ? (v) => ({ kind: 'dice', n: v }) : (v) => ({ kind: 'tenframe', n: v }) });
    }
    case 'nr-teens': { const n = int(r, 11, 19); return build(n, others(n, n1, () => n + pick(r, [-3, -2, -1, 1, 2, 3]), (v) => v > 10 && v < 20), String(n), `Catch ${n}!`); }
    case 'nr-count': { const n = int(r, 1, 10); return build(n, others(n, n1, () => n + pick(r, [-2, -1, 1, 2]), (v) => v <= 10), String(n), `Catch ${n}!`, { dots: n }); }
    // ---------------------------------------------------------------- Year 3
    case 'y3-place': {
      const at = int(r, 0, 2), d = int(r, 1, 9), num = () => int(r, 101, 999), digit = (v: number) => +String(v)[at];
      let ans = num(); while (digit(ans) !== d) ans = num();
      const what = `${d} ${d === 1 ? DIGITS[at].slice(0, -1) : DIGITS[at]}`;
      // Some have the same digit in the wrong place
      return build(ans, others(ans, n1, num, (v) => digit(v) !== d && (r() < 0.4 || String(v).includes(String(d)))), `Has ${what}`, `Catch the number with ${what}.`);
    }
    case 'n3-partition': {
      const h = int(r, 1, 9), t = int(r, 1, 9), o = int(r, 1, 9), ans = h * 100 + t * 10 + o;
      const mixed = shuffle(r, [h * 100 + o * 10 + t, t * 100 + h * 10 + o, h * 100 + t * 10 + ((o + 1) % 10), h * 100 + ((t % 9) + 1) * 10 + o, ((h % 9) + 1) * 100 + t * 10 + o]);
      return build(ans, others(ans, n1, () => mixed.pop() ?? int(r, 101, 999)), `${h * 100} + ${t * 10} + ${o}`, `Catch ${h * 100} add ${t * 10} add ${o}.`);
    }
    case 'y3-moreless': {
      const by = pick(r, [10, 100]), more = r() < 0.5, n = int(r, 110, 890), ans = more ? n + by : n - by;
      const near = [more ? n - by : n + by, more ? n + 1 : n - 1, more ? n + 110 - by : n - 110 + by, n + 11, n - 11];
      return build(ans, others(ans, n1, () => pick(r, near)), `${by} ${more ? 'more' : 'less'} than ${n}`, `Catch ${by} ${more ? 'more' : 'less'} than ${n}.`);
    }
    case 'y3-t348': {
      const t = pick(r, [3, 4, 8]), b = int(r, 2, 12), ans = t * b;
      return build(ans, others(ans, n1, () => pick(r, [t * (b + 1), t * (b - 1), ans + 2, ans - 1, (t + 1) * b])), `${t} × ${b}`, `Catch ${t} times ${b}.`);
    }
    case 'n3-mental': {
      const n = int(r, 200, 780), size = pick(r, [1, 10, 100]), by = int(r, 1, size === 100 ? Math.max(Math.floor((n - 100) / 100), Math.floor((999 - n) / 100)) : 9) * size, add = n + by < 1000 && (n - by < 100 || r() < 0.5), ans = add ? n + by : n - by;
      return build(ans, others(ans, n1, () => ans + pick(r, [-100, -10, -1, 1, 10, 100]), (v) => v < 1000), `${n} ${add ? '+' : '−'} ${by}`, `Catch ${n} ${add ? 'add' : 'take away'} ${by}.`);
    }
    default: {
      const big = r() < 0.4, total = big ? 1000 : 100, unit = big ? 50 : 5, a = int(r, 1, 19) * unit, ans = total - a;
      return build(ans, others(ans, n1, () => ans + pick(r, [-3, -2, -1, 1, 2, 3]) * unit, (v) => v < total), `? + ${a} = ${total}`, `Catch the number that goes with ${a} to make ${total}.`);
    }
  }
}
