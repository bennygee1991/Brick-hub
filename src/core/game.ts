/**
 * The contract every game follows, and the list of games. Each game is its
 * own code-split chunk: it is only downloaded when a child opens it.
 */
import type { GameId, Profile } from './types';

export interface GameResult {
  /** 0 to 3 stars; omit for games without stars. */
  stars?: number;
  coins: number;
  /** Big friendly headline, e.g. "Brilliant!" */
  headline?: string;
  /** A score to record on a board. */
  score?: { board: string; value: number; lowerIsBetter?: boolean; label: string };
}

export interface GameContext {
  /** Assist mode (on by default for little ones). */
  assist: boolean;
  /** Show the results screen; the runner records coins and scores. */
  finish(result: GameResult): void;
  /** Leave straight back to town. */
  exit(): void;
}

export interface GameModule {
  start(container: HTMLElement, profile: Profile, ctx: GameContext): void | Promise<void>;
  stop(): void;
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
  { id: 'demo', name: 'Coin Garden', colour: '#7BC74D', test: true, load: () => import('../games/demo/index').then((m) => m.default) },
];

export function gameEntry(id: GameId): GameEntry | undefined {
  return GAMES.find((g) => g.id === id);
}
