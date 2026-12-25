/** Build a short sentence from word cards. */
import { sfx } from '../../../core/audio';
import { h } from '../../../ui/dom';
import { shuffled } from '../../practice';
import { speak } from '../../speech';
import { CAPTIONS, CAPTION_TRICKY, captionSet } from '../phonics';
import { digits, shake, type GameDef, type Item, type Kit } from './kit';

function sentenceItem(k: Kit, cap: { text: string; pics: string[] }): Item {
  return (done) => {
    const ws = cap.text.split(' ');
    let at = 0, slips = 0;
    const t0 = performance.now();
    const slots = h('div', { class: 'ww-sent' }, ...ws.map(() => h('span', { class: 'ww-slot' })));
    const cards = shuffled(ws, k.r).map((w, i) => {
      const b = h('button', { class: `dt-card ww-card ${CAPTION_TRICKY.has(w) ? 'tricky' : ''}`, type: 'button', 'data-word': w, 'data-key': String(i + 1) }, w);
      b.addEventListener('click', () => {
        if (b.disabled) return;
        void speak(w, { rate: 0.85 });
        if (w !== ws[at]) { slips++; sfx('wobble'); shake(b); if (slips >= 2) cards.find((x) => x.dataset.word === ws[at] && !x.disabled)?.classList.add('glow'); return; }
        sfx('tap'); b.disabled = true; b.classList.add('used'); cards.forEach((x) => x.classList.remove('glow'));
        slots.children[at].textContent = w; slots.children[at].classList.add('on'); at++;
        slots.dataset.next = ws[at] ?? '';
        if (at === ws.length) { k.good(slots, slips === 0); k.note(slips === 0, (performance.now() - t0) / 1000); void speak(cap.text, { rate: 0.85 }).then(() => k.later(() => done(slips === 0), 400)); }
      });
      return b;
    });
    slots.dataset.next = ws[0];
    const ask = () => void k.talk(() => speak(cap.text, { rate: 0.8 }), () => speak('Put the words in order.'));
    k.show('factory', 'sentence', k.guide('Listen, then make the sentence!', 'pipkin'), h('div', { class: 'ww-target' }, ...cap.pics.map((w) => k.picEl(w, 'mid')), k.hearBtn(ask)), slots, h('div', { class: 'dt-opts ww-opts' }, ...cards));
    k.s.setAgain(ask); ask();
    k.keys(digits(cards));
    cards[0].focus();
  };
}
export const sentence: GameDef = {
  id: 'sentence', name: 'Make a sentence', weight: 1, most: 4,
  make(k, n) {
    const caps = shuffled(CAPTIONS.filter((x) => captionSet(x.text) <= Math.max(k.set(), 2)), k.r);
    return Array.from({ length: n }, (_, i) => sentenceItem(k, caps[i % caps.length]));
  },
};
