/**
 * Bobbin and the Moonscale Door: tiles, collision and Bobbin's movement.
 * Hand-written 2D platformer physics with no drawing, so the level
 * validator and the tests use exactly the same rules as the game.
 *
 * Units are tiles. x grows to the right, y grows downwards.
 */

export enum B {
  Empty = 0,
  /** Grassy earth (drawn with a grass top where open to the sky). */
  Ground = 1,
  /** Deep earth, for burrows and the underground. */
  Dirt = 2,
  /** A hay bale. */
  Hay = 3,
  /** Wooden plank or crate. */
  Wood = 4,
  /** A wooden shelf: jump up through it, stand on top. */
  Ledge = 5,
  /** A cloud: jump up through it, stand on top. */
  Cloud = 6,
  /** A hay bale with a crack: looks solid, but you can walk into it. */
  CrackHay = 7,
  /** A curtain of roots: looks solid, but you can walk into it. */
  Roots = 8,
  /** Pond water: falling in sends Bobbin back to the last spool. */
  Pond = 9,
  /** A puddle on the ground: looks like water, but you drop straight through. */
  Puddle = 10,
  /** Mossy stone. */
  Stone = 11,
  /** Painted roof tiles, terracotta. */
  Roof = 12,
  /** A brick chimney with a cream cap. */
  Chimney = 13,
  /** A window sill with a flower box: jump up through it. */
  Sill = 14,
  /** A thin steel gutter: jump up through it. */
  Gutter = 15,
  /** Blue-grey roof slates. */
  Slate = 16,
  /** A brick wall. */
  Brick = 17,
  /** A bouncy cloud: land on it to boing. */
  Puff = 18,
}
export const LAST_TILE = B.Puff;

export const TILE_NAMES: Record<B, string> = {
  [B.Empty]: 'empty', [B.Ground]: 'ground', [B.Dirt]: 'dirt', [B.Hay]: 'hay', [B.Wood]: 'wood', [B.Ledge]: 'ledge', [B.Cloud]: 'cloud',
  [B.CrackHay]: 'crackhay', [B.Roots]: 'roots', [B.Pond]: 'pond', [B.Puddle]: 'puddle', [B.Stone]: 'stone',
  [B.Roof]: 'roof', [B.Chimney]: 'chimney', [B.Sill]: 'sill', [B.Gutter]: 'gutter', [B.Slate]: 'slate', [B.Brick]: 'brick', [B.Puff]: 'puff',
};

export interface Grid { w: number; h: number; t: Uint8Array }

export const tileAt = (g: Grid, x: number, y: number): B => {
  if (x < 0 || x >= g.w) return B.Stone; // the ends of a level are walls
  if (y < 0 || y >= g.h) return B.Empty;
  return g.t[y * g.w + x] as B;
};

export const setTile = (g: Grid, x: number, y: number, t: B): void => {
  if (x >= 0 && x < g.w && y >= 0 && y < g.h) g.t[y * g.w + x] = t;
};

export const isSolid = (t: B): boolean => t === B.Ground || t === B.Dirt || t === B.Hay || t === B.Wood || t === B.Stone
  || t === B.Roof || t === B.Chimney || t === B.Slate || t === B.Brick;
export const isOneWay = (t: B): boolean => t === B.Ledge || t === B.Cloud || t === B.Sill || t === B.Gutter || t === B.Puff;
/** Tiles that look solid but are not: the secret walls. */
export const isPretend = (t: B): boolean => t === B.CrackHay || t === B.Roots || t === B.Puddle;
const standable = (t: B): boolean => isSolid(t) || isOneWay(t);

export interface Box { x: number; y: number; w: number; h: number }
export interface Body extends Box { vx: number; vy: number; onGround: boolean }

export interface MoveResult {
  hitWall: -1 | 0 | 1;
  hitHead: boolean;
  /** The tile stood on after the move. */
  landedOn: [number, number] | null;
}

const EPS = 1e-4;

/**
 * Move a body by its velocity, stopping at solid tiles. One-way tiles hold a
 * body that was above them. `extraFloor` lets moving platforms join in: it
 * returns the top y if the body's feet cross one this step.
 */
export function moveBody(b: Body, g: Grid, dt: number, extraFloor?: (b: Body, prevBottom: number) => number | null, dropping = false): MoveResult {
  const res: MoveResult = { hitWall: 0, hitHead: false, landedOn: null };
  b.x += b.vx * dt;
  const top = Math.floor(b.y + EPS), bottom = Math.floor(b.y + b.h - EPS);
  if (b.vx > 0) {
    const col = Math.floor(b.x + b.w - EPS);
    for (let r = top; r <= bottom; r++) if (isSolid(tileAt(g, col, r))) { b.x = col - b.w; b.vx = 0; res.hitWall = 1; break; }
  } else if (b.vx < 0) {
    const col = Math.floor(b.x + EPS);
    for (let r = top; r <= bottom; r++) if (isSolid(tileAt(g, col, r))) { b.x = col + 1; b.vx = 0; res.hitWall = -1; break; }
  }
  const prevBottom = b.y + b.h;
  b.y += b.vy * dt;
  const left = Math.floor(b.x + EPS), right = Math.floor(b.x + b.w - EPS);
  b.onGround = false;
  if (b.vy >= 0) {
    const row = Math.floor(b.y + b.h - EPS);
    for (let c = left; c <= right; c++) {
      const t = tileAt(g, c, row);
      if (isSolid(t) || (!dropping && isOneWay(t) && prevBottom <= row + EPS * 10)) {
        b.y = row - b.h; b.vy = 0; b.onGround = true; res.landedOn = [c, row]; break;
      }
    }
    if (!b.onGround && extraFloor && !dropping) {
      const ft = extraFloor(b, prevBottom);
      if (ft !== null) { b.y = ft - b.h; b.vy = 0; b.onGround = true; }
    }
  } else {
    const row = Math.floor(b.y + EPS);
    for (let c = left; c <= right; c++) if (isSolid(tileAt(g, c, row))) { b.y = row + 1; b.vy = 0; res.hitHead = true; break; }
  }
  return res;
}

export function groundBelow(b: Box, g: Grid): boolean {
  const row = Math.floor(b.y + b.h + 0.02);
  for (let c = Math.floor(b.x + EPS); c <= Math.floor(b.x + b.w - EPS); c++) if (standable(tileAt(g, c, row))) return true;
  return false;
}

export const overlaps = (a: Box, b: Box): boolean => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** Is the box in pond water? */
export function inPond(b: Box, g: Grid): boolean {
  const x0 = Math.floor(b.x + 0.15), x1 = Math.floor(b.x + b.w - 0.15);
  const y = Math.floor(b.y + b.h - 0.25);
  for (let x = x0; x <= x1; x++) if (tileAt(g, x, y) === B.Pond) return true;
  return false;
}

// ---------------------------------------------------------------- washing lines and rainbows

/** Something Bobbin rides down: a washing line he hangs from by a peg, or a rainbow he slides down standing. */
export interface Ride {
  kind: 'line' | 'rainbow';
  x: number; y: number; x2: number; y2: number;
  /** Socks hanging on a line, 0 to 1 along it: land on one to boing. */
  socks: number[];
}
export const RIDE_SPEED = { line: 7, rainbow: 9 } as const;
/** It always runs towards its lower end. */
export const rideDir = (r: Ride): 1 | -1 => (r.y2 >= r.y ? 1 : -1);
export const rideLength = (r: Ride): number => Math.hypot(r.x2 - r.x, r.y2 - r.y);
/** A point along it. A line sags in the middle; a rainbow bows upwards, but always runs downhill. */
export function ridePoint(r: Ride, t: number): { x: number; y: number } {
  const bow = r.kind === 'line' ? 0.6 : -Math.min(1.5, (Math.abs(r.y2 - r.y) / Math.PI) * 0.9);
  return { x: r.x + (r.x2 - r.x) * t, y: r.y + (r.y2 - r.y) * t + Math.sin(Math.PI * t) * bow };
}
/** Where Bobbin's top-left corner is, riding at t: hanging under a line, or standing on a rainbow. */
export function rideBody(r: Ride, t: number): { x: number; y: number } {
  const p = ridePoint(r, t);
  return { x: p.x - HERO_W / 2, y: r.kind === 'line' ? p.y + 0.12 : p.y - HERO_H };
}
const RIDE_END = 0.02;

/** Is a gust blowing at this time? A chimney puffs for `on` seconds of every `period`. */
export const gustOn = (q: { period?: number; on?: number }, time: number): boolean => !q.period || time % q.period < (q.on ?? q.period / 2);

/** How fast a bouncy cloud throws Bobbin up: by itself, and with Jump held. */
export const PUFF_BOUNCE = 14, PUFF_HELD = 20;
/** A sock is a softer Bounce Bloom. */
export const SOCK_BOUNCE = 27 * 0.85;

// ---------------------------------------------------------------- Bobbin

export interface Feel {
  gravity: number;
  /** Gravity is gentler on the way down, so little players can steer. */
  fallGravity: number;
  jumpSpeed: number;
  /** Letting go of Jump early cuts the rise to this fraction. */
  jumpCut: number;
  maxRun: number;
  accel: number;
  airAccel: number;
  friction: number;
  maxFall: number;
  coyote: number;
  buffer: number;
  /** Fall speed while gliding on the scarf. */
  glideFall: number;
  /** Fall speed while floating on a Dandelion Puff. */
  puffFall: number;
  /** Wall scamper: how long Bobbin can run up a wall, and how fast. */
  scamperTime: number;
  scamperSpeed: number;
  bonkSpeed: number;
  bonkHeld: number;
  bloomSpeed: number;
}

export const BOBBIN_FEEL: Feel = {
  gravity: 52, fallGravity: 44, jumpSpeed: 18.2, jumpCut: 0.45, maxRun: 7.2, accel: 62, airAccel: 44, friction: 58,
  maxFall: 15, coyote: 0.12, buffer: 0.14, glideFall: 2.6, puffFall: 1.1, scamperTime: 0.28, scamperSpeed: 7.5,
  bonkSpeed: 13, bonkHeld: 18, bloomSpeed: 27,
};

export interface Hero extends Body {
  facing: 1 | -1;
  coyote: number;
  buffer: number;
  jumping: boolean;
  gliding: boolean;
  scamper: number;
  scampering: boolean;
  /** Seconds left in a Bubble Berry bubble. */
  bubble: number;
  /** Floating on a Dandelion Puff until landing. */
  puff: boolean;
  dropT: number;
  /** Riding a washing line or a rainbow: which, and how far along. */
  ride: { i: number; t: number } | null;
  /** Seconds before he can catch hold again. */
  rideCool: number;
}

export const HERO_W = 0.62, HERO_H = 0.86;

export function newHero(tx: number, ty: number): Hero {
  return {
    x: tx + 0.5 - HERO_W / 2, y: ty + 1 - HERO_H, w: HERO_W, h: HERO_H, vx: 0, vy: 0, onGround: false, facing: 1,
    coyote: 0, buffer: 0, jumping: false, gliding: false, scamper: 0, scampering: false, bubble: 0, puff: false, dropT: 0, ride: null, rideCool: 0,
  };
}

export interface HeroInput {
  /** -1..1 */
  x: number;
  jumpHeld: boolean;
  jumpPressed: boolean;
  down?: boolean;
}

export interface StepOpts {
  feel?: Feel;
  extraFloor?: (b: Body, prevBottom: number) => number | null;
  /** The validator turns the scamper off so levels never need it in World 1. */
  noScamper?: boolean;
  /** Wind gusts: holding Jump in the air inside one lifts Bobbin's scarf up. */
  gusts?: { x: number; y: number; w: number; h: number }[];
  /** Washing lines and rainbows to ride. */
  rides?: Ride[];
}

/** How fast a gust lifts a gliding Bobbin, and how quickly it gets going. */
export const GUST_LIFT = 6.5, GUST_PUSH = 100;

export const inGust = (b: Body, gusts: StepOpts['gusts']) => {
  if (!gusts) return false;
  const cx = b.x + b.w / 2, cy = b.y + b.h / 2;
  return gusts.some((q) => cx >= q.x && cx < q.x + q.w && cy >= q.y && cy < q.y + q.h);
};

export interface StepResult extends MoveResult { jumped: boolean; landed: boolean; scampered: boolean; /** Caught hold, let go, or landed on a sock (`i`: which line) or a bouncy cloud. */ ride?: 'on' | 'off' | 'sock' | 'puff'; i?: number }

export function stepHero(h: Hero, inp: HeroInput, g: Grid, dt: number, o: StepOpts = {}): StepResult {
  const f = o.feel ?? BOBBIN_FEEL;
  const wasGround = h.onGround;
  if (inp.jumpPressed) h.buffer = f.buffer; else h.buffer = Math.max(0, h.buffer - dt);
  h.coyote = h.onGround ? f.coyote : Math.max(0, h.coyote - dt);
  h.dropT = Math.max(0, h.dropT - dt);
  h.rideCool = Math.max(0, h.rideCool - dt);
  if (h.onGround) { h.scamper = f.scamperTime; h.puff = false; }

  // Riding: no steering needed, and Jump lets go
  if (h.ride && o.rides) {
    const r = o.rides[h.ride.i], dir = rideDir(r), way = Math.sign(r.x2 - r.x) * dir || 1, v = RIDE_SPEED[r.kind];
    const res: StepResult = { hitWall: 0, hitHead: false, landedOn: null, jumped: false, landed: false, scampered: false };
    h.facing = way as 1 | -1; h.onGround = false; h.gliding = false; h.scampering = false; h.jumping = false; h.coyote = 0;
    const off = (vx: number, vy: number) => { h.ride = null; h.rideCool = 0.35; h.vx = vx * way; h.vy = vy; h.buffer = 0; res.ride = 'off'; };
    if (inp.jumpPressed) { off(r.kind === 'line' ? v * 0.6 : v, r.kind === 'line' ? -10 : -14); res.jumped = true; return res; }
    h.ride.t += (dir * v * dt) / rideLength(r);
    const at = rideBody(r, Math.max(0, Math.min(1, h.ride.t)));
    if (isSolid(tileAt(g, Math.floor(at.x + h.w / 2), Math.floor(at.y + h.h / 2)))) { off(0, 0); return res; }
    h.x = at.x; h.y = at.y; h.vx = v * way; h.vy = 0;
    if (h.ride.t < RIDE_END || h.ride.t > 1 - RIDE_END) off(v, 0);
    return res;
  }

  // Running
  const target = inp.x * f.maxRun;
  const accel = h.onGround ? f.accel : f.airAccel;
  if (Math.abs(inp.x) > 0.05) {
    h.facing = inp.x > 0 ? 1 : -1;
    const dv = target - h.vx;
    h.vx += Math.sign(dv) * Math.min(Math.abs(dv), accel * dt);
  } else if (h.onGround) {
    const fr = f.friction * dt;
    h.vx = Math.abs(h.vx) <= fr ? 0 : h.vx - Math.sign(h.vx) * fr;
  } else {
    h.vx *= Math.max(0, 1 - dt * 1.5);
  }

  // Jumping
  let jumped = false;
  if (h.buffer > 0 && h.coyote > 0) {
    h.vy = -f.jumpSpeed; h.jumping = true; h.coyote = 0; h.buffer = 0; jumped = true;
  }
  if (h.jumping && !inp.jumpHeld && h.vy < 0) { h.vy *= f.jumpCut; h.jumping = false; }
  if (h.vy >= 0) h.jumping = false;

  // Bubble Berry: float gently upwards
  if (h.bubble > 0) {
    h.bubble = Math.max(0, h.bubble - dt);
    h.vy += (-2.4 - h.vy) * Math.min(1, dt * 3);
    h.gliding = false;
  } else {
    h.vy += (h.vy > 0 ? f.fallGravity : f.gravity) * dt;
    h.gliding = inp.jumpHeld && h.vy > 0 && !h.onGround;
    const maxFall = h.puff && inp.jumpHeld ? f.puffFall : h.gliding ? f.glideFall : f.maxFall;
    if (h.vy > maxFall) h.vy = Math.max(maxFall, h.vy - 60 * dt);
    // A gust under the scarf: up, up and away
    if (!h.onGround && inp.jumpHeld && !h.jumping && inGust(h, o.gusts)) { h.vy = Math.max(-GUST_LIFT, h.vy - GUST_PUSH * dt); h.gliding = true; }
  }

  // Drop through a ledge
  let dropping = h.dropT > 0;
  if (inp.down && h.onGround && !inp.jumpPressed) {
    const row = Math.floor(h.y + h.h + 0.02);
    let oneWayOnly = true;
    for (let c = Math.floor(h.x + EPS); c <= Math.floor(h.x + h.w - EPS); c++) if (isSolid(tileAt(g, c, row))) oneWayOnly = false;
    if (oneWayOnly && groundBelow(h, g)) { h.y += 0.15; h.dropT = 0.22; dropping = true; }
  }

  const feet = h.y + h.h;
  const res = moveBody(h, g, dt, o.extraFloor, dropping);

  // A bouncy cloud: up again, higher with Jump held
  if (res.landedOn && tileAt(g, ...res.landedOn) === B.Puff) {
    h.vy = -(inp.jumpHeld ? PUFF_HELD : PUFF_BOUNCE); h.onGround = false; h.jumping = false; h.scamper = f.scamperTime; h.puff = false;
    return { ...res, jumped, landed: false, scampered: false, ride: 'puff' };
  }
  // Socks to land on, washing lines to catch and rainbows to slide down
  if (o.rides?.length && !h.onGround && h.vy > -2 && h.bubble <= 0) {
    const cx = h.x + h.w / 2;
    for (let i = 0; i < o.rides.length; i++) {
      const r = o.rides[i], t = (cx - r.x) / (r.x2 - r.x);
      if (h.vy > 0) for (const s of r.socks) {
        const p = ridePoint(r, s);
        if (Math.abs(cx - p.x) < 0.4 + h.w * 0.35 && feet <= p.y + 0.12 && h.y + h.h >= p.y) {
          h.vy = -SOCK_BOUNCE; h.jumping = false; h.scamper = f.scamperTime;
          return { ...res, jumped, landed: false, scampered: false, ride: 'sock', i };
        }
      }
      if (h.rideCool > 0 || t < RIDE_END * 2 || t > 1 - RIDE_END * 2) continue;
      const y = ridePoint(r, t).y;
      const caught = r.kind === 'line' ? y > h.y - 0.15 && y < h.y + 0.45 : h.vy > 0 && feet <= y + 0.25 && h.y + h.h >= y - 0.02;
      if (caught) { h.ride = { i, t }; h.vy = 0; h.puff = false; return { ...res, jumped, landed: false, scampered: false, ride: 'on', i }; }
    }
  }

  // Wall scamper: keep pushing into a wall in the air to run a little way up it
  let scampered = false;
  h.scampering = false;
  if (!o.noScamper && !h.onGround && res.hitWall !== 0 && Math.sign(inp.x) === res.hitWall && h.scamper > 0 && h.bubble <= 0) {
    h.vy = Math.min(h.vy, -f.scamperSpeed);
    h.scamper = Math.max(0, h.scamper - dt);
    h.scampering = true;
    scampered = true;
    if (h.scamper === 0) h.vy = Math.min(h.vy, -f.jumpSpeed * 0.55); // a little hop over the top
  }
  return { ...res, jumped, landed: !wasGround && h.onGround, scampered };
}
