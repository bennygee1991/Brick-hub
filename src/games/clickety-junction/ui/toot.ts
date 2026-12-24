/**
 * Toot, the little helper robot who rides in the cab. While Ezra is
 * learning he talks and points at the next button with a pulsing ring.
 * Once Ezra drives carefully on his own, Toot steps back to a small button
 * that helps when pressed. Toot is drawn here: an original round robot with
 * a cap and an aerial.
 */
import type { SceneTimers } from '../../../core/timers';
import { HELP, type Level, type Voice } from './voice';

export const TOOT_SVG = `<svg viewBox="0 0 100 100" aria-hidden="true">
  <line x1="50" y1="16" x2="50" y2="6" stroke="#23324A" stroke-width="4" stroke-linecap="round"/>
  <circle cx="50" cy="6" r="5" fill="#FFD84D"/>
  <rect x="18" y="16" width="64" height="56" rx="22" fill="#F5A524"/>
  <path d="M20 34 Q50 8 80 34 L80 30 Q50 2 20 30 Z" fill="#3BA7E8"/>
  <rect x="14" y="26" width="72" height="9" rx="4.5" fill="#3BA7E8"/>
  <rect x="28" y="40" width="44" height="22" rx="11" fill="#23324A"/>
  <circle cx="40" cy="51" r="6" fill="#7DD3FC"/>
  <circle cx="60" cy="51" r="6" fill="#7DD3FC"/>
  <rect x="30" y="72" width="40" height="16" rx="6" fill="#F5A524"/>
  <circle cx="38" cy="80" r="3" fill="#FFF8EC"/><circle cx="50" cy="80" r="3" fill="#FFF8EC"/><circle cx="62" cy="80" r="3" fill="#FFF8EC"/>
  <rect x="24" y="88" width="16" height="9" rx="4" fill="#23324A"/><rect x="60" y="88" width="16" height="9" rx="4" fill="#23324A"/>
</svg>`;

const EAR = `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M8 18h8l10-8v28l-10-8H8z" fill="#2F3B52"/><path d="M32 16q6 8 0 16M37 11q10 13 0 26" stroke="#2F3B52" stroke-width="4" fill="none" stroke-linecap="round"/></svg>`;

export interface TootView {
  el: HTMLElement;
  /** Say something: the bubble changes as the words are spoken. */
  say(text: string, level?: Level): void;
  /** Toot's mode: talking and pointing, or a small button. */
  setMode(mode: 'points' | 'on-request' | 'off'): void;
  readonly mode: 'points' | 'on-request' | 'off';
  /** Hide the speech bubble. */
  clear(): void;
  /** Called when the child taps Toot in on-request mode. */
  onAsk: () => void;
  lastText: string;
}

export function mountToot(parent: HTMLElement, voice: Voice, timers: SceneTimers): TootView {
  const el = document.createElement('div');
  el.className = 'cj-toot';
  el.innerHTML = `<div class="cj-bubble" role="status" aria-live="polite"><span class="cj-bubble-text"></span><button class="cj-ear" type="button" aria-label="Say it again">${EAR}</button></div><button class="cj-toot-face" type="button" aria-label="Toot, your helper">${TOOT_SVG}</button>`;
  parent.appendChild(el);
  const text = el.querySelector<HTMLElement>('.cj-bubble-text')!;
  const bubble = el.querySelector<HTMLElement>('.cj-bubble')!;
  let cancelHide = () => {};
  const hideSoon = () => { cancelHide(); cancelHide = timers.after(4.5, () => bubble.classList.remove('show')); };
  const view: TootView = {
    el,
    mode: 'points',
    onAsk: () => {},
    lastText: '',
    say(t, level = HELP) {
      voice.say(t, { level, onStart: () => {
        view.lastText = t;
        text.textContent = t;
        bubble.classList.add('show');
        cancelHide();
        if (view.mode !== 'points') hideSoon();
      } });
    },
    clear() { bubble.classList.remove('show'); },
    setMode(m) {
      (view as { mode: string }).mode = m;
      el.dataset.mode = m;
      if (m !== 'points') hideSoon();
    },
  };
  el.querySelector('.cj-ear')!.addEventListener('click', () => { if (view.lastText) voice.say(view.lastText, { level: HELP }); });
  el.querySelector('.cj-toot-face')!.addEventListener('click', () => {
    if (view.mode === 'points') { if (view.lastText) voice.say(view.lastText, { level: HELP }); } else view.onAsk();
  });
  view.setMode('points');
  return view;
}
