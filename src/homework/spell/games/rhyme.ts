/** Which picture rhymes with this one? */
import { h } from '../../../ui/dom';
import { shuffled } from '../../practice';
import { speak } from '../../speech';
import { rime, type PWord } from '../phonics';
import { blendItem } from './blend';
import { pick, type GameDef, type Item, type Kit } from './kit';

function rhymeItem(k: Kit, p0: PWord): Item {
  // A word with a rhyming partner (this one, if it has one)
  const pool = k.pool(), hasMate = (x: PWord) => pool.some((q) => q.w !== x.w && rime(q) === rime(x));
  const p = hasMate(p0) ? p0 : shuffled(pool.filter(hasMate), k.r)[0];
  if (!p) return blendItem(k, p0);
  const mates = pool.filter((q) => q.w !== p.w && rime(q) === rime(p));
  return (done) => {
    const mate = pick(mates, k.r);
    const opts = shuffled([mate, ...k.others(p, k.nChoices() - 1, (q) => rime(q) !== rime(p) && q.w !== mate.w)], k.r);
    k.choose('studio', {
      top: [k.guide('Which one rhymes?', 'pipkin'), h('div', { class: 'ww-target' }, k.picEl(p.w, 'big'), k.hearBtn(() => void speak(p.w, { rate: 0.8 })))],
      options: opts.map((q) => ({ el: k.picBtn(q.w), right: q.w === mate.w })),
      ask: () => void k.talk(() => speak(`Which one rhymes with ${p.w}?`)), cls: 'rhyme',
      after: () => speak(`${p.w}, ${mate.w}. They rhyme!`), done: (ok) => done(ok, p.w),
    });
  };
}
export const rhyme: GameDef = { id: 'rhyme', name: 'Rhymes', weight: 1, make: (k, n) => k.take(n).map((p) => rhymeItem(k, p)) };
