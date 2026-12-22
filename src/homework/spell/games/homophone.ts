/** Words that sound the same: which one fits the sentence? */
import { h } from '../../../ui/dom';
import { HOMOPHONES } from '../../detective/bank';
import { shuffled } from '../../practice';
import { speak } from '../../speech';
import { pick, type GameDef, type Item, type Kit } from './kit';

function homophoneItem(k: Kit, set: [string, string][]): Item {
  return (done) => {
    const [w, gap] = pick(set, k.r);
    k.choose('factory', {
      top: [k.guide('These words sound the same. Which one fits?'), h('div', { class: 'dt-clue gap' }, h('b', {}, gap.replace('___', '_____')))],
      options: shuffled(set.map(([x]) => x), k.r).map((x) => ({ el: k.wordBtn(x), right: x === w })),
      ask: () => void k.talk(() => speak(gap.replace('___', w))), after: () => speak(gap.replace('___', w)), cls: 'homo', done: (ok) => done(ok, w),
    });
  };
}
export const homophone: GameDef = { id: 'homophone', name: 'Homophones', weight: 3, make: (k, n) => { let i = Math.floor(k.r() * HOMOPHONES.length); return Array.from({ length: n }, () => homophoneItem(k, HOMOPHONES[i++ % HOMOPHONES.length])); } };
