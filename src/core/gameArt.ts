/**
 * The Blender art each game loads when it is opened, behind the toy-box loading screen.
 * A game's own art change adds its line here. Games not listed draw everything in code.
 */
import type { GameId } from './types';
import { loadSome, preloadArea } from './models';
import { preload } from './sprites';

export interface GameArt {
  /** Areas of public/models/. */
  models?: string[];
  /** Groups of sprites its first screen needs: [area, group, group...]. The rest load as they are used. */
  sprites?: [area: string, ...groups: string[]][];
  /** Only some of an area's models, for a game that fetches the rest as it goes. */
  some?: [area: string, ...names: string[]][];
}

export const GAME_ART: Partial<Record<GameId, GameArt>> = {
  // Bobbin, Wisp, Mrs Thimbleby and World 1's friends. The other worlds and the Door follow (games/bobbin/toys.ts)
  bobbin: { some: [['bobbin', 'bobbin_hero', 'wisp', 'mrs_thimbleby', 'dragon_coin', 'dragon_coin_had', 'story_page', 'acorn', 'spool', 'bell_tower', 'clue_stone', 'beetle', 'puffball', 'gosling']] },
  // The Sparkle System and who lives there. Cargo, races and the other ships follow (games/comet/art.ts)
  comet: { some: [['comet', 'ship_dipper', 'planet_jellybean', 'planet_hootle', 'planet_fizz', 'rock_1', 'rock_2', 'rock_3', 'rock_4', 'rock_5', 'giant_ringed',
    'landing_ring', 'star_lane_gate', 'guide_arrow', 'magpie_nest', 'gran_galaxy', 'owl', 'penguin', 'whale']], sprites: [['comet', 'pics']] },
  hollow: { models: ['hollow'] },
  blocks: { models: ['blocks'], some: [['shared', 'gem']] },
  // Cellar Camp, the Cellar, and what every floor shares. The other floors follow (games/tower/art.ts)
  tower: { some: [['tower', 'wick_hero', 'shuffle_spirit', 'mrs_teacup', 'bramble_mouse', 'room_shell_cellar', 'barrel', 'sack', 'crate', 'jam_jar', 'rug_round', 'rug_long', 'kettle_stove', 'anvil', 'pedestal_book',
    'wall_sconce', 'paper_door_screen', 'ember_pickup', 'flame_heart', 'puff_cloud', 'bubble_shot', 'feather_shot', 'glow_ring', 'lantern_star', 'treasure_chest', 'stairs_spiral', 'reading_lamp', 'dust_bunny', 'grumble_pot', 'sock_snatcher']] },
};

/** Resolves when it is all in, or after 8 seconds: then the game starts with its code-made versions. */
export async function loadGameArt(id: GameId): Promise<void> {
  const a = GAME_ART[id];
  if (!a) return;
  await Promise.all([...(a.models ?? []).map((m) => preloadArea(m)), ...(a.sprites ?? []).map(([area, ...groups]) => preload(area, groups)), ...(a.some ?? []).map(([area, ...names]) => loadSome(area, names))]);
}
