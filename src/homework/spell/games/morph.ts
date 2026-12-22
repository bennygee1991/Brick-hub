/** Prefixes and suffixes: feed the machine ("hope + ful"), and every third one, the odd one out of a word family. */
import { h } from '../../../ui/dom';
import { fitChoices } from '../../learning';
import { shuffled } from '../../practice';
import { speak } from '../../speech';
import { ruleOf } from '../rules';
import { MORPH } from '../year3';
import type { GameDef, Item, Kit } from './kit';

type Morph = typeof MORPH[number];
export const morphKey = (m: Morph) => (m.kind === 'join' ? `j:${m.right}` : `f:${m.a}`);
function morphItem(k: Kit, m: Morph): Item {
  return (done) => {
    if (m.kind === 'family') {
      const opts = fitChoices(shuffled([m.right, ...m.wrong], k.r), m.right, k.teach(), k.r);
      k.choose('machine', {
        top: [k.guide(`Word families! Which word is NOT in the "${m.a}" family?`), h('div', { class: 'ww-sum family' }, h('b', {}, m.a))],
        options: opts.map((w) => ({ el: k.wordBtn(w), right: w === m.right })),
        ask: () => void k.talk(() => speak(`Which word is not in the ${m.a} family?`)), after: () => k.why(m.why), cls: 'family', done: (ok) => done(ok, m.a, ruleOf(morphKey(m))),
      });
      return;
    }
    const opts = shuffled([m.right, ...m.wrong.slice(0, Math.max(1, k.nChoices() - 1))], k.r);
    k.choose('machine', {
      top: [k.guide('Feed the machine! What comes out?'), h('div', { class: 'ww-sum' }, h('b', {}, m.a), h('i', {}, '+'), h('b', { class: 'affix' }, m.b), h('i', {}, '='), h('b', { class: 'q' }, '?'))],
      options: opts.map((w) => ({ el: k.wordBtn(w), right: w === m.right })),
      ask: () => void k.talk(() => speak(`${m.a} plus ${m.b}. Which spelling is right?`)),
      after: () => { const q = k.s.main.querySelector('.ww-sum .q'); if (q) q.textContent = m.right; return k.why(m.why); }, cls: 'join', done: (ok) => done(ok, m.right, ruleOf(morphKey(m))),
    });
  };
}
/** Two joins, then a family, for as long a round as it likes. */
export function morphs(n: number, mix: (xs: Morph[]) => Morph[]): Morph[] {
  const joins = mix(MORPH.filter((m) => m.kind === 'join')), fams = mix(MORPH.filter((m) => m.kind === 'family'));
  let ji = 0, fi = 0;
  return Array.from({ length: n }, (_, i) => (i % 3 === 2 ? fams[fi++ % fams.length] : joins[ji++ % joins.length]));
}
export const morph: GameDef = { id: 'morph', name: 'Prefixes and suffixes', weight: 1, make: (k, n) => morphs(n, (xs) => k.byRule(xs, morphKey)).map((m) => morphItem(k, m)) };
