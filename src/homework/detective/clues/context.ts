/** Year 3: the word in a sentence with a gap. */
import { h } from '../../../ui/dom';
import { shuffled } from '../../practice';
import { speak } from '../../speech';
import { YEAR_3_WORDS, word3 } from '../bank';
import { gapFor, lookalikes } from '../words';
import { dot, same, step, upper, wordCard, type Clue } from './kit';

export const context: Clue = {
  can: (_c, word, sentence) => !!gapFor(word, sentence),
  make: (k, word) => (next) => {
    const gap = gapFor(word, k.sentence(word))!, first = gap.startsWith('___');
    const opts = shuffled([word, ...lookalikes(word, word3(word) ? YEAR_3_WORDS : k.own(), Math.min(3, k.choices()) - 1, k.r)], k.r);
    step(k, { top: [dot('Which word fits the gap?'), h('div', { class: 'dt-clue gap' }, h('b', {}, gap.replace('___', '_____')))],
      options: opts.map((w) => ({ el: wordCard(first ? upper(w) : w), right: same(w, word) })),
      ask: () => void speak('Which word fits the gap?'), after: () => speak(gap.replace('___', word)), cls: 'context', done: next });
  },
};
