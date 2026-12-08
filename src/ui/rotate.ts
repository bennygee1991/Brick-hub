/**
 * "Turn it sideways" screen. Every game is laid out for landscape, with the
 * stick on the left and buttons on the right. When a touch device is held
 * upright, this friendly picture covers the screen until it is turned.
 * The grown-ups area stays usable upright.
 *
 * Installed on Android (home-screen app), the manifest already locks to
 * landscape; in full screen we also ask the browser to lock. iPad Safari does
 * not let web pages lock rotation, so there the picture does the job.
 */
import { h } from './dom';

const TABLET = `<svg viewBox="0 0 120 120" aria-hidden="true">
  <g class="rot-tab"><rect x="36" y="14" width="48" height="84" rx="9" fill="#fff" stroke="#2F3B52" stroke-width="5"/>
  <rect x="43" y="24" width="34" height="62" rx="3" fill="#BFE6FF"/><circle cx="60" cy="92" r="2.8" fill="#2F3B52"/>
  <circle cx="52" cy="56" r="5" fill="#7BC74D"/><circle cx="68" cy="56" r="5" fill="#F5A524"/></g>
  <path class="rot-arrow" d="M96 30a40 40 0 0 1 4 44" fill="none" stroke="#F5A524" stroke-width="6" stroke-linecap="round"/>
  <path class="rot-arrow" d="M92 70l9 8 4-12" fill="none" stroke="#F5A524" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
</svg>`;

export function rotatePrompt(parent: HTMLElement): void {
  const el = h('div', { class: 'rotate-prompt', role: 'alert', 'aria-live': 'polite' },
    h('div', { class: 'rot-pic', html: TABLET }),
    h('div', { class: 'rot-text' }, 'Turn me sideways!'));
  parent.append(el);
  // Best effort: lock to landscape where the browser allows it (Android, full screen)
  const lock = () => {
    const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
    const standalone = matchMedia('(display-mode: standalone), (display-mode: fullscreen)').matches || !!document.fullscreenElement;
    if (standalone && o?.lock) o.lock('landscape').catch(() => { /* not allowed here */ });
  };
  window.addEventListener('pointerdown', lock, { once: true });
}
