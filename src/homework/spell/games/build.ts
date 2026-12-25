/** Spell a picture word from sound tiles. */
import { sfx } from '../../../core/audio';
import { h } from '../../../ui/dom';
import { shuffled } from '../../practice';
import { speak } from '../../speech';
import { playSound, soundIdIn, soundKind, soundOut, type PWord } from '../phonics';
import { digits, shake, type GameDef, type Item, type Kit } from './kit';

export function buildItem(k: Kit, p: PWord): Item {
  return (done) => {
    const { c, r } = k, on = k.live();
    const extra = shuffled(k.sounds().map((x) => x.g).filter((g) => !p.parts.includes(g)), r).slice(0, Math.max(1, k.nChoices() - 1));
    const tileGs = shuffled([...new Set(p.parts)].concat(extra), r);
    let at = 0, slips = 0;
    const t0 = performance.now();
    const boxes = h('div', { class: 'ww-boxes' }, ...p.parts.map(() => h('span', { class: 'ww-box' })));
    const tiles = tileGs.map((g, i) => {
      const b = h('button', { class: `ww-tile ${soundKind(g)}`, type: 'button', 'data-g': g, 'data-key': String(i + 1) }, g);
      b.addEventListener('click', () => {
        if (at >= p.parts.length) return;
        void playSound(c, soundIdIn(p.w, g));
        if (g !== p.parts[at]) {
          slips++; sfx('wobble'); shake(b);
          if (slips >= (k.teach().earlyHint ? 1 : 2)) tiles.find((x) => x.dataset.g === p.parts[at])?.classList.add('glow');
          return;
        }
        sfx('tap'); tiles.forEach((x) => x.classList.remove('glow'));
        boxes.children[at].textContent = g; boxes.children[at].classList.add('on', soundKind(g)); at++;
        boxes.dataset.next = p.parts[at] ?? '';
        if (at === p.parts.length) {
          k.good(boxes, slips === 0); k.note(slips === 0, (performance.now() - t0) / 1000);
          void soundOut(c, p, true, (j) => [...boxes.children].forEach((x, m) => x.classList.toggle('lit', m === j)), on).then(() => k.later(() => done(slips === 0, p.w), 400));
        }
      });
      return b;
    });
    boxes.dataset.next = p.parts[0];
    const ask = () => void k.talk(() => speak(`${p.w}.`, { rate: 0.8 }), () => soundOut(c, p, false, undefined, on));
    k.show('builder', 'build', k.guide('Say the sounds. Build the word!', 'pipkin'), h('div', { class: 'ww-target' }, k.picEl(p.w, 'big'), k.hearBtn(ask)), boxes, h('div', { class: 'ww-tiles' }, ...tiles));
    k.s.setAgain(ask); ask();
    k.keys(digits(tiles));
    tiles[0].focus();
  };
}
export const build: GameDef = { id: 'build', name: 'Build a word', weight: 1, make: (k, n) => k.take(n).map((p) => buildItem(k, p)) };
