/** Shared data types for saves, profiles, scores and town events. */

export type AnimalId =
  | 'fox' | 'panda' | 'lion' | 'frog' | 'tiger' | 'rabbit'
  | 'koala' | 'unicorn' | 'octopus' | 'dragon' | 'robot' | 'penguin';

export type GameId =
  | 'bolt' | 'tower' | 'comet' | 'turbo' | 'hollow' | 'blocks' | 'dream' | 'dragon' | 'bobbin' | 'clickety' | 'demo';

export interface ScoreEntry {
  game: GameId;
  /** Which board inside the game, e.g. 'sunny-lap' or 'level-1-time'. */
  board: string;
  value: number;
  lowerIsBetter: boolean;
  assist: boolean;
  /** Difficulty the score was set on (missing on old scores). */
  difficulty?: 'easy' | 'normal' | 'hard' | 'expert';
  /** ISO date-time. */
  date: string;
}

export interface PlayLogEntry {
  game: GameId;
  /** ISO date-time the session started. */
  start: string;
  seconds: number;
  coins: number;
  note?: string;
}

export interface TownState {
  /** Unlock ids already revealed in the village. */
  unlocked: string[];
  /** Unlocks earned but not yet shown with a sparkle. */
  pending: string[];
  /** Counters per game and event, e.g. stats.turbo.race_won = 3. */
  stats: Record<string, Record<string, number>>;
  /** Last data payload per game/event, for unlocks that need detail. */
  last: Record<string, unknown>;
}

export interface ShopItem {
  id: string;
  /** Where it sits in the village; null until placed. */
  spot: string | null;
}

export interface Profile {
  id: string;
  name: string;
  animal: AnimalId;
  /** Main fur/paint colour, hex. */
  colour: string;
  /** Town coins. Change them with core/rewards.ts, never directly. */
  coins: number;
  /** Where the coins came from and went, so two tablets can be joined (see family/purse.ts). */
  purse?: import('../family/purse').Purse;
  shop: ShopItem[];
  scores: ScoreEntry[];
  town: TownState;
  log: PlayLogEntry[];
  /** Per-game saved progress, owned by each game. */
  games: Partial<Record<GameId, unknown>>;
  /** The version of each game's save, where it isn't the first (see core/migrate.ts). */
  saveV?: Partial<Record<GameId, number>>;
  /** Old helper switch (before difficulty). Kept so old saves map across: see core/difficulty.ts. */
  assist?: boolean;
  /** Easy, Normal, Hard or Expert, set by a grown-up. */
  difficulty?: 'easy' | 'normal' | 'hard' | 'expert';
  /** Calm mode, chosen by a grown-up. Not set: on for Easy, off for the rest (see core/calm.ts). */
  calm?: boolean;
  /** Tap anywhere on the right to jump (Bolt). Not set: on for Easy, off for the rest. */
  tapJump?: boolean;
  /** Extra minutes a grown-up added for one day. */
  extraMinutes?: { day: string; minutes: number };
  /** Weekly Challenges won (week = the Monday it started). */
  weeklyWins?: { week: string; challenge: string; value: number }[];
  /** Homework Hub child this player belongs to (uses their train tickets). */
  child?: string;
  /** Where they were when the ticket ran out, so the train brings them back there. */
  lastPlace?: string;
  /** Face, second colour, personality and clothes worn (see core/look.ts). */
  look?: import('./look').Look;
  /** Clothes bought at the Outfit Shop (ids; the free ones are not listed). */
  wardrobe?: string[];
  /** Games whose how-to-play cards this player has seen. */
  helpSeen?: string[];
  /** Last change, for joining copies from different tablets. */
  updatedAt?: string;
  createdAt: string;
}

export interface Settings {
  muted: boolean;
  graphics: 'fancy' | 'fast';
  /** Background tunes (sound effects follow `muted`). */
  music: boolean;
  /** On-screen movement control: a thumb stick (default) or an arrow pad. */
  controls?: 'stick' | 'arrows';
  /** On-screen control size (default medium). */
  controlSize?: 'small' | 'medium' | 'large';
  /** How far the thumb stick moves for full speed: gentle needs a longer push. */
  stickFeel?: 'gentle' | 'normal' | 'quick';
  /** Left-handed: buttons on the left, stick on the right. */
  lefty?: boolean;
  /** Show on-screen controls: auto (on touch), always, or never. */
  touchShow?: 'auto' | 'always' | 'off';
  /** Battery saver: fewer frames and pixels so tablets stay cool (default on for touch screens). */
  saver?: boolean;
  /** Play together: see the family's other tablets in Brick Town, Turbo Town and Comet Couriers (default on; home server only). */
  together?: boolean;
  /** Daily minutes, 0 = no limit. Used from Milestone 2. */
  dailyLimitMinutes: number;
}

export interface SaveData {
  version: 2;
  players: Profile[];
  activePlayerId: string | null;
  settings: Settings;
  /** The untouched old save, kept so nothing is ever lost. */
  legacyV1?: unknown;
  migratedFromV1?: string;
  /** Weekly Challenge weeks already handed out. */
  weeklySettled?: string[];
}

export interface TownEvent {
  game: GameId;
  event: string;
  data?: Record<string, unknown>;
}
