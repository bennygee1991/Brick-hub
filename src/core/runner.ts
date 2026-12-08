/**
 * Opens a game, times the session for the grown-ups report, and turns its
 * result into coins, scores and town unlocks before showing the results card.
 */
import { gameEntry, type FinishOptions, type GameModule, type GameResult } from './game';
import { difficultyOf, tuneFor } from './difficulty';
import { input } from './input';
import { setMusic, type MoodId } from './music';
import { addCoins, addScore, logPlay } from './rewards';
import { requirePlayer } from './state';
import { secondsLeft } from './timelimit';
import { town } from './town';
import type { GameId } from './types';
import { showResults } from '../ui/results';
import { h, iconEl } from '../ui/dom';

export interface RunOptions {
  root: HTMLElement;
  onExit: () => void;
  assist?: boolean;
  /** Called instead of opening the game when today's time is used up, and after a hard stop. */
  onTimeUp?: () => void;
}

/** Minutes of grace after the limit before a game is stopped for a rest. */
export const GRACE_SECONDS = 180;

export async function runGame(id: GameId, opts: RunOptions): Promise<void> {
  const entry = gameEntry(id);
  if (!entry) throw new Error(`Unknown game ${id}`);
  const player = requirePlayer();
  if (secondsLeft(player) <= 0 && opts.onTimeUp) { opts.onTimeUp(); return; }
  const container = h('div', { class: 'screen game', 'data-game': id });
  opts.root.replaceChildren(container);

  let mod: GameModule | null = null;
  let startedAt = Date.now();
  let coinsThisSession = 0;
  let stopped = false;
  let limitReached = false;
  const watch = window.setInterval(() => {
    if (stopped) return;
    const left = secondsLeft(player, new Date(), (Date.now() - startedAt) / 1000);
    if (left <= 0 && !limitReached) {
      limitReached = true;
      const note = h('div', { class: 'toast', role: 'status', style: 'top:auto;bottom:24px' }, iconEl('moon'), 'Nearly time for a rest!');
      container.append(note);
      setTimeout(() => note.remove(), 5000);
    }
    if (left <= -GRACE_SECONDS) { stopGame(); clearInterval(watch); (opts.onTimeUp ?? opts.onExit)(); }
  }, 5000);

  const stopGame = () => {
    if (stopped) return;
    stopped = true;
    if (limitReached) clearInterval(watch);
    mod?.stop();
    input.reset();
    logPlay({ game: id, start: new Date(startedAt).toISOString(), seconds: Math.round((Date.now() - startedAt) / 1000), coins: coinsThisSession }, player);
  };

  const begin = async () => {
    stopped = false;
    startedAt = Date.now();
    coinsThisSession = 0;
    container.replaceChildren();
    setMusic(id as MoodId);
    mod = await entry.load();
    await mod.start(container, player, ctx);
  };

  const difficulty = difficultyOf(player);
  const tune = tuneFor(difficulty);
  const ctx = {
    assist: opts.assist ?? tune.assist,
    difficulty,
    tune,
    finish(result: GameResult, fo: FinishOptions = {}) {
      coinsThisSession += result.coins;
      addCoins(result.coins, player);
      let pb = false;
      if (result.score) {
        pb = addScore({ game: id, board: result.score.board, value: result.score.value, lowerIsBetter: result.score.lowerIsBetter, assist: ctx.assist, difficulty }, player).personalBest;
      }
      const fresh = town.checkUnlocks(player);
      showResults(container, {
        headline: result.headline ?? (result.stars === 0 ? 'Good try!' : 'Brilliant!'),
        stars: result.stars,
        coins: result.coins,
        scoreLabel: result.score?.label,
        personalBest: pb,
        newInTown: fresh,
        onAgain: limitReached ? undefined : fo.onAgain ?? (() => { stopGame(); void begin(); }),
        continueLabel: fo.onContinue && !limitReached ? (fo.continueLabel ?? 'Carry on') : undefined,
        onContinue: limitReached ? undefined : fo.onContinue,
        onHome: () => { stopGame(); clearInterval(watch); opts.onExit(); },
      });
    },
    exit() { stopGame(); clearInterval(watch); opts.onExit(); },
  };

  await begin();
}
