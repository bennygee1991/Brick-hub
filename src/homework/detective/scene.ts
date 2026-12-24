/** The picture of a case: the neighbourhood, with a place for word labels stuck on its things. Anything without a label jumps when it is tapped. */
import { h } from '../../ui/dom';
import { sceneSvg } from './scenes';
import type { Spot, Story } from './stories';

export interface Scene { el: HTMLElement; labels: HTMLElement; onPoke(fn: (name: string) => void): void }

/** `used`: the places with a label on them. */
export function scene(story: Story, used: Spot[] = []): Scene {
  const labels = h('div', { class: 'dt-labels' });
  let poked: (name: string) => void = () => {};
  const set = h('div', { class: 'dt-set', html: sceneSvg(story.hood) });
  story.hotspots.forEach((s, i) => {
    if (used.includes(s)) return;
    const b = h('button', { class: 'dt-poke', type: 'button', tabindex: '-1', 'aria-hidden': 'true', style: `left:${s.x}%;top:${s.y}%` });
    b.addEventListener('click', () => {
      const t = set.querySelector(`.dt-thing[data-i="${i}"]`);
      if (t) { t.classList.remove('jump'); void t.getBoundingClientRect(); t.classList.add('jump'); }
      b.classList.remove('jump'); void b.offsetWidth; b.classList.add('jump');
      poked(s.name);
    });
    labels.append(b);
  });
  set.append(labels);
  return { el: h('div', { class: 'dt-scene' }, set), labels, onPoke: (fn) => { poked = fn; } };
}
