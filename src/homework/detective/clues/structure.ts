/** Year 3: how the word is built. Tap its parts (or its spelling chunks) in order, or clap its syllables. */
import { sfx } from '../../../core/audio';
import { h, htmlEl } from '../../../ui/dom';
import { shuffled } from '../../practice';
import { speak } from '../../speech';
import { sayWord } from '../../trickyWords';
import * as A from '../art';
import { affixDecoy, chunkDecoy, word3 } from '../bank';
import { boop, ding, dot, step, wobble, wordCard, type Clue } from './kit';

export const structure: Clue = {
  can: (_c, word) => { const w = word3(word); return !!w && !!(w.parts || w.chunks || w.syl); },
  make: (k, word) => (next) => {
    const w3 = word3(word)!, bits = w3.parts ? w3.parts.slice(0, 2) : w3.chunks;
    if (bits) {
      const why = w3.parts ? `${w3.parts[2]}` : 'Say it in chunks to spell it';
      const ask = () => void speak(w3.parts ? `How is ${word} built? Tap its parts in order.` : `Tap the chunks of ${word} in order.`);
      let at = 0, slips = 0;
      const t0 = performance.now();
      const tiles = shuffled([...bits, w3.parts ? affixDecoy(word, w3.parts, k.r) : chunkDecoy(bits, k.r)], k.r).map((t, i) => {
        const el = wordCard(t, 'part');
        el.dataset.part = t; el.dataset.order = String(bits.indexOf(t) + 1); el.setAttribute('data-key', String(i + 1));
        el.addEventListener('click', () => {
          if (at >= bits.length || !k.live()) return;
          if (t !== bits[at]) { slips++; boop(); wobble(el); if (slips > 1) tiles.find((x) => x.dataset.part === bits[at])?.classList.add('glow'); return; }
          sfx('tap'); el.classList.add('good'); el.setAttribute('disabled', ''); el.classList.remove('glow');
          slots[at].textContent = t; slots[at].classList.add('on'); at++;
          if (at < bits.length) return;
          ding(slips === 0);
          k.note(slips === 0, (performance.now() - t0) / 1000);
          noteEl.hidden = false;
          void speak(w3.parts ? `${bits.join(', ')}. ${why}.` : `${bits.join(', ')}. ${word}!`).then(() => k.later(() => next(slips === 0), 600));
        });
        return el;
      });
      const slots = bits.map(() => h('span', { class: 'dt-slot' }));
      const noteEl = h('p', { class: 'dt-why' }, `${bits.join(' + ')}: ${why}.`);
      noteEl.hidden = true;
      k.show('parts', dot(w3.parts ? 'How is it built? Tap its parts in order.' : 'Tap its spelling chunks in order.'), h('div', { class: 'dt-big-word' }, htmlEl(A.PARTS), h('b', {}, word)),
        h('div', { class: 'dt-slots' }, ...slots.flatMap((x, i) => (i ? [h('i', {}, '+'), x] : [x]))), h('div', { class: `dt-opts n${tiles.length}` }, ...tiles), noteEl);
      k.s.setAgain(ask); ask();
      k.keys((e) => { if (/^[1-9]$/.test(e.key)) tiles[Number(e.key) - 1]?.click(); });
      tiles[0].focus({ preventScroll: true });
      return;
    }
    const n = w3.syl!.length, nums = [1, 2, 3, 4].slice(0, Math.max(3, Math.min(4, k.choices())));
    if (!nums.includes(n)) nums[nums.length - 1] = n;
    step(k, { top: [dot('Clap it! How many syllables?'), h('div', { class: 'dt-big-word' }, htmlEl(A.CLAP), h('b', {}, word))],
      options: nums.map((x) => ({ el: wordCard(String(x), 'num'), right: x === n })),
      ask: () => void speak('Clap it! How many syllables in').then(() => { if (k.live()) return sayWord(k.c, word); }),
      after: () => { const big = k.s.main.querySelector('.dt-big-word b'); if (big) big.textContent = w3.syl!.join(' • '); return speak(`${n} syllable${n === 1 ? '' : 's'}.`); },
      cls: 'syllables', done: next });
  },
};
