/**
 * The Blender art each game loads when it is opened, behind the toy-box loading screen.
 * A game's own art change adds its line here. Games not listed draw everything in code.
 */
import type { GameId } from './types';
import { preloadArea } from './models';
import { preload } from './sprites';

export interface GameArt {
  /** Areas of public/models/. */
  models?: string[];
  /** Groups of sprites its first screen needs: [area, group, group...]. The rest load as they are used. */
  sprites?: [area: string, ...groups: string[]][];
}

export const GAME_ART: Partial<Record<GameId, GameArt>> = {
  hollow: { models: ['hollow'] },
};

/** Resolves when it is all in, or after 8 seconds: then the game starts with its code-made versions. */
export async function loadGameArt(id: GameId): Promise<void> {
  const a = GAME_ART[id];
  if (!a) return;
  await Promise.all([...(a.models ?? []).map((m) => preloadArea(m)), ...(a.sprites ?? []).map(([area, ...groups]) => preload(area, groups))]);
}
