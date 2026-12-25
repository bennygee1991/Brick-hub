/** Dictation: hear the sentence, type the missing word. */
import { sfx } from '../../../core/audio';
import { button, h } from '../../../ui/dom';
import { YEAR_3 } from '../../detective/bank';
import { letterKeys, typed as fromKeyboard } from '../../letterPad';
import { shuffled } from '../../practice';
import { speak } from '../../speech';
import { pick, shake, type GameDef, type Item, type Kit } from './kit';

function dictationItem(k: Kit, word: string, gap: string): Item {
  return (done) => {
    const full = gap.replace('___', word);
    let typed = '', tries = 0, locked = false;
    const t0 = performance.now();
    const out = h('div', { class: 'ww-typed', 'aria-live': 'polite', 'data-word': word });
    const draw = () => { out.replaceChildren(...Array.from({ length: Math.max(word.length, typed.length) }, (_, i) => h('span', { class: 'hw-slot' }, typed[i] ?? ''))); };
    const check = () => {
      if (locked || !typed) return;
      const ok = typed.toLowerCase() === word.toLowerCase();
      if (ok || tries >= 1) {
        locked = true;
        k.note(ok && tries === 0, (performance.now() - t0) / 1000);
        if (ok) { k.good(out, tries === 0); out.classList.add('good'); void speak(pick(['Spot on!', 'Perfect spelling!', 'Yes!'], k.r)).then(() => k.later(() => done(tries === 0, word), 500)); return; }
        sfx('wobble'); typed = word; draw(); out.classList.add('shown');
        void speak(`It's spelt ${[...word].join(', ')}. ${word}.`, { rate: 0.85 });
        const nx = button({ icon: 'play', label: 'Next', colour: 'green', big: true, onClick: () => done(false, word) });
        pad.replaceChildren(nx); nx.focus();
        return;
      }
      tries++; sfx('wobble'); shake(out);
      void k.talk(() => speak('Not quite. Listen again and have another go.'), () => speak(word, { rate: 0.8 }));
      typed = ''; draw();
    };
    const key = (x: string) => { if (locked) return; if (x === 'del') typed = typed.slice(0, -1); else if (x === 'ok') { check(); return; } else if (typed.length < 20) typed += x; sfx('tap'); draw(); };
    const pad = letterKeys(key);
    draw();
    const ask = () => void k.talk(() => speak(full, { rate: 0.85 }), () => speak(`Write the word: ${word}.`, { rate: 0.85 }));
    k.show('factory', 'dict', k.guide('Dictation! Listen, then write the missing word.'), h('div', { class: 'dt-clue gap' }, h('b', {}, gap.replace('___', '_____'))), k.hearBtn(ask), out, pad);
    k.s.setAgain(ask); ask();
    k.keys((e) => fromKeyboard(e, key));
  };
}
export const dictation: GameDef = {
  id: 'dictation', name: 'Dictation', weight: 3,
  make(k, n) {
    const words = shuffled(YEAR_3.filter((w) => w.gap.includes('___') && !/[^a-z]/.test(w.word)), k.r);
    return Array.from({ length: n }, (_, i) => dictationItem(k, words[i % words.length].word, words[i % words.length].gap));
  },
};
