/**
 * The contract every game follows, and the list of games. Each game is its
 * own code-split chunk: it is only downloaded when a child opens it.
 */
import { PAL } from './palette';
import type { Difficulty, Tune } from './difficulty';
import type { SceneTimers } from './timers';
import type { GameId, Profile } from './types';
import type { MenuExtra } from '../ui/pauseMenu';

export interface GameResult {
  /** 0 to 3 stars; omit for games without stars. */
  stars?: number;
  coins: number;
  /** The coins are in the purse already (a game with a daily limit pays through `earn`), so the card only shows them. */
  paid?: boolean;
  /** Big friendly headline, e.g. "Brilliant!" */
  headline?: string;
  /** Little extras won, each a picture and a few words: "+2 floor stars". */
  badges?: { icon: string; text: string }[];
  /** A game's own small panel under the stars, e.g. how the cargo arrived. */
  extra?: HTMLElement;
  /** A score to record on a board. */
  score?: { board: string; value: number; lowerIsBetter?: boolean; label: string };
}

export interface FinishOptions {
  /** Adds a big "carry on" button, e.g. back to the game's own hub. */
  continueLabel?: string;
  onContinue?: () => void;
  /** Replaces the default "Again!" (which restarts the whole game). */
  onAgain?: () => void;
  /** For a building game, where "again" is carrying on: 'Keep building'. Leave onContinue out, so the other button is home. */
  againLabel?: string;
}

export interface GameContext {
  /** Helper features on (true only on Easy). */
  assist: boolean;
  /** The player's difficulty and its numbers (see core/difficulty.ts). */
  difficulty: Difficulty;
  tune: Tune;
  /** Show the results screen; the runner records coins and scores. */
  finish(result: GameResult, opts?: FinishOptions): void;
  /** Leave straight back to town. */
  exit(): void;
  /** Open the shared pause card (the pause button, Escape and P). */
  menu(): void;
  /** Extra buttons on the pause card while they make sense (e.g. Start again and Map in a level); null for none. */
  setMenuExtras(extras: MenuExtra[] | null): void;
  /** Timers that wait while the game is paused and stop when it closes. Use these, not setTimeout. */
  timers: SceneTimers;
  /** True on a gold-carriage trip: coins won are doubled (finish() does it by itself). */
  doubleCoins?: () => boolean;
  /** Looking round someone else's things: show them, but change and save nothing. */
  viewOnly?: boolean;
}

export interface GameModule {
  start(container: HTMLElement, profile: Profile, ctx: GameContext): void | Promise<void>;
  stop(): void;
  /** Home was pressed. A game that has something to give first shows its results card and returns true. */
  leaving?(): boolean;
}

export interface GameEntry {
  id: GameId;
  name: string;
  colour: string;
  load: () => Promise<GameModule>;
  /** Only shown in the Milestone 0 test area. */
  test?: boolean;
}

export const GAMES: GameEntry[] = [
  { id: 'bolt', name: "Bolt's Big Rescue", colour: '#3BA7E8', load: () => import('../games/platformer/index').then((m) => m.default) },
  { id: 'turbo', name: 'Turbo Town', colour: PAL.red, load: () => import('../games/turbo/townGame').then((m) => m.default) },
  { id: 'tower', name: 'Tumbledown Tower', colour: PAL.purple, load: () => import('../games/tower/index').then((m) => m.default) },
  { id: 'hollow', name: 'Pebble Hollow', colour: PAL.green, load: () => import('../games/hollow/index').then((m) => m.default) },
  { id: 'comet', name: 'Comet Couriers', colour: '#8B5CF6', load: () => import('../games/comet/index').then((m) => m.default) },
  { id: 'clickety', name: 'Clickety Junction', colour: '#E5484D', load: () => import('../games/clickety-junction/index').then((m) => m.default) },
  { id: 'blocks', name: 'Block Builder', colour: '#94A3B8', load: () => import('../games/blocks/index').then((m) => m.default) },
  { id: 'dream', name: 'Dream House', colour: '#F2729B', load: () => import('../games/dream/index').then((m) => m.default) },
  { id: 'dragon', name: "Dragon's Secret", colour: PAL.orange, load: () => import('../games/dragon/index').then((m) => m.default) },
  { id: 'bobbin', name: 'Bobbin and the Moonscale Door', colour: '#2EC4B6', load: () => import('../games/bobbin/index').then((m) => m.default) },
  { id: 'demo', name: 'Coin Garden', colour: '#7BC74D', test: true, load: () => import('../games/demo/index').then((m) => m.default) },
];

export function gameEntry(id: GameId): GameEntry | undefined {
  return GAMES.find((g) => g.id === id);
}
