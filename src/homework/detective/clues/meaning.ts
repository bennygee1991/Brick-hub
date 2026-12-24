/** Year 3: a meaning clue. */
import { h } from '../../../ui/dom';
import { shuffled } from '../../practice';
import { speak } from '../../speech';
import { sayWord } from '../../trickyWords';
import { YEAR_3_WORDS, word3 } from '../bank';
import { lookalikes } from '../words';
import { dot, same, step, wordCard, type Clue } from './kit';

export const meaning: Clue = {
  can: (_c, word) => !!word3(word),
  make: (k, word) => (next) => {
    const w3 = word3(word)!, opts = shuffled([word, ...lookalikes(word, YEAR_3_WORDS, k.choices() - 1, k.r)], k.r);
    step(k, { top: [dot('Read the clue. Which word is it?'), h('div', { class: 'dt-clue' }, h('small', {}, 'Clue'), h('b', {}, `It means: ${w3.meaning}.`))],
      options: opts.map((w) => ({ el: wordCard(w), right: same(w, word) })),
      ask: () => void speak(`Clue: it means ${w3.meaning}.`), after: () => sayWord(k.c, word), cls: 'meaning', done: next });
  },
};
