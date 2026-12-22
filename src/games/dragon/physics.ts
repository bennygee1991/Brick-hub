/**
 * Dragon's Secret: tiles, collision and the hero's movement. Pure code with
 * no drawing, so the tests can use the same rules to check that every level
 * can be finished.
 *
 * Units are tiles. x grows to the right, y grows downwards. A level is 14
 * rows tall; falling below the bottom loses a life.
 */

export const ROWS = 14;

export enum T {
  Empty = 0,
  Ground = 1,
  Brick = 2,
  /** Jump up through it, stand on top. */
  OneWay = 3,
  /** Treasure crate: bump from below for gems. */
  Prize = 4,
  /** Treasure crate with a Feather Cap inside. */
  PrizeCap = 5,
  /** An emptied crate. */
  Used = 6,
  /** Bramble bush: touching it costs a life (or the cap). */
  Thorn = 7,
  /** Looks like ground but you can walk through it. */
  Fake = 8,
  /** Water or goo: falling in costs a life. */
  Water = 9,
  /** Crumbles a moment after you stand on it, then comes back. */
  Crumble = 10,
  /** A secret crate: invisible until bumped from below. */
  Hidden = 11,
}

export interface Grid { w: number; h: number; t: Uint8Array; }

export const tileAt = (g: Grid, x: number, y: number): T => {
  if (x < 0 || x >= g.w) return T.Brick; // the ends of a level are walls
  if (y < 0 || y >= g.h) return T.Empty;
  return g.t[y * g.w + x] as T;
};

export const setTile = (g: Grid, x: number, y: number, t: T): void => {
  if (x >= 0 && x < g.w && y >= 0 && y < g.h) g.t[y * g.w + x] = t;
};

export const isSolid = (t: T): boolean => t === T.Ground || t === T.Brick || t === T.Prize || t === T.PrizeCap || t === T.Used || t === T.Crumble;
/** Solid from below: crates you can bump. Hidden crates only count while moving up. */
const blocksHead = (t: T): boolean => isSolid(t) || t === T.Hidden;
const standable = (t: T): boolean => isSolid(t) || t === T.OneWay;

export interface Body {
  /** Top-left corner. */
  x: number; y: number;
  w: number; h: number;
  vx: number; vy: number;
  onGround: boolean;
}

export interface MoveResult {
  /** Tiles bumped from below this step. */
  bumped: [number, number][];
  /** The tile stood on after landing (for crumbles and ice). */
  landedOn: [number, number] | null;
  hitWall: -1 | 0 | 1;
}

const EPS = 1e-4;

/**
 * Move a body by its velocity, stopping at solid tiles. One-way platforms
 * hold a body that was above them, unless it is dropping through.
 * `extraFloor` lets moving platforms join in (returns the top y if the
 * body's feet cross one this step).
 */
export function moveBody(b: Body, g: Grid, dt: number, extraFloor?: (b: Body, prevBottom: number) => number | null): MoveResult {
  const res: MoveResult = { bumped: [], landedOn: null, hitWall: 0 };
  // Horizontal
  b.x += b.vx * dt;
  const top = Math.floor(b.y + EPS), bottom = Math.floor(b.y + b.h - EPS);
  if (b.vx > 0) {
    const col = Math.floor(b.x + b.w - EPS);
    for (let r = top; r <= bottom; r++) if (isSolid(tileAt(g, col, r))) { b.x = col - b.w; b.vx = 0; res.hitWall = 1; break; }
  } else if (b.vx < 0) {
    const col = Math.floor(b.x + EPS);
    for (let r = top; r <= bottom; r++) if (isSolid(tileAt(g, col, r))) { b.x = col + 1; b.vx = 0; res.hitWall = -1; break; }
  }
  // Vertical
  const prevBottom = b.y + b.h;
  b.y += b.vy * dt;
  const left = Math.floor(b.x + EPS), right = Math.floor(b.x + b.w - EPS);
  b.onGround = false;
  if (b.vy >= 0) {
    const row = Math.floor(b.y + b.h - EPS);
    for (let c = left; c <= right; c++) {
      const t = tileAt(g, c, row);
      if (isSolid(t) || (t === T.OneWay && prevBottom <= row + EPS * 10)) {
        b.y = row - b.h; b.vy = 0; b.onGround = true; res.landedOn = [c, row]; break;
      }
    }
    if (!b.onGround && extraFloor) {
      const top = extraFloor(b, prevBottom);
      if (top !== null) { b.y = top - b.h; b.vy = 0; b.onGround = true; }
    }
  } else {
    const row = Math.floor(b.y + EPS);
    let hit = false;
    for (let c = left; c <= right; c++) {
      if (blocksHead(tileAt(g, c, row))) { hit = true; res.bumped.push([c, row]); }
    }
    if (hit) {
      // Only bump the crate most under the middle of the head
      const mid = Math.floor(b.x + b.w / 2);
      res.bumped.sort((p, q) => Math.abs(p[0] - mid) - Math.abs(q[0] - mid));
      res.bumped.length = 1;
      b.y = row + 1; b.vy = 0;
    }
  }
  return res;
}

/** Whether the body is standing on something (used after being carried). */
export function groundBelow(b: Body, g: Grid): boolean {
  const row = Math.floor(b.y + b.h + 0.02);
  for (let c = Math.floor(b.x + EPS); c <= Math.floor(b.x + b.w - EPS); c++) if (standable(tileAt(g, c, row))) return true;
  return false;
}

// ---------------------------------------------------------------- the hero

export interface HeroInput {
  /** -1..1 */
  x: number;
  jumpHeld: boolean;
  jumpPressed: boolean;
  /** Holding down: drop through one-way platforms. */
  down?: boolean;
}

export interface Feel {
  gravity: number;
  jumpSpeed: number;
  /** Letting go of jump early cuts the rise to this fraction. */
  jumpCut: number;
  maxRun: number;
  accel: number;
  airAccel: number;
  friction: number;
  maxFall: number;
  /** Seconds after leaving a ledge that a jump still works. */
  coyote: number;
  /** Seconds a jump press is remembered before landing. */
  buffer: number;
  /** Fall speed while gliding (Feather Cap held). */
  glideFall: number;
  /** Flaps allowed in the air (the dragon). */
  flaps: number;
  flapSpeed: number;
}

export const WREN_FEEL: Feel = {
  gravity: 62, jumpSpeed: 22.5, jumpCut: 0.45, maxRun: 8.2, accel: 70, airAccel: 48, friction: 62,
  maxFall: 22, coyote: 0.1, buffer: 0.13, glideFall: 3.2, flaps: 0, flapSpeed: 0,
};

export const DRAGON_FEEL: Feel = {
  ...WREN_FEEL, maxRun: 9, jumpSpeed: 21, glideFall: 4, flaps: 3, flapSpeed: 15,
};

export const ICE_FRICTION = 9;
export const SPRING_SPEED = 34;

export interface HeroState extends Body {
  facing: 1 | -1;
  coyote: number;
  buffer: number;
  jumping: boolean;
  flapsLeft: number;
  gliding: boolean;
  /** Below one-way platforms on purpose. */
  dropT: number;
}

export function newHero(x: number, y: number, dragon = false): HeroState {
  const w = dragon ? 0.9 : 0.7, h = dragon ? 1.1 : 1.3;
  return { x: x + 0.5 - w / 2, y: y + 1 - h, w, h, vx: 0, vy: 0, onGround: false, facing: 1, coyote: 0, buffer: 0, jumping: false, flapsLeft: 0, gliding: false, dropT: 0 };
}

export interface HeroStepOpts {
  feel: Feel;
  /** Has the Feather Cap: hold jump while falling to glide. */
  canGlide: boolean;
  ice: boolean;
  /** Extra floors (moving platforms), see moveBody. */
  extraFloor?: (b: Body, prevBottom: number) => number | null;
  /** Sideways push (wind), tiles per second. */
  push?: number;
}

export interface HeroStepResult extends MoveResult { jumped: boolean; flapped: boolean; landed: boolean; }

export function stepHero(h: HeroState, inp: HeroInput, g: Grid, dt: number, o: HeroStepOpts): HeroStepResult {
  const f = o.feel;
  const wasGround = h.onGround;
  if (inp.jumpPressed) h.buffer = f.buffer; else h.buffer = Math.max(0, h.buffer - dt);
  h.coyote = h.onGround ? f.coyote : Math.max(0, h.coyote - dt);
  h.dropT = Math.max(0, h.dropT - dt);

  // Running
  const target = inp.x * f.maxRun;
  const accel = h.onGround ? (o.ice ? f.accel * 0.35 : f.accel) : f.airAccel;
  if (Math.abs(inp.x) > 0.05) {
    h.facing = inp.x > 0 ? 1 : -1;
    const dv = target - h.vx;
    h.vx += Math.sign(dv) * Math.min(Math.abs(dv), accel * dt);
  } else if (h.onGround) {
    const fr = (o.ice ? ICE_FRICTION : f.friction) * dt;
    h.vx = Math.abs(h.vx) <= fr ? 0 : h.vx - Math.sign(h.vx) * fr;
  }
  if (o.push) h.vx += o.push * dt * (h.onGround ? 0.6 : 1);

  // Jumping
  let jumped = false, flapped = false;
  if (h.buffer > 0 && h.coyote > 0) {
    h.vy = -f.jumpSpeed; h.jumping = true; h.coyote = 0; h.buffer = 0; jumped = true;
    h.flapsLeft = f.flaps;
  } else if (inp.jumpPressed && !h.onGround && h.flapsLeft > 0) {
    h.vy = Math.min(h.vy, -f.flapSpeed); h.flapsLeft--; h.buffer = 0; flapped = true;
  }
  if (h.jumping && !inp.jumpHeld && h.vy < 0) { h.vy *= f.jumpCut; h.jumping = false; }
  if (h.vy >= 0) h.jumping = false;

  // Falling and gliding
  h.vy += f.gravity * dt;
  h.gliding = o.canGlide && inp.jumpHeld && h.vy > 0 && !h.onGround;
  const maxFall = h.gliding ? f.glideFall : f.maxFall;
  if (h.vy > maxFall) h.vy = maxFall;

  // Drop through a one-way platform
  if (inp.down && h.onGround && inp.jumpPressed === false && Math.abs(inp.x) < 0.3) {
    const row = Math.floor(h.y + h.h + 0.02);
    const left = Math.floor(h.x + 1e-4), right = Math.floor(h.x + h.w - 1e-4);
    let oneWayOnly = true;
    for (let c = left; c <= right; c++) { const t = tileAt(g, c, row); if (isSolid(t)) oneWayOnly = false; }
    if (oneWayOnly) { h.y += 0.12; h.dropT = 0.2; }
  }

  const res = moveBody(h, g, dt, h.dropT > 0 ? undefined : o.extraFloor);
  return { ...res, jumped, flapped, landed: !wasGround && h.onGround };
}

/**
 * Dropping through a ledge: push down and hold for a moment, or push down twice.
 * A quick brush of the stick does nothing.
 */
export class DropDown {
  private held = 0; private was = false; private since = 9; private twice = false;
  step(dt: number, y: number): boolean {
    const on = y < -0.6;
    this.since += dt;
    if (on && !this.was) { this.twice = this.since < 0.35; this.since = 0; }
    if (!on) this.twice = false;
    this.was = on; this.held = on ? this.held + dt : 0;
    return on && (this.twice || this.held >= 0.15);
  }
}

/** Overlap test for two boxes. */
export const overlaps = (a: { x: number; y: number; w: number; h: number }, b: { x: number; y: number; w: number; h: number }): boolean =>
  a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

/** Tiles a box touches that hurt (thorns) or end a life (water). */
export function touchingHazard(b: Body, g: Grid): T.Thorn | T.Water | null {
  // Shrink a little so brushing the edge of a bush is forgiven
  const x0 = Math.floor(b.x + 0.15), x1 = Math.floor(b.x + b.w - 0.15);
  const y0 = Math.floor(b.y + 0.2), y1 = Math.floor(b.y + b.h - 0.05);
  let found: T.Thorn | T.Water | null = null;
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const t = tileAt(g, x, y);
    if (t === T.Water) return T.Water;
    if (t === T.Thorn) found = T.Thorn;
  }
  return found;
}
