/** A sentence with one spelling mistake: find it, then fix it. */
import { h, htmlEl } from '../../../ui/dom';
import { word3 } from '../../detective/bank';
import { shuffled } from '../../practice';
import { speak } from '../../speech';
import * as A from '../art';
import { MISTAKES } from '../year3';
import { pick, type GameDef, type Item, type Kit } from './kit';

function proofreadItem(k: Kit, word: string): Item {
  return (done) => {
    const w3 = word3(word)!, wrong = pick(MISTAKES[word], k.r);
    const cap = (x: string) => (w3.gap.startsWith('___') ? x[0].toUpperCase() + x.slice(1) : x);
    const bits = w3.gap.replace('___', cap(wrong)).split(' ');
    let first = true;
    k.choose('desk', {
      top: [k.guide('One word in this sentence is spelt wrong. Can you find it?'), h('div', { class: 'ww-page' }, htmlEl(A.DESK))],
      options: bits.map((b) => ({ el: h('button', { class: 'dt-sword ww-word', type: 'button' }, b), right: b.replace(/[^A-Za-z']/g, '').toLowerCase() === wrong.toLowerCase() })),
      ask: () => void k.talk(() => speak('Read the sentence. Which word is spelt wrong?')), cls: 'proof', count: false,
      after: (tries) => { first = tries === 0; return speak('Found it!'); },
      done: () => {
        const fixes = shuffled([word, ...MISTAKES[word]], k.r);
        k.choose('desk', {
          top: [k.guide('How should it be spelt?'), h('div', { class: 'dt-clue gap' }, h('b', {}, w3.gap.replace('___', '_____')))],
          options: fixes.map((x) => ({ el: k.wordBtn(cap(x)), right: x === word })),
          ask: () => void k.talk(() => speak(`Which is the right spelling of ${word}?`)), cls: 'proof2',
          after: () => speak(w3.gap.replace('___', word)), done: (ok) => done(ok && first, word),
        });
      },
    });
  };
}
export const proofread: GameDef = { id: 'proofread', name: 'Find the mistake', weight: 1, make: (k, n) => { const pool = shuffled(Object.keys(MISTAKES).filter((w) => word3(w)), k.r); return Array.from({ length: n }, (_, i) => proofreadItem(k, pool[i % pool.length])); } };
