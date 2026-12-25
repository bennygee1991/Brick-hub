/**
 * Right and wrong, felt the same way all over the museum. Right: the coin
 * sound, a little higher each time in a row, and sparkles that fly to the
 * stage's own badge. Wrong: a soft boop and a small wobble, and nothing lost.
 */
import { sfx } from '../../core/audio';
import { bits, isCalm } from '../../core/calm';
import { cssVar } from '../../core/palette';
import { h } from '../../ui/dom';

let streak = 0;
export const freshStreak = (): void => { streak = 0; };
/** How much higher the coin goes: up a little for each in a row, and no more than five times. */
export const lift = (n: number): number => Math.max(0, Math.min(5, n - 1));

/** `first`: right without a wrong try before it, which is what makes a streak. */
export function right(el: HTMLElement, first = true): void {
  streak = first ? streak + 1 : 0;
  sfx('coin', lift(streak));
  const box = el.closest<HTMLElement>('.hw-round');
  if (!box) return;
  // And a wave from Curio, if he is here
  box.classList.add('curio-waves'); setTimeout(() => box.classList.remove('curio-waves'), 1200);
  const to = box.querySelector<HTMLElement>('.hw-pips, .mu-badge') ?? box.querySelector<HTMLElement>('.hw-title');
  const o = box.getBoundingClientRect(), a = el.getBoundingClientRect(), b = to?.getBoundingClientRect();
  const x = a.left + a.width / 2 - o.left, y = a.top + a.height / 2 - o.top;
  const dx = b ? b.left + b.width / 2 - o.left - x : 0, dy = b ? b.top + b.height / 2 - o.top - y : -60;
  const calm = isCalm();
  const fx = h('div', { class: `mu-fly${calm ? ' still' : ''}`, 'aria-hidden': 'true' });
  for (let k = 0; k < bits(8); k++) {
    const p = h('i'), t = (k / 8) * Math.PI * 2;
    p.style.cssText = `left:${x}px;top:${y}px;background:${cssVar(k % 2 ? 'white' : 'yellow')};animation-delay:${k * 0.03}s`;
    for (const [n, v] of [['--sx', Math.cos(t) * 46], ['--sy', Math.sin(t) * 46], ['--dx', dx], ['--dy', dy]] as const) p.style.setProperty(n, `${Math.round(v)}px`);
    fx.append(p);
  }
  box.append(fx);
  setTimeout(() => fx.remove(), 900);
}
export function wrong(el: HTMLElement): void {
  streak = 0;
  sfx('wobble');
  el.classList.remove('mu-wobble'); void el.offsetWidth; el.classList.add('mu-wobble');
  setTimeout(() => el.classList.remove('mu-wobble'), 400);
}
