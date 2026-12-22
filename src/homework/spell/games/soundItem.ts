/** Ways to spell a sound: hear the word, pick the right spelling. */
import { h } from '../../../ui/dom';
import { shuffled } from '../../practice';
import { speak } from '../../speech';
import { ruleOf } from '../rules';
import { SOUND_ITEMS } from '../year3';
import type { GameDef, Item, Kit } from './kit';

function ask1(k: Kit, it: typeof SOUND_ITEMS[number]): Item {
  return (done) => {
    const opts = shuffled([it.right, ...it.wrong.slice(0, Math.max(1, k.nChoices() - 1))], k.r);
    k.choose('studio', {
      top: [k.guide(`Listen for the "${it.sound}" sound. Which spelling is right?`), h('div', { class: 'ww-big-sound old' }, h('small', {}, 'The sound'), h('b', {}, it.sound), k.hearBtn(() => void speak(it.right, { rate: 0.85 }), 'Hear the word'))],
      options: opts.map((w) => ({ el: k.wordBtn(w), right: w === it.right })),
      ask: () => void k.talk(() => speak(`${it.right}. Which spelling is right?`, { rate: 0.9 })), after: () => k.why(it.tip), cls: 'alt', done: (ok) => done(ok, it.right, ruleOf(`s:${it.right}`)),
    });
  };
}
export const soundItem: GameDef = { id: 'soundItem', name: 'Ways to spell a sound', weight: 1, make: (k, n) => { const all = k.byRule(SOUND_ITEMS, (x) => `s:${x.right}`); return Array.from({ length: n }, (_, i) => ask1(k, all[i % all.length])); } };
