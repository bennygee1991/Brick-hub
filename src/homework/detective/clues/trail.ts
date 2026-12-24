/** Ezra's ending: a trail of footprints, one word on each. Dot says them; follow the trail to whoever is hiding. */
import { h, htmlEl } from '../../../ui/dom';
import { shuffled } from '../../practice';
import { speak } from '../../speech';
import { sayWord } from '../../trickyWords';
import * as A from '../art';
import { friendPic } from '../friends';
import { steps } from '../sounds';
import { boop, ding, dot, same, wobble, type Kit } from './kit';

export function trail(k: Kit, done: () => void): void {
  const order = shuffled(k.words, k.r), t0 = performance.now();
  let at = 0, slips = 0;
  // Slips count against the word that was being looked for
  const missed = new Set<string>();
  const prints = shuffled(k.words, k.r).map((w, i) => {
    const b = h('button', { class: 'dt-print', type: 'button', 'data-word': w, 'data-key': String(i + 1), style: `--i:${i}` }, htmlEl(A.FOOTPRINT), h('b', {}, w));
    b.addEventListener('click', () => {
      if (at >= order.length || b.classList.contains('good') || !k.live()) return;
      if (!same(w, order[at])) {
        slips++; missed.add(order[at]); boop(); wobble(b);
        if (missed.size && slips > 1) prints.find((x) => same(x.dataset.word!, order[at]))?.classList.add('glow');
        void sayWord(k.c, order[at]); return;
      }
      b.classList.add('good'); b.classList.remove('glow'); steps(); ding(!missed.has(order[at]));
      k.record(order[at], !missed.has(order[at]));
      k.note(!missed.has(order[at]), (performance.now() - t0) / 1000 / order.length);
      at++; slips = 0; box.dataset.next = order[at] ?? '';
      if (at === order.length) { box.classList.add('found'); k.later(done, 900); } else void sayWord(k.c, order[at]);
    });
    return b;
  });
  const box = h('div', { class: 'dt-trail', 'data-next': order[0] }, ...prints, h('span', { class: 'dt-hide' }, h('i', { html: friendPic(k.story.friend) }), h('b', { html: A.BUSH })));
  k.show('trail', dot('Follow the footprints! Tap each word I say.'), box);
  k.s.setAgain(() => void sayWord(k.c, order[Math.min(at, order.length - 1)]));
  void speak('Follow the footprints! Tap each word I say.').then(() => { if (k.live() && at === 0) return sayWord(k.c, order[0]); });
  k.keys((e) => { if (/^[1-9]$/.test(e.key)) prints[Number(e.key) - 1]?.click(); });
  prints[0].focus({ preventScroll: true });
}
