/** Read it in a sentence: tap the word in it. */
import { h } from '../../../ui/dom';
import { speak } from '../../speech';
import { sayWord } from '../../trickyWords';
import { dot, same, step, type Clue } from './kit';

export const inSentence: Clue = {
  can: (_c, word, sentence) => !!sentence && sentence.split(' ').some((b) => same(b, word)),
  make: (k, word) => (next) => {
    const sentence = k.sentence(word)!;
    step(k, { top: [dot(k.young ? 'Listen! Tap the word I say in the sentence.' : `Tap "${word}" in the sentence.`)],
      options: sentence.split(' ').map((b) => ({ el: h('button', { class: 'dt-sword', type: 'button' }, b), right: same(b, word) })),
      ask: () => void speak(sentence, { rate: 0.85 }).then(() => { if (k.live()) return speak('Tap the word'); }).then(() => { if (k.live()) return sayWord(k.c, word); }),
      after: () => speak(sentence, { rate: 0.85 }), cls: 'sentence', done: next });
  },
};
