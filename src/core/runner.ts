/**
 * Opens a game, times the session for the grown-ups report, and turns its
 * result into coins, scores and town unlocks before showing the results card.
 */
import { gameEntry, type FinishOptions, type GameModule, type GameResult } from './game';
import { input } from './input';
import { addCoins, addScore, logPlay } from './rewards';
import { requirePlayer } from './state';
import { town } from './town';
import type { GameId } from './types';
import { showResults } from '../ui/results';
import { h } from '../ui/dom';

export interface RunOptions {
  root: HTMLElement;
  onExit: () => void;
  assist?: boolean;
}

export async function runGame(id: GameId, opts: RunOptions): Promise<void> {
  const entry = gameEntry(id);
  if (!entry) throw new Error(`Unknown game ${id}`);
  const player = requirePlayer();
  const container = h('div', { class: 'screen game', 'data-game': id });
  opts.root.replaceChildren(container);

  let mod: GameModule | null = null;
  let startedAt = Date.now();
  let coinsThisSession = 0;
  let stopped = false;

  const stopGame = () => {
    if (stopped) return;
    stopped = true;
    mod?.stop();
    input.reset();
    logPlay({ game: id, start: new Date(startedAt).toISOString(), seconds: Math.round((Date.now() - startedAt) / 1000), coins: coinsThisSession }, player);
  };

  const begin = async () => {
    stopped = false;
    startedAt = Date.now();
    coinsThisSession = 0;
    container.replaceChildren();
    mod = await entry.load();
    await mod.start(container, player, ctx);
  };

  const ctx = {
    assist: opts.assist ?? player.assist ?? true,
    finish(result: GameResult, fo: FinishOptions = {}) {
      coinsThisSession += result.coins;
      addCoins(result.coins, player);
      let pb = false;
      if (result.score) {
        pb = addScore({ game: id, board: result.score.board, value: result.score.value, lowerIsBetter: result.score.lowerIsBetter, assist: ctx.assist }, player).personalBest;
      }
      const fresh = town.checkUnlocks(player);
      showResults(container, {
        headline: result.headline ?? (result.stars === 0 ? 'Good try!' : 'Brilliant!'),
        stars: result.stars,
        coins: result.coins,
        scoreLabel: result.score?.label,
        personalBest: pb,
        newInTown: fresh,
        onAgain: fo.onAgain ?? (() => { stopGame(); void begin(); }),
        continueLabel: fo.onContinue ? (fo.continueLabel ?? 'Carry on') : undefined,
        onContinue: fo.onContinue,
        onHome: () => { stopGame(); opts.onExit(); },
      });
    },
    exit() { stopGame(); opts.onExit(); },
  };

  await begin();
}
