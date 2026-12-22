/** Read a written word with sound buttons, then find its picture. */
import { sfx } from '../../../core/audio';
import { h, htmlEl } from '../../../ui/dom';
import { shuffled } from '../../practice';
import { speak } from '../../speech';
import * as A from '../art';
import { playSound, soundIdIn, soundOut, type PWord } from '../phonics';
import type { GameDef, Item, Kit } from './kit';

function readItem(k: Kit, p: PWord): Item {
  return (done) => {
    const { c } = k, on = k.live();
    const word = h('div', { class: 'ww-read' }, ...p.parts.map((g, i) => {
      const b = h('button', { class: `ww-gr ${g.length > 1 ? 'dg' : ''}`, type: 'button', 'aria-label': `Sound ${g}` }, h('span', {}, g), h('i'));
      b.addEventListener('click', () => { b.classList.add('lit'); void playSound(c, soundIdIn(p.w, p.parts[i])); });
      return b;
    }));
    const lever = h('button', { class: 'ww-lever', type: 'button', 'aria-label': 'Say all the sounds' }, htmlEl(A.MACHINE));
    lever.addEventListener('click', () => { sfx('whoosh'); void k.talk(() => soundOut(c, p, false, (i) => [...word.children].forEach((x, j) => x.classList.toggle('lit', j === i)), on)); });
    const opts = shuffled([p, ...k.others(p, k.nChoices() - 1)], k.r);
    k.choose('machine', {
      top: [k.guide(k.teach().earlyHint ? 'Tap each sound, or pull the lever. Then find the picture!' : 'Read the word. Find the picture!', 'pipkin'), h('div', { class: 'ww-machine' }, word, lever)],
      options: opts.map((q) => ({ el: k.picBtn(q.w), right: q.w === p.w })),
      ask: () => void k.talk(() => speak('Read the word. Which picture is it?')), after: () => speak(p.w, { rate: 0.8 }), cls: 'read', done: (ok) => done(ok, p.w),
    });
  };
}
export const readIt: GameDef = { id: 'readIt', name: 'Read a word', weight: 1, make: (k, n) => k.take(n).map((p) => readItem(k, p)) };
