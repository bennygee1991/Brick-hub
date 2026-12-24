/** Read it alone: the word is on the card and nobody says it. Which picture goes with it? It is only spoken after an answer. */
import { h } from '../../../ui/dom';
import { shuffled } from '../../practice';
import { speak } from '../../speech';
import { sayWord } from '../../trickyWords';
import { READ_ALONE, readAlone as entry } from '../bank';
import { picture } from '../pics';
import { dot, same, step, upper, type Clue } from './kit';

export const readAlone: Clue = {
  can: (_c, word) => !!entry(word),
  make: (k, word) => (next) => {
    const e = entry(word)!, tell = (full: string) => () => sayWord(k.c, word).then(() => { if (k.live()) return speak(full, { rate: 0.85 }); });
    if ('phrase' in e) {
      const fill = (w: string) => { const s = e.phrase.replace('___', w); return e.phrase.startsWith('___') ? upper(s) : s; };
      const ask = () => void speak('Read them. Which one goes with the picture?');
      step(k, { top: [dot('Read them. Which one goes with the picture?'), h('span', { class: 'dt-pic one', html: picture(e.pic) })], cls: 'alone phrases', ask, after: tell(fill(word)), done: next,
        options: shuffled([word, ...e.not], k.r).map((w) => ({ el: h('button', { class: 'dt-card phrase', type: 'button' }, fill(w)), right: same(w, word) })) });
      return;
    }
    const sentence = k.sentence(word) ?? word, n = Math.min(3, k.choices());
    // Wrong pictures come from other words, and are never two of the same animal or thing
    const others = shuffled([...new Set(Object.values(READ_ALONE).map((x) => x.pic))].filter((x) => x !== e.pic && !new RegExp(`\\b${x}\\b`, 'i').test(sentence)), k.r).slice(0, n - 1);
    const card = h('div', { class: 'dt-clue read' }, h('b', { class: 'dt-read' }, word), h('span', {}, ...sentence.split(' ').flatMap((b) => [same(b, word) ? h('u', {}, b) : b, ' '])));
    step(k, { top: [dot('Read the word. Which picture goes with it?'), card], cls: 'alone', ask: () => void speak('Read the word. Which picture goes with it?'), after: tell(sentence), done: next,
      options: shuffled([e.pic, ...others], k.r).map((p) => ({ el: h('button', { class: 'dt-card dt-pic', type: 'button', 'aria-label': p, html: picture(p) }), right: p === e.pic })) });
  },
};
