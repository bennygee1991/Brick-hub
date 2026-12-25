/**
 * One set of celebrations for Brick Town and the Homework Hub.
 *
 * Three sizes, so a small thing never stops play and a big one feels big:
 *   small  under 0.6 s, drawn over the top, never in the way of a tap
 *   part   about 1.5 s, the end of a round or level
 *   world  up to 5 s, a whole world or story finished; one tap skips it
 *
 * Calm mode gives 30% of the confetti, and everything fades instead of flying (core/calm.ts).
 */
import { tune } from '../core/audio';
import { bits, isCalm } from '../core/calm';
import { cssVar, type PalName } from '../core/palette';
import { dressIcon, soon } from '../core/spriteImage';
import { h, htmlEl, iconEl } from './dom';

export type Size = 'small' | 'part' | 'world';
export const LASTS: Record<Size, number> = { small: 550, part: 1500, world: 5000 };
const CONFETTI: PalName[] = ['pink', 'yellow', 'blue', 'green', 'lilac', 'orange'];

/** Paper shapes made in Blender, one for each of these colours. Plain bits until they have come, and in any other colour. */
const paper = soon('shared', 'fx');
/** Fetches the confetti and sparkles, so the first burst already has them. */
export function readyCelebrations(): void { paper(''); glint(''); }

/** Confetti over the whole of `el`. */
export function confettiBurst(el: HTMLElement, o: { amount?: number; colours?: PalName[]; ms?: number } = {}): void {
  const ms = o.ms ?? LASTS.part, colours = o.colours ?? CONFETTI, calm = isCalm();
  const box = h('div', { class: `confetti${calm ? ' still' : ''}`, 'aria-hidden': 'true' });
  for (let i = 0; i < bits(o.amount ?? 50); i++) {
    const p = h('i');
    const late = Math.random() * 0.2;
    p.style.left = `${Math.random() * 100}%`;
    if (calm) p.style.top = `${Math.random() * 90}%`;
    const col = colours[i % colours.length], pic = paper(`confetti_${col}_0${[0, 1, 3][i % 3]}`);
    if (pic) { p.className = 'paper'; p.style.backgroundImage = `url(${pic})`; } else p.style.background = cssVar(col);
    p.style.setProperty('--dx', `${(Math.random() - 0.5) * 200}px`);
    p.style.setProperty('--r', `${Math.random() * 900 - 450}deg`);
    p.style.animationDelay = `${(late * ms) / 1000}s`;
    p.style.animationDuration = `${((1 - late) * (0.7 + Math.random() * 0.3) * ms) / 1000}s`;
    box.append(p);
  }
  el.append(box);
  setTimeout(() => box.remove(), ms);
}

/** A star that pops and floats up from a point in `el` (in its own pixels). */
export function starPop(el: HTMLElement, x: number, y: number): void {
  const s = dressIcon(iconEl('star'), 'shared/stars/star_full');
  s.classList.add('star-pop');
  s.setAttribute('aria-hidden', 'true');
  s.style.left = `${x}px`;
  s.style.top = `${y}px`;
  el.append(s);
  setTimeout(() => s.remove(), LASTS.small);
}

/** How many sparkles for this many right first time in a row: a bit more each time, up to 5. None for the first. */
export const streakSize = (streak: number): number => (streak < 2 ? 0 : Math.min(5, streak) * 3);

/** Two twinkles and a big one, made in Blender. Dots until they have come. */
const glint = soon('classroom', 'fx');

/** Sparkles round `el` that grow a little with each one right in a row. Starting again says nothing about it. */
export function streakSparkle(el: HTMLElement, streak: number): void {
  readyCelebrations();
  const n = streakSize(streak);
  if (!n) return;
  const count = bits(n), reach = 30 + Math.min(5, streak) * 12;
  const box = h('div', { class: 'streak-sparkle', 'aria-hidden': 'true' });
  for (let i = 0; i < count; i++) {
    const a = (i / count) * Math.PI * 2, p = h('i');
    p.style.setProperty('--dx', `${Math.round(Math.cos(a) * reach)}px`);
    p.style.setProperty('--dy', `${Math.round(Math.sin(a) * reach)}px`);
    const pic = glint(`glint_${streak >= 5 && i % 3 === 0 ? 'big' : i % 2 ? 'white' : 'yellow'}`);
    if (pic) { p.className = 'glint'; p.style.backgroundImage = `url(${pic})`; } else p.style.background = cssVar(i % 2 ? 'white' : 'yellow');
    box.append(p);
  }
  el.append(box);
  setTimeout(() => box.remove(), LASTS.small);
}

const STINGS: Record<Size, { notes: number[]; step: number }> = {
  small: { notes: [12, 19], step: 0.09 },
  part: { notes: [12, 16, 19, 24], step: 0.13 },
  world: { notes: [12, 12, 16, 19, 16, 19, 24, 19, 24, 28], step: 0.16 },
};
/** A short happy tune. */
export function fanfare(kind: Size): void {
  tune(STINGS[kind].notes, { step: STINGS[kind].step, volume: 0.16 });
}

/**
 * The whole celebration: tune, confetti and, for a world, a big star with words that one tap
 * (or key) skips. Resolves when it is over. Small and part ones never wait for anything.
 */
export function celebrate(parent: HTMLElement, size: Size, o: { words?: string; ms?: number } = {}): Promise<void> {
  fanfare(size);
  const ms = Math.min(o.ms ?? LASTS[size], LASTS[size]);
  confettiBurst(parent, { amount: { small: 12, part: 50, world: 120 }[size], ms });
  if (size !== 'world') return Promise.resolve();
  return new Promise((done) => {
    const big = h('div', { class: 'big-cheer', role: 'status' }, iconEl('star'), o.words ? h('b', {}, o.words) : null);
    let over = false;
    const end = () => {
      if (over) return;
      over = true;
      clearTimeout(timer);
      removeEventListener('keydown', key, true);
      big.remove();
      parent.querySelectorAll(':scope > .confetti').forEach((c) => c.remove());
      done();
    };
    const key = (e: KeyboardEvent) => { e.preventDefault(); e.stopPropagation(); end(); };
    const timer = setTimeout(end, ms);
    big.addEventListener('pointerdown', end);
    addEventListener('keydown', key, true);
    parent.append(big);
  });
}

/** An empty star: a friendly outline to fill next time, not a grey broken one. */
const OUTLINE = `<svg viewBox="0 0 64 64" class="icon empty" aria-hidden="true"><path d="M32 6l7.6 16 17.4 2.2-12.8 12 3.3 17.3L32 45l-15.5 8.5 3.3-17.3L7 24.2 24.4 22z" fill="var(--c-cream)" stroke="var(--c-oak)" stroke-width="4" stroke-linejoin="round" stroke-dasharray="1 7" stroke-linecap="round"/></svg>`;

/** Fills up to three stars, one at a time, each with a higher chime. Returns a function that stops any still to come. */
export function threeStars(el: HTMLElement, stars: number): () => void {
  const n = Math.max(0, Math.min(3, Math.round(stars) || 0));
  const row = h('div', { class: 'stars', role: 'img', 'aria-label': `${n} star${n === 1 ? '' : 's'} out of 3` });
  const timers: number[] = [];
  for (let i = 0; i < 3; i++) {
    if (i >= n) { row.append(dressIcon(htmlEl(OUTLINE), 'shared/stars/star_empty', 58)); continue; }
    const s = dressIcon(iconEl('star'), 'shared/stars/star_full');
    s.classList.add('got');
    s.style.animationDelay = `${0.25 + i * 0.3}s`;
    timers.push(window.setTimeout(() => { if (row.isConnected) tune([12 + i * 4, 19 + i * 4], { step: 0.07, volume: 0.16 }); }, 250 + i * 300));
    row.append(s);
  }
  el.append(row);
  return () => timers.forEach(clearTimeout);
}
/** Finishing is always worth a star. */
export const finishStars = (stars: number): number => Math.max(1, Math.min(3, Math.round(stars) || 0));
