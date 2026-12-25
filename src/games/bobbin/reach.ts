/**
 * The level validator. Starting from the start, try every kind of jump and
 * glide with Bobbin's real physics and build a graph of where Bobbin can
 * stand. Then check that every Dragon Coin, Story Page, Button, secret,
 * Clue Stone and the bell can be reached, that no spot traps Bobbin (the
 * bell can be reached from everywhere Bobbin can stand), and that spools
 * are never more than a minute apart.
 *
 * Baddies are ignored. Moving platforms count as ledges along their whole
 * path (a leaf all the way down its drift). Wind gusts lift a gliding Bobbin
 * just as they do in the game; a chimney puff counts as always blowing, since a child can wait for it. The learning bridge counts as built. The wall scamper is only
 * taught in World 3, so before then it is turned off here: no level may need it.
 */
import type { LevelData, Pt } from './levels';
import { worldNo } from './worlds';
import { B, BOBBIN_FEEL, isOneWay, isPretend, isSolid, newHero, PUFF_BOUNCE, PUFF_HELD, RIDE_SPEED, rideBody, rideDir, ridePoint, SOCK_BOUNCE, stepHero, tileAt, type Feel, type Grid, type Hero } from './physics';

const key = (x: number, y: number) => y * 10000 + x;
/** Not a place to stand: a point along a washing line or rainbow (in twentieths), or a sock on one. */
const RIDE = 1e9, STEPS = 20;
const rideKey = (i: number, k: number) => RIDE + i * 1000 + k;
const sockKey = (i: number, k: number) => RIDE + i * 1000 + 500 + k;
const unkey = (k: number): [number, number] => [k % 10000, Math.floor(k / 10000)];

export interface ReachResult {
  stand: Set<number>;
  touched: Set<number>;
  /** Stand spot to the stand spots it can get to. */
  edges: Map<number, Set<number>>;
  exits: Set<string>;
  reaches(x: number, y: number): boolean;
}

/** The grid as the validator sees it: secret walls open, bridges built, platform paths as ledges. */
export function checkerGrid(d: LevelData, helpers: boolean): Grid {
  const g: Grid = { w: d.grid.w, h: d.grid.h, t: d.grid.t.slice() };
  const put = (x: number, y: number, t: B) => { if (x >= 0 && x < g.w && y >= 0 && y < g.h && tileAt(g, x, y) === B.Empty) g.t[y * g.w + x] = t; };
  for (let i = 0; i < g.t.length; i++) if (isPretend(g.t[i] as B)) g.t[i] = B.Empty;
  if (helpers) for (const [x, y] of d.helpers) put(x, y, B.Ledge);
  for (const b of d.bridges) for (let x = b.x; x < b.x + b.w; x++) g.t[b.y * g.w + x] = B.Wood;
  for (const s of d.stairs) for (const [x, y] of s.cells) put(x, y, B.Cloud);
  for (const p of d.platforms) {
    if (p.kind === 'snail') for (let x = p.x; x < p.x + p.range + p.w; x++) put(x, p.y, B.Ledge);
    // A leaf can be ridden down to any height on its way
    if (p.kind === 'leaf') for (let y = p.y; y <= p.y + p.range; y++) for (let x = p.x; x < p.x + p.w; x++) put(x, y, B.Ledge);
    if (p.kind === 'sail' || p.kind === 'vane' || p.kind === 'hand') for (let a = 0; a < 64; a++) {
      const th = (a / 64) * Math.PI * 2;
      const px = p.cx! + Math.cos(th) * p.r!, py = p.cy! + Math.sin(th) * p.r!;
      for (let x = Math.floor(px - p.w / 2); x < Math.floor(px - p.w / 2) + p.w; x++) put(x, Math.floor(py), B.Ledge);
    }
  }
  return g;
}

interface Pattern { dir: number; jump: number; run: boolean; release: number; delay: number; glide: boolean; /** Let go this long after meeting a wall in the air. */ push?: number }
const PATTERNS: Pattern[] = [];
for (const dir of [-1, 0, 1]) for (const jump of [0, 0.1, 0.22, 9]) for (const run of dir ? [false, true] : [false]) for (const release of dir ? [9, 0.3, 0.55, 1] : [9]) for (const delay of dir && !run ? [0, 0.2, 0.45] : [0]) for (const glide of jump > 0 && jump < 9 ? [false, true] : [false]) {
  if (!dir && !jump) continue;
  if (delay && release < 9) continue;
  PATTERNS.push({ dir, jump, run, release, delay, glide });
}
// Walk off a ledge and glide
for (const dir of [-1, 1]) PATTERNS.push({ dir, jump: 0, run: false, release: 9, delay: 0, glide: true });

// Run into a wall, from the ground or off a jump, and keep pushing: up it Bobbin scampers
const SCAMPERS: Pattern[] = [];
for (const dir of [-1, 1]) for (const jump of [0, 0.1, 9]) for (const push of [0.15, 0.28, 0.4]) for (const run of [false, true]) SCAMPERS.push({ dir, jump, run, release: 9, delay: 0, glide: false, push });

// Off a ride: fall or glide either way
const LETGO: Pattern[] = [];
for (const dir of [-1, 0, 1]) for (const glide of [false, true]) LETGO.push({ dir, jump: 0, run: false, release: 9, delay: 0, glide });

export function reach(d: LevelData, o: { helpers?: boolean; feel?: Feel } = {}): ReachResult {
  const feel = o.feel ?? BOBBIN_FEEL;
  const noScamper = worldNo(d.id) < 3, patterns = noScamper ? PATTERNS : [...PATTERNS, ...SCAMPERS];
  const g = checkerGrid(d, !!o.helpers);
  const stand = new Set<number>();
  const touched = new Set<number>();
  const edges = new Map<number, Set<number>>();
  const exits = new Set<string>();
  const hasSeed = d.items.some((i) => i.kind === 'seed');
  const springs = new Set(hasSeed ? d.plantSpots.map((p) => key(p.x, p.y)) : []);
  const berries = new Set(d.items.filter((i) => i.kind === 'berry').map((p) => key(p.x, p.y)));
  const doorAt = new Map(d.doors.map((dr) => [key(dr.x, dr.y), dr]));
  const canStand = (x: number, y: number) => {
    const below = tileAt(g, x, y + 1);
    return y >= 0 && y < g.h - 1 && !isSolid(tileAt(g, x, y)) && tileAt(g, x, y) !== B.Pond && (isSolid(below) || isOneWay(below));
  };
  const queue: number[] = [];
  const link = (from: number | null, x: number, y: number) => {
    if (!canStand(x, y)) return;
    const k = key(x, y);
    if (from !== null) { let s = edges.get(from); if (!s) edges.set(from, (s = new Set())); s.add(k); }
    if (stand.has(k)) return;
    stand.add(k);
    queue.push(k);
  };
  link(null, d.start.x, d.start.y);
  const DT = 1 / 60;
  /** A ride can be let go of anywhere, and a sock always throws Bobbin up. */
  const node = (from: number, k: number) => {
    let s = edges.get(from); if (!s) edges.set(from, (s = new Set())); s.add(k);
    if (!seen.has(k)) { seen.add(k); queue.push(k); }
  };
  const seen = new Set<number>();
  /** `spring`: thrown up at this speed. `set`: anything else about how it starts. */
  const fly = (from: number, sx: number, sy: number, p: Pattern, spring: number, bubble: boolean, set?: (h: Hero) => void) => {
    const h = newHero(sx, sy);
    h.onGround = true;
    if (p.run) h.vx = p.dir * feel.maxRun;
    if (spring) { h.vy = -spring; h.onGround = false; }
    set?.(h);
    if (bubble) { h.bubble = 5; h.onGround = false; }
    let t = 0, left = false, pushed = 0;
    for (let i = 0; i < 420; i++) {
      const jumpHeld = t < p.jump || (p.glide && t > p.jump + 0.05);
      const r = stepHero(h, { x: t < p.release && t >= p.delay && (!p.push || pushed < p.push) ? p.dir : 0, jumpHeld, jumpPressed: i === 0 && p.jump > 0 && !spring && !bubble && !set }, g, DT, { feel, noScamper, gusts: d.gusts, rides: d.rides });
      if (r.scampered) pushed += DT;
      t += DT;
      if (h.y > g.h + 1) return;
      const y0 = Math.floor(h.y), y1 = Math.floor(h.y + h.h - 0.01);
      if (tileAt(g, Math.floor(h.x + h.w / 2), Math.floor(h.y + h.h - 0.25)) === B.Pond) return;
      for (let yy = y0; yy <= y1; yy++) for (const xx of [Math.floor(h.x), Math.floor(h.x + h.w - 0.01)]) touched.add(key(xx, yy));
      if (r.ride === 'on') { node(from, rideKey(r.i!, Math.round(h.ride!.t * STEPS))); return; }
      if (r.ride === 'sock') { const at = d.rides[r.i!], cx = h.x + h.w / 2; node(from, sockKey(r.i!, at.socks.reduce((b, s, n) => (Math.abs(ridePoint(at, s).x - cx) < Math.abs(ridePoint(at, at.socks[b]).x - cx) ? n : b), 0))); return; }
      if (r.ride === 'puff') { link(from, r.landedOn![0], r.landedOn![1] - 1); return; }
      if (!h.onGround) left = true;
      if (h.onGround && (left || i > 2)) { link(from, Math.floor(h.x + h.w / 2), Math.round(h.y + h.h) - 1); return; }
    }
  };
  while (queue.length) {
    const k = queue.shift()!;
    if (k >= RIDE) {
      const i = Math.floor((k - RIDE) / 1000), n = (k - RIDE) % 1000, ride = d.rides[i];
      if (n >= 500) {
        const at = ridePoint(ride, ride.socks[n - 500]);
        for (const p of patterns) if (p.jump === 0) fly(k, 0, 0, p, SOCK_BOUNCE, false, (h) => { h.x = at.x - h.w / 2; h.y = at.y - h.h; h.rideCool = 0.35; });
        continue;
      }
      const dir = rideDir(ride), way = Math.sign(ride.x2 - ride.x) * dir, v = RIDE_SPEED[ride.kind], at = rideBody(ride, n / STEPS);
      for (const [dx, dy] of [[0, 0], [0.6, 0], [0, 0.8], [0.6, 0.8]]) touched.add(key(Math.floor(at.x + dx), Math.floor(at.y + dy)));
      const end = n + dir <= 0 || n + dir >= STEPS;
      if (!end) node(k, rideKey(i, n + dir));
      const off = (vx: number, vy: number) => { for (const p of LETGO) fly(k, 0, 0, p, 0, false, (h) => { h.x = at.x; h.y = at.y; h.vx = vx * way; h.vy = vy; h.onGround = false; h.rideCool = 0.35; }); };
      if (end) off(v, 0);
      if (n % 2 === 0) off(ride.kind === 'line' ? v * 0.6 : v, ride.kind === 'line' ? -10 : -14);
      continue;
    }
    const [sx, sy] = unkey(k);
    touched.add(key(sx, sy)); touched.add(key(sx, sy - 1));
    if (tileAt(g, sx, sy + 1) === B.Puff) {
      // A bouncy cloud: nothing to stand on, just up again
      for (const p of patterns) if (p.jump === 0) for (const v of [PUFF_BOUNCE, PUFF_HELD]) fly(k, sx, sy, p, v, false);
      continue;
    }
    for (const dx of [-1, 1]) {
      if (isSolid(tileAt(g, sx + dx, sy)) || isSolid(tileAt(g, sx + dx, sy - 1))) continue;
      if (canStand(sx + dx, sy)) link(k, sx + dx, sy);
    }
    const door = doorAt.get(k);
    if (door?.exit) exits.add(door.exit);
    if (door?.to) { const t = d.doors.find((x) => x.id === door.to)!; link(k, t.x, t.y); }
    const spring = springs.has(k), bubble = berries.has(k);
    for (const p of patterns) {
      fly(k, sx, sy, p, 0, false);
      if (spring && p.jump === 0) fly(k, sx, sy, p, feel.bloomSpeed, false);
      if (bubble && p.jump === 0 && !p.glide) fly(k, sx, sy, p, 0, true);
    }
    if (bubble) fly(k, sx, sy, { dir: 0, jump: 0, run: false, release: 0, delay: 0, glide: false }, 0, true);
  }
  return { stand, touched, edges, exits, reaches: (x, y) => touched.has(key(x, y)) };
}

export interface Problem { what: string; at?: Pt }

/** Everything wrong with a level (an empty list means it is fine). */
export function validateLevel(d: LevelData, o: { helpers?: boolean } = {}): Problem[] {
  const out: Problem[] = [];
  if (d.platforms.some((p) => p.kind === 'cart')) return out; // the hay cart ride is checked by a bot in the tests
  const r = reach(d, o);
  const need = (what: string, at: Pt) => { if (!r.reaches(at.x, at.y)) out.push({ what, at }); };
  if (!d.bell) out.push({ what: 'no bell' }); else need('bell', d.bell);
  d.coins.forEach((c) => need(`Dragon Coin ${c.i + 1}`, c));
  if (d.page) need('Story Page', d.page);
  d.buttons.forEach((b) => need('Button', b));
  d.items.forEach((i) => need(i.kind, i));
  d.lanterns.forEach((l) => need('lantern', l));
  d.clues.filter((c) => c.kind === 'stone').forEach((c) => need(`Clue Stone ${c.id}`, c));
  for (const s of d.secrets) {
    let found = false;
    for (let y = s.y; y < s.y + s.h && !found; y++) for (let x = s.x; x < s.x + s.w && !found; x++) if (r.reaches(x, y)) found = true;
    if (!found) out.push({ what: `secret ${s.id}`, at: s });
    if (!s.clues.length) out.push({ what: `secret ${s.id} has no clue`, at: s });
  }
  for (const dr of d.doors) if (dr.exit && !r.exits.has(dr.exit)) out.push({ what: `secret exit to ${dr.exit}`, at: dr });
  // No traps: from every spot Bobbin can stand, the bell can still be reached
  if (d.bell) {
    const goal = new Set<number>();
    for (const k of r.stand) { const [x, y] = unkey(k); if (Math.abs(x - d.bell.x) <= 1 && Math.abs(y - d.bell.y) <= 1) goal.add(k); }
    const back = new Map<number, number[]>();
    for (const [a, bs] of r.edges) for (const b of bs) { let l = back.get(b); if (!l) back.set(b, (l = [])); l.push(a); }
    const ok = new Set(goal);
    const q = [...goal];
    while (q.length) { const k = q.pop()!; for (const a of back.get(k) ?? []) if (!ok.has(a)) { ok.add(a); q.push(a); } }
    for (const k of r.stand) if (!ok.has(k)) { const [x, y] = unkey(k); out.push({ what: 'a spot that traps Bobbin', at: { x, y } }); break; }
  }
  // Spools no more than a minute apart, at a gentle half-speed walk
  const xs = [d.start.x, ...d.spools.map((s) => s.x), ...(d.bell ? [d.bell.x] : [])].sort((a, b) => a - b);
  for (let i = 1; i < xs.length; i++) if ((xs[i] - xs[i - 1]) / (BOBBIN_FEEL.maxRun * 0.5) > 60) out.push({ what: 'spools more than a minute apart', at: { x: xs[i], y: 0 } });
  return out;
}
