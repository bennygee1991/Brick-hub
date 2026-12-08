/**
 * The garage: every part from the old Turbo Tracks garage (colour, body
 * style, spoiler, engine, wheels, sticker) with its effect on how the car
 * drives, plus number and horn. Old saves are read defensively and mapped on
 * to these parts so nothing a child built is lost.
 */

export type Body = 'racer' | 'buggy' | 'muscle' | 'bubble' | 'truck' | 'formula';
export type Pattern = 'none' | 'stripes' | 'twotone' | 'flames' | 'spots' | 'checks';
export type Spoiler = 'none' | 'small' | 'big' | 'wing';
export type Engine = 'zippy' | 'turbo' | 'rocket';
export type Wheels = 'road' | 'mud' | 'snow';
export type Sticker = 'none' | 'star' | 'flame' | 'bolt' | 'heart' | 'paw' | 'flower';
export type Horn = 'beep' | 'honk' | 'toot' | 'quack';
export type Surface = 'tarmac' | 'dirt' | 'mud' | 'snow' | 'grass';

export interface CarConfig {
  colour: string;
  body: Body;
  spoiler: Spoiler;
  engine: Engine;
  wheels: Wheels;
  sticker: Sticker;
  number: number;
  horn: Horn;
  /** Second paint colour, for the pattern and the trim. */
  colour2?: string;
  pattern?: Pattern;
}

export const PAINTS = ['#E8443A', '#FF8A3D', '#FFC93C', '#8AC926', '#2EC4B6', '#3A86FF', '#8B5CF6', '#F2729B', '#FBFBF8', '#1F2430'];

interface Mods { speed?: number; accel?: number; grip?: number; weight?: number }

export const BODIES: Record<Body, { name: string } & Mods> = {
  racer: { name: 'Racer', speed: 1.04, accel: 1, grip: 1, weight: 1 },
  buggy: { name: 'Buggy', speed: 0.94, accel: 1.08, grip: 1.04, weight: 0.9 },
  muscle: { name: 'Muscle car', speed: 1.07, accel: 0.93, grip: 0.95, weight: 1.35 },
  bubble: { name: 'Bubble car', speed: 0.93, accel: 1.12, grip: 1.03, weight: 0.85 },
  truck: { name: 'Monster truck', speed: 0.95, accel: 0.96, grip: 1.08, weight: 1.5 },
  formula: { name: 'Formula racer', speed: 1.09, accel: 1.03, grip: 0.95, weight: 0.85 },
};
export const PATTERNS: Record<Pattern, { name: string }> = {
  none: { name: 'Plain' }, stripes: { name: 'Racing stripes' }, twotone: { name: 'Two colours' },
  flames: { name: 'Flames' }, spots: { name: 'Spots' }, checks: { name: 'Chequers' },
};
/** A second colour that looks good with the first. */
export const partner = (c: string) => (['#FBFBF8', '#FFC93C'].includes(c) ? '#1F2430' : '#FBFBF8');
export const SPOILERS: Record<Spoiler, { name: string } & Mods> = {
  none: { name: 'None', speed: 1.02, grip: 0.96 },
  small: { name: 'Small', grip: 1.02 },
  big: { name: 'Big', speed: 0.99, grip: 1.07 },
  wing: { name: 'Wing', speed: 0.98, grip: 1.11 },
};
export const ENGINES: Record<Engine, { name: string } & Mods> = {
  zippy: { name: 'Zippy', speed: 0.95, accel: 1.15 },
  turbo: { name: 'Turbo', speed: 1, accel: 1 },
  rocket: { name: 'Rocket', speed: 1.08, accel: 0.92 },
};
/** How each set of wheels copes on each surface (speed and grip). */
export const WHEELS: Record<Wheels, { name: string; on: Record<Surface, number> }> = {
  road: { name: 'Road', on: { tarmac: 1, dirt: 0.84, mud: 0.62, snow: 0.66, grass: 0.78 } },
  mud: { name: 'Mud', on: { tarmac: 0.93, dirt: 1, mud: 0.95, snow: 0.78, grass: 0.9 } },
  snow: { name: 'Snow', on: { tarmac: 0.91, dirt: 0.88, mud: 0.74, snow: 1, grass: 0.84 } },
};
export const STICKERS: Sticker[] = ['none', 'star', 'flame', 'bolt', 'heart', 'paw', 'flower'];
export const HORNS: Record<Horn, number[]> = { beep: [12, 12], honk: [-5, -5], toot: [7, 12, 7], quack: [3, 0] };

export const defaultCar = (colour = '#E8443A'): CarConfig => ({ colour, body: 'racer', spoiler: 'small', engine: 'turbo', wheels: 'road', sticker: 'star', number: 7, horn: 'beep', colour2: partner(colour), pattern: 'stripes' });

export interface CarStats { speed: number; accel: number; grip: number; weight: number }

/** Multipliers (about 0.8 to 1.2) for the car on a surface. */
export function carStats(c: CarConfig, surface: Surface = 'tarmac'): CarStats {
  const parts: Mods[] = [BODIES[c.body], SPOILERS[c.spoiler], ENGINES[c.engine]];
  const m = (k: keyof Mods) => parts.reduce((n, p) => n * (p[k] ?? 1), 1);
  const w = WHEELS[c.wheels].on[surface];
  return { speed: m('speed') * w, accel: m('accel') * (0.5 + w / 2), grip: m('grip') * w, weight: m('weight') };
}

/** 0–5 bars for the garage screen. */
export function statBars(c: CarConfig): { speed: number; zoom: number; grip: number } {
  const s = carStats(c);
  const bar = (v: number) => Math.max(1, Math.min(5, Math.round((v - 0.84) / 0.06)));
  return { speed: bar(s.speed), zoom: bar(s.accel), grip: bar(s.grip) };
}

// ---------------------------------------------------------------- carrying over the old garage

const COLOUR_NAMES: Record<string, string> = {
  red: '#E8443A', orange: '#FF8A3D', yellow: '#FFC93C', gold: '#FFC93C', green: '#8AC926', lime: '#8AC926', teal: '#2EC4B6',
  cyan: '#2EC4B6', blue: '#3A86FF', navy: '#1F3A8A', purple: '#8B5CF6', violet: '#8B5CF6', pink: '#F2729B', white: '#FBFBF8',
  black: '#1F2430', grey: '#94A3B8', gray: '#94A3B8', silver: '#CBD5E1', brown: '#A86B3C',
};
const BODY_ALIASES: Record<string, Body> = {
  racer: 'racer', race: 'racer', racing: 'racer', sport: 'racer', sports: 'racer', f1: 'formula', formula: 'formula', indy: 'formula', speedster: 'racer', kart: 'racer', gokart: 'racer', classic: 'racer', sleek: 'racer', '0': 'racer',
  buggy: 'buggy', jeep: 'buggy', offroad: 'buggy', rally: 'buggy', dune: 'buggy', '1': 'buggy',
  monster: 'truck', monstertruck: 'truck', truck: 'truck', pickup: 'truck', bigfoot: 'truck',
  bubble: 'bubble', mini: 'bubble', beetle: 'bubble', cute: 'bubble', round: 'bubble',
  muscle: 'muscle', musclecar: 'muscle', van: 'muscle', big: 'muscle', chunky: 'muscle', tank: 'muscle', limo: 'muscle', heavy: 'muscle', '2': 'muscle',
};
const SPOILER_ALIASES: Record<string, Spoiler> = {
  none: 'none', no: 'none', off: 'none', false: 'none', '0': 'none',
  small: 'small', little: 'small', low: 'small', yes: 'small', true: 'small', on: 'small', '1': 'small',
  big: 'big', large: 'big', high: 'big', tall: 'big', '2': 'big',
  wing: 'wing', huge: 'wing', giant: 'wing', mega: 'wing', race: 'wing', '3': 'wing',
};
const ENGINE_ALIASES: Record<string, Engine> = {
  zippy: 'zippy', small: 'zippy', basic: 'zippy', standard: 'zippy', normal: 'zippy', electric: 'zippy', eco: 'zippy', '1': 'zippy', '0': 'zippy',
  turbo: 'turbo', v6: 'turbo', medium: 'turbo', fast: 'turbo', sport: 'turbo', '2': 'turbo',
  rocket: 'rocket', v8: 'rocket', v12: 'rocket', jet: 'rocket', big: 'rocket', super: 'rocket', nitro: 'rocket', max: 'rocket', '3': 'rocket', '4': 'rocket',
};
const WHEEL_ALIASES: Record<string, Wheels> = {
  road: 'road', normal: 'road', standard: 'road', sport: 'road', slick: 'road', slicks: 'road', racing: 'road', '0': 'road',
  mud: 'mud', offroad: 'mud', big: 'mud', chunky: 'mud', monster: 'mud', dirt: 'mud', knobbly: 'mud', '1': 'mud',
  snow: 'snow', ice: 'snow', winter: 'snow', spiky: 'snow', studded: 'snow', '2': 'snow',
};
const STICKER_ALIASES: Record<string, Sticker> = {
  none: 'none', '': 'none', star: 'star', '⭐': 'star', '🌟': 'star', flame: 'flame', flames: 'flame', fire: 'flame', '🔥': 'flame',
  bolt: 'bolt', lightning: 'bolt', '⚡': 'bolt', heart: 'heart', love: 'heart', '❤️': 'heart', '❤': 'heart', '💖': 'heart',
  paw: 'paw', '🐾': 'paw', flower: 'flower', '🌸': 'flower', '🌼': 'flower', '🌺': 'flower',
  stripe: 'bolt', stripes: 'bolt', skull: 'star', '💀': 'star', number: 'star',
};

const key = (v: unknown) => String(v ?? '').toLowerCase().replace(/[\s_\-]/g, '');
const pick = <T extends string>(v: unknown, table: Record<string, T>, fallback: T): T => {
  if (v === undefined || v === null) return fallback;
  if (typeof v === 'boolean') return table[String(v)] ?? fallback;
  if (typeof v === 'object') { const o = v as Record<string, unknown>; return pick(o.id ?? o.name ?? o.type ?? o.level, table, fallback); }
  const raw = String(v).trim();
  return table[raw] ?? table[key(raw)] ?? fallback;
};

function colourOf(v: unknown, fallback: string): string {
  if (typeof v === 'number' && Number.isFinite(v)) return `#${Math.max(0, Math.min(0xffffff, v)).toString(16).padStart(6, '0').toUpperCase()}`;
  if (typeof v !== 'string') return fallback;
  const s = v.trim();
  if (/^#?[0-9a-f]{6}$/i.test(s)) return `#${s.replace('#', '').toUpperCase()}`;
  if (/^#?[0-9a-f]{3}$/i.test(s)) return `#${s.replace('#', '').split('').map((c) => c + c).join('').toUpperCase()}`;
  if (/^0x[0-9a-f]{6}$/i.test(s)) return `#${s.slice(2).toUpperCase()}`;
  return COLOUR_NAMES[key(s)] ?? fallback;
}

/** Turns whatever the old garage saved into a full car. Unknown values fall back to the defaults. */
export function migrateLegacyCar(raw: unknown, playerColour = '#E8443A'): CarConfig {
  const d = defaultCar(playerColour);
  if (!raw || typeof raw !== 'object') return d;
  const o = raw as Record<string, unknown>;
  const parts = (o.parts && typeof o.parts === 'object' ? o.parts : {}) as Record<string, unknown>;
  const get = (...names: string[]) => { for (const n of names) { if (o[n] !== undefined) return o[n]; if (parts[n] !== undefined) return parts[n]; } return undefined; };
  const num = Number(get('number', 'num', 'racingNumber'));
  const car: CarConfig = {
    colour: colourOf(get('colour', 'color', 'paint', 'bodyColour', 'bodyColor'), d.colour),
    body: pick(get('style', 'body', 'type', 'shape', 'model', 'bodyStyle'), BODY_ALIASES, d.body),
    spoiler: pick(get('spoiler', 'wing'), SPOILER_ALIASES, d.spoiler),
    engine: pick(get('engine', 'motor'), ENGINE_ALIASES, d.engine),
    wheels: pick(get('wheels', 'tyres', 'tires', 'wheel'), WHEEL_ALIASES, d.wheels),
    sticker: pick(get('sticker', 'decal', 'stickers'), STICKER_ALIASES, d.sticker),
    number: Number.isFinite(num) && num >= 0 && num < 100 ? Math.round(num) : d.number,
    horn: pick(get('horn'), { beep: 'beep', honk: 'honk', toot: 'toot', quack: 'quack' } as Record<string, Horn>, d.horn),
  };
  // The old garage had one colour and no patterns: keep the car looking as it did
  car.colour2 = partner(car.colour);
  car.pattern = 'none';
  return car;
}

export function isCar(v: unknown): v is CarConfig {
  if (!v || typeof v !== 'object') return false;
  const c = v as CarConfig;
  return typeof c.colour === 'string' && c.body in BODIES && c.spoiler in SPOILERS && c.engine in ENGINES && c.wheels in WHEELS;
}
