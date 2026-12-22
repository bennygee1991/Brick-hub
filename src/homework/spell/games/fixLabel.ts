/** Pipkin's label has one wrong sound: find it, then fix it. */
import { h } from '../../../ui/dom';
import { shuffled } from '../../practice';
import { speak } from '../../speech';
import { mixUps, soundKind, soundOut, type PWord } from '../phonics';
import { pick, type GameDef, type Item, type Kit } from './kit';

function labelItem(k: Kit, p: PWord): Item {
  return (done) => {
    const { r } = k, on = k.live();
    const at = Math.floor(r() * p.parts.length), good = p.parts[at];
    const swaps = mixUps(good, k.sounds()), bad = pick(swaps, r);
    const label = p.parts.map((g, i) => (i === at ? bad : g));
    const tile = (g: string, cls = '') => h('button', { class: `ww-tile ${cls} ${soundKind(g)}`, type: 'button', 'data-g': g }, g);
    let first = true;
    k.choose('desk', {
      top: [k.guide(`Oh no! I wrote the label for the ${p.w} and got a sound wrong. Which one?`, 'pipkin'), h('div', { class: 'ww-target' }, k.picEl(p.w, 'big'), k.hearBtn(() => void speak(p.w, { rate: 0.8 })))],
      options: label.map((g, i) => ({ el: tile(g, 'label'), right: i === at })),
      ask: () => void k.talk(() => speak(`It should say ${p.w}. Which sound is wrong?`)), cls: 'fix', count: false,
      after: (tries) => { first = tries === 0; return speak('Yes, that one!'); },
      done: () => {
        const fixes = shuffled([good, bad, ...shuffled(swaps.filter((g) => g !== bad), r).slice(0, Math.max(0, k.nChoices() - 2))], r);
        k.choose('desk', {
          top: [k.guide('Which sound should it be?', 'pipkin'), h('div', { class: 'ww-target' }, k.picEl(p.w, 'big'), h('div', { class: 'ww-label' }, ...label.map((g, i) => h('span', { class: i === at ? 'gap' : '' }, i === at ? '?' : g))))],
          options: fixes.map((g) => ({ el: tile(g), right: g === good })),
          ask: () => void k.talk(() => speak(`${p.w}. Which sound goes in the gap?`)), cls: 'fix2',
          after: () => soundOut(k.c, p, true, undefined, on), done: (ok) => done(ok && first, p.w),
        });
      },
    });
  };
}
export const fixLabel: GameDef = { id: 'fixLabel', name: "Fix Pipkin's label", weight: 1, make: (k, n) => k.take(n).map((p) => labelItem(k, p)) };
