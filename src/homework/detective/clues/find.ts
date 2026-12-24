/** Find the word: hear it, and pick it out. */
import { button, h } from '../../../ui/dom';
import { shuffled } from '../../practice';
import { distractors, sayWord } from '../../trickyWords';
import { dot, same, step, wordCard, type Clue } from './kit';

export const find: Clue = {
  can: () => true,
  make: (k, word, label) => (next) => {
    const opts = shuffled([word, ...distractors(word, k.own().filter((x) => !same(x, word)), k.r).slice(0, k.choices() - 1)], k.r);
    const say = () => void sayWord(k.c, word);
    step(k, { top: [dot(label ?? (k.young ? 'Listen! Find the word I say.' : 'Listen. Find the word.')), h('div', { class: 'dt-hear' }, button({ icon: 'soundOn', aria: 'Hear the word again', colour: 'orange', big: true, onClick: say }))],
      options: opts.map((w) => ({ el: wordCard(w), right: same(w, word) })), ask: say, cls: 'find', done: next });
  },
};
