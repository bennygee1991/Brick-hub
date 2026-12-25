/**
 * Town Hall maths: game boards, personal bests, the Town Champion table,
 * weekly "who's best at what" badges, trophies and head-to-head cards.
 * Everything is worked out from each player's saved scores and town stats.
 */
import { BOBBIN_LEVEL_NAMES } from '../games/bobbin/levelNames';
import { WORLD_NAMES } from '../games/platformer/levels/names';
import type { GameId, Profile, ScoreEntry } from './types';

export interface BoardDef {
  game: GameId;
  board: string;
  name: string;
  lowerIsBetter: boolean;
  format: 'time' | 'stars' | 'number';
  /** Only today's scores count (the Daily Tower: the same tower for everyone, all day). */
  today?: boolean;
}

export const GAME_NAMES: Partial<Record<GameId, string>> = {
  bolt: "Bolt's Big Rescue", tower: 'Tumbledown Tower', comet: 'Comet Couriers', turbo: 'Turbo Town',
  hollow: 'Pebble Hollow', blocks: 'Block Builder', dream: 'Dream House', dragon: "Dragon's Secret",
  bobbin: 'Bobbin and the Moonscale Door', clickety: 'Clickety Junction',
};

/** Dragon's Secret levels, kept here so the Town Hall need not load the game. */
const DRAGON_LEVELS: [string, string][] = [
  ['1-1', 'Hello, Meadow'], ['1-2', 'Treetop Trail'], ['1-3', "Sir Bristle's Castle"], ['1-4', 'Bumblebee Bluff'],
  ['2-1', 'Dune Hop'], ['2-2', 'Crumbly Canyon'], ['2-3', "Queen Pinchy's Castle"], ['2-4', 'Cactus Climb'],
  ['3-1', 'Slippy Slopes'], ['3-2', 'Icicle Ridge'], ['3-3', "Big Brrr's Castle"], ['3-4', 'Snowball Slide'],
  ['4-1', 'Lily Pad Lake'], ['4-2', 'Vine Tangle'], ['4-3', "Captain Croak's Castle"], ['4-4', 'Froggy Falls'],
  ['5-1', 'Glowcap Tunnels'], ['5-2', 'Echo Chasm'], ['5-3', "Professor Spore's Castle"], ['5-4', 'Crystal Climb'],
  ['6-1', 'Cloud Steps'], ['6-2', 'Windy Way'], ['6-3', "Baron Bluster's Castle"], ['6-4', 'Rainbow Run'],
  ['peak', 'Ember Mountain'],
];


/** Turbo Town's circuits (kept in step with world/tracks.ts by a test, so the Town Hall needn't load the game). */
export const TURBO_CIRCUITS: [string, string][] = [['sunny', 'Sunny Speedway'], ['harbour', 'Harbour Loop'], ['pinewood', 'Pinewood Rally'], ['dunes', 'Sandy Dunes'], ['frosty', 'Frosty Peaks'], ['volcano', 'Volcano Valley'], ['brickcity', 'Brick City Circuit'], ['jungle', 'Jungle Falls'], ['meadows', 'Windmill Meadows'], ['starlight', 'Starlight Ribbon']];

/** Boards shown in the Town Hall. New games add theirs here. */
export const BOARDS: BoardDef[] = [
  ...WORLD_NAMES.flatMap((w) => [
    ...w.levels.flatMap(([id, name]) => [
      { game: 'bolt' as GameId, board: `${id}-stars`, name: `${name} stars`, lowerIsBetter: false, format: 'stars' as const },
      { game: 'bolt' as GameId, board: `${id}-time`, name: `${name} time`, lowerIsBetter: true, format: 'time' as const },
    ]),
    ...(w.boss ? [{ game: 'bolt' as GameId, board: `${w.boss[0]}-time`, name: `${w.boss[1]} time`, lowerIsBetter: true, format: 'time' as const }] : []),
  ]),
  // One lap board for each circuit, on its standard layout. (Scores from the old game stay in the saves.)
  ...TURBO_CIRCUITS.map(([id, name]) => ({ game: 'turbo' as GameId, board: `turbo-${id}-lap`, name: `${name} best lap`, lowerIsBetter: true, format: 'time' as const })),
  { game: 'turbo', board: 'turbo-cup-wins', name: 'Turbo Cups won', lowerIsBetter: false, format: 'number' },
  { game: 'turbo', board: 'turbo-chase', name: 'Sticky Paws chase', lowerIsBetter: true, format: 'time' },
  { game: 'turbo', board: 'turbo-spanners', name: 'Golden Spanners found', lowerIsBetter: false, format: 'number' },
  { game: 'tower', board: 'highest-floor', name: 'Highest floor climbed', lowerIsBetter: false, format: 'number' },
  { game: 'tower', board: 'daily', name: "Today's Daily Tower", lowerIsBetter: false, format: 'number', today: true },
  { game: 'tower', board: 'little-climb', name: 'Little Climbs finished', lowerIsBetter: false, format: 'number' },
  { game: 'tower', board: 'climb-time', name: 'Fastest to the Great Lantern', lowerIsBetter: true, format: 'time' },
  { game: 'tower', board: 'big_mop-time', name: 'Fastest to calm Big Mop', lowerIsBetter: true, format: 'time' },
  { game: 'hollow', board: 'hollow-size', name: 'Biggest Hollow', lowerIsBetter: false, format: 'number' },
  { game: 'hollow', board: 'goals', name: 'Goals done', lowerIsBetter: false, format: 'number' },
  { game: 'comet', board: 'deliveries', name: 'Parcels delivered', lowerIsBetter: false, format: 'number' },
  { game: 'comet', board: 'jellybean-rings', name: 'Jellybean ring race', lowerIsBetter: true, format: 'time' },
  { game: 'comet', board: 'hootle-rings', name: 'Hootle Moon ring race', lowerIsBetter: true, format: 'time' },
  { game: 'comet', board: 'fizz-rings', name: 'Fizz ring race', lowerIsBetter: true, format: 'time' },
  { game: 'comet', board: 'patrol', name: 'Asteroid Patrol high score', lowerIsBetter: false, format: 'number' },
  { game: 'blocks', board: 'biggest-build', name: 'Biggest build', lowerIsBetter: false, format: 'number' },
  { game: 'blocks', board: 'gems', name: 'Gems found', lowerIsBetter: false, format: 'number' },
  { game: 'dream', board: 'dream-items', name: 'Most things at home', lowerIsBetter: false, format: 'number' },
  { game: 'dream', board: 'dream-rooms', name: 'Rooms decorated', lowerIsBetter: false, format: 'number' },
  ...DRAGON_LEVELS.map(([id, name]) => ({ game: 'dragon' as GameId, board: `${id}-time`, name: `${name} time`, lowerIsBetter: true, format: 'time' as const })),
  ...DRAGON_LEVELS.map(([id, name]) => ({ game: 'dragon' as GameId, board: `${id}-ember`, name: `${name} (Ember) time`, lowerIsBetter: true, format: 'time' as const })),
  ...BOBBIN_LEVEL_NAMES.filter(([id]) => id !== '4-f').map(([id, name]) => ({ game: 'bobbin' as GameId, board: `bb-${id}-time`, name: `${name} time`, lowerIsBetter: true, format: 'time' as const })),
  { game: 'bobbin', board: 'bb-coins', name: 'Dragon Coins found', lowerIsBetter: false, format: 'number' },
  { game: 'bobbin', board: 'bb-secrets', name: 'Secrets found', lowerIsBetter: false, format: 'number' },
  { game: 'clickety', board: 'clickety-star-stops', name: 'Star stops', lowerIsBetter: false, format: 'number' },
];

export interface TrophyDef { id: string; game: GameId; name: string; when: (p: Profile) => boolean }

const count = (p: Profile, game: GameId, event: string) => p.town.stats[game]?.[event] ?? 0;

export const TROPHIES: TrophyDef[] = [
  { id: 'bolt_first', game: 'bolt', name: 'First rescue', when: (p) => count(p, 'bolt', 'tinkerbot_rescued') >= 1 },
  { id: 'bolt_all9', game: 'bolt', name: 'All 9 Tinkerbots', when: (p) => count(p, 'bolt', 'tinkerbot_rescued') >= 9 },
  { id: 'bolt_all18', game: 'bolt', name: 'All 18 Tinkerbots', when: (p) => count(p, 'bolt', 'tinkerbot_rescued') >= 18 },
  { id: 'bolt_gears', game: 'bolt', name: '3 Golden Gears', when: (p) => count(p, 'bolt', 'golden_gear') >= 3 },
  { id: 'bolt_gears_all', game: 'bolt', name: 'Every Golden Gear', when: (p) => { const l = (p.games.bolt as { levels?: Record<string, { gear?: boolean }> } | undefined)?.levels; return !!l && WORLD_NAMES.flatMap((w) => w.levels).every(([id]) => l[id]?.gear); } },
  { id: 'bolt_gloop', game: 'bolt', name: 'Beat Baron Gloop', when: (p) => count(p, 'bolt', 'boss_beaten') >= 1 },
  ...WORLD_NAMES.map((w, i) => ({ id: `bolt_world_${i + 1}`, game: 'bolt' as GameId, name: `Saved ${w.name}`, when: (p: Profile) => !!w.boss && !!(p.games.bolt as { levels?: Record<string, { done?: boolean }> } | undefined)?.levels?.[w.boss[0]]?.done })),
  { id: 'turbo_car', game: 'turbo', name: 'Built a car', when: (p) => count(p, 'turbo', 'car_built') >= 1 },
  { id: 'turbo_win', game: 'turbo', name: 'First race win', when: (p) => count(p, 'turbo', 'race_won') >= 1 },
  { id: 'turbo_chase', game: 'turbo', name: 'Caught the Sticky Paws', when: (p) => count(p, 'turbo', 'chase_won') >= 1 },
  { id: 'turbo_cup', game: 'turbo', name: 'Won the Turbo Cup', when: (p) => count(p, 'turbo', 'cup_won') >= 1 },
  { id: 'tower_library', game: 'tower', name: 'Reached the Library', when: (p) => count(p, 'tower', 'floor_reached') >= 1 },
  { id: 'tower_greenhouse', game: 'tower', name: 'Found the Greenhouse', when: (p) => count(p, 'tower', 'floor_reached') >= 2 },
  { id: 'tower_mop', game: 'tower', name: 'Calmed Big Mop', when: (p) => count(p, 'tower', 'boss_beaten') >= 1 },
  { id: 'tower_lantern', game: 'tower', name: 'Relit the Great Lantern', when: (p) => count(p, 'tower', 'great_lantern_lit') >= 1 },
  { id: 'tower_charms', game: 'tower', name: 'Found 10 charms', when: (p) => count(p, 'tower', 'charm_found') >= 10 },
  { id: 'hollow_caves', game: 'hollow', name: 'Reached the Crystal Caves', when: (p) => count(p, 'hollow', 'crystal_caves_reached') >= 1 },
  { id: 'hollow_lake', game: 'hollow', name: 'Found Glowworm Lake', when: (p) => count(p, 'hollow', 'glowworm_lake_reached') >= 1 },
  { id: 'hollow_ten', game: 'hollow', name: 'Ten Pebblings at home', when: (p) => count(p, 'hollow', 'pebbling_arrived') >= 7 },
  { id: 'hollow_festival', game: 'hollow', name: 'Held the Harvest Festival', when: (p) => count(p, 'hollow', 'festival') >= 1 },
  { id: 'hollow_party', game: 'hollow', name: 'Threw the Glow Party', when: (p) => count(p, 'hollow', 'glow_party') >= 1 },
  { id: 'hollow_bounce', game: 'hollow', name: 'Bounced in the Mushroom Forest', when: (p) => count(p, 'hollow', 'bounce_day') >= 1 },
  { id: 'hollow_splash', game: 'hollow', name: 'Splash Day', when: (p) => count(p, 'hollow', 'splash_day') >= 1 },
  { id: 'hollow_lumen', game: 'hollow', name: 'Woke the Deep Glow', when: (p) => count(p, 'hollow', 'lumen_woken') >= 1 },
  { id: 'hollow_treasures', game: 'hollow', name: 'Found 30 treasures', when: (p) => count(p, 'hollow', 'treasure_found') >= 30 },
  { id: 'comet_first', game: 'comet', name: 'First parcel delivered', when: (p) => count(p, 'comet', 'delivery_done') >= 1 },
  { id: 'comet_planets', game: 'comet', name: 'Visited all 3 planets', when: (p) => count(p, 'comet', 'planet_visited') >= 3 },
  { id: 'comet_nest', game: 'comet', name: 'Found the Magpie nest', when: (p) => count(p, 'comet', 'magpie_nest_found') >= 1 },
  { id: 'comet_all', game: 'comet', name: 'All 18 courier jobs', when: (p) => count(p, 'comet', 'all_jobs_done') >= 1 },
  { id: 'blocks_first', game: 'blocks', name: 'Snapped a build', when: (p) => count(p, 'blocks', 'build_saved') >= 1 },
  { id: 'blocks_gems', game: 'blocks', name: 'Found 10 gems', when: (p) => count(p, 'blocks', 'gem_found') >= 10 },
  { id: 'blocks_boom', game: 'blocks', name: 'Ten TNT booms', when: (p) => count(p, 'blocks', 'tnt_boom') >= 10 },
  { id: 'blocks_lamp', game: 'blocks', name: 'Lit a lamp at night', when: (p) => count(p, 'blocks', 'lamp_night') >= 1 },
  { id: 'blocks_challenges', game: 'blocks', name: 'Every build challenge', when: (p) => count(p, 'blocks', 'all_challenges') >= 1 },
  { id: 'dream_first', game: 'dream', name: 'Showed off your home', when: (p) => count(p, 'dream', 'room_done') >= 1 },
  { id: 'dream_all', game: 'dream', name: 'Decorated every room', when: (p) => count(p, 'dream', 'all_rooms') >= 1 },
  { id: 'dream_twenty', game: 'dream', name: 'Twenty things at home', when: (p) => ((p.town.last['dream:room_done'] as { items?: number } | undefined)?.items ?? 0) >= 20 },
  { id: 'dragon_coin', game: 'dragon', name: 'Won a Dragon Coin', when: (p) => count(p, 'dragon', 'dragon_coin') >= 1 },
  { id: 'dragon_scales', game: 'dragon', name: 'Found 20 Dragon Scales', when: (p) => count(p, 'dragon', 'dragon_scale') >= 20 },
  { id: 'dragon_awake', game: 'dragon', name: 'Woke up Ember', when: (p) => count(p, 'dragon', 'ending') >= 1 },
  { id: 'dragon_shards', game: 'dragon', name: 'All 6 Star Shards', when: (p) => count(p, 'dragon', 'star_shard') >= 6 },
  { id: 'bobbin_coin', game: 'bobbin', name: 'Found a Moonscale Dragon Coin', when: (p) => count(p, 'bobbin', 'dragon_coin') >= 1 },
  { id: 'bobbin_secrets', game: 'bobbin', name: 'Found 5 secrets with Bobbin', when: (p) => count(p, 'bobbin', 'secret_found') >= 5 },
  { id: 'bobbin_glade', game: 'bobbin', name: 'Found Buttercup Glade', when: (p) => count(p, 'bobbin', 'glade_found') >= 1 },
  { id: 'bobbin_world1', game: 'bobbin', name: 'Rode the hay cart to Goose Gate', when: (p) => count(p, 'bobbin', 'world_done') >= 1 },
  { id: 'bobbin_world2', game: 'bobbin', name: 'Glided all the way through Whistlewood', when: (p) => count(p, 'bobbin', 'world_done') >= 2 },
  { id: 'weekly_winner', game: 'demo', name: 'Won a Weekly Challenge', when: (p) => (p.weeklyWins?.length ?? 0) >= 1 },
];

export interface BoardRow { player: Profile; entry: ScoreEntry }

const better = (a: number, b: number, lower: boolean) => (lower ? a < b : a > b);

/** Midnight today, on the family's own clock. */
export function startOfToday(now = new Date()): Date {
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export function personalBest(p: Profile, b: BoardDef, since?: Date): ScoreEntry | null {
  let best: ScoreEntry | null = null;
  if (b.today) { const t = startOfToday(); if (!since || since < t) since = t; }
  for (const s of p.scores) {
    if (s.game !== b.game || s.board !== b.board) continue;
    if (since && new Date(s.date) < since) continue;
    if (!best || better(s.value, best.value, b.lowerIsBetter)) best = s;
  }
  return best;
}

/** Each player's best on a board, best first. Ties go to whoever set it first. */
export function familyTop(players: Profile[], b: BoardDef, since?: Date): BoardRow[] {
  const rows: BoardRow[] = [];
  for (const p of players) { const e = personalBest(p, b, since); if (e) rows.push({ player: p, entry: e }); }
  return rows.sort((x, y) => (x.entry.value === y.entry.value ? x.entry.date.localeCompare(y.entry.date) : better(x.entry.value, y.entry.value, b.lowerIsBetter) ? -1 : 1));
}

export function formatScore(b: BoardDef, v: number): string {
  if (b.format === 'time') { const m = Math.floor(v / 60); const s = v - m * 60; return `${m}:${s.toFixed(1).padStart(4, '0')}`; }
  return String(Math.round(v * 10) / 10);
}

export function trophiesOf(p: Profile): TrophyDef[] {
  return TROPHIES.filter((t) => { try { return t.when(p); } catch { return false; } });
}

/** Town Champion: places on every board (5, 3, 2, then 1 for joining in), 3 per trophy, 5 per Weekly Challenge won. Never playing time. */
export const PLACE_POINTS = [5, 3, 2];
export interface ChampionRow { player: Profile; points: number; firsts: number; trophies: number }

export function championTable(players: Profile[], boards: BoardDef[] = BOARDS): ChampionRow[] {
  const rows = new Map(players.map((p) => [p.id, { player: p, points: 0, firsts: 0, trophies: 0 }]));
  for (const b of boards) {
    familyTop(players, b).forEach((r, i) => {
      const row = rows.get(r.player.id)!;
      row.points += PLACE_POINTS[i] ?? 1;
      if (i === 0) row.firsts++;
    });
  }
  for (const p of players) { const row = rows.get(p.id)!; row.trophies = trophiesOf(p).length; row.points += row.trophies * 3 + (p.weeklyWins?.length ?? 0) * 5; }
  return [...rows.values()].sort((a, b) => b.points - a.points || b.firsts - a.firsts);
}

/** Weekly titles: whoever is top of that game's main measure in the last 7 days. */
export interface BadgeDef { id: string; game: GameId; title: string; score: (p: Profile, since: Date) => number }

const sumBoards = (p: Profile, game: GameId, suffix: string, since: Date) =>
  BOARDS.filter((b) => b.game === game && b.board.endsWith(suffix)).reduce((n, b) => n + (personalBest(p, b, since)?.value ?? 0), 0);

export const BADGES: BadgeDef[] = [
  { id: 'rescuer', game: 'bolt', title: 'Super Rescuer', score: (p, since) => sumBoards(p, 'bolt', '-stars', since) },
  { id: 'racer', game: 'turbo', title: 'Fastest Racer', score: (p, since) => { const b = BOARDS.find((x) => x.board === 'turbo-sunny-lap')!; const e = personalBest(p, b, since); return e ? 1000 / e.value : 0; } },
  { id: 'climber', game: 'tower', title: 'Tower Climber', score: (p, since) => { const b = BOARDS.find((x) => x.board === 'highest-floor')!; return personalBest(p, b, since)?.value ?? 0; } },
  { id: 'pilot', game: 'comet', title: 'Star Pilot', score: (p, since) => { const b = BOARDS.find((x) => x.board === 'patrol')!; return personalBest(p, b, since)?.value ?? 0; } },
  { id: 'builder', game: 'hollow', title: 'Master Builder', score: (p, since) => { const b = BOARDS.find((x) => x.board === 'hollow-size')!; return personalBest(p, b, since)?.value ?? 0; } },
  { id: 'digger', game: 'blocks', title: 'Brick Builder', score: (p, since) => { const b = BOARDS.find((x) => x.board === 'biggest-build')!; return personalBest(p, b, since)?.value ?? 0; } },
  { id: 'explorer', game: 'dragon', title: 'Dragon Explorer', score: (p, since) => BOARDS.filter((b) => b.game === 'dragon' && personalBest(p, b, since)).length },
  { id: 'secrets', game: 'bobbin', title: 'Secret Finder', score: (p, since) => personalBest(p, BOARDS.find((x) => x.board === 'bb-secrets')!, since)?.value ?? 0 },
  { id: 'decorator', game: 'dream', title: 'Home Maker', score: (p, since) => { const b = BOARDS.find((x) => x.board === 'dream-items')!; return personalBest(p, b, since)?.value ?? 0; } },
];

export function weeklyBadges(players: Profile[], now = new Date()): { badge: BadgeDef; holder: Profile }[] {
  const since = new Date(now.getTime() - 7 * 864e5);
  const out: { badge: BadgeDef; holder: Profile }[] = [];
  for (const b of BADGES) {
    let best: Profile | null = null, bestScore = 0;
    for (const p of players) { const s = b.score(p, since); if (s > bestScore) { best = p; bestScore = s; } }
    if (best) out.push({ badge: b, holder: best });
  }
  return out;
}

export interface HeadToHeadRow { board: BoardDef; a: ScoreEntry | null; b: ScoreEntry | null; winner: 'a' | 'b' | null }

export function headToHead(a: Profile, b: Profile, boards: BoardDef[] = BOARDS): HeadToHeadRow[] {
  return boards.map((board) => {
    const ea = personalBest(a, board), eb = personalBest(b, board);
    let winner: 'a' | 'b' | null = null;
    if (ea && !eb) winner = 'a';
    else if (eb && !ea) winner = 'b';
    else if (ea && eb && ea.value !== eb.value) winner = better(ea.value, eb.value, board.lowerIsBetter) ? 'a' : 'b';
    return { board, a: ea, b: eb, winner };
  });
}
