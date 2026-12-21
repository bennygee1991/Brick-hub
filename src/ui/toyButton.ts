/** The shared toy button (X-13) and the toy-box loading screen (X-15). Styles are in styles.css. */
import { sfx } from '../core/audio';
import { spriteEl } from '../core/sprites';
import { h, htmlEl } from './dom';
import { toyIcons, type ToyIconName } from './toyIcons';

export interface ToyButtonOpts {
  icon?: ToyIconName;
  /** A picture instead of an icon, such as spriteEl('shared', 'buttons', 'button_map', ...). */
  picture?: Element;
  label?: string;
  /** What it does, for a screen reader, when there are no words on it. */
  aria?: string;
  /** Green for the main thing to do, blue for the second, cream for the quiet ones. */
  kind?: 'main' | 'second' | 'quiet';
  /** 56 for Ebony-Rose, 72 for Ezra, 96 for the big one on a title screen. */
  size?: 56 | 72 | 96;
  onClick?: () => void;
}

export function toyButton(o: ToyButtonOpts): HTMLButtonElement {
  return h('button', {
    class: `toybtn ${o.kind ?? 'main'} s${o.size ?? 72}${o.label ? ' words' : ''}`,
    type: 'button',
    'aria-label': o.aria ?? o.label,
    onClick: () => { sfx('tap'); o.onClick?.(); },
  }, o.picture ?? (o.icon ? htmlEl(toyIcons[o.icon]) : null), o.label ? h('span', {}, o.label) : null);
}

const BOX = `<svg viewBox="0 0 64 64"><rect x="8" y="26" width="48" height="30" rx="4" fill="#D9A066"/><rect x="5" y="17" width="54" height="12" rx="5" fill="#E5484D"/><path d="M32 33l3 6 6 1-4.500 4 1 6-5.500-3-5.500 3 1-6-4.500-4 6-1z" fill="#FFD84D"/></svg>`;

/**
 * A full-screen toy box to look at while something loads. Returns a function that takes it
 * away. It only appears after a moment, so a quick load does not flash.
 */
export function loadingScreen(parent: HTMLElement, wait = 250): () => void {
  let el: HTMLElement | null = null;
  const timer = setTimeout(() => {
    el = h('div', { class: 'toybox-loading', role: 'status', 'aria-label': 'Loading' }, spriteEl('shared', 'toybox', 'toybox_loop', { size: 260, fallback: BOX }));
    parent.append(el);
  }, wait);
  return () => { clearTimeout(timer); el?.remove(); };
}
