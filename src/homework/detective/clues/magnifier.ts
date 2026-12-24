/** The Magnifier Hunt: words are stuck on things in the picture. Dot says one; find it with the magnifier, by dragging or just tapping. */
import { sfx } from '../../../core/audio';
import { h } from '../../../ui/dom';
import { shuffled } from '../../practice';
import { distractors, sayWord } from '../../trickyWords';
import { scene } from '../scene';
import type { Spot } from '../stories';
import { dot, same, step, type Clue } from './kit';

/** Places far enough apart for `n` labels. */
export function pickSpots(all: Spot[], n: number, r: () => number): Spot[] {
  let best: Spot[] = [];
  for (let t = 0; t < 40 && best.length < n; t++) {
    const out: Spot[] = [];
    for (const p of shuffled(all, r)) if (out.length < n && out.every((q) => Math.abs(q.y - p.y) > 12 || Math.abs(q.x - p.x) > 25)) out.push(p);
    if (out.length > best.length) best = out;
  }
  return best;
}

export const magnifier: Clue = {
  can: () => true,
  make: (k, word, label) => (next) => {
    const n = Math.min(5, k.choices() + 1), words = shuffled([word, ...distractors(word, k.own().filter((x) => !same(x, word)), k.r).slice(0, n - 1)], k.r);
    const at = pickSpots(k.story.hotspots, words.length, k.r), view = scene(k.story, at);
    const labels = words.slice(0, at.length).map((w, i) => {
      const el = h('button', { class: `dt-label${w.length > 7 ? ' long' : ''}`, type: 'button', 'data-word': w, style: `left:${at[i].x}%;top:${at[i].y}%` }, w);
      return { el, right: same(w, word) };
    });
    // There is always a place for the word itself
    if (!labels.some((l) => l.right)) { labels[0].el.textContent = labels[0].el.dataset.word = word; labels[0].right = true; }
    const say = () => void sayWord(k.c, word);
    const lens = h('span', { class: 'dt-lens', 'aria-hidden': 'true' });
    const opts = step(k, { top: [dot(label ?? (k.young ? 'Find the word I say!' : 'Listen. Find the word in the picture.'))], holder: view.labels, view: view.el, options: labels, ask: say, cls: 'scene', done: next,
      // A wrong label says its own word, then Dot asks again
      wrong: (el) => void sayWord(k.c, el.dataset.word!).then(() => { if (k.live() && el.isConnected) say(); }) });
    view.el.append(lens);
    const over = (x: number, y: number, on: boolean) => {
      const b = view.el.getBoundingClientRect();
      lens.classList.toggle('on', on); lens.style.transform = `translate(${x - b.left}px, ${y - b.top}px)`;
      for (const o of opts) { const q = o.getBoundingClientRect(); o.classList.toggle('big', on && Math.hypot(q.x + q.width / 2 - x, q.y + q.height / 2 - y) < 80); }
    };
    view.el.addEventListener('pointerdown', (e) => over(e.clientX, e.clientY, true));
    view.el.addEventListener('pointermove', (e) => over(e.clientX, e.clientY, true));
    for (const ev of ['pointerleave', 'pointercancel']) view.el.addEventListener(ev, () => over(0, 0, false));
    view.onPoke(() => sfx('tap'));
    // Levels 1 and 2: after five seconds the right one twinkles
    if (k.teach().earlyHint) k.later(() => { const o = opts.find((x) => x.dataset.right === 'true'); if (o?.isConnected) o.classList.add('twinkle'); }, 5000);
  },
};
