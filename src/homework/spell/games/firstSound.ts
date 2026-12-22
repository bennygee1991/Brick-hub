/** Which picture starts with this sound? */
import { h } from '../../../ui/dom';
import { shuffled } from '../../practice';
import { speak } from '../../speech';
import { playSound, type PWord } from '../phonics';
import { workshopOf } from '../save';
import type { GameDef, Item, Kit } from './kit';

export function firstSoundItem(k: Kit, p: PWord): Item {
  return (done) => {
    const { c } = k, sounds = k.sounds(), sd = sounds.find((x) => x.g === p.parts[0]) ?? sounds[0];
    const opts = shuffled([p, ...k.others(p, k.nChoices() - 1, (q) => q.parts[0] !== p.parts[0])], k.r);
    k.choose('studio', {
      top: [k.guide('Which picture starts with this sound?', 'pipkin'), h('div', { class: 'ww-big-sound' }, h('b', {}, sd.g), k.hearBtn(() => void playSound(c, sd.id), 'Hear the sound'))],
      options: opts.map((q) => ({ el: k.picBtn(q.w), right: q.w === p.w })),
      ask: () => void k.talk(() => speak('Which one starts with'), () => playSound(c, sd.id)), cls: 'first',
      after: (tries) => {
        const rec = (workshopOf(c).sounds[sd.id] ??= { right: 0, wrong: 0 });
        if (tries === 0) rec.right++; else rec.wrong++;
        return k.talk(() => speak(p.w, { rate: 0.8 }), () => playSound(c, sd.id));
      },
      done: (ok) => done(ok, p.w),
    });
  };
}
export const firstSound: GameDef = { id: 'firstSound', name: 'First sound', weight: 1, make: (k, n) => k.take(n).map((p) => firstSoundItem(k, p)) };
