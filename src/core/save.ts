/**
 * Versioned save in localStorage. New key `bricktown_v2`; on first run the old
 * prototype save `bricktown_v1` is migrated (players, coins, shop items, scores)
 * and kept untouched under `legacyV1`. The old key itself is never deleted.
 */
import { animalFromLegacy, animal } from './animals';
import { migratePlayers } from './migrate';
import type { GameId, Profile, SaveData, ScoreEntry, ShopItem } from './types';

export const SAVE_KEY = 'bricktown_v2';
export const LEGACY_KEY = 'bricktown_v1';
export const MAX_PLAYERS = 6;

export function emptyTown() {
  return { unlocked: [], pending: [], stats: {}, last: {} };
}

export function defaultSave(): SaveData {
  return {
    version: 2,
    players: [],
    activePlayerId: null,
    settings: { muted: false, graphics: 'fancy', music: true, dailyLimitMinutes: 0 },
  };
}

let counter = 0;
export function newId(): string {
  counter += 1;
  return `p${Date.now().toString(36)}${counter.toString(36)}${Math.floor(Math.random() * 1e4).toString(36)}`;
}

export function newProfile(name: string, animalId: Profile['animal'], colour?: string): Profile {
  return {
    id: newId(),
    name: name.trim().slice(0, 16) || 'Player',
    animal: animalId,
    colour: colour ?? animal(animalId).colour,
    coins: 0,
    shop: [],
    scores: [],
    town: emptyTown(),
    log: [],
    games: {},
    createdAt: new Date().toISOString(),
  };
}

// ---------------------------------------------------------------- migration

type Loose = Record<string, any>;

const isObj = (v: unknown): v is Loose => typeof v === 'object' && v !== null && !Array.isArray(v);
const num = (v: unknown): number | null => {
  const n = typeof v === 'string' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
};

/** Old game names → new game ids. Turbo Tracks and Brick Cops both live in Turbo Town now. */
const LEGACY_GAME: Record<string, GameId> = {
  turbo: 'turbo', turbotracks: 'turbo', tracks: 'turbo', racing: 'turbo', race: 'turbo', kart: 'turbo',
  cops: 'turbo', brickcops: 'turbo', police: 'turbo', chase: 'turbo',
  bolt: 'bolt', boltsbigrescue: 'bolt', platformer: 'bolt', robot: 'bolt',
  star: 'comet', starpatrol: 'comet', space: 'comet', shooter: 'comet',
  block: 'blocks', blocks: 'blocks', blockbuilder: 'blocks', builder: 'blocks', mine: 'blocks',
  dream: 'dream', dreamhouse: 'dream', house: 'dream',
  dragon: 'dragon', dragonssecret: 'dragon', ember: 'dragon', wren: 'dragon',
  clickety: 'clickety', train: 'clickety', bobbin: 'bobbin', moonscale: 'bobbin', moonscaledoor: 'bobbin', mouse: 'bobbin',
};

function gameFromLegacy(name: string): { game: GameId; board: string } {
  const key = name.toLowerCase().replace(/[^a-z]/g, '');
  for (const [k, g] of Object.entries(LEGACY_GAME)) {
    if (key === k || key.startsWith(k)) return { game: g, board: `legacy-${key || 'score'}` };
  }
  return { game: 'demo', board: `legacy-${key || 'score'}` };
}

function findPlayers(v1: Loose): any[] {
  for (const k of ['players', 'profiles', 'kids', 'users', 'children']) {
    const v = v1[k];
    if (Array.isArray(v)) return v;
    if (isObj(v)) return Object.entries(v).map(([id, p]) => (isObj(p) ? { id, ...p } : { id, name: String(p) }));
  }
  return [];
}

function legacyScores(raw: unknown, fallbackGame?: string): ScoreEntry[] {
  const out: ScoreEntry[] = [];
  const push = (gameName: string, value: unknown, date?: unknown, lower = false) => {
    const n = num(value);
    if (n === null) return;
    const { game, board } = gameFromLegacy(gameName);
    out.push({
      game, board, value: n, lowerIsBetter: lower, assist: false,
      date: typeof date === 'string' || typeof date === 'number' ? new Date(date).toISOString() : new Date(0).toISOString(),
    });
  };
  if (Array.isArray(raw)) {
    for (const s of raw) {
      if (isObj(s)) push(String(s.game ?? s.name ?? fallbackGame ?? 'score'), s.score ?? s.value ?? s.points, s.date ?? s.time ?? s.when, !!s.lowerIsBetter);
      else push(fallbackGame ?? 'score', s);
    }
  } else if (isObj(raw)) {
    for (const [g, v] of Object.entries(raw)) {
      if (Array.isArray(v) || isObj(v)) out.push(...legacyScores(v, g));
      else push(g, v);
    }
  }
  return out;
}

function legacyShop(raw: unknown): ShopItem[] {
  if (Array.isArray(raw)) {
    return raw
      .map((it) => (typeof it === 'string' ? it : isObj(it) ? String(it.id ?? it.name ?? it.item ?? '') : ''))
      .filter(Boolean)
      .map((id) => ({ id: id.toLowerCase(), spot: null }));
  }
  if (isObj(raw)) {
    return Object.entries(raw)
      .filter(([, owned]) => owned === true || (num(owned) ?? 0) > 0)
      .map(([id]) => ({ id: id.toLowerCase(), spot: null }));
  }
  return [];
}

/**
 * Turn an old `bricktown_v1` save into the new shape. The prototype's exact
 * format isn't known here, so this reads the common shapes defensively:
 * players under players/profiles/kids, coins per player or shared, scores as
 * arrays or objects keyed by game, shop items as arrays or owned-flags.
 */
/** The old Turbo Tracks car: on the player, in a per-player map, or one shared car for the whole save. */
function legacyCarFor(v1: Record<string, unknown>, p: Record<string, unknown>, i: number, name: string): Record<string, unknown> | null {
  const sub = (o: unknown, ...k: string[]) => { for (const x of k) { if (isObj(o) && isObj(o[x])) return o[x] as Record<string, unknown>; } return null; };
  const own = sub(p, 'car', 'garage', 'kart', 'myCar') ?? sub(p.turbo, 'car', 'garage') ?? sub(p.games, 'turbo') ?? sub(p.turbotracks, 'car');
  if (own) return sub(own, 'car') ?? own;
  for (const mapKey of ['cars', 'garages', 'karts']) {
    const m = v1[mapKey];
    if (Array.isArray(m) && isObj(m[i])) return m[i] as Record<string, unknown>;
    if (isObj(m)) { const c = m[name] ?? m[String(p.id ?? '')] ?? m[String(i)]; if (isObj(c)) return c as Record<string, unknown>; }
  }
  return sub(v1, 'car', 'garage', 'kart') ?? sub(v1.turbo, 'car') ?? sub(v1.turbotracks, 'car');
}

export function migrateV1(v1raw: unknown): SaveData {
  const save = defaultSave();
  save.legacyV1 = v1raw;
  save.migratedFromV1 = new Date().toISOString();
  if (!isObj(v1raw)) return save;
  const v1 = v1raw;

  const sharedCoins = num(v1.coins ?? v1.bank ?? v1.wallet);
  const sharedShop = legacyShop(v1.shop ?? v1.items ?? v1.decorations ?? v1.owned);
  const rawScores = v1.scores ?? v1.scoreboard ?? v1.highscores ?? v1.leaderboard;

  const players = findPlayers(v1).slice(0, MAX_PLAYERS);
  players.forEach((p, i) => {
    const name = String(isObj(p) ? (p.name ?? p.nickname ?? `Player ${i + 1}`) : p);
    const a = animalFromLegacy(isObj(p) ? (p.avatar ?? p.emoji ?? p.icon ?? p.animal) : undefined, i);
    const colour = isObj(p) ? (typeof p.colour === 'string' ? p.colour : typeof p.color === 'string' ? p.color : undefined) : undefined;
    const profile = newProfile(name, a, colour);
    if (isObj(p)) {
      profile.coins = num(p.coins ?? p.bank ?? p.money) ?? 0;
      profile.shop = legacyShop(p.shop ?? p.items ?? p.decorations ?? p.owned);
      profile.scores = legacyScores(p.scores ?? p.highscores ?? p.best);
      // Keep the old car setup so Turbo Town (Milestone 3) can carry it over.
      const car = legacyCarFor(v1, p, i, name);
      if (car) profile.games.turbo = { legacyCar: car };
      const log = p.log ?? p.history ?? p.report;
      if (Array.isArray(log)) {
        profile.log = log.filter(isObj).map((e) => ({
          game: gameFromLegacy(String(e.game ?? e.name ?? '')).game,
          start: new Date(e.start ?? e.date ?? e.time ?? 0).toISOString(),
          seconds: num(e.seconds ?? e.duration ?? e.secs) ?? 0,
          coins: num(e.coins) ?? 0,
          note: 'from old Brick Town',
        }));
      }
    }
    if (sharedShop.length && profile.shop.length === 0) profile.shop = sharedShop.map((s) => ({ ...s }));
    save.players.push(profile);
  });

  // Shared coins: one player gets them; with several, the first player holds the pot so nothing is lost.
  if (sharedCoins !== null && save.players.length) save.players[0].coins += sharedCoins;

  // Shared scoreboard: entries naming a player go to that player; keyed by player name too.
  const byName = (n: unknown) => save.players.find((pl) => pl.name.toLowerCase() === String(n ?? '').toLowerCase());
  if (Array.isArray(rawScores)) {
    const owned = rawScores.filter((s) => isObj(s) && byName(s.player ?? s.who ?? s.playerName));
    for (const s of owned) byName(s.player ?? s.who ?? s.playerName)!.scores.push(...legacyScores([s]));
    if (owned.length === 0 && save.players.length === 1) save.players[0].scores.push(...legacyScores(rawScores));
  } else if (isObj(rawScores)) {
    const keyedByPlayer = Object.keys(rawScores).some((k) => byName(k));
    if (keyedByPlayer) {
      for (const [k, v] of Object.entries(rawScores)) byName(k)?.scores.push(...legacyScores(v));
    } else if (save.players.length === 1) {
      save.players[0].scores.push(...legacyScores(rawScores));
    }
    // Otherwise the owner is unknown: the scores stay in legacyV1 rather than being guessed.
  }

  const active = v1.activePlayer ?? v1.current ?? v1.currentPlayer;
  const activeIdx = num(active);
  if (activeIdx !== null && save.players[activeIdx]) save.activePlayerId = save.players[activeIdx].id;
  else if (typeof active === 'string') save.activePlayerId = save.players.find((p) => p.name === active)?.id ?? null;

  if (typeof v1.muted === 'boolean') save.settings.muted = v1.muted;
  else if (isObj(v1.settings) && typeof v1.settings.muted === 'boolean') save.settings.muted = v1.settings.muted;
  return save;
}

/** Fill any missing fields so older v2 saves keep loading as the schema grows. */
export function normalise(raw: Loose): SaveData {
  const base = defaultSave();
  const save: SaveData = { ...base, ...raw, version: 2, settings: { ...base.settings, ...(raw.settings ?? {}) } };
  save.players = (Array.isArray(raw.players) ? raw.players : []).map((p: Loose) => ({
    ...newProfile(String(p.name ?? 'Player'), p.animal ?? 'fox'),
    ...p,
    town: { ...emptyTown(), ...(p.town ?? {}) },
  }));
  if (!save.players.some((p) => p.id === save.activePlayerId)) save.activePlayerId = null;
  return save;
}

// ---------------------------------------------------------------- storage

export interface Store {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

function storage(): Store | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
}

export function loadSave(store: Store | null = storage()): SaveData {
  if (!store) return defaultSave();
  const current = store.getItem(SAVE_KEY);
  if (current) {
    try {
      const save = normalise(JSON.parse(current));
      if (migratePlayers(save.players, store)) writeSave(save, store);
      return save;
    } catch {
      // A broken save must not lock children out; keep the bad copy aside.
      store.setItem(`${SAVE_KEY}_broken_${Date.now()}`, current);
    }
  }
  const legacy = store.getItem(LEGACY_KEY);
  if (legacy) {
    let parsed: unknown = legacy;
    try { parsed = JSON.parse(legacy); } catch { /* keep as string */ }
    const migrated = migrateV1(parsed);
    writeSave(migrated, store);
    return migrated;
  }
  return defaultSave();
}

export function writeSave(save: SaveData, store: Store | null = storage()): void {
  if (!store) return;
  try {
    store.setItem(SAVE_KEY, JSON.stringify(save));
  } catch {
    // Storage full or private mode: play on without saving.
  }
}
