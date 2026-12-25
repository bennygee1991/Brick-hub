/**
 * The shared end-of-round card: one happy line (read aloud), stars, what was earned, and at
 * most two buttons. Finishing is always at least one star, and nothing here is ever about
 * losing: no "Game Over", "failed" or "lost" (tests/celebrate.test.ts reads every headline).
 */
import { sfx } from '../core/audio';
import { cutFrame, dressIcon } from '../core/spriteImage';
import { loadAtlas } from '../core/sprites';
import { activePlayer } from '../core/state';
import { avatarIcon } from './avatarIcon';
import type { Unlock } from '../town/unlocks';
import { hush, speak } from '../core/speak';
import { confettiBurst, fanfare, finishStars, LASTS, threeStars } from './celebrate';
import { button, h, iconEl } from './dom';
import { icons, type IconName } from './icons';

export interface ResultsView {
  headline: string;
  stars?: number;
  coins: number;
  scoreLabel?: string;
  personalBest?: boolean;
  /** Little extras won: a picture (SVG) and a few words. */
  badges?: { icon: string; text: string }[];
  /** A game's own small panel, shown under the stars. */
  extra?: HTMLElement;
  newInTown: Unlock[];
  /** Left out when today's play time is used up: then only Home is offered. */
  onAgain?: () => void;
  againLabel?: string;
  onHome(): void;
  continueLabel?: string;
  onContinue?: () => void;
  /** Instead of the round Home button: a big labelled one (e.g. "All aboard!" when the train ticket ran out). */
  homeLabel?: string;
}

const UNLOCK_ICON: Record<string, IconName> = { balloon: 'balloon', bunting: 'bunting', trophy_statue: 'trophy' };

/** Puts the oak frame, ribbon, plinths and sunburst on the card. Without them it is a plain card. */
async function dressCard(card: HTMLElement): Promise<void> {
  const atlas = await loadAtlas('shared', 'results'), art = atlas && ['card', 'ribbon', 'plinth', 'window'].map((n) => [n, cutFrame('shared/results', atlas, `results_${n}`)] as const);
  if (!art || art.some(([, p]) => !p)) return;
  for (const [n, p] of art) card.style.setProperty(`--${n}`, `url(${p!.href})`);
  card.classList.add('dressed');
}

export function showResults(parent: HTMLElement, v: ResultsView): () => void {
  const card = h('div', { class: 'card', role: 'dialog', 'aria-label': v.headline });
  card.append(h('h2', {}, v.headline));

  // The child's own animal, pleased, in a sunny window beside the stars
  const top = h('div', { class: 'results-top' }), me = activePlayer();
  if (me) top.append(h('div', { class: 'results-me', 'aria-hidden': 'true', html: avatarIcon(me.animal, me.colour) }));
  const stopStars = v.stars !== undefined ? threeStars(top, finishStars(v.stars)) : () => {};
  if (top.childNodes.length) card.append(top);
  void dressCard(card);

  if (v.extra) card.classList.add('with-extra');
  if (v.extra) card.append(h('div', { class: 'results-extra' }, v.extra));

  const amount = h('span', {}, '+0');
  // Nothing earned is nothing to show
  if (v.coins || v.stars !== undefined) card.append(h('div', { class: 'earn', 'aria-label': `${v.coins} coins` }, dressIcon(iconEl('coin'), 'shared/coin/coin_still'), amount));
  // Count the coins up
  const steps = Math.min(v.coins, 30);
  for (let i = 1; i <= steps; i++) {
    setTimeout(() => {
      amount.textContent = `+${Math.round((v.coins * i) / steps)}`;
      if (i % 3 === 0) sfx('coin');
    }, 300 + i * 40);
  }

  if (v.scoreLabel) card.append(h('div', { style: 'font-size:22px;font-weight:600;margin-top:6px' }, v.scoreLabel));
  if (v.personalBest) card.append(h('div', { class: 'badge' }, iconEl('trophy'), 'New best!'));
  for (const b of v.badges ?? []) card.append(h('div', { class: 'badge extra', html: b.icon }, b.text));

  if (v.newInTown.length) {
    const first = v.newInTown[0];
    const box = h('div', { class: 'new-in-town' });
    box.innerHTML = icons[UNLOCK_ICON[first.spawn] ?? 'star'];
    box.append(h('span', {}, v.newInTown.length > 1 ? `${v.newInTown.length} new things in town!` : `New in town: ${first.label}`));
    card.append(box);
  }

  // Two buttons at most: go again, and the way back. The way back is to the game's own map if it
  // has one, else to town. Town is always on the pause card as well.
  const go = (f: () => void) => () => { close(); f(); };
  const again = v.onAgain ? button({ icon: v.againLabel ? 'play' : 'again', label: v.againLabel ?? 'Again', colour: v.onContinue ? 'orange' : 'green', big: true, onClick: go(v.onAgain) }) : null;
  const back = v.homeLabel ? button({ icon: 'play', label: v.homeLabel, colour: 'green', big: true, onClick: go(() => v.onHome()) })
    : v.onContinue ? button({ icon: 'play', label: v.continueLabel ?? 'Carry on', colour: 'green', big: true, onClick: go(v.onContinue) })
    : button({ icon: 'home', aria: 'Back to town', colour: 'blue', big: true, round: true, onClick: go(() => v.onHome()) });
  if (v.homeLabel) card.append(h('div', { class: 'badge train-time' }, 'Train time!'));
  card.append(h('div', { class: 'row' }, ...(v.onContinue ? [again, back] : [back, again])));

  const wrap = h('div', { class: 'results' }, card);
  parent.append(wrap);
  fanfare('part');
  confettiBurst(parent, { amount: 60, ms: LASTS.part });
  // After a character's own last words, if it is still talking
  void speak(happyLine(v), { priority: 'next', key: 'results' });
  setTimeout(() => (v.onContinue || !again ? back : again).focus(), 50);

  function close() { stopStars(); hush(); wrap.remove(); }
  return close;
}

/** The one line read aloud: what happened, and the best thing that came of it. */
export function happyLine(v: Pick<ResultsView, 'headline' | 'stars' | 'coins' | 'personalBest' | 'newInTown'>): string {
  const first = /[.!?]$/.test(v.headline) ? v.headline : `${v.headline}!`;
  const n = v.stars === undefined ? 0 : finishStars(v.stars);
  const more = v.newInTown.length ? "There's something new in town!"
    : v.personalBest ? "That's your best ever!"
    : n ? `${['One star', 'Two stars', 'Three stars'][n - 1]}!`
    : v.coins > 0 ? `${v.coins} coin${v.coins === 1 ? '' : 's'} for you!` : '';
  return `${first} ${more}`.trim();
}
