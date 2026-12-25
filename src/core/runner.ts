/**
 * Opens a game, times the session for the grown-ups report, and turns its
 * result into coins, scores and town unlocks before showing the results card.
 */
import { gameEntry, type FinishOptions, type GameModule, type GameResult } from './game';
import { difficultyOf, tuneFor } from './difficulty';
import { applyCalm } from './calm';
import { input } from './input';
import { setMusic, type MoodId } from './music';
import { addCoins, addScore, logPlay } from './rewards';
import { commit, requirePlayer, session } from './state';
import { secondsLeft } from './timelimit';
import { sceneTimers } from './timers';
import { hush } from './speak';
import { town } from './town';
import type { GameId, Profile } from './types';
import { showResults } from '../ui/results';
import { h, iconEl } from '../ui/dom';
import { helpFor, hasHelp } from '../ui/tutorial';
import { openPauseMenu, type MenuExtra } from '../ui/pauseMenu';
import { setGamePaused } from './engine';
import { loadGameArt } from './gameArt';
import { readyCelebrations } from '../ui/celebrate';
import { loadingScreen } from '../ui/toyButton';

export interface RunOptions {
  root: HTMLElement;
  onExit: () => void;
  assist?: boolean;
  /** Called instead of opening the game when today's time is used up, and after a hard stop. */
  onTimeUp?: () => void;
  /** True once the train ticket has run out: this level finishes, then it's back to the station. */
  mustLeave?: () => boolean;
  onMustLeave?: () => void;
  /** Gentle ticket rule with a ticket: a gold carriage and double coins. */
  doubleCoins?: () => boolean;
  /** Open the game look-only with someone else's save (the other child's house). */
  visit?: Profile;
}

/** Minutes a level may run on after the train ticket ends before the game is saved and closed. */
export const TICKET_GRACE_SECONDS = 300;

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
  let leaveSince = 0;
  const leave = () => { stopGame(); clearInterval(watch); (opts.onMustLeave ?? opts.onExit)(); };
  const watch = window.setInterval(() => {
    if (stopped) return;
    if (opts.mustLeave?.()) {
      if (!leaveSince) {
        leaveSince = Date.now();
        const note = h('div', { class: 'toast', role: 'status', style: 'top:auto;bottom:24px' }, iconEl('star'), 'Last go! Then the train goes back.');
        container.append(note);
        setTimeout(() => note.remove(), 6000);
      } else if (Date.now() - leaveSince > TICKET_GRACE_SECONDS * 1000) { leave(); return; }
    }
    const left = secondsLeft(player, new Date(), (Date.now() - startedAt) / 1000);
    if (left <= 0 && !limitReached) {
      limitReached = true;
      const note = h('div', { class: 'toast', role: 'status', style: 'top:auto;bottom:24px' }, iconEl('moon'), 'Nearly time for a rest!');
      container.append(note);
      setTimeout(() => note.remove(), 5000);
    }
    if (left <= -GRACE_SECONDS) { stopGame(); clearInterval(watch); (opts.onTimeUp ?? opts.onExit)(); }
  }, 5000);

  let menuClose: (() => void) | null = null;
  let menuExtras: MenuExtra[] | null = null;
  let openHelp: () => void = () => {};
  const openMenu = () => {
    if (menuClose || stopped || container.querySelector('.results, .tut')) return;
    menuClose = openPauseMenu(container, {
      title: entry.name,
      extras: menuExtras ?? undefined,
      help: hasHelp(id) ? () => openHelp() : undefined,
      onHome: () => { if (opts.visit || !mod?.leaving?.()) ctx.exit(); },
      onClose: () => { menuClose = null; },
    });
  };

  const stopGame = () => {
    if (stopped) return;
    stopped = true;
    session.playing = false;
    menuClose?.();
    ctx.timers.close();
    hush();
    setGamePaused(false);
    if (limitReached) clearInterval(watch);
    mod?.stop();
    input.reset();
    logPlay({ game: id, start: new Date(startedAt).toISOString(), seconds: Math.round((Date.now() - startedAt) / 1000), coins: coinsThisSession }, player);
  };

  const begin = async () => {
    stopped = false;
    session.playing = true;
    startedAt = Date.now();
    coinsThisSession = 0;
    container.replaceChildren();
    applyCalm();
    ctx.timers = sceneTimers();
    menuExtras = null;
    setMusic(id as MoodId);
    const loaded = loadingScreen(container);
    readyCelebrations();
    try { [mod] = await Promise.all([entry.load(), loadGameArt(id)]); } finally { loaded(); }
    if (opts.visit) { await mod.start(container, structuredClone(opts.visit), { ...ctx, viewOnly: true }); return; }
    await mod.start(container, player, ctx);
    // How to play: the first time, then from the pause card
    openHelp = helpFor(container, id, () => !!player.helpSeen?.includes(id), () => { (player.helpSeen ??= []).push(id); commit(); });
  };

  const difficulty = difficultyOf(player);
  const tune = tuneFor(difficulty);
  const ctx = {
    timers: sceneTimers(),
    assist: opts.assist ?? tune.assist,
    difficulty,
    tune,
    finish(result: GameResult, fo: FinishOptions = {}) {
      const had = result.paid ? result.coins : 0;
      if (opts.doubleCoins?.() && result.coins > 0) result = { ...result, coins: result.coins * 2, headline: result.headline ?? 'Gold carriage: double coins!' };
      coinsThisSession += result.coins;
      addCoins(result.coins - had, player);
      let pb = false;
      if (result.score) {
        pb = addScore({ game: id, board: result.score.board, value: result.score.value, lowerIsBetter: result.score.lowerIsBetter, assist: ctx.assist, difficulty }, player).personalBest;
      }
      const fresh = town.checkUnlocks(player);
      const mustGo = !!opts.mustLeave?.();
      container.querySelectorAll(':scope > .toast').forEach((t) => t.remove());
      showResults(container, {
        headline: result.headline ?? (result.stars === 0 ? 'Good try!' : 'Brilliant!'),
        stars: result.stars,
        coins: result.coins,
        scoreLabel: result.score?.label,
        personalBest: pb,
        badges: result.badges,
        extra: result.extra,
        newInTown: fresh,
        onAgain: limitReached || mustGo ? undefined : fo.onAgain ?? (() => { stopGame(); void begin(); }),
        againLabel: fo.againLabel,
        continueLabel: fo.onContinue && !limitReached && !mustGo ? (fo.continueLabel ?? 'Carry on') : undefined,
        onContinue: limitReached || mustGo ? undefined : fo.onContinue,
        homeLabel: mustGo ? 'All aboard!' : undefined,
        onHome: mustGo ? leave : () => { stopGame(); clearInterval(watch); opts.onExit(); },
      });
    },
    exit() { stopGame(); clearInterval(watch); opts.onExit(); },
    menu: openMenu,
    doubleCoins: () => !!opts.doubleCoins?.(),
    setMenuExtras(x: MenuExtra[] | null) { menuExtras = x; },
  };
  if (location.search.includes('test')) (window as any).__game = { id, finish: (r: GameResult) => ctx.finish(r), leaving: () => !!leaveSince, menu: openMenu };

  await begin();
}
