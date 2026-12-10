import { beforeEach, describe, expect, it, vi } from 'vitest';
import { gamePause, setGamePaused } from '../src/core/engine';
import { isMuted, setMuted } from '../src/core/audio';
import { openPauseMenu } from '../src/ui/pauseMenu';
import { musicOn, setMusicOn } from '../src/core/music';

const btn = (root: HTMLElement, label: string) =>
  [...root.querySelectorAll('button')].find((b) => b.textContent?.includes(label) || b.getAttribute('aria-label') === label) as HTMLButtonElement;

describe('shared pause card', () => {
  let root: HTMLElement;
  beforeEach(() => { document.body.innerHTML = ''; root = document.createElement('div'); document.body.append(root); setGamePaused(false); setMuted(false); setMusicOn(true); });

  it('stops the game while it is up and lets it go on with Play on', () => {
    const onClose = vi.fn();
    openPauseMenu(root, { title: 'Turbo Town', onHome: () => {}, onClose });
    expect(gamePause.on).toBe(true);
    expect(root.querySelector('.pause-sheet')).not.toBeNull();
    btn(root, 'Play on').click();
    expect(gamePause.on).toBe(false);
    expect(root.querySelector('.pause-sheet')).toBeNull();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it('has a word on every button and the game\'s own extras', () => {
    const again = vi.fn();
    openPauseMenu(root, { title: 'Dragon', extras: [{ label: 'Start again', icon: 'again', onClick: again }], help: () => {}, onHome: () => {} });
    const labels = [...root.querySelectorAll('button')].map((b) => b.getAttribute('aria-label'));
    expect(labels).toEqual(['Play on', 'Start again', 'How to play', 'Sound on', 'Music on', 'Back to Brick Town']);
    btn(root, 'Start again').click();
    expect(again).toHaveBeenCalledOnce();
    expect(gamePause.on).toBe(false);
  });

  it('leaves the how-to-play button out when a game has no cards', () => {
    openPauseMenu(root, { title: 'Demo', onHome: () => {} });
    expect(btn(root, 'How to play')).toBeUndefined();
  });

  it('goes back to town and turns the sound and music off and on', () => {
    const home = vi.fn();
    openPauseMenu(root, { title: 'Tower', onHome: home });
    btn(root, 'Sound on').click();
    expect(isMuted()).toBe(true);
    expect(btn(root, 'Sound off').getAttribute('aria-pressed')).toBe('false');
    btn(root, 'Sound off').click();
    expect(isMuted()).toBe(false);
    btn(root, 'Music on').click();
    expect(musicOn()).toBe(false);
    btn(root, 'Music off').click();
    expect(musicOn()).toBe(true);
    btn(root, 'Back to Brick Town').click();
    expect(home).toHaveBeenCalledOnce();
    expect(gamePause.on).toBe(false);
  });

  it('closes with Escape or P', () => {
    openPauseMenu(root, { title: 'Comet', onHome: () => {} });
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Escape', key: 'Escape' }));
    expect(root.querySelector('.pause-sheet')).toBeNull();
    openPauseMenu(root, { title: 'Comet', onHome: () => {} });
    window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP', key: 'p' }));
    expect(root.querySelector('.pause-sheet')).toBeNull();
    expect(gamePause.on).toBe(false);
  });
});
