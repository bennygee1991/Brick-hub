/** The shared end-of-round card: stars, coins, personal best, what's new in town. */
import { sfx } from '../core/audio';
import type { Unlock } from '../town/unlocks';
import { button, confetti, h, iconEl } from './dom';
import { icons, type IconName } from './icons';

export interface ResultsView {
  headline: string;
  stars?: number;
  coins: number;
  scoreLabel?: string;
  personalBest?: boolean;
  newInTown: Unlock[];
  /** Left out when today's play time is used up: then only Home is offered. */
  onAgain?: () => void;
  onHome(): void;
  continueLabel?: string;
  onContinue?: () => void;
  /** Instead of the round Home button: a big labelled one (e.g. "All aboard!" when the train ticket ran out). */
  homeLabel?: string;
}

const UNLOCK_ICON: Record<string, IconName> = { balloon: 'balloon', bunting: 'bunting', trophy_statue: 'trophy' };

export function showResults(parent: HTMLElement, v: ResultsView): () => void {
  const card = h('div', { class: 'card', role: 'dialog', 'aria-label': v.headline });
  card.append(h('h2', {}, v.headline));

  if (v.stars !== undefined) {
    const row = h('div', { class: 'stars', 'aria-label': `${v.stars} stars` });
    for (let i = 0; i < 3; i++) {
      const s = iconEl('star');
      if (i < v.stars) {
        s.classList.add('got');
        s.style.animationDelay = `${0.25 + i * 0.3}s`;
        setTimeout(() => sfx('sparkle'), 250 + i * 300);
      } else s.classList.add('empty');
      row.append(s);
    }
    card.append(row);
  }

  const amount = h('span', {}, '+0');
  card.append(h('div', { class: 'earn', 'aria-label': `${v.coins} coins` }, iconEl('coin'), amount));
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

  if (v.newInTown.length) {
    const first = v.newInTown[0];
    const box = h('div', { class: 'new-in-town' });
    box.innerHTML = icons[UNLOCK_ICON[first.spawn] ?? 'star'];
    box.append(h('span', {}, v.newInTown.length > 1 ? `${v.newInTown.length} new things in town!` : `New in town: ${first.label}`));
    card.append(box);
  }

  const cont = v.onContinue ? button({ icon: 'play', label: v.continueLabel ?? 'Carry on', colour: 'green', big: true, onClick: () => { close(); v.onContinue!(); } }) : null;
  const again = v.onAgain ? button({ icon: 'again', label: cont ? undefined : 'Again!', aria: 'Again', colour: cont ? 'orange' : 'green', big: true, round: !!cont, onClick: () => { close(); v.onAgain!(); } }) : null;
  const home = v.homeLabel
    ? button({ icon: 'play', label: v.homeLabel, colour: 'green', big: true, onClick: () => { close(); v.onHome(); } })
    : button({ icon: 'home', aria: 'Back to town', colour: 'blue', big: true, round: true, onClick: () => { close(); v.onHome(); } });
  if (v.homeLabel) card.append(h('div', { class: 'badge train-time' }, 'Train time!'));
  card.append(h('div', { class: 'row' }, home, again, cont));

  const wrap = h('div', { class: 'results' }, card);
  parent.append(wrap);
  sfx('cheer');
  if ((v.stars ?? 1) > 0) confetti(parent);
  setTimeout(() => (cont ?? again ?? home).focus(), 50);

  function close() { wrap.remove(); }
  return close;
}
