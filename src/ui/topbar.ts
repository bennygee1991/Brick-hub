import { isMuted, setMuted } from '../core/audio';
import { onChange } from '../core/state';
import type { Profile } from '../core/types';
import { avatarIcon } from './avatarIcon';
import { button, h, htmlEl, iconEl } from './dom';

export interface TopbarOpts {
  player: Profile;
  onPlayer?: () => void;
  extra?: HTMLElement[];
  showSound?: boolean;
}

export function topbar(o: TopbarOpts): { el: HTMLElement; dispose(): void } {
  const who = h('button', { class: 'pill', type: 'button', 'aria-label': `${o.player.name}, change player`, onClick: () => o.onPlayer?.() },
    htmlEl(avatarIcon(o.player.animal, o.player.colour)), o.player.name);
  const coinText = h('span', { class: 'hud-coins' }, String(o.player.coins));
  const coins = h('div', { class: 'pill', 'aria-label': 'coins' }, iconEl('coin'), coinText);

  const sound = button({ icon: isMuted() ? 'soundOff' : 'soundOn', aria: 'Sound on or off', colour: 'white', round: true });
  sound.addEventListener('click', () => {
    setMuted(!isMuted());
    sound.replaceChildren(iconEl(isMuted() ? 'soundOff' : 'soundOn'));
  });

  const el = h('div', { class: 'topbar' }, who, coins, h('div', { class: 'spacer' }), ...(o.extra ?? []), o.showSound === false ? null : sound);
  let last = o.player.coins;
  const off = onChange(() => {
    if (o.player.coins !== last) {
      last = o.player.coins;
      coinText.textContent = String(last);
      coins.classList.remove('bump'); void coins.offsetWidth; coins.classList.add('bump');
    }
  });
  return { el, dispose: off };
}
