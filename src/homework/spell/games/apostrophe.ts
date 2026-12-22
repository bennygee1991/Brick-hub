/** Who owns it? Possessive apostrophes. */
import { h } from '../../../ui/dom';
import { shuffled } from '../../practice';
import { speak } from '../../speech';
import { ruleOf } from '../rules';
import { APOSTROPHES } from '../year3';
import type { GameDef, Item, Kit } from './kit';

function apostropheItem(k: Kit, a: typeof APOSTROPHES[number]): Item {
  return (done) => {
    const opts = shuffled([a.right, ...a.wrong], k.r);
    k.choose('factory', {
      top: [k.guide(`Who owns it? (${a.note})`), h('div', { class: 'dt-clue gap' }, h('small', {}, a.note), h('b', {}, a.gap.replace('___', '_____')))],
      options: opts.map((w) => ({ el: k.wordBtn(w, 'apo'), right: w === a.right })),
      ask: () => void k.talk(() => speak(`${a.note}. Which one fits?`)), after: () => k.why(a.why), cls: 'apo', done: (ok) => done(ok, a.right, ruleOf(`a:${a.right}`)),
    });
  };
}
export const apostrophe: GameDef = { id: 'apostrophe', name: 'Apostrophes', weight: 2, make: (k, n) => { const all = k.byRule(APOSTROPHES, (x) => `a:${x.right}`); return Array.from({ length: n }, (_, i) => apostropheItem(k, all[i % all.length])); } };
