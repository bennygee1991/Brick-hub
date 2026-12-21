/**
 * The one pause card every game shares: Play on, the game's own extras
 * (Start again, Map...), How to play, Sound, and Back to Brick Town.
 * The game stands still behind it (see core/engine.ts `gamePause`).
 */
import { isMuted, setMuted } from '../core/audio';
import { input } from '../core/input';
import { musicOn, setMusicOn } from '../core/music';
import { setGamePaused } from '../core/engine';
import { hush } from '../core/speak';
import { button, h, iconEl } from './dom';
import type { IconName } from './icons';

export interface MenuExtra {
  label: string;
  icon: IconName;
  colour?: 'blue' | 'green' | 'orange' | 'pink' | 'red' | 'white';
  onClick: () => void;
}

export interface PauseOptions {
  title: string;
  extras?: MenuExtra[];
  /** Opens the how-to-play cards (left out if the game has none). */
  help?: () => void;
  homeLabel?: string;
  onHome: () => void;
  onClose?: () => void;
}

const HELP_ICON = `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true"><text x="32" y="46" font-family="system-ui, sans-serif" font-size="42" font-weight="800" fill="#2F3B52" text-anchor="middle">?</text></svg>`;

/** Shows the pause card. Returns a function that closes it (and lets the game go on). */
export function openPauseMenu(parent: HTMLElement, o: PauseOptions): () => void {
  setGamePaused(true);
  hush();
  input.reset();
  let closed = false;
  const wrap = h('div', { class: 'panel pause-sheet', role: 'dialog', 'aria-label': 'Paused' });
  const close = (after?: () => void) => {
    if (closed) return;
    closed = true;
    window.removeEventListener('keydown', onKey, true);
    wrap.remove();
    setGamePaused(false);
    input.reset();
    o.onClose?.();
    after?.();
  };
  const play = button({ icon: 'play', label: 'Play on', colour: 'green', big: true, onClick: () => close() });
  play.classList.add('pause-play');
  const sound = button({ icon: isMuted() ? 'soundOff' : 'soundOn', label: isMuted() ? 'Sound off' : 'Sound on', colour: 'white' });
  sound.setAttribute('aria-pressed', String(!isMuted()));
  sound.addEventListener('click', () => {
    setMuted(!isMuted());
    sound.replaceChildren(iconEl(isMuted() ? 'soundOff' : 'soundOn'), isMuted() ? 'Sound off' : 'Sound on');
    sound.setAttribute('aria-pressed', String(!isMuted()));
    sound.setAttribute('aria-label', isMuted() ? 'Sound off' : 'Sound on');
  });
  const music = button({ icon: 'music', label: musicOn() ? 'Music on' : 'Music off', colour: 'white' });
  const showMusic = () => {
    music.replaceChildren(iconEl('music'), musicOn() ? 'Music on' : 'Music off');
    music.setAttribute('aria-label', musicOn() ? 'Music on' : 'Music off');
    music.setAttribute('aria-pressed', String(musicOn()));
    music.classList.toggle('off', !musicOn());
  };
  showMusic();
  music.addEventListener('click', () => { setMusicOn(!musicOn()); showMusic(); });
  const help = o.help ? h('button', { class: 'btn white', type: 'button', 'aria-label': 'How to play', html: `${HELP_ICON}How to play` }) : null;
  help?.addEventListener('click', () => close(o.help));
  const extras = (o.extras ?? []).map((x) => button({ icon: x.icon, label: x.label, colour: x.colour ?? 'orange', onClick: () => close(x.onClick) }));
  const home = button({ icon: 'home', label: o.homeLabel ?? 'Back to Brick Town', colour: 'blue', onClick: () => close(o.onHome) });
  const card = h('div', { class: 'card pause-card' },
    h('h2', {}, iconEl('pause'), 'Paused'),
    h('p', { class: 'pause-sub' }, o.title),
    play,
    h('div', { class: 'pause-grid' }, ...extras, ...(help ? [help] : []), sound, music, home));
  wrap.append(card);
  // Tapping outside the card plays on
  wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap) close(); });
  const onKey = (e: KeyboardEvent) => {
    if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); e.stopPropagation(); close(); }
  };
  window.addEventListener('keydown', onKey, true);
  parent.append(wrap);
  play.focus({ preventScroll: true });
  return () => close();
}
