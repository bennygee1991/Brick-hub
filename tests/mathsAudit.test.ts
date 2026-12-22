/**
 * Every maths question maker, checked thousands of times: the answer must be
 * right, answerable with the buttons shown, and the choices must make sense.
 */
import { describe, expect, it } from 'vitest';
import '../src/homework/rocket/skills';
import '../src/homework/workshop/skills';
import '../src/homework/quest/skills';
import { ALL_SKILLS, roman, seeded, timeWords, type Question } from '../src/homework/questions';

const N = 3000;
const num = (s: string) => Number(s.replace(/,/g, ''));
const FRAC: Record<string, number> = { '½': 0.5, '¼': 0.25 };

/** Works out the answer from the shown sum, when the sum says it all. Returns null when it can't tell. */
export function solve(q: Question): number | null {
  const t = q.text.replace(/−/g, '-');
  let m: RegExpMatchArray | null;
  if ((m = t.match(/^(\d+) ([-+×÷]) (\d+)$/))) { const a = +m[1], b = +m[3]; return m[2] === '+' ? a + b : m[2] === '-' ? a - b : m[2] === '×' ? a * b : a / b; }
  if ((m = t.match(/^(\d+) × (\d+) \+ (\d+)$/))) return +m[1] * +m[2] + +m[3];
  if ((m = t.match(/^(\d+) \+ \? = (\d+)$/))) return +m[2] - +m[1];
  if ((m = t.match(/^\? \+ (\d+) = (\d+)$/))) return +m[2] - +m[1];
  if ((m = t.match(/^(\d+) × \? = (\d+)$/))) return +m[2] / +m[1];
  if ((m = t.match(/^\? × (\d+) = (\d+)$/))) return +m[2] / +m[1];
  if ((m = t.match(/^half of (\d+)$/))) return +m[1] / 2;
  if ((m = t.match(/^([½¼]) of (\d+)$/))) return +m[2] * FRAC[m[1]];
  if ((m = t.match(/^(\d+)\/(\d+) of (\d+)$/))) return (+m[3] / +m[2]) * +m[1];
  if ((m = t.match(/^(\d+)\/(\d+) = \?\/(\d+)$/))) return (+m[1] * +m[3]) / +m[2];
  if ((m = t.match(/^(\d+) (more|less) than (\d+)$/))) return m[2] === 'more' ? +m[3] + +m[1] : +m[3] - +m[1];
  if ((m = t.match(/^(\d+) shared by (\d+)$/))) return +m[1] / +m[2];
  if ((m = t.match(/^£?(\d+(?:\.\d+)?)(p?) - £?(\d+(?:\.\d+)?)(p?)$/))) { const v = (x: string, p: string) => (p ? +x : Math.round(+x * 100)); return v(m[1], m[2]) - v(m[3], m[4]); }
  return null;
}

describe('maths questions are never broken', () => {
  for (const s of ALL_SKILLS) {
    it(`${s.id}: ${s.label}`, () => {
      const r = seeded(s.id.length * 7919 + 17);
      for (let i = 0; i < N; i++) {
        const q = s.gen(r);
        const where = `${s.id} #${i}: ${JSON.stringify(q)}`;
        expect(q.answer, where).toBeTruthy();
        expect(q.say, where).toBeTruthy();
        expect(`${q.text} ${q.say} ${q.answer} ${q.hint ?? ''} ${(q.choices ?? []).join(' ')}`, where).not.toMatch(/NaN|undefined|Infinity|null/);
        if (q.input === 'pad') {
          // The number pad only has digits
          expect(q.answer, where).toMatch(/^\d{1,5}$/);
        }
        if (q.input === 'choice') {
          const c = q.choices!;
          expect(c.length, where).toBeGreaterThanOrEqual(2);
          expect(new Set(c).size, where).toBe(c.length);
          expect(c, where).toContain(q.answer);
          for (const x of c) if (/^-?\d+$/.test(x)) expect(+x, where).toBeGreaterThanOrEqual(0);
        }
        const v = solve(q);
        if (v !== null) expect(num(q.answer), where).toBe(v);
        if (/^\d+$/.test(q.answer)) expect(Number.isInteger(num(q.answer)) && num(q.answer) >= 0, where).toBe(true);
        // Spoken numbers in the question agree with the sum shown (no mixed-up numbers)
        if (q.text && /^\d+ [+−×÷] \d+$/.test(q.text) && /What is/.test(q.say)) {
          const [a, , b] = q.text.split(' ');
          for (const n of [a, b]) expect(q.say.includes(n) || (n === '1' && /\bone\b/.test(q.say)), where).toBe(true);
        }
        // Picture answers: one picture per choice
        if (q.choiceVisuals) expect(q.choiceVisuals.length, where).toBe(q.choices!.length);
        if (q.visual?.kind === 'rocks' && /How many rocks\?/.test(q.say)) expect(q.visual.n, where).toBe(+q.answer);
        if (q.visual?.kind === 'rocks' && q.visual.gone) expect(q.visual.n - q.visual.gone, where).toBe(+q.answer);
        if (q.visual?.kind === 'tenframe' && /How many counters/.test(q.say)) expect(q.visual.n, where).toBe(+q.answer);
        if (q.visual?.kind === 'tenframe' && /missing|fill/.test(q.say)) expect((q.visual.of ?? 10) - q.visual.n, where).toBe(+q.answer);
        if (q.visual?.kind === 'dice') expect(q.visual.n, where).toBe(+q.answer);
        if (q.visual?.kind === 'fingers') expect(q.visual.n, where).toBe(+q.answer);
        if (q.visual?.kind === 'groups' && /altogether/.test(q.say)) expect(q.visual.a + q.visual.b, where).toBe(+q.answer);
        if (q.visual?.kind === 'column') expect(q.visual.op === '+' ? q.visual.a + q.visual.b : q.visual.a - q.visual.b, where).toBe(+q.answer);
        if (q.visual?.kind === 'numberline' && q.visual.gap !== undefined) expect(q.visual.gap, where).toBe(+q.answer);
        if (q.visual?.kind === 'numberline' && q.visual.arrow !== undefined) {
          // With a gap as well, the arrow is on the number asked about, right next door
          if (q.visual.gap === undefined) expect(q.visual.arrow, where).toBe(+q.answer);
          else { expect(Math.abs(q.visual.arrow - q.visual.gap), where).toBe(q.visual.step); expect(q.say, where).toContain(String(q.visual.arrow)); }
        }
        if (q.visual?.kind === 'ruler') expect(q.visual.length, where).toBe(+q.answer);
        if (q.visual?.kind === 'dots') expect(q.visual.n, where).toBe(+q.answer);
        if (q.visual?.kind === 'blocks') {
          // The answer, or for a sum in your head the number it starts from
          const sum = q.text.match(/^(\d+) ([+−]) (\d+)$/), shown = q.visual.hundreds * 100 + q.visual.tens * 10 + q.visual.ones;
          expect(shown, where).toBe(sum ? +sum[1] : +q.answer);
          if (sum) expect(sum[2] === '+' ? +sum[1] + +sum[3] : +sum[1] - +sum[3], where).toBe(+q.answer);
        }
        if (q.visual?.kind === 'bond') expect(q.visual.total - q.visual.have, where).toBe(+q.answer);
        if (q.visual?.kind === 'clock') expect(q.answer, where).toBe(timeWords(q.visual.h, q.visual.m));
        if (q.visual?.kind === 'rect') expect(2 * (q.visual.w + q.visual.h), where).toBe(+q.answer);
        if (q.visual?.kind === 'pyramid') expect(q.visual.left + q.visual.right, where).toBe(+q.answer);
        if (q.visual?.kind === 'coins') expect(q.visual.pence.reduce((a, b) => a + b, 0), where).toBeGreaterThan(0);
        // Year 3 reads: anything that isn't a plain sum has the question written down
        if ((s.id.startsWith('y3-') || s.id.startsWith('n3-') || s.id.startsWith('tw3-') || s.id.startsWith('mq3-')) && (q.text === '' || q.mark !== undefined || /^[IVXLC]+$/.test(q.text) || /, /.test(q.text))) expect(q.ask, where).toBeTruthy();
        if (q.mark !== undefined) expect(q.text[q.mark], where).toMatch(/\d/);
        // Fractions are said in words, never "4ths"
        expect(q.say, where).not.toMatch(/\d(ths|rds|nds)\b/);
        if (q.skill === 'y3-roman' || q.skill === 'r-roman') expect(roman(+q.answer), where).toBe(q.text);
      }
    });
  }
});
