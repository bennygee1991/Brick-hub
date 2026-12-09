/**
 * Toot, the little helper robot who rides in the cab. While Ezra is
 * learning he talks and points at the next button with a pulsing ring.
 * Once Ezra drives carefully on his own, Toot steps back to a small button
 * that helps when pressed. Toot is drawn here: an original round robot with
 * a cap and an aerial.
 */
import { speak } from '../../../homework/speech';

export const TOOT_SVG = `<svg viewBox="0 0 100 100" aria-hidden="true">
  <line x1="50" y1="16" x2="50" y2="6" stroke="#2B2B33" stroke-width="4" stroke-linecap="round"/>
  <circle cx="50" cy="6" r="5" fill="#F2C230"/>
  <rect x="18" y="16" width="64" height="56" rx="22" fill="#F08A24"/>
  <path d="M20 34 Q50 8 80 34 L80 30 Q50 2 20 30 Z" fill="#2F6FC0"/>
  <rect x="14" y="26" width="72" height="9" rx="4.5" fill="#2F6FC0"/>
  <rect x="28" y="40" width="44" height="22" rx="11" fill="#2B2B33"/>
  <circle cx="40" cy="51" r="6" fill="#5FE3F0"/>
  <circle cx="60" cy="51" r="6" fill="#5FE3F0"/>
  <rect x="30" y="72" width="40" height="16" rx="6" fill="#F08A24"/>
  <circle cx="38" cy="80" r="3" fill="#FFF3D6"/><circle cx="50" cy="80" r="3" fill="#FFF3D6"/><circle cx="62" cy="80" r="3" fill="#FFF3D6"/>
  <rect x="24" y="88" width="16" height="9" rx="4" fill="#2B2B33"/><rect x="60" y="88" width="16" height="9" rx="4" fill="#2B2B33"/>
</svg>`;

const EAR = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 18h8l10-8v28l-10-8H8z" fill="#2F4F8F"/><path d="M32 16q6 8 0 16M37 11q10 13 0 26" stroke="#2F4F8F" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;

export interface TootView {
  el: HTMLElement;
  /** Say something (shown and spoken). */
  say(text: string, opts?: { quiet?: boolean }): void;
  /** Toot's mode: talking and pointing, or a small button. */
  setMode(mode: 'points' | 'on-request' | 'off'): void;
  readonly mode: 'points' | 'on-request' | 'off';
  /** Hide the speech bubble. */
  clear(): void;
  /** Called when the child taps Toot in on-request mode. */
  onAsk: () => void;
  lastText: string;
}

export function mountToot(parent: HTMLElement): TootView {
  const el = document.createElement('div');
  el.className = 'cj-toot';
  el.innerHTML = `<div class="cj-bubble" role="status" aria-live="polite"><span class="cj-bubble-text"></span><button class="cj-ear" type="button" aria-label="Say it again">${EAR}</button></div><button class="cj-toot-face" type="button" aria-label="Toot, your helper">${TOOT_SVG}</button>`;
  parent.appendChild(el);
  const text = el.querySelector<HTMLElement>('.cj-bubble-text')!;
  const bubble = el.querySelector<HTMLElement>('.cj-bubble')!;
  let hideAt = 0;
  const view: TootView = {
    el,
    mode: 'points',
    onAsk: () => {},
    lastText: '',
    say(t, opts = {}) {
      view.lastText = t;
      text.textContent = t;
      bubble.classList.add('show');
      clearTimeout(hideAt);
      if (view.mode !== 'points') hideAt = window.setTimeout(() => bubble.classList.remove('show'), 4500);
      if (!opts.quiet) void speak(t);
    },
    clear() { bubble.classList.remove('show'); },
    setMode(m) {
      (view as { mode: string }).mode = m;
      el.dataset.mode = m;
      if (m !== 'points') hideAt = window.setTimeout(() => bubble.classList.remove('show'), 4500);
    },
  };
  el.querySelector('.cj-ear')!.addEventListener('click', () => { if (view.lastText) void speak(view.lastText); });
  el.querySelector('.cj-toot-face')!.addEventListener('click', () => {
    if (view.mode === 'points') { if (view.lastText) void speak(view.lastText); } else view.onAsk();
  });
  view.setMode('points');
  return view;
}
