/**
 * One Bobbin level being played: Bobbin, the baddies, the moving
 * platforms, Buttons, Dragon Coins, the Story Page, power-ups, secrets and
 * their clues, doors, spools, the learning bridge and the bell. No drawing:
 * the view reads this state, and the tests drive it with a bot.
 *
 * Nobody is ever hurt. A bump takes a heart; with no hearts left (or after
 * a fall or a splash), Bobbin tumbles back to the last spool with a boing,
 * keeping everything collected, and the hearts fill up again.
 */
import type { BaddieDef, BaddieKind, Clue, DoorDef, ItemKind, LevelData, PlatformDef, Pt, Secret } from './levels';
import { B, BOBBIN_FEEL, gustOn, inPond, isOneWay, isSolid, newHero, overlaps, setTile, stepHero, tileAt, type Body, type Box, type Hero } from './physics';
import type { BobbinProfile } from './profiles';

export interface SimInput { x: number; jumpHeld: boolean; jumpPressed: boolean; down: boolean; action: boolean; /** Pushing up: held for a moment by a door, it goes in. */ up?: boolean }
export const NO_INPUT: SimInput = { x: 0, jumpHeld: false, jumpPressed: false, down: false, action: false };

export type TumbleCause = 'fall' | 'pond' | 'hearts';
export type SimEvent =
  | { t: 'button'; x: number; y: number; ghost: boolean }
  | { t: 'coin'; i: number; x: number; y: number; had: boolean }
  | { t: 'page'; x: number; y: number }
  | { t: 'item'; kind: ItemKind }
  | { t: 'plant'; x: number; y: number }
  | { t: 'boing' }
  | { t: 'bonk'; kind: BaddieKind; x: number; y: number }
  | { t: 'hurt'; cause: BaddieKind | 'acorn'; x: number; y: number; hearts: number }
  | { t: 'tumble'; cause: TumbleCause | BaddieKind | 'acorn'; x: number; y: number }
  | { t: 'back' }
  | { t: 'spool'; i: number }
  | { t: 'secret'; id: string; clueSeenFirst: boolean }
  | { t: 'clueSeen'; id: string }
  | { t: 'stone'; id: string; text: string; pic?: string }
  | { t: 'doorNear'; door: DoorDef }
  | { t: 'door'; door: DoorDef }
  | { t: 'exit'; to: string }
  | { t: 'bridge' }
  | { t: 'planks' }
  | { t: 'jump' }
  | { t: 'land' }
  | { t: 'scamper' }
  | { t: 'honk'; x: number; y: number }
  | { t: 'cartEnd' }
  | { t: 'zip'; kind: 'line' | 'rainbow' }
  | { t: 'zipOff' }
  | { t: 'sock' }
  | { t: 'puff'; x: number; y: number }
  | { t: 'stairs'; i: number }
  | { t: 'cloud'; x: number; y: number }
  /** The first touch of a Pincushion Roly in a level: a bounce, not a heart. */
  | { t: 'pointy' }
  | { t: 'npc'; i: number }
  | { t: 'lantern'; i: number; all: boolean }
  | { t: 'bell' }
  | { t: 'stuck'; x: number; y: number };

export interface Baddie {
  def: BaddieDef;
  kind: BaddieKind;
  x: number; y: number; w: number; h: number;
  vx: number; vy: number;
  dir: 1 | -1;
  /** walk: doing its thing; dizzy: bonked, sitting with stars; leaving: wandering off; gone */
  state: 'walk' | 'dizzy' | 'leaving' | 'gone';
  t: number;
  /** For the crow: time to the next acorn. */
  drop: number;
}

export interface Platform { def: PlatformDef; x: number; y: number; w: number; dx: number; dy: number; dir: 1 | -1; done: boolean; /** leaf: how far it has sunk. */ sink: number }
export interface Thing extends Pt { taken: boolean; t: number }
export interface Bloom { x: number; y: number; squash: number }
export interface Acorn { x: number; y: number; vy: number; t: number }

const BADDIE_SIZE: Record<BaddieKind, [number, number]> = { beetle: [0.8, 0.6], puffball: [0.8, 0.8], gosling: [0.7, 0.8], thistlehog: [0.85, 0.7], crow: [0.9, 0.6], nightgosling: [0.7, 0.9], pigeon: [0.9, 0.85], roly: [0.8, 0.8], skygosling: [0.9, 0.9] };
/** Baddies with nothing to bonk: they are all prickles. */
const PRICKLY: BaddieKind[] = ['thistlehog', 'roly'];

export interface SimOptions {
  profile: BobbinProfile;
  /** Dragon Coins this player already has from this level. */
  coinsHad?: boolean[];
  pageHad?: boolean;
  /** Buttons collected on an earlier visit (their place in the map): ghosts now, worth nothing new. */
  buttonsHad?: number[];
  bridgeBuilt?: boolean;
}

export class Sim {
  readonly d: LevelData;
  readonly prof: BobbinProfile;
  hero: Hero;
  hearts: number;
  maxHearts: number;
  invuln = 0;
  time = 0;
  events: SimEvent[] = [];
  buttons: (Thing & { ghost: boolean })[];
  coins: (Thing & { i: number; had: boolean })[];
  page: (Thing & { hidden: boolean }) | null;
  items: (Thing & { kind: ItemKind })[];
  baddies: Baddie[];
  platforms: Platform[];
  blooms: Bloom[] = [];
  acorns: Acorn[] = [];
  seeds = 0;
  /** New Buttons this time, and ghosts of ones collected before. */
  buttonsRun = 0;
  ghostsRun = 0;
  coinsRun: boolean[];
  pageRun = false;
  found = new Set<string>();
  seen = new Set<string>();
  spool = -1;
  /** Seconds left in a tumble (Bobbin is boinging back to the spool). */
  tumbleT = 0;
  riding: Platform | null = null;
  /** Sideways speed kept from the platform Bobbin jumped off. */
  carry = 0;
  bridgeAsked = false;
  bridgeBuilt = false;
  /** Waiting for the learning bridge question to be answered. */
  waiting = false;
  finished: 'bell' | 'exit' | null = null;
  exitTo: string | null = null;
  glideTime = 0;
  bonks = 0;
  tumbles = 0;
  /** Lanterns lit this time. */
  lit: boolean[];
  /** Cloud stairs: how many of each flight have appeared. */
  stairs: { on: boolean; n: number; t: number }[];
  private pointyOnce = false;
  private spoken = new Set<number>();
  private nearStone: string | null = null;
  private nearDoor: string | null = null;
  private stuckAt = { x: 0, y: 0, t: 0 };
  readonly cart: Platform | null;
  cartDone = false;

  constructor(d: LevelData, o: SimOptions) {
    this.d = d;
    this.prof = o.profile;
    // The level's own grid is copied: the bridge changes it.
    this.d = { ...d, grid: { ...d.grid, t: d.grid.t.slice() } };
    if (o.profile.helpers) for (const [x, y] of d.helpers) if (tileAt(this.d.grid, x, y) === B.Empty) setTile(this.d.grid, x, y, B.Ledge);
    this.hero = newHero(d.start.x, d.start.y);
    this.maxHearts = this.hearts = o.profile.hearts;
    this.buttons = d.buttons.map((b, i) => ({ ...b, taken: false, t: 0, ghost: !!o.buttonsHad?.includes(i) }));
    this.coins = d.coins.map((c) => ({ ...c, taken: false, t: 0, had: !!o.coinsHad?.[c.i] }));
    this.coinsRun = d.coins.map(() => false);
    this.page = d.page ? { ...d.page, taken: false, t: 0, hidden: d.platforms.some((p) => p.kind === 'cart') } : null;
    this.items = d.items.map((i) => ({ ...i, taken: false, t: 0 }));
    this.baddies = d.baddies.map((b) => this.makeBaddie(b));
    this.platforms = d.platforms.map((p) => ({ def: p, x: p.x, y: p.y, w: p.w, dx: 0, dy: 0, dir: 1, done: false, sink: 0 }));
    this.cart = this.platforms.find((p) => p.def.kind === 'cart') ?? null;
    this.lit = d.lanterns.map(() => false);
    this.stairs = d.stairs.map(() => ({ on: false, n: 0, t: 0 }));
    this.placePlatforms(0);
    if (this.cart) { this.riding = this.cart; this.hero.x = this.cart.x + 0.4; this.hero.y = this.cart.y - this.hero.h; this.hero.onGround = true; }
    if (o.bridgeBuilt) this.buildBridge(true);
    this.stuckAt = { x: this.hero.x, y: this.hero.y, t: 0 };
  }

  private makeBaddie(b: BaddieDef): Baddie {
    const [w, h] = BADDIE_SIZE[b.kind];
    return { def: b, kind: b.kind, x: b.x + 0.5 - w / 2, y: b.y + 1 - h, w, h, vx: 0, vy: 0, dir: -1, state: 'walk', t: Math.random() * 2, drop: 2 };
  }

  get secretsTotal() { return this.d.secrets.length; }

  /** How close Bobbin is to a secret not yet found (0 far, 1 right there): Wisp glows with it. */
  secretNear(): number {
    const hx = this.hero.x + this.hero.w / 2, hy = this.hero.y + this.hero.h / 2;
    let best = 0;
    for (const s of this.d.secrets) {
      if (this.found.has(s.id)) continue;
      const dx = Math.max(s.x - hx, 0, hx - (s.x + s.w)), dy = Math.max(s.y - hy, 0, hy - (s.y + s.h));
      best = Math.max(best, 1 - Math.hypot(dx, dy) / (this.prof.clues === 'strong' ? 9 : 6));
    }
    return Math.max(0, best);
  }

  /** The nearest Dragon Coin not yet collected (for Wisp's trail). */
  nextCoin(): Pt | null {
    let best: Pt | null = null, bd = 1e9;
    for (const c of this.coins) if (!c.taken && !c.had) { const dd = Math.hypot(c.x - this.hero.x, c.y - this.hero.y); if (dd < bd) { bd = dd; best = c; } }
    return best;
  }

  /** Has the secret been found (its pretend walls are see-through now)? */
  revealed(s: Secret) { return this.found.has(s.id); }

  buildBridge(quiet = false) {
    this.bridgeBuilt = true;
    this.waiting = false;
    for (const b of this.d.bridges) for (let x = b.x; x < b.x + b.w; x++) setTile(this.d.grid, x, b.y, B.Wood);
    if (!quiet) this.events.push({ t: 'planks' });
  }

  private checkpoint(): Pt {
    return this.spool >= 0 ? this.d.spools[this.spool] : this.d.start;
  }

  private tumble(cause: TumbleCause | BaddieKind | 'acorn') {
    if (this.tumbleT > 0) return;
    this.events.push({ t: 'tumble', cause, x: this.hero.x, y: this.hero.y });
    this.tumbles++;
    this.tumbleT = 0.9;
    this.hero.vx = 0; this.hero.vy = 0;
  }

  private placeBack() {
    if (this.cart) {
      this.hero.x = this.cart.x + this.cart.w / 2 - this.hero.w / 2;
      this.hero.y = this.cart.y - this.hero.h - 0.6;
    } else {
      const c = this.checkpoint();
      const h = newHero(c.x, c.y);
      this.hero.x = h.x; this.hero.y = h.y;
    }
    this.hero.vx = 0; this.hero.vy = 0; this.hero.bubble = 0; this.hero.puff = false; this.hero.ride = null;
    this.hearts = this.maxHearts;
    this.invuln = 1.5;
    this.riding = null;
    this.carry = 0;
    this.events.push({ t: 'back' });
  }

  private placePlatforms(dt: number) {
    for (const p of this.platforms) {
      const ox = p.x, oy = p.y, def = p.def;
      if (def.kind === 'sail' || def.kind === 'vane' || def.kind === 'hand') {
        const a = (def.phase ?? 0) * Math.PI * 2 + (this.time * def.speed * Math.PI * 2) / (def.kind === 'hand' ? 60 : 1);
        p.x = def.cx! + Math.cos(a) * def.r! - p.w / 2;
        p.y = def.cy! + Math.sin(a) * def.r!;
      } else if (def.kind === 'snail') {
        p.x += p.dir * def.speed * this.prof.baddieSpeed * dt;
        if (p.x > def.x + def.range) { p.x = def.x + def.range; p.dir = -1; }
        if (p.x < def.x) { p.x = def.x; p.dir = 1; }
        p.y = def.y + 0.2;
      } else if (def.kind === 'cart') {
        if (!p.done) {
          p.x = Math.min(def.x + def.range, p.x + def.speed * dt);
          if (p.x >= def.x + def.range) p.done = true;
        }
        p.y = def.y + 0.1;
      } else if (def.kind === 'leaf') {
        // Drifts gently down while Bobbin stands on it, and floats back up after
        const on = this.riding === p;
        p.sink = on ? Math.min(def.range, p.sink + def.speed * dt) : Math.max(0, p.sink - def.speed * 0.8 * dt);
        p.y = def.y + 0.15 + p.sink;
        p.x = def.x + Math.sin(this.time * 1.3 + def.x) * 0.12 * (on ? 1 : 0.4);
      }
      p.dx = dt ? p.x - ox : 0; p.dy = dt ? p.y - oy : 0;
    }
  }

  private floorFromPlatforms = (b: Body, prevBottom: number): number | null => {
    for (const p of this.platforms) {
      if (b.x + b.w <= p.x + 0.05 || b.x >= p.x + p.w - 0.05) continue;
      const top = p.y;
      if (prevBottom <= top + 0.12 + Math.max(0, p.dy) && b.y + b.h >= top) { this.landedOn = p; return top; }
    }
    return null;
  };
  private landedOn: Platform | null = null;

  step(dt: number, inp: SimInput) {
    this.events = [];
    if (this.finished || this.waiting || !(dt > 0)) return;
    this.time += dt;
    this.invuln = Math.max(0, this.invuln - dt);
    this.placePlatforms(dt);
    this.stepBaddies(dt);
    const h = this.hero;

    if (this.tumbleT > 0) {
      this.tumbleT -= dt;
      if (this.tumbleT <= 0) { this.tumbleT = 0; this.placeBack(); }
      return;
    }

    // Ride along on the platform stood on, and keep its speed after jumping off
    if (this.riding && h.onGround) { h.x += this.riding.dx; h.y += this.riding.dy; this.carry = dt ? this.riding.dx / dt : 0; }
    else if (!h.onGround && this.carry) {
      const nx = h.x + this.carry * dt;
      const col = Math.floor(this.carry > 0 ? nx + h.w : nx);
      if (!isSolid(tileAt(this.d.grid, col, Math.floor(h.y + h.h / 2)))) h.x = nx; else this.carry = 0;
    } else this.carry = 0;
    this.landedOn = null;
    const wasGround = h.onGround;
    const res = stepHero(h, inp, this.d.grid, dt, { extraFloor: this.floorFromPlatforms, gusts: this.d.gusts.filter((q) => gustOn(q, this.time)), rides: this.d.rides });
    this.riding = h.onGround ? this.landedOn : null;
    if (res.jumped) this.events.push({ t: 'jump' });
    if (res.scampered && !wasGround) this.events.push({ t: 'scamper' });
    if (res.landed) this.events.push({ t: 'land' });
    if (res.ride === 'on') this.events.push({ t: 'zip', kind: this.d.rides[res.i!].kind });
    if (res.ride === 'off') this.events.push({ t: 'zipOff' });
    if (res.ride === 'sock') this.events.push({ t: 'sock' });
    if (res.ride === 'puff') this.events.push({ t: 'puff', x: res.landedOn![0], y: res.landedOn![1] });
    this.cloudStairs(dt, res.landed);
    if (h.gliding) this.glideTime += dt;

    // Bounce Blooms
    for (const bl of this.blooms) {
      bl.squash = Math.max(0, bl.squash - dt * 3);
      if (h.vy >= 0 && overlaps(h, { x: bl.x + 0.1, y: bl.y + 0.55, w: 0.8, h: 0.45 })) {
        h.vy = -BOBBIN_FEEL.bloomSpeed; h.onGround = false; h.jumping = false; bl.squash = 1;
        this.events.push({ t: 'boing' });
      }
    }

    if (inPond(h, this.d.grid)) { this.tumble('pond'); return; }
    if (h.y > this.d.grid.h + 1) { this.tumble('fall'); return; }
    if (this.cart && h.x < this.cart.x - 5) { this.tumble('fall'); return; }

    this.collect();
    this.touchBaddies(dt, inp);
    if (this.tumbleT > 0) return;
    this.friends();

    // Spools
    this.d.spools.forEach((s, i) => {
      if (i !== this.spool && overlaps(h, { x: s.x + 0.1, y: s.y - 1, w: 0.8, h: 2 })) { this.spool = i; this.events.push({ t: 'spool', i }); }
    });

    this.secretsAndClues();
    this.doorsAndPlanting(inp, dt);

    // The learning bridge
    if (!this.bridgeAsked && !this.bridgeBuilt) for (const b of this.d.bridges) {
      const hx = h.x + h.w / 2;
      if (hx > b.x - 2.6 && hx < b.x && Math.abs(h.y + h.h - b.y) < 0.6 && h.onGround) {
        this.bridgeAsked = true; this.waiting = true; h.vx = 0;
        this.events.push({ t: 'bridge' });
        return;
      }
    }

    // The hay cart reaches the end of the line
    if (this.cart?.done && !this.cartDone) {
      this.cartDone = true;
      if (this.page) this.page.hidden = false;
      this.events.push({ t: 'cartEnd' });
    }

    // The bell
    const bell = this.d.bell;
    if (bell && overlaps(h, { x: bell.x - 0.2, y: bell.y - 1.5, w: 1.4, h: 2.5 })) {
      this.finished = 'bell';
      this.events.push({ t: 'bell' });
    }

    // Stuck: no real progress for 40 seconds
    if (Math.abs(h.x - this.stuckAt.x) > 3 || Math.abs(h.y - this.stuckAt.y) > 3.5) this.stuckAt = { x: h.x, y: h.y, t: this.time };
    else if (this.time - this.stuckAt.t > 40) { this.events.push({ t: 'stuck', x: h.x, y: h.y }); this.stuckAt = { x: h.x, y: h.y, t: this.time }; }
  }

  /** Landing on the first step brings the rest out, one by one, to stay. */
  private cloudStairs(dt: number, landed: boolean) {
    const h = this.hero;
    this.d.stairs.forEach((s, i) => {
      const st = this.stairs[i];
      if (!st.on && landed && overlaps(h, s)) { st.on = true; this.events.push({ t: 'stairs', i }); }
      if (!st.on || st.n >= s.cells.length) return;
      st.t += dt;
      while (st.n < s.cells.length && st.t >= (st.n + 1) * 0.15) {
        const [x, y] = s.cells[st.n++];
        if (tileAt(this.d.grid, x, y) === B.Empty) setTile(this.d.grid, x, y, B.Cloud);
        this.events.push({ t: 'cloud', x, y });
      }
    });
  }

  /** Lanterns to light, and friends who speak once when Bobbin stands by them. */
  private friends() {
    const h = this.hero, hx = h.x + h.w / 2;
    this.d.lanterns.forEach((l, i) => {
      if (this.lit[i] || !overlaps(h, { x: l.x, y: l.y - 0.2, w: 1, h: 1.4 })) return;
      this.lit[i] = true;
      this.events.push({ t: 'lantern', i, all: this.lit.every(Boolean) });
    });
    this.d.npcs.forEach((n, i) => {
      if (this.spoken.has(i) || Math.abs(n.x + 0.5 - hx) > 1.2 || Math.abs(n.y + 1 - (h.y + h.h)) > 1.6) return;
      this.spoken.add(i);
      this.events.push({ t: 'npc', i });
    });
  }

  private collect() {
    const h = this.hero;
    const box = (p: Pt, s = 0.8): Box => ({ x: p.x + 0.5 - s / 2, y: p.y + 0.5 - s / 2, w: s, h: s });
    for (const b of this.buttons) if (!b.taken && overlaps(h, box(b, 0.6))) { b.taken = true; if (b.ghost) this.ghostsRun++; else this.buttonsRun++; this.events.push({ t: 'button', x: b.x, y: b.y, ghost: b.ghost }); }
    for (const c of this.coins) if (!c.taken && overlaps(h, box(c, 1))) {
      c.taken = true;
      if (!c.had) this.coinsRun[c.i] = true;
      this.events.push({ t: 'coin', i: c.i, x: c.x, y: c.y, had: c.had });
    }
    if (this.page && !this.page.taken && !this.page.hidden && overlaps(h, box(this.page, 1))) {
      this.page.taken = true; this.pageRun = true; this.events.push({ t: 'page', x: this.page.x, y: this.page.y });
    }
    for (const it of this.items) if (!it.taken && overlaps(h, box(it, 0.9))) {
      it.taken = true;
      if (it.kind === 'seed') this.seeds++;
      if (it.kind === 'berry') { h.bubble = 5; h.onGround = false; }
      if (it.kind === 'puff') h.puff = true;
      this.events.push({ t: 'item', kind: it.kind });
    }
  }

  private stepBaddies(dt: number) {
    const spd = this.prof.baddieSpeed;
    const g = this.d.grid;
    const hx = this.hero.x + this.hero.w / 2;
    for (const b of this.baddies) {
      if (b.state === 'gone') continue;
      b.t += dt;
      if (b.state === 'dizzy') { if (b.t > (b.kind === 'nightgosling' ? 3.4 : 2.4)) { b.state = 'leaving'; b.t = 0; } continue; }
      if (b.state === 'leaving') { b.x += b.dir * (b.kind === 'nightgosling' ? 1.2 : 2.2) * dt; if (b.t > 2) b.state = 'gone'; continue; }
      const home = b.def.x + 0.5 - b.w / 2;
      const walkTo = (speed: number) => {
        const nx = b.x + b.dir * speed * dt;
        const ahead = Math.floor(b.dir > 0 ? nx + b.w : nx);
        const feetRow = Math.floor(b.y + b.h + 0.05);
        const front = tileAt(g, ahead, Math.floor(b.y + b.h - 0.1)), floor = tileAt(g, ahead, feetRow);
        if (isSolid(front) || isOneWay(front) || !(isSolid(floor) || isOneWay(floor))) { b.dir = (-b.dir) as 1 | -1; return; }
        b.x = nx;
      };
      switch (b.kind) {
        case 'beetle':
          walkTo(1.3 * spd);
          if (b.x < home - b.def.range) b.dir = 1;
          if (b.x > home + b.def.range) b.dir = -1;
          break;
        case 'nightgosling':
          // In the parade each one bobs along in a little boat of its own
          if (this.cart) { b.dir = -1; b.y = b.def.y + 0.55 - b.h + Math.sin(b.t * 2) * 0.05; break; }
          walkTo(1.1 * spd);
          if (b.x < home - b.def.range) b.dir = 1;
          if (b.x > home + b.def.range) b.dir = -1;
          break;
        case 'thistlehog':
        case 'roly':
          walkTo((b.kind === 'roly' ? 2.6 : 3) * spd);
          if (b.x < home - b.def.range) b.dir = 1;
          if (b.x > home + b.def.range) b.dir = -1;
          break;
        case 'pigeon':
        case 'puffball': {
          // Hops on the spot
          const period = (b.kind === 'pigeon' ? 1.8 : 1.5) / spd, ph = (b.t % period) / period;
          const base = b.def.y + 1 - b.h;
          b.y = ph < 0.55 ? base - Math.sin((ph / 0.55) * Math.PI) * (b.kind === 'pigeon' ? 1.4 : 1.6) : base;
          break;
        }
        case 'gosling': {
          if (this.cart) {
            // Waddle down the track, hop up onto the hay cart and waddle across it, then flap off the back
            const c = this.cart;
            b.dir = -1;
            if (b.x < c.x + c.w && b.x + b.w > c.x) {
              if (b.y > c.y - b.h + 0.01) this.events.push({ t: 'honk', x: b.x, y: b.y });
              b.x += c.dx - 1.3 * spd * dt; b.y = c.y - b.h;
            } else if (b.x + b.w <= c.x) {
              b.state = 'leaving'; b.t = 0; b.y = b.def.y + 1 - b.h;
            } else if (Math.abs(hx - (b.x + b.w / 2)) < 14) b.x -= 1.1 * spd * dt;
          } else {
            const near = Math.abs(hx - (b.x + b.w / 2)) < 7;
            if (near) b.dir = hx < b.x ? -1 : 1;
            walkTo((near ? 1.6 : 0.9) * spd);
            if (b.x < home - b.def.range) b.dir = 1;
            if (b.x > home + b.def.range) b.dir = -1;
            if (near && Math.random() < dt * 0.4) this.events.push({ t: 'honk', x: b.x, y: b.y });
          }
          break;
        }
        case 'skygosling':
          b.x += b.dir * 1.4 * spd * dt;
          if (b.x < home - b.def.range) b.dir = 1;
          if (b.x > home + b.def.range) b.dir = -1;
          b.y = b.def.y + 1 - b.h + Math.sin(b.t * 1.6) * 0.8;
          break;
        case 'crow': {
          b.x += b.dir * 1.6 * spd * dt;
          if (b.x < home - b.def.range) b.dir = 1;
          if (b.x > home + b.def.range) b.dir = -1;
          b.y = b.def.y + 1 - b.h + Math.sin(b.t * 2) * 0.3;
          b.drop -= dt;
          if (b.drop <= 0 && Math.abs(hx - b.x) < 6) { this.acorns.push({ x: b.x + b.w / 2 - 0.15, y: b.y + b.h, vy: 0, t: 0 }); b.drop = 3 / spd; }
          break;
        }
      }
    }
    for (const a of this.acorns) {
      a.vy = Math.min(10, a.vy + 20 * dt); a.y += a.vy * dt; a.t += dt;
      if (isSolid(tileAt(g, Math.floor(a.x + 0.15), Math.floor(a.y + 0.3)))) a.t = 99;
    }
    this.acorns = this.acorns.filter((a) => a.t < 6 && a.y < g.h + 2);
  }

  private touchBaddies(_dt: number, inp: SimInput) {
    const h = this.hero;
    const hurt = (cause: BaddieKind | 'acorn', from: number) => {
      if (this.invuln > 0 || this.tumbleT > 0) return;
      this.hearts--;
      this.events.push({ t: 'hurt', cause, x: h.x, y: h.y, hearts: this.hearts });
      if (this.hearts <= 0) { this.tumble(cause); return; }
      this.invuln = 1.4;
      h.vx = (h.x + h.w / 2 < from ? -1 : 1) * 6; h.vy = -9; h.onGround = false;
    };
    for (const b of this.baddies) {
      if (b.state !== 'walk') continue;
      const box = { x: b.x + 0.08, y: b.y + 0.08, w: b.w - 0.16, h: b.h - 0.08 };
      if (!overlaps(h, box)) continue;
      const fromAbove = h.vy > 0 && h.y + h.h - h.vy * (1 / 60) <= b.y + 0.35;
      if (fromAbove && !PRICKLY.includes(b.kind)) {
        h.vy = -(inp.jumpHeld ? BOBBIN_FEEL.bonkHeld : BOBBIN_FEEL.bonkSpeed); h.onGround = false; h.jumping = inp.jumpHeld;
        this.bonks++;
        this.events.push({ t: 'bonk', kind: b.kind, x: b.x + b.w / 2, y: b.y + b.h / 2 });
        b.t = 0;
        if (['puffball', 'crow', 'pigeon', 'skygosling'].includes(b.kind)) { b.state = 'leaving'; b.dir = b.kind === 'crow' ? 1 : b.dir; }
        else b.state = 'dizzy';
        if (b.kind === 'gosling') { b.dir = (b.x > h.x ? 1 : -1); if (this.cart) b.y = b.def.y + 1 - b.h; }
        continue;
      }
      if (b.kind === 'roly' && !this.pointyOnce && this.invuln <= 0) {
        // The first one is only a bounce, and Wisp says what it is
        this.pointyOnce = true; this.invuln = 1.4;
        h.vx = (h.x + h.w / 2 < b.x + b.w / 2 ? -1 : 1) * 5; h.vy = -9; h.onGround = false;
        this.events.push({ t: 'pointy' });
        continue;
      }
      hurt(b.kind, b.x + b.w / 2);
    }
    for (const a of this.acorns) if (a.t < 90 && overlaps(h, { x: a.x, y: a.y, w: 0.3, h: 0.3 })) { a.t = 99; hurt('acorn', a.x); }
  }

  private secretsAndClues() {
    const h = this.hero;
    const hx = h.x + h.w / 2, hy = h.y + h.h / 2;
    for (const c of this.d.clues) {
      if (!this.seen.has(c.id) && Math.abs(c.x + 0.5 - hx) < 9 && Math.abs(c.y + 0.5 - hy) < 6) { this.seen.add(c.id); this.events.push({ t: 'clueSeen', id: c.id }); }
    }
    for (const s of this.d.secrets) {
      if (this.found.has(s.id)) continue;
      if (hx >= s.x && hx < s.x + s.w && hy >= s.y - 0.5 && hy < s.y + s.h + 0.5) {
        this.found.add(s.id);
        this.events.push({ t: 'secret', id: s.id, clueSeenFirst: s.clues.some((c) => this.seen.has(c)) });
      }
    }
    // Clue Stones speak when Bobbin stands by them
    let near: Clue | null = null;
    for (const c of this.d.clues) if (c.kind === 'stone' && Math.abs(c.x + 0.5 - hx) < 1.1 && Math.abs(c.y + 0.5 - hy) < 1.2) near = c;
    if (near && this.nearStone !== near.id) this.events.push({ t: 'stone', id: near.id, text: near.text ?? '', pic: near.pic });
    this.nearStone = near?.id ?? null;
  }

  private prevAct = false;
  /** How long up has been held, standing still (-1: it has just been used, so it has to be let go first). */
  private upT = 0;
  private doorsAndPlanting(inp: SimInput, dt: number) {
    const h = this.hero;
    // Down only ever drops through a ledge. Action goes in, or up held from a standstill
    const act = inp.action && !this.prevAct;
    this.prevAct = inp.action;
    if (!inp.up) this.upT = 0; else if (this.upT >= 0 && h.onGround && Math.abs(h.vx) < 0.5) this.upT += dt; else this.upT = Math.min(this.upT, 0);
    const hx = h.x + h.w / 2;
    let door: DoorDef | null = null;
    for (const dr of this.d.doors) if (Math.abs(dr.x + 0.5 - hx) < 0.75 && Math.abs(dr.y + 1 - (h.y + h.h)) < 0.4) door = dr;
    if (door && this.nearDoor !== door.id) this.events.push({ t: 'doorNear', door });
    this.nearDoor = door?.id ?? null;
    if (door && h.onGround && (act || this.upT >= 0.15)) {
      this.upT = -1;
      this.events.push({ t: 'door', door });
      if (door.exit) { this.finished = 'exit'; this.exitTo = door.exit; this.events.push({ t: 'exit', to: door.exit }); return; }
      const to = this.d.doors.find((x) => x.id === door!.to);
      if (to) { const n = newHero(to.x, to.y); h.x = n.x; h.y = n.y; h.vx = 0; h.vy = 0; this.nearDoor = to.id; }
      return;
    }
    if (act && this.seeds > 0 && h.onGround && !door) {
      const x = Math.floor(hx), y = Math.round(h.y + h.h) - 1;
      if (!this.blooms.some((b) => b.x === x && b.y === y)) {
        this.seeds--;
        this.blooms.push({ x, y, squash: 1 });
        this.events.push({ t: 'plant', x, y });
      }
    }
  }

  /** Is Bobbin next to a door (for the Action button's picture)? */
  get atDoor(): boolean { return this.nearDoor !== null; }
}
