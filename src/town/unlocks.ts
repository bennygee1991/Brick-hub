/**
 * Everything that can appear in the village, and when. The hub (Milestone 2)
 * reads `spawn` and `spot` to place the model; the Town Book shows `label`.
 * Add new unlocks here as each game is built.
 */
import type { GameId } from '../core/types';

export interface UnlockContext {
  /** How many times a game has reported an event. */
  count(game: GameId, event: string): number;
  /** The data from the last time a game reported an event. */
  last<T = Record<string, unknown>>(game: GameId, event: string): T | undefined;
}

export interface Unlock {
  id: string;
  game: GameId;
  /** Short spoken-style name for the reveal bubble and Town Book. */
  label: string;
  when: (s: UnlockContext) => boolean;
  /** Which village model to spawn. */
  spawn: string;
  /** Named spot in the village layout. */
  spot: string;
}

export const UNLOCKS: Unlock[] = [
  // Milestone 0 check: the test game proves the event → unlock → reveal path.
  { id: 'demo_balloon', game: 'demo', label: 'A party balloon!', when: (s) => s.count('demo', 'round_finished') >= 1, spawn: 'balloon', spot: 'square_corner' },
  { id: 'demo_bunting', game: 'demo', label: 'Bunting on the square!', when: (s) => s.count('demo', 'round_finished') >= 3, spawn: 'bunting', spot: 'square_edge' },

  // Turbo Town
  { id: 'turbo_my_car', game: 'turbo', label: 'Your car is parked at the garage!', when: (s) => s.count('turbo', 'car_built') >= 1, spawn: 'player_car', spot: 'garage_front' },
  { id: 'turbo_track_loop', game: 'turbo', label: 'A race track round the town!', when: (s) => s.count('turbo', 'race_finished') >= 1, spawn: 'track_loop', spot: 'village_edge' },
  { id: 'turbo_rival_1', game: 'turbo', label: 'A rival car drives the roads!', when: (s) => s.count('turbo', 'race_won') >= 1, spawn: 'rival_car_1', spot: 'roads' },
  { id: 'turbo_rival_2', game: 'turbo', label: 'Another rival car!', when: (s) => s.count('turbo', 'race_won') >= 2, spawn: 'rival_car_2', spot: 'roads' },
  { id: 'turbo_rival_3', game: 'turbo', label: 'All the rivals are in town!', when: (s) => s.count('turbo', 'race_won') >= 3, spawn: 'rival_car_3', spot: 'roads' },
  { id: 'turbo_cup_statue', game: 'turbo', label: 'A golden Turbo Cup statue!', when: (s) => s.count('turbo', 'cup_won') >= 1, spawn: 'trophy_statue', spot: 'square_centre' },
  { id: 'turbo_doughnut_stall', game: 'turbo', label: 'The raccoons sell doughnuts now!', when: (s) => s.count('turbo', 'chase_won') >= 3, spawn: 'doughnut_stall', spot: 'high_street_2' },

  // Bolt's Big Rescue
  { id: 'bolt_painter', game: 'bolt', label: 'The painter bot paints fences!', when: (s) => s.count('bolt', 'tinkerbot_rescued') >= 1, spawn: 'tinkerbot_painter', spot: 'fences' },
  { id: 'bolt_gardener', game: 'bolt', label: 'The gardener bot plants flowers!', when: (s) => s.count('bolt', 'tinkerbot_rescued') >= 3, spawn: 'tinkerbot_gardener', spot: 'flowerbeds' },
  { id: 'bolt_baker', game: 'bolt', label: 'The baker bot bakes buns!', when: (s) => s.count('bolt', 'tinkerbot_rescued') >= 6, spawn: 'tinkerbot_baker', spot: 'high_street_1' },
  { id: 'bolt_windmill_1', game: 'bolt', label: 'A windmill on the hill!', when: (s) => s.count('bolt', 'world_finished') >= 1, spawn: 'windmill', spot: 'hill_1' },
  { id: 'bolt_kites', game: 'bolt', label: 'Kites fly over the park!', when: (s) => s.count('bolt', 'world_finished') >= 2, spawn: 'park_kites', spot: 'park_sky' },
  { id: 'bolt_beehive', game: 'bolt', label: 'A happy beehive by the Town Hall!', when: (s) => s.count('bolt', 'world_finished') >= 3, spawn: 'beehive', spot: 'bee_corner' },
  { id: 'bolt_clock', game: 'bolt', label: 'A big clock on the workshop!', when: (s) => s.count('bolt', 'golden_gear') >= 3, spawn: 'workshop_clock', spot: 'workshop_roof' },
  { id: 'bolt_bouncy_castle', game: 'bolt', label: 'Baron Gloop runs a bouncy castle!', when: (s) => s.count('bolt', 'boss_beaten') >= 1, spawn: 'bouncy_castle', spot: 'park' },

  // Tumbledown Tower
  { id: 'tower_lanterns_1', game: 'tower', label: 'Lanterns on the high street!', when: (s) => s.count('tower', 'floor_reached') >= 1, spawn: 'lanterns_1', spot: 'high_street' },
  { id: 'tower_lanterns_2', game: 'tower', label: 'More lanterns light the high street!', when: (s) => s.count('tower', 'floor_reached') >= 2, spawn: 'lanterns_2', spot: 'high_street' },
  { id: 'tower_teacup_stall', game: 'tower', label: 'Mrs Teacup opens a tea stall!', when: (s) => s.count('tower', 'boss_beaten') >= 1, spawn: 'teacup_stall', spot: 'square_side' },
  { id: 'tower_bramble_stall', game: 'tower', label: 'Bramble opens a little forge!', when: (s) => s.count('tower', 'boss_beaten') >= 2, spawn: 'bramble_stall', spot: 'tower_side' },
  { id: 'tower_lighthouse', game: 'tower', label: 'The Crooked Tower glows at night!', when: (s) => s.count('tower', 'great_lantern_lit') >= 1, spawn: 'tower_glow', spot: 'crooked_tower' },

  // Comet Couriers
  { id: 'comet_moon_jellybean', game: 'comet', label: 'Jellybean is in the night sky!', when: (s) => s.count('comet', 'planet_visited') >= 1, spawn: 'sky_moon_1', spot: 'sky' },
  { id: 'comet_moon_hootle', game: 'comet', label: 'Hootle Moon is in the night sky!', when: (s) => s.count('comet', 'planet_visited') >= 2, spawn: 'sky_moon_2', spot: 'sky' },
  { id: 'comet_moon_fizz', game: 'comet', label: 'Fizz is in the night sky!', when: (s) => s.count('comet', 'planet_visited') >= 3, spawn: 'sky_moon_3', spot: 'sky' },
  { id: 'comet_post_rockets', game: 'comet', label: 'Post rockets fly overhead!', when: (s) => s.count('comet', 'delivery_done') >= 5, spawn: 'post_rockets', spot: 'sky' },
  { id: 'comet_ship', game: 'comet', label: 'Your ship sits on the launch pad!', when: (s) => s.count('comet', 'ship_painted') >= 1, spawn: 'player_ship', spot: 'launch_pad' },
  { id: 'comet_magpie_nest', game: 'comet', label: 'The Magpies nest on the Town Hall!', when: (s) => s.count('comet', 'magpie_nest_found') >= 1, spawn: 'magpie_nest', spot: 'townhall_roof' },

  // Pebble Hollow
  { id: 'hollow_garden', game: 'hollow', label: 'Pebblings in the garden!', when: (s) => (s.last<{ size: number }>('hollow', 'hollow_size')?.size ?? 0) >= 5, spawn: 'pebbling_garden', spot: 'burrow_garden' },
  { id: 'hollow_crystals', game: 'hollow', label: 'Crystals in the fountain!', when: (s) => s.count('hollow', 'crystal_caves_reached') >= 1, spawn: 'fountain_crystals', spot: 'fountain' },
  { id: 'hollow_glow', game: 'hollow', label: 'The hillside sparkles at night!', when: (s) => s.count('hollow', 'glowworm_lake_reached') >= 1, spawn: 'hillside_glow', spot: 'burrow' },
  { id: 'hollow_festival', game: 'hollow', label: 'A Harvest Festival by the burrow!', when: (s) => s.count('hollow', 'festival') >= 1, spawn: 'harvest_festival', spot: 'burrow_side' },
  { id: 'hollow_mushrooms', game: 'hollow', label: 'A giant bouncy mushroom by the burrow!', when: (s) => s.count('hollow', 'mushroom_forest_reached') >= 1, spawn: 'bouncy_mushroom', spot: 'burrow_mushroom' },
  { id: 'hollow_pool', game: 'hollow', label: 'A warm, steamy pool by the burrow!', when: (s) => s.count('hollow', 'warm_rocks_reached') >= 1, spawn: 'steamy_pool', spot: 'burrow_pool' },
  { id: 'hollow_deepglow', game: 'hollow', label: 'A giant glowing crystal on the burrow hill!', when: (s) => s.count('hollow', 'lumen_woken') >= 1, spawn: 'hill_crystal', spot: 'burrow' },

  // Block Builder
  { id: 'blocks_build', game: 'blocks', label: 'Your build sits in the quarry!', when: (s) => s.count('blocks', 'build_saved') >= 1, spawn: 'quarry_build', spot: 'quarry' },
  { id: 'blocks_gems', game: 'blocks', label: 'A heap of gems at the quarry!', when: (s) => s.count('blocks', 'gem_found') >= 10, spawn: 'gem_heap', spot: 'quarry' },

  // Dream House
  { id: 'dream_windows', game: 'dream', label: "Your house windows show your rooms' colours!", when: (s) => s.count('dream', 'room_done') >= 1, spawn: 'cottage_windows', spot: 'cottage' },
  { id: 'dream_garden', game: 'dream', label: 'Window boxes full of flowers!', when: (s) => s.count('dream', 'all_rooms') >= 1, spawn: 'window_boxes', spot: 'cottage' },

  // Bobbin and the Moonscale Door
  { id: 'bobbin_paper_tree', game: 'bobbin', label: 'A paper tree grows by the Dragon Gate!', when: (s) => s.count('bobbin', 'level_finished') >= 1, spawn: 'paper_tree', spot: 'gate_side' },
  { id: 'bobbin_goslings', game: 'bobbin', label: 'Goslings paddle on the pond!', when: (s) => s.count('bobbin', 'world_done') >= 1, spawn: 'pond_goslings', spot: 'pond' },
];
