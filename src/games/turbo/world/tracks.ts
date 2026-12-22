/**
 * Turbo Town circuits: the ten tracks as data. Each track is a closed loop of
 * control points (metres; x east, z south, optional height), with:
 *  - three layouts: short (a cut-through replaces part of the loop),
 *    standard (the full loop) and long (an extension loop is added);
 *  - secret shortcuts that are found once and then unlocked for good, each
 *    with a boost pad;
 *  - start/finish across the track at point 0, grid behind it, pit lane
 *    alongside the start straight, grandstands, fences all round;
 *  - weather the track can have.
 * The blueprints, the 3D track builder and (later) the race logic all read this.
 */

export type Pt = [number, number, number?];
/** Run-off width outside the kerbs, in metres, before the fence. */
export const RUN = 9;
export type Weather = 'sun' | 'cloudy' | 'rain' | 'heavyrain' | 'fog' | 'wind' | 'snow' | 'night' | 'evening' | 'space';
export type Theme = 'meadow' | 'harbour' | 'forest' | 'desert' | 'snow' | 'volcano' | 'city' | 'jungle' | 'farm' | 'space';
export type Layout = 'short' | 'standard' | 'long';

/** A path that leaves the loop after point `from` and rejoins at point `to` (0 = back at the start). */
export interface Branch { from: number; via: Pt[]; to: number; name: string }

export interface TrackDef {
  id: string; name: string; theme: Theme; blurb: string;
  difficulty: 1 | 2 | 3; laps: number; width: number;
  /** What earns the third star here (race/challenge.ts watches for it). */
  challenge: string;
  weather: Weather[];
  /** The standard loop; point 0 is the start/finish line, driven in list order. */
  loop: Pt[];
  short: Branch; long: Branch;
  secrets: Branch[];
  /** Grandstands: at a fraction of the standard lap, on the outside or inside. */
  stands: { at: number; side: 'out' | 'in'; len: number }[];
  /** Boost pads and jumps on the standard loop (fractions of the lap). */
  boosts: number[]; jumps: number[];
  /** Where the track sits in the world (metres from the town centre) and how it's reached. */
  world: { x: number; z: number; gate: 'road' | 'launchpad' };
  /** A map point where the second pass goes over a bridge (figure-of-eight tracks). */
  bridgeAt?: [number, number];
  /** Which side of the start straight the pit lane is on (default inside). */
  pitSide?: 'in' | 'out';
  /** Half the pit lane's length in metres (default 60). */
  pitHalf?: number;
}

export const TRACKS: TrackDef[] = [
  {
    id: 'sunny', name: 'Sunny Speedway', theme: 'meadow', difficulty: 1, laps: 3, width: 16,
    challenge: 'Drive over every boost pad, every lap',
    blurb: 'The home circuit next to town. Wide, friendly and fast.',
    weather: ['sun', 'cloudy', 'evening'],
    loop: [[0, -60], [60, -60], [100, -40], [112, 0], [92, 45], [40, 60], [0, 42], [-40, 60], [-92, 45], [-112, 0], [-100, -40], [-60, -60]],
    short: { from: 2, via: [[40, 6], [-40, 6]], to: 10, name: 'Infield cut' },
    long: { from: 5, via: [[45, 100], [0, 118], [-45, 100]], to: 7, name: 'Hill loop' },
    secrets: [{ from: 9, via: [[-82, -28]], to: 11, name: 'Hedge gap' }],
    stands: [{ at: 0.0, side: 'out', len: 70 }, { at: 0.27, side: 'out', len: 40 }],
    boosts: [0.18, 0.62], jumps: [],
    world: { x: 0, z: -260, gate: 'road' },
  },
  {
    id: 'harbour', name: 'Harbour Loop', theme: 'harbour', difficulty: 1, laps: 3, width: 14,
    challenge: 'Finish without touching the fence',
    blurb: 'Along the docks and out on the pier. Watch the sea spray.',
    weather: ['wind', 'cloudy', 'rain', 'evening'],
    loop: [[0, -65], [70, -65], [115, -55], [125, -15], [95, 10], [112, 45], [70, 70], [20, 55], [-20, 75], [-75, 70], [-110, 35], [-95, 0], [-115, -40], [-70, -65]],
    short: { from: 4, via: [[40, 12], [-40, 8]], to: 11, name: 'Drawbridge' },
    long: { from: 1, via: [[90, -100], [125, -112], [150, -82]], to: 2, name: 'Pier run' },
    secrets: [{ from: 7, via: [[-25, 52]], to: 9, name: 'Warehouse' }],
    stands: [{ at: 0.0, side: 'out', len: 60 }, { at: 0.55, side: 'out', len: 40 }],
    boosts: [0.3, 0.75], jumps: [0.45],
    world: { x: 300, z: -200, gate: 'road' },
  },
  {
    id: 'pinewood', name: 'Pinewood Rally', theme: 'forest', difficulty: 2, laps: 3, width: 13,
    challenge: 'Drift for 3 seconds in one go',
    blurb: 'Twisty forest roads, muddy corners and tall pine trees.',
    weather: ['rain', 'fog', 'cloudy'],
    loop: [[0, -70], [60, -70], [100, -55], [95, -20], [55, -5], [70, 30], [110, 45], [95, 80], [40, 75], [10, 40], [-30, 60], [-75, 80], [-110, 50], [-90, 15], [-115, -25], [-80, -65], [-40, -72]],
    short: { from: 4, via: [[0, 2], [-50, 8]], to: 13, name: 'Logging road' },
    long: { from: 11, via: [[-82, 118], [-132, 110], [-148, 70]], to: 12, name: 'Ridge loop' },
    secrets: [{ from: 3, via: [[86, 6]], to: 5, name: 'Mud trail' }, { from: 9, via: [[-12, 66]], to: 11, name: 'Fallen log' }],
    stands: [{ at: 0.0, side: 'out', len: 55 }],
    boosts: [0.12, 0.58], jumps: [0.36, 0.8],
    world: { x: 420, z: 60, gate: 'road' },
  },
  {
    id: 'dunes', name: 'Sandy Dunes', theme: 'desert', difficulty: 2, laps: 3, width: 15,
    challenge: 'Win by 2 seconds',
    blurb: 'Big sweeping bends and dune jumps under a hot sun.',
    weather: ['sun', 'wind', 'evening'],
    loop: [[0, -70], [80, -70], [125, -30], [115, 30], [70, 60], [20, 40], [-20, 75], [-80, 80], [-120, 40], [-100, 0], [-125, -40], [-70, -70]],
    short: { from: 3, via: [[40, 2], [-30, -2]], to: 9, name: 'Oasis cut' },
    long: { from: 6, via: [[-18, 118], [-60, 130], [-98, 112]], to: 7, name: 'Canyon run' },
    secrets: [{ from: 4, via: [[25, 78]], to: 6, name: 'Dune jump' }],
    stands: [{ at: 0.0, side: 'out', len: 60 }],
    boosts: [0.22, 0.7], jumps: [0.4, 0.55, 0.85],
    world: { x: 330, z: 330, gate: 'road' },
  },
  {
    id: 'frosty', name: 'Frosty Peaks', theme: 'snow', difficulty: 3, laps: 3, width: 13,
    challenge: 'Finish in the snow',
    blurb: 'A figure of eight over a snowy bridge. Icy patches!',
    weather: ['snow', 'fog', 'sun'],
    loop: [[80, -72], [118, -62], [138, -22], [128, 24], [92, 56], [46, 46], [16, 16], [-16, -16], [-46, -46], [-92, -56], [-128, -24], [-138, 22], [-118, 58], [-72, 68], [-36, 42], [-14, 16], [16, -16], [40, -58]],
    short: { from: 4, via: [[62, 6]], to: 17, name: 'Valley loop' },
    long: { from: 9, via: [[-118, -92], [-168, -66], [-174, -12]], to: 11, name: 'Glacier' },
    secrets: [{ from: 2, via: [[112, 18]], to: 4, name: 'Ice cave' }],
    stands: [{ at: 0.6, side: 'in', len: 50 }],
    boosts: [0.25, 0.68], jumps: [0.5],
    world: { x: 0, z: 440, gate: 'road' }, bridgeAt: [0, 0], pitSide: 'out', pitHalf: 34,
  },
  {
    id: 'volcano', name: 'Volcano Valley', theme: 'volcano', difficulty: 3, laps: 3, width: 14,
    challenge: 'Fill up 3 boost bars',
    blurb: 'Round a rumbling volcano. Glowing lava, dark rocks.',
    weather: ['night', 'fog', 'sun'],
    loop: [[0, -80], [70, -75], [115, -40], [105, 0], [125, 40], [85, 80], [30, 70], [0, 95], [-40, 70], [-95, 80], [-120, 35], [-100, -5], [-120, -45], [-70, -78]],
    short: { from: 3, via: [[50, -6], [0, -30], [-50, -6]], to: 11, name: 'Lava bridge' },
    long: { from: 5, via: [[100, 122], [52, 135], [18, 112]], to: 6, name: 'Crater rim' },
    secrets: [{ from: 9, via: [[-102, 56]], to: 10, name: 'Lava tube' }],
    stands: [{ at: 0.0, side: 'out', len: 55 }],
    boosts: [0.15, 0.5, 0.78], jumps: [0.35],
    world: { x: -330, z: 330, gate: 'road' },
  },
  {
    id: 'brickcity', name: 'Brick City Circuit', theme: 'city', difficulty: 2, laps: 3, width: 14,
    challenge: 'Win at night',
    blurb: 'A street race between giant toy-brick towers. Lights at night.',
    weather: ['night', 'rain', 'sun'],
    loop: [[0, -70], [85, -70], [100, -55], [100, -15], [85, 0], [45, 0], [30, 15], [30, 60], [15, 75], [-60, 75], [-75, 60], [-75, 22], [-100, 8], [-112, -22], [-100, -55], [-80, -70]],
    short: { from: 5, via: [[-15, -6], [-60, -2]], to: 12, name: 'Main street' },
    long: { from: 9, via: [[-70, 112], [-118, 106], [-120, 66]], to: 10, name: 'Park lane' },
    secrets: [{ from: 6, via: [[8, 40]], to: 8, name: 'Back alley' }],
    stands: [{ at: 0.0, side: 'out', len: 60 }, { at: 0.45, side: 'out', len: 35 }],
    boosts: [0.2, 0.66], jumps: [],
    world: { x: -420, z: 60, gate: 'road' },
  },
  {
    id: 'jungle', name: 'Jungle Falls', theme: 'jungle', difficulty: 2, laps: 3, width: 13,
    challenge: 'Splash through 10 puddles in the storm',
    blurb: 'Through the jungle, past a roaring waterfall.',
    weather: ['heavyrain', 'cloudy', 'sun'],
    loop: [[0, -75], [65, -75], [110, -50], [100, -10], [130, 25], [110, 65], [60, 55], [35, 85], [-15, 70], [-35, 30], [-70, 55], [-115, 40], [-110, 0], [-125, -40], [-75, -75]],
    short: { from: 3, via: [[40, -4], [-30, 6]], to: 12, name: 'River ford' },
    long: { from: 7, via: [[42, 126], [0, 138], [-30, 110]], to: 8, name: 'Temple loop' },
    secrets: [{ from: 6, via: [[14, 56]], to: 8, name: 'Behind the falls' }],
    stands: [{ at: 0.0, side: 'out', len: 50 }],
    boosts: [0.28, 0.72], jumps: [0.45],
    world: { x: -330, z: -200, gate: 'road' },
  },
  {
    id: 'meadows', name: 'Windmill Meadows', theme: 'farm', difficulty: 1, laps: 2, width: 17,
    challenge: 'Win the race',
    blurb: 'Gentle farm roads, windmills and fields. Great for beginners.',
    weather: ['sun', 'wind', 'cloudy', 'evening'],
    loop: [[0, -60], [70, -60], [110, -30], [110, 20], [80, 55], [30, 55], [0, 32], [-30, 55], [-80, 55], [-110, 20], [-110, -30], [-70, -60]],
    short: { from: 2, via: [[40, 2], [-40, 2]], to: 10, name: 'Farm track' },
    long: { from: 5, via: [[34, 96], [0, 104], [-34, 96]], to: 7, name: 'Orchard loop' },
    secrets: [{ from: 3, via: [[82, 34]], to: 5, name: 'Through the barn' }],
    stands: [{ at: 0.0, side: 'out', len: 50 }],
    boosts: [0.25, 0.75], jumps: [],
    world: { x: -200, z: -470, gate: 'road' },
  },
  {
    id: 'starlight', name: 'Starlight Ribbon', theme: 'space', difficulty: 3, laps: 3, width: 14,
    challenge: 'Win on the long track',
    blurb: 'A rainbow ribbon through space, looping round the planets.',
    weather: ['space'],
    loop: [[0, -80, 0], [80, -80, 4], [130, -40, 14], [110, 20, 26], [140, 70, 16], [90, 110, 6], [30, 85, 20], [-20, 120, 32], [-80, 100, 22], [-130, 60, 10], [-100, 10, 2], [-140, -40, 10], [-80, -85, 4]],
    short: { from: 3, via: [[40, 10, 30], [-40, 20, 18]], to: 10, name: 'Comet jump' },
    long: { from: 7, via: [[-10, 165, 40], [-60, 180, 34], [-100, 150, 26]], to: 8, name: 'Ring planet loop' },
    secrets: [{ from: 4, via: [[106, 84, 12]], to: 5, name: 'Asteroid hop' }, { from: 11, via: [[-104, -54, 6]], to: 12, name: 'Star gate' }],
    stands: [{ at: 0.0, side: 'out', len: 50 }],
    boosts: [0.1, 0.3, 0.55, 0.8], jumps: [0.42],
    world: { x: 0, z: 0, gate: 'launchpad' },
  },
];

/** The control points for a layout, in driving order, starting at the line. */
export function layoutPoints(t: TrackDef, layout: Layout): Pt[] {
  const b = layout === 'short' ? t.short : layout === 'long' ? t.long : null;
  return b ? splice(t.loop, b) : t.loop.slice();
}

/** The loop with the section after `from` (up to `to`) replaced by the branch. */
export function splice(loop: Pt[], b: Branch): Pt[] {
  const head = loop.slice(0, b.from + 1);
  const tail = b.to === 0 ? [] : loop.slice(b.to);
  return [...head, ...b.via, ...tail];
}

/** An open path for a shortcut: from its loop point, through its via points, to its rejoin point. */
export function branchPath(loop: Pt[], b: Branch): Pt[] {
  return [loop[b.from], ...b.via, loop[b.to % loop.length]];
}

// ---------------------------------------------------------------- sampling (no three.js needed)

export interface Sample { x: number; z: number; h: number; tx: number; tz: number; s: number; seg: number }

function cr(p0: number, p1: number, p2: number, p3: number, t: number): number {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * p1 + (-p0 + p2) * t + (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 + (-p0 + 3 * p1 - 3 * p2 + p3) * t3);
}

/** Sample a smooth curve through the points every ~`step` metres (closed loop or open path). */
export function sampleCurve(pts: Pt[], closed: boolean, step = 2): Sample[] {
  const n = pts.length;
  const at = (i: number): Pt => closed ? pts[((i % n) + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  const raw: [number, number, number][] = []; const segOf: number[] = [];
  const segs = closed ? n : n - 1;
  for (let i = 0; i < segs; i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
    const len = Math.hypot(c[0] - b[0], c[1] - b[1]);
    const k = Math.max(4, Math.ceil(len / step));
    for (let j = 0; j < k; j++) {
      const t = j / k;
      raw.push([cr(a[0], b[0], c[0], d[0], t), cr(a[1], b[1], c[1], d[1], t), cr(a[2] ?? 0, b[2] ?? 0, c[2] ?? 0, d[2] ?? 0, t)]); segOf.push(i);
    }
  }
  if (!closed) { const e = at(n - 1); raw.push([e[0], e[1], e[2] ?? 0]); segOf.push(n - 1); }
  const out: Sample[] = [];
  let s = 0;
  for (let i = 0; i < raw.length; i++) {
    const p = raw[i];
    const q = raw[closed ? (i + 1) % raw.length : Math.min(raw.length - 1, i + 1)];
    const r = raw[closed ? (i - 1 + raw.length) % raw.length : Math.max(0, i - 1)];
    let tx = q[0] - r[0], tz = q[1] - r[1]; const l = Math.hypot(tx, tz) || 1; tx /= l; tz /= l;
    if (i > 0) s += Math.hypot(p[0] - raw[i - 1][0], p[1] - raw[i - 1][1]);
    out.push({ x: p[0], z: p[1], h: p[2], tx, tz, s, seg: segOf[i] });
  }
  return out;
}

export function curveLength(samples: Sample[], closed: boolean): number {
  const a = samples[samples.length - 1], b = samples[0];
  return a.s + (closed ? Math.hypot(a.x - b.x, a.z - b.z) : 0);
}

/** The sample nearest a fraction of the way round. */
export function atFraction(samples: Sample[], f: number, total: number): Sample {
  const s = ((f % 1) + 1) % 1 * total;
  let lo = 0, hi = samples.length - 1;
  while (lo < hi) { const m = (lo + hi + 1) >> 1; if (samples[m].s <= s) lo = m; else hi = m - 1; }
  return samples[lo];
}

/** +1 if the loop runs anticlockwise on the map (z south), -1 if clockwise. */
export function winding(pts: Pt[]): number {
  let a = 0;
  for (let i = 0; i < pts.length; i++) { const p = pts[i], q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }
  return a > 0 ? 1 : -1;
}

/** Lap lengths in metres for each layout. */
export function lengths(t: TrackDef): Record<Layout, number> {
  const L = (l: Layout) => Math.round(curveLength(sampleCurve(layoutPoints(t, l), true), true));
  return { short: L('short'), standard: L('standard'), long: L('long') };
}
