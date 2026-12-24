/** Secret Notes: a torn note with a word missing. Hear it and spell it. Two tries, then look, cover, write. */
import { sfx } from '../../../core/audio';
import { h } from '../../../ui/dom';
import { letterKeys, typed as fromKeyboard } from '../../letterPad';
import { speak } from '../../speech';
import { sayWord } from '../../trickyWords';
import { gapFor } from '../words';
import { boop, ding, dot, dotDoes, wobble, type Clue } from './kit';

export const secretNote: Clue = {
  can: (_c, word, sentence) => /^[a-z]+$/i.test(word) && word.length > 1 && !!gapFor(word, sentence),
  make: (k, word) => (next) => {
    const w = word.toLowerCase(), [before, after] = gapFor(word, k.sentence(word))!.split('___');
    // What is in each slot; `keep` are the letters already right, and `at` the slot being filled
    let slots: string[] = Array(w.length).fill(''), keep: boolean[] = slots.map(() => false), tries = 0, stage: 'write' | 'look' | 'cover' | 'done' = 'write';
    const t0 = performance.now();
    const row = h('span', { class: 'dt-note-word', 'data-word': w, 'aria-live': 'polite' });
    const guide = dot('Listen. Spell the missing word.');
    const tell = (t: string) => { guide.querySelector('.dt-bubble')!.textContent = t; };
    const draw = () => {
      const now = stage === 'write' || stage === 'cover' ? slots.findIndex((x) => !x) : -1;
      row.dataset.stage = stage;
      row.replaceChildren(...slots.map((ch, i) => h('i', { class: `${keep[i] ? 'keep' : ''}${i === now ? ' now' : ''}` }, i === 0 && !before && ch ? ch.toUpperCase() : ch)));
    };
    const ask = () => void speak(`${before} ${word} ${after}`, { rate: 0.85 }).then(() => { if (k.live() && stage !== 'done') return speak('Spell'); }).then(() => { if (k.live() && stage !== 'done') return sayWord(k.c, word); });
    const finish = (first: boolean) => {
      stage = 'done'; keep = slots.map(() => true); draw(); row.classList.add('good'); ding(first); dotDoes(k.s.main, 'yes');
      k.note(first, (performance.now() - t0) / 1000);
      void speak(first ? 'Perfect spelling!' : 'You did it!').then(() => k.later(() => next(first), 500));
    };
    const look = () => {
      stage = 'look'; slots = [...w]; keep = slots.map(() => false); draw(); row.classList.add('show');
      tell('Look at every letter.'); pad.classList.add('rest');
      [...row.children].forEach((el, i) => k.later(() => { el.classList.add('pop'); if (stage === 'look') void speak(w[i], { rate: 1 }); }, 250 * (i + 1)));
      k.later(() => { stage = 'cover'; slots = Array(w.length).fill(''); row.classList.remove('show'); draw(); pad.classList.remove('rest'); tell('Now it is covered. Write it!'); void sayWord(k.c, word); }, 250 * w.length + 3000);
    };
    const check = () => {
      if (slots.some((x) => !x)) { wobble(row); return; }
      if (slots.join('') === w) { finish(tries === 0); return; }
      tries++; boop(); wobble(row); dotDoes(k.s.main, 'oops');
      if (tries === 2) { k.later(look, 500); stage = 'look'; return; }
      keep = slots.map((x, i) => x === w[i]); slots = slots.map((x, i) => (keep[i] ? x : '')); draw();
      tell(tries < 2 ? 'Nearly! The green letters are right.' : 'Nearly! Try the empty ones.');
      void sayWord(k.c, word);
    };
    const key = (x: string) => {
      if (!k.live() || (stage !== 'write' && stage !== 'cover')) return;
      if (x === 'ok') { check(); return; }
      if (x === 'del') { for (let i = slots.length - 1; i >= 0; i--) if (slots[i] && !keep[i]) { slots[i] = ''; break; } } else { const i = slots.findIndex((y) => !y); if (i >= 0) slots[i] = x; }
      sfx('tap'); draw();
    };
    const pad = letterKeys(key);
    draw();
    k.show('note', guide, h('div', { class: 'dt-note' }, h('p', {}, before, row, after)), pad);
    k.s.setAgain(ask); ask();
    k.keys((e) => fromKeyboard(e, key));
  },
};
