/** Hear the sounds, find the picture (blending by ear). */
import { shuffled } from '../../practice';
import { speak } from '../../speech';
import { soundOut, type PWord } from '../phonics';
import type { GameDef, Item, Kit } from './kit';

export function blendItem(k: Kit, p: PWord): Item {
  return (done) => {
    const opts = shuffled([p, ...k.others(p, k.nChoices() - 1)], k.r), on = k.live();
    const ask = () => void k.talk(() => speak('Listen.'), () => soundOut(k.c, p, false, undefined, on), () => speak('What is it?'));
    k.choose('studio', {
      top: [k.guide('Listen to the sounds. What is it?', 'pipkin'), k.hearBtn(ask, 'Hear the sounds again')],
      options: opts.map((q) => ({ el: k.picBtn(q.w), right: q.w === p.w })), ask, cls: 'blend',
      after: () => speak(p.w, { rate: 0.8 }), done: (ok) => done(ok, p.w),
    });
  };
}
export const blend: GameDef = { id: 'blend', name: 'Blend by ear', weight: 1, make: (k, n) => k.take(n).map((p) => blendItem(k, p)) };
