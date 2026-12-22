/**
 * Dragon's Secret: everything that happens in a level, with no drawing.
 * The game steps it at 120 steps a second and turns its events into
 * sounds, the HUD and the results card.
 *
 * Nobody is ever hurt: bugs pop into flowers, the hero goes "poof" back to
 * the last flag, and the castle keepers give up the coin with a cheer.
 */
import type { Tune } from '../../core/difficulty';
import type { BossId, EnemyKind, LevelData, WorldDef } from './levels';
import {
  DRAGON_FEEL, groundBelow, isSolid, moveBody, newHero, overlaps, ROWS, setTile, SPRING_SPEED, stepHero, T, tileAt, touchingHazard, WREN_FEEL,
  type Body, type Grid, type HeroInput, type HeroState,
} from './physics';

export interface SimInput extends HeroInput { puff: boolean }

export type SimEvent =
  | { t: 'gem' } | { t: 'scale'; i: number } | { t: 'shard' } | { t: 'acorn' } | { t: 'cap' } | { t: 'capLost' }
  | { t: 'stomp'; x: number; y: number } | { t: 'bump' } | { t: 'jump' } | { t: 'flap' } | { t: 'land' } | { t: 'spring' }
  | { t: 'flag'; i: number } | { t: 'clue'; text: string; x: number; y: number } | { t: 'secret' } | { t: 'poof'; why: 'fall' | 'hit' | 'water' }
  | { t: 'rescue' } | { t: 'exit' } | { t: 'gate' } | { t: 'bossHit'; hp: number } | { t: 'bossDown' } | { t: 'coin' } | { t: 'door' }
  | { t: 'puff' } | { t: 'crumble' } | { t: 'boing' } | { t: 'bounceOff' };

export interface Item { x: number; y: number; kind: 'gem' | 'scale' | 'shard' | 'acorn' | 'cap' | 'coin'; i: number; taken: boolean; had?: boolean; vy?: number; t: number; rise?: number }

export interface Enemy {
  kind: EnemyKind; x: number; y: number; w: number; h: number; vx: number; vy: number; dir: 1 | -1;
  alive: boolean; sx: number; sy: number; t: number; onGround: boolean; popT: number;
  /** Which of the level's bugs it is. */
  i: number;
  /** Where the flower grows once it is popped: the ground under where it started. None over a drop. */
  bed: number | null;
}

export interface Shot { x: number; y: number; vx: number; vy: number; r: number; t: number; life: number; kind: 'bubble' | 'icicle' | 'spore' | 'puff'; warn?: number }

export interface Platform { x0: number; y0: number; axis: 'h' | 'v'; range: number; x: number; y: number; w: number; dx: number; dy: number; t: number }

export interface Boss {
  id: BossId; x: number; y: number; w: number; h: number; vx: number; vy: number; hp: number; maxHp: number;
  state: string; t: number; dir: 1 | -1; vulnerable: boolean; hurtT: number; pace: number; cycle: number; onGround: boolean;
  /** Tongue reach (Captain Croak), wind (Baron Bluster). */
  extra: number;
  intro: number;
  fired: boolean;
}

export interface SimOptions {
  data: LevelData;
  world: WorldDef | null;
  tune: Tune;
  dragon: boolean;
  /** Dragon Scales already found in this level (shown see-through). */
  scalesHad: boolean[];
  shardHad: boolean;
}

const STEP = 1 / 120;
const key = (x: number, y: number) => y * 10000 + x;

/** How long the screen's one little bump lasts when a Keeper lands. */
export const SHAKE = 0.2;

export class Sim {
  readonly d: LevelData;
  readonly grid: Grid;
  readonly o: SimOptions;
  hero: HeroState;
  cap = false;
  inv = 0;
  state: 'play' | 'poof' | 'won' = 'play';
  poofT = 0;
  poofWhy: 'fall' | 'hit' | 'water' = 'hit';
  time = 0;
  gemsRun = 0;
  items: Item[] = [];
  enemies: Enemy[] = [];
  shots: Shot[] = [];
  platforms: Platform[] = [];
  springs: { x: number; y: number; squash: number }[] = [];
  flags: { x: number; y: number; on: boolean }[] = [];
  checkpoint: { x: number; y: number };
  clues: { x: number; y: number; text: string; near: boolean; sign?: boolean }[] = [];
  revealed = new Set<number>();
  crumbling = new Map<number, number>();
  gone = new Map<number, number>();
  /** Bugs popped in this go at the level. They stay popped. */
  popped = new Set<number>();
  boss: Boss | null = null;
  gateClosed = false;
  /** The keeper's gate has shut behind the hero, so a poof goes back to just inside it. */
  arenaReached = false;
  events: SimEvent[] = [];
  /** Last place the hero stood on solid ground (for the Easy bubble rescue). */
  safe: { x: number; y: number };
  ride: Platform | null = null;
  puffT = 0;
  puffShow = 0;
  wind = 0;
  shake = 0;
  private acc = 0;
  private prevJump = false;
  private prevPuff = false;

  constructor(o: SimOptions) {
    this.o = o;
    this.d = o.data;
    this.grid = { w: o.data.grid.w, h: o.data.grid.h, t: o.data.grid.t.slice() };
    this.checkpoint = { ...o.data.start };
    this.hero = newHero(o.data.start.x, o.data.start.y, o.dragon);
    this.safe = { x: this.hero.x, y: this.hero.y };
    const d = o.data;
    d.gems.forEach((g, i) => this.items.push({ x: g.x, y: g.y, kind: 'gem', i, taken: false, t: 0 }));
    d.scales.forEach((g, i) => this.items.push({ x: g.x, y: g.y, kind: 'scale', i, taken: false, had: o.scalesHad[i], t: 0 }));
    if (d.shard) this.items.push({ x: d.shard.x, y: d.shard.y, kind: 'shard', i: 0, taken: false, had: o.shardHad, t: 0 });
    d.acorns.forEach((g, i) => this.items.push({ x: g.x, y: g.y, kind: 'acorn', i, taken: false, t: 0 }));
    this.springs = d.springs.map((s) => ({ ...s, squash: 0 }));
    this.flags = d.flags.map((f) => ({ ...f, on: false }));
    this.clues = d.clues.map((c) => ({ ...c, near: false }));
    this.platforms = d.platforms.map((p) => ({ x0: p.x, y0: p.y, axis: p.axis, range: p.range, x: p.x, y: p.y, w: 3, dx: 0, dy: 0, t: 0 }));
    this.resetBugs();
    this.resetBoss();
    if (o.tune.assist) this.cap = true;
  }

  get pace(): number { return this.o.tune.pace * (this.o.world?.pace ?? 1.35); }
  get ice(): boolean { return !!this.o.world?.ice && this.d.theme === 'frost'; }

  /** Puts the bugs back where they started. The ones already popped stay flowers. */
  private resetBugs() {
    this.enemies = this.d.enemies.map((e, i) => {
      const size = e.kind === 'flyer' ? [0.9, 0.8] : e.kind === 'bubbler' ? [0.9, 1.1] : [0.9, 0.85];
      return { kind: e.kind, x: e.x + 0.5 - size[0] / 2, y: e.y + 1 - size[1], w: size[0], h: size[1], vx: 0, vy: 0, dir: -1 as const, alive: !this.popped.has(i), sx: e.x, sy: e.y, t: Math.random() * 3, onGround: false, popT: 0, i, bed: this.bed(e.x, e.y) };
    });
    this.shots = [];
  }

  private bed(x: number, y: number): number | null {
    for (let r = y; r < ROWS; r++) {
      const t = tileAt(this.grid, x, r);
      if (isSolid(t) || t === T.OneWay) return r;
      if (t !== T.Empty) return null;
    }
    return null;
  }

  private bossStart(b: { x: number; y: number; id: BossId }, h: number) { return { x: b.x + 4, y: b.id === 'bluster' ? 4 : b.y + 1 - h }; }

  private resetBoss() {
    const b = this.d.boss;
    if (b) {
      const size: Record<BossId, [number, number]> = { bristle: [2.2, 1.8], pinchy: [2.6, 1.6], brrr: [2.4, 2.6], croak: [2.4, 1.8], spore: [1.8, 2.4], bluster: [3, 2] };
      const [w, h] = size[b.id];
      const hp = this.o.tune.assist ? 2 : 3;
      this.boss = { id: b.id, ...this.bossStart(b, h), w, h, vx: 0, vy: 0, hp, maxHp: hp, state: 'wait', t: 0, dir: -1, vulnerable: false, hurtT: 0, pace: this.pace, cycle: 0, onGround: false, extra: 0, intro: 0, fired: false };
      // Open the gate again
      if (this.d.arena) for (let y = 2; y < 12; y++) if (tileAt(this.grid, this.d.arena.gate, y) === T.Brick) setTile(this.grid, this.d.arena.gate, y, T.Empty);
      this.gateClosed = false;
      this.items = this.items.filter((i) => i.kind !== 'coin');
    }
  }

  /** The keeper catches their breath too: back to where they started, with the hearts they have left. */
  private restBoss() {
    const b = this.boss!, s = this.d.boss!;
    if (b.hp <= 0) return;
    Object.assign(b, this.bossStart(s, b.h), { state: 'a', t: 0, vx: 0, vy: 0, dir: -1, vulnerable: false, hurtT: 0, cycle: 0, onGround: false, extra: 0, fired: false });
  }

  /** Back to the last flag after a poof, or to just inside the gate once a keeper's test has begun. */
  respawn(): void {
    const c = this.checkpoint;
    const dragon = this.o.dragon;
    this.hero = newHero(c.x, c.y, dragon);
    this.safe = { x: this.hero.x, y: this.hero.y };
    this.inv = this.arenaReached ? 2 : 1.4;
    this.state = 'play';
    this.ride = null;
    this.wind = 0;
    if (this.o.tune.assist) this.cap = true;
    this.resetBugs();
    if (this.arenaReached) this.restBoss();
  }

  emit(e: SimEvent) { this.events.push(e); }

  /** Advance by real time; steps at a fixed rate. */
  update(dt: number, inp: SimInput): void {
    this.acc = Math.min(this.acc + dt, 0.1);
    while (this.acc >= STEP) {
      this.acc -= STEP;
      const pressed = inp.jumpHeld && !this.prevJump;
      const puff = inp.puff && !this.prevPuff;
      this.prevJump = inp.jumpHeld; this.prevPuff = inp.puff;
      this.step(STEP, { ...inp, jumpPressed: pressed || inp.jumpPressed, puff });
      inp = { ...inp, jumpPressed: false };
    }
  }

  step(dt: number, inp: SimInput): void {
    this.shake = Math.max(0, this.shake - dt);
    this.puffShow = Math.max(0, this.puffShow - dt);
    if (this.state === 'won') { this.stepItems(dt); return; }
    if (this.state === 'poof') {
      this.poofT -= dt;
      return;
    }
    this.time += dt;
    this.inv = Math.max(0, this.inv - dt);
    this.stepPlatforms(dt);
    this.stepCrumbles(dt);
    const h = this.hero;
    // Ride moving ledges
    if (this.ride) {
      h.x += this.ride.dx; h.y += this.ride.dy;
      if (!(h.x + h.w > this.ride.x && h.x < this.ride.x + this.ride.w)) this.ride = null;
    }
    const feel = this.o.dragon ? DRAGON_FEEL : WREN_FEEL;
    let landedPlatform: Platform | null = null;
    const r = stepHero(h, inp, this.grid, dt, {
      feel, canGlide: this.cap || this.o.dragon, ice: this.ice, push: this.wind,
      extraFloor: (b, prevBottom) => {
        for (const p of this.platforms) {
          if (b.x + b.w > p.x + 0.05 && b.x < p.x + p.w - 0.05 && prevBottom <= p.y + 0.06 && b.y + b.h >= p.y) { landedPlatform = p; return p.y; }
        }
        return null;
      },
    });
    if (landedPlatform) this.ride = landedPlatform;
    else this.ride = null;
    if (r.jumped) this.emit({ t: 'jump' });
    if (r.flapped) this.emit({ t: 'flap' });
    if (r.landed) this.emit({ t: 'land' });
    if (r.landedOn) {
      const [lx, ly] = r.landedOn;
      if (tileAt(this.grid, lx, ly) === T.Crumble && !this.crumbling.has(key(lx, ly))) this.crumbling.set(key(lx, ly), 0.45);
    }
    if (h.onGround && !this.ride && groundBelow(h, this.grid)) {
      // Remember solid footing for the bubble rescue (not on crumbles)
      const under = tileAt(this.grid, Math.floor(h.x + h.w / 2), Math.floor(h.y + h.h + 0.05));
      if (under !== T.Crumble && under !== T.OneWay) this.safe = { x: h.x, y: h.y };
    }
    for (const [bx, by] of r.bumped) this.bump(bx, by);

    // Puff (the dragon)
    if (inp.puff && this.o.dragon && this.puffT <= 0) {
      this.puffT = 0.45; this.puffShow = 0.3;
      this.emit({ t: 'puff' });
      const zone = { x: h.facing > 0 ? h.x + h.w : h.x - 3.2, y: h.y - 0.4, w: 3.2, h: h.h + 0.8 };
      for (const e of this.enemies) if (e.alive && overlaps(zone, e)) this.pop(e);
      this.shots = this.shots.filter((s) => !(s.kind !== 'icicle' && overlaps(zone, { x: s.x - s.r, y: s.y - s.r, w: s.r * 2, h: s.r * 2 })));
    }
    this.puffT = Math.max(0, this.puffT - dt);

    // Springs
    for (const s of this.springs) {
      s.squash = Math.max(0, s.squash - dt * 3);
      const zone = { x: s.x + 0.1, y: s.y + 0.45, w: 0.8, h: 0.55 };
      if (h.vy >= 0 && overlaps(h, zone) && h.y + h.h <= s.y + 1.05) {
        h.vy = -SPRING_SPEED; h.jumping = false; h.onGround = false; h.flapsLeft = feel.flaps;
        s.squash = 1;
        this.emit({ t: 'spring' });
      }
    }

    this.revealFake();
    this.touchThings();
    this.stepEnemies(dt);
    this.stepShots(dt);
    if (this.boss) this.stepBoss(dt);
    this.stepItems(dt);

    // Hazards and falling
    const hz = touchingHazard(h, this.grid);
    if (hz === T.Water) this.poof('water');
    else if (hz === T.Thorn) this.hurt();
    if (h.y > ROWS + 0.5) this.poof('fall');
  }

  // ---------------------------------------------------------------- tiles

  private bump(x: number, y: number) {
    const t = tileAt(this.grid, x, y);
    if (t === T.Prize) {
      setTile(this.grid, x, y, T.Used);
      this.items.push({ x, y: y - 1, kind: 'gem', i: -1, taken: false, vy: -9, t: 0 });
      this.emit({ t: 'bump' });
    } else if (t === T.PrizeCap) {
      setTile(this.grid, x, y, T.Used);
      this.items.push({ x, y: y - 1, kind: 'cap', i: -1, taken: false, t: 0, rise: 1 });
      this.emit({ t: 'bump' });
    } else if (t === T.Hidden) {
      setTile(this.grid, x, y, T.Used);
      this.items.push({ x, y: y - 1, kind: 'acorn', i: -1, taken: false, t: 0, rise: 1 });
      this.emit({ t: 'secret' });
      this.emit({ t: 'bump' });
    } else this.emit({ t: 'bounceOff' });
    // Bugs standing on a bumped crate pop too
    for (const e of this.enemies) if (e.alive && Math.abs(e.y + e.h - y) < 0.1 && e.x + e.w > x && e.x < x + 1) this.pop(e);
  }

  private stepCrumbles(dt: number) {
    for (const [k, t] of this.crumbling) {
      const nt = t - dt;
      if (nt <= 0) {
        this.crumbling.delete(k);
        this.grid.t[Math.floor(k / 10000) * this.grid.w + (k % 10000)] = T.Empty;
        this.gone.set(k, 3);
        this.emit({ t: 'crumble' });
      } else this.crumbling.set(k, nt);
    }
    for (const [k, t] of this.gone) {
      const nt = t - dt;
      const x = k % 10000, y = Math.floor(k / 10000);
      if (nt <= 0 && !overlaps(this.hero, { x, y, w: 1, h: 1 })) { this.gone.delete(k); this.grid.t[y * this.grid.w + x] = T.Crumble; }
      else this.gone.set(k, nt);
    }
  }

  private revealFake() {
    const h = this.hero;
    for (let y = Math.floor(h.y); y <= Math.floor(h.y + h.h); y++) for (let x = Math.floor(h.x); x <= Math.floor(h.x + h.w); x++) {
      if (tileAt(this.grid, x, y) !== T.Fake || this.revealed.has(key(x, y))) continue;
      // Flood the whole pretend wall
      const todo = [[x, y]];
      while (todo.length) {
        const [cx, cy] = todo.pop()!;
        if (tileAt(this.grid, cx, cy) !== T.Fake || this.revealed.has(key(cx, cy))) continue;
        this.revealed.add(key(cx, cy));
        todo.push([cx + 1, cy], [cx - 1, cy], [cx, cy + 1], [cx, cy - 1]);
      }
      this.emit({ t: 'secret' });
    }
  }

  // ---------------------------------------------------------------- touching things

  private touchThings() {
    const h = this.hero;
    for (const it of this.items) {
      if (it.taken || (it.rise ?? 0) > 0) continue;
      const box = it.kind === 'gem' ? { x: it.x + 0.15, y: it.y + 0.15, w: 0.7, h: 0.7 } : { x: it.x, y: it.y - 0.1, w: 1, h: 1.1 };
      if (!overlaps(h, box)) continue;
      it.taken = true;
      switch (it.kind) {
        case 'gem': this.gemsRun++; this.emit({ t: 'gem' }); break;
        case 'scale': this.emit({ t: 'scale', i: it.i }); break;
        case 'shard': this.emit({ t: 'shard' }); break;
        case 'acorn': this.emit({ t: 'acorn' }); break;
        case 'cap': this.cap = true; this.emit({ t: 'cap' }); break;
        case 'coin': this.state = 'won'; this.emit({ t: 'coin' }); break;
      }
    }
    this.flags.forEach((f, i) => {
      if (!f.on && h.x + h.w > f.x && h.x < f.x + 1) {
        f.on = true;
        if (this.o.tune.checkpoints) this.checkpoint = { x: f.x, y: f.y };
        this.emit({ t: 'flag', i });
      }
    });
    for (const c of this.clues) {
      const near = overlaps(h, { x: c.x - 0.3, y: c.y - 1, w: 1.6, h: 2 });
      if (near && !c.near) this.emit({ t: 'clue', text: c.text, x: c.x + 0.5, y: c.y });
      c.near = near;
    }
    const ex = this.d.exit;
    if (ex && overlaps(h, { x: ex.x + 0.2, y: ex.y - 2, w: 1.6, h: 3 })) { this.state = 'won'; this.emit({ t: 'exit' }); }
    const door = this.d.door;
    if (door && overlaps(h, { x: door.x - 0.5, y: door.y - 3, w: 3, h: 4 })) { this.state = 'won'; this.emit({ t: 'door' }); }
    const a = this.d.arena;
    if (a && this.boss && !this.gateClosed && h.x > a.gate + 2.5 && this.boss.hp > 0) {
      this.gateClosed = true;
      this.arenaReached = true;
      this.checkpoint = { x: a.gate + 2, y: 11 };
      for (let y = 2; y < 12; y++) setTile(this.grid, a.gate, y, T.Brick);
      this.boss.state = 'intro'; this.boss.t = 0;
      this.emit({ t: 'gate' });
    }
  }

  private stepItems(dt: number) {
    for (const it of this.items) {
      it.t += dt;
      if (it.rise !== undefined && it.rise > 0) { it.rise = Math.max(0, it.rise - dt * 2.2); }
      if (it.vy !== undefined && !it.taken) {
        // A gem popped out of a crate: up, then into the HUD
        it.vy += 30 * dt; it.y += it.vy * dt;
        if (it.vy > 4) { it.taken = true; this.gemsRun++; this.emit({ t: 'gem' }); }
      }
      if (it.kind === 'coin' && !it.taken) {
        // Floats down to the arena floor
        const floor = 11;
        if (it.y < floor) it.y = Math.min(floor, it.y + dt * 2.5);
      }
    }
  }

  // ---------------------------------------------------------------- enemies

  private pop(e: Enemy) {
    e.alive = false; e.popT = 0.6;
    this.popped.add(e.i);
    this.emit({ t: 'stomp', x: e.x + e.w / 2, y: e.y + e.h / 2 });
  }

  private stepEnemies(dt: number) {
    const h = this.hero;
    const pace = this.pace;
    for (const e of this.enemies) {
      if (!e.alive) { e.popT = Math.max(0, e.popT - dt); continue; }
      e.t += dt;
      // Only wake up near the hero
      if (Math.abs(e.x - h.x) > 22) continue;
      switch (e.kind) {
        case 'walker': case 'prickly': case 'hopper': {
          const speed = (e.kind === 'prickly' ? 1.3 : 1.6) * pace;
          e.vx = e.dir * speed;
          if (e.kind === 'hopper' && e.onGround && e.t > 1.4 / pace) { e.vy = -12; e.t = 0; }
          e.vy = Math.min(e.vy + 50 * dt, 18);
          const res = moveBody(e as Body, this.grid, dt);
          e.onGround = (e as Body).onGround;
          if (res.hitWall) e.dir = (-e.dir) as 1 | -1;
          else if (e.onGround) {
            // Turn at ledges
            const fx = e.dir > 0 ? e.x + e.w + 0.05 : e.x - 0.05;
            const below = tileAt(this.grid, Math.floor(fx), Math.floor(e.y + e.h + 0.1));
            if (!isSolid(below) && below !== T.OneWay) e.dir = (-e.dir) as 1 | -1;
          }
          if (e.y > ROWS + 1) e.alive = false;
          break;
        }
        case 'flyer':
          e.x = e.sx + 0.05 + Math.sin(e.t * 0.7 * pace) * 2.5;
          e.y = e.sy + 0.1 + Math.sin(e.t * 2.1 * pace) * 1.1;
          e.dir = Math.cos(e.t * 0.7 * pace) > 0 ? 1 : -1;
          break;
        case 'bubbler':
          e.dir = h.x < e.x ? -1 : 1;
          if (e.t > 2.8 / pace && Math.abs(h.x - e.x) < 13) {
            e.t = 0;
            this.shots.push({ x: e.x + e.w / 2 + e.dir * 0.5, y: e.y + 0.3, vx: e.dir * 3.2 * pace, vy: 0, r: 0.35, t: 0, life: 5, kind: 'bubble' });
          }
          break;
      }
      // Touching the hero
      if (!overlaps(h, e)) continue;
      const stomp = h.vy > 0.5 && h.y + h.h - e.y < 0.55;
      if (stomp && e.kind !== 'prickly') {
        this.pop(e);
        h.vy = h.jumping || this.prevJump ? -18 : -12;
        h.flapsLeft = (this.o.dragon ? DRAGON_FEEL : WREN_FEEL).flaps;
      } else this.hurt();
    }
  }

  private stepShots(dt: number) {
    const h = this.hero;
    for (const s of this.shots) {
      s.t += dt;
      if (s.warn !== undefined && s.warn > 0) { s.warn -= dt; continue; }
      if (s.kind === 'bubble') { s.vy = Math.sin(s.t * 3) * 0.8; }
      if (s.kind === 'spore') {
        // Drift gently towards the hero
        const dx = h.x + h.w / 2 - s.x, dy = h.y + h.h / 2 - s.y;
        const d = Math.hypot(dx, dy) || 1;
        s.vx += (dx / d) * 3 * dt; s.vy += (dy / d) * 3 * dt;
        const sp = Math.hypot(s.vx, s.vy), max = 2.4 * (this.boss?.pace ?? 1);
        if (sp > max) { s.vx *= max / sp; s.vy *= max / sp; }
      }
      if (s.kind === 'icicle' || s.kind === 'puff') s.vy = Math.min(s.vy + 30 * dt, s.kind === 'icicle' ? 14 : 6);
      s.x += s.vx * dt; s.y += s.vy * dt;
      if (isSolid(tileAt(this.grid, Math.floor(s.x), Math.floor(s.y + (s.kind === 'icicle' ? s.r : 0))))) s.life = 0;
      if (overlaps(h, { x: s.x - s.r * 0.8, y: s.y - s.r * 0.8, w: s.r * 1.6, h: s.r * 1.6 })) {
        if (s.kind === 'bubble' && h.vy > 0.5 && h.y + h.h < s.y) { h.vy = -13; s.life = 0; this.emit({ t: 'boing' }); }
        else { this.hurt(); s.life = 0; }
      }
    }
    this.shots = this.shots.filter((s) => s.t < s.life && s.life > 0);
  }

  // ---------------------------------------------------------------- the hero

  hurt(): void {
    if (this.inv > 0 || this.state !== 'play') return;
    if (this.cap) {
      this.cap = false; this.inv = 1.6;
      this.hero.vy = -10; this.hero.vx = -this.hero.facing * 6;
      this.emit({ t: 'capLost' });
      return;
    }
    this.poof('hit');
  }

  poof(why: 'fall' | 'hit' | 'water'): void {
    if (this.state !== 'play') return;
    // Easy: a bubble carries you back from pits and water
    if ((why === 'fall' || why === 'water') && this.o.tune.assist) {
      this.hero.x = this.safe.x; this.hero.y = this.safe.y; this.hero.vx = 0; this.hero.vy = 0;
      this.inv = 1.2;
      this.emit({ t: 'rescue' });
      return;
    }
    this.state = 'poof'; this.poofT = 1.1; this.poofWhy = why;
    this.emit({ t: 'poof', why });
  }

  // ---------------------------------------------------------------- moving ledges

  private stepPlatforms(dt: number) {
    for (const p of this.platforms) {
      p.t += dt;
      const speed = p.axis === 'h' ? 1.9 : 1.5;
      const period = (p.range / speed) * 2;
      const ph = (p.t % period) / period;
      const tri = ph < 0.5 ? ph * 2 : 2 - ph * 2;
      const ease = tri * tri * (3 - 2 * tri);
      const nx = p.axis === 'h' ? p.x0 + ease * p.range : p.x0;
      const ny = p.axis === 'v' ? p.y0 - ease * p.range : p.y0;
      p.dx = nx - p.x; p.dy = ny - p.y; p.x = nx; p.y = ny;
    }
  }

  // ---------------------------------------------------------------- the castle keepers

  private arenaX(): [number, number] {
    const a = this.d.arena!;
    return [a.gate + 1.2, this.grid.w - 2.2];
  }

  private stepBoss(dt: number) {
    const b = this.boss!;
    const h = this.hero;
    b.hurtT = Math.max(0, b.hurtT - dt);
    if (!this.gateClosed || b.state === 'wait') return;
    const [x0, x1] = this.arenaX();
    const floorY = 12;
    b.t += dt;
    const towards: 1 | -1 = h.x + h.w / 2 < b.x + b.w / 2 ? -1 : 1;
    const go = (s: string) => { b.state = s; b.t = 0; };
    const gravity = () => {
      b.vy = Math.min(b.vy + 45 * dt, 25); b.y += b.vy * dt;
      b.onGround = false;
      if (b.y + b.h >= floorY) { b.y = floorY - b.h; b.vy = 0; b.onGround = true; }
    };
    const walk = (speed: number) => {
      b.x += b.vx * dt;
      if (b.x < x0) { b.x = x0; b.vx = Math.abs(b.vx); }
      if (b.x + b.w > x1) { b.x = x1 - b.w; b.vx = -Math.abs(b.vx); }
      void speed;
    };
    const p = b.pace;
    const vulnFor = (s: number) => s / Math.max(0.8, this.o.tune.pace);

    if (b.state === 'intro') { b.dir = towards; if (b.t > 1.2) go('a'); }
    else if (b.state === 'giveup') { b.vulnerable = false; if (b.id !== 'bluster' || b.onGround) gravity(); else { b.y = Math.min(floorY - b.h, b.y + dt * 3); } return; }
    else switch (b.id) {
      case 'bristle':
        // Walks, curls up, rolls to a wall, gets dizzy
        gravity();
        if (b.state === 'a') { b.vulnerable = false; b.dir = towards; b.vx = towards * 2.2 * p; walk(0); if (b.t > 2) go('curl'); }
        else if (b.state === 'curl') { b.vx = 0; b.extra = 1; if (b.t > 0.6) { go('roll'); b.vx = b.dir * 9 * p; } }
        else if (b.state === 'roll') { b.x += b.vx * dt; if (b.x <= x0 || b.x + b.w >= x1) { b.x = Math.max(x0, Math.min(x1 - b.w, b.x)); this.shake = SHAKE; b.extra = 0; go('dizzy'); this.emit({ t: 'bounceOff' }); } }
        else if (b.state === 'dizzy') { b.vulnerable = true; b.vx = 0; if (b.t > vulnFor(2.2)) { b.vulnerable = false; go('a'); } }
        break;
      case 'pinchy':
        // Scuttles, snaps her claws up, blows bubbles, then rests
        gravity();
        if (b.state === 'a') { b.vulnerable = false; b.extra = 0; if (!b.vx) b.vx = 4 * p; walk(0); if (b.t > 2.4) go('claws'); }
        else if (b.state === 'claws') { b.extra = 1; b.vx = 0; if (b.t > 0.9) { go('bubbles'); b.cycle = 0; } }
        else if (b.state === 'bubbles') {
          b.extra = 0;
          if (b.t > 0.45 * (b.cycle + 1) && b.cycle < 3) {
            b.cycle++;
            this.shots.push({ x: b.x + b.w / 2, y: b.y, vx: towards * (2 + b.cycle * 0.8) * p, vy: -1, r: 0.45, t: 0, life: 4.5, kind: 'bubble' });
          }
          if (b.t > 1.8) go('rest');
        } else if (b.state === 'rest') { b.vulnerable = true; if (b.t > vulnFor(1.9)) { b.vulnerable = false; b.vx = towards * 4 * p; go('a'); } }
        break;
      case 'brrr':
        // Big leaps; icicles fall when he lands; then he puffs and pants
        gravity();
        if (b.state === 'a') {
          b.vulnerable = false;
          if (b.t > 0.5 && b.onGround) {
            const target = Math.max(x0, Math.min(x1 - b.w, h.x - b.w / 2));
            b.vy = -19; b.vx = (target - b.x) / 0.85; b.dir = towards; go('leap');
          }
        } else if (b.state === 'leap') {
          b.x += b.vx * dt; b.x = Math.max(x0, Math.min(x1 - b.w, b.x));
          if (b.onGround && b.t > 0.2) {
            b.vx = 0; this.shake = SHAKE; this.emit({ t: 'bounceOff' });
            for (let i = 0; i < 3 + Math.round(p); i++) {
              const ix = x0 + 1 + Math.random() * (x1 - x0 - 2);
              this.shots.push({ x: ix, y: 2.2, vx: 0, vy: 0, r: 0.4, t: 0, life: 4, kind: 'icicle', warn: 0.8 + i * 0.25 });
            }
            b.cycle++;
            go(b.cycle % 2 === 0 ? 'pant' : 'a');
          }
        } else if (b.state === 'pant') { b.vulnerable = true; if (b.t > vulnFor(1.8)) { b.vulnerable = false; go('a'); } }
        break;
      case 'croak':
        // Hops closer, licks with a long tongue (jump over it!), then rests with the tongue out
        gravity();
        if (b.state === 'a') {
          b.vulnerable = false; b.extra = 0; b.dir = towards;
          if (b.onGround && b.t > 0.55) { b.vy = -11; b.vx = towards * 4 * p; b.cycle++; b.t = 0; }
          if (!b.onGround) { b.x += b.vx * dt; b.x = Math.max(x0, Math.min(x1 - b.w, b.x)); }
          if (b.onGround && b.cycle >= 3) { b.cycle = 0; go('aim'); }
        } else if (b.state === 'aim') { b.dir = towards; if (b.t > 0.6) go('tongue'); }
        else if (b.state === 'tongue') {
          b.extra = Math.min(7, b.t * 22);
          const tongue = { x: b.dir > 0 ? b.x + b.w : b.x + 0 - b.extra, y: floorY - 1.15, w: b.extra, h: 0.45 };
          if (overlaps(h, tongue)) this.hurt();
          if (b.t > 0.55) go('tired');
        } else if (b.state === 'tired') { b.extra = 2.2; b.vulnerable = true; if (b.t > vulnFor(1.7)) { b.vulnerable = false; b.extra = 0; go('a'); } }
        break;
      case 'spore': {
        // Pops between three spots, sends drifting spores, then nods off
        const spots = [x0 + 2.5, (x0 + x1) / 2 - b.w / 2, x1 - 2.5 - b.w];
        if (b.state === 'a') { b.vulnerable = false; b.fired = false; b.extra = Math.max(0, 1 - b.t * 3); if (b.t > 0.35) { b.x = spots[(b.cycle + 1) % 3]; b.y = (b.cycle + 1) % 3 === 1 ? floorY - b.h : 7 - b.h; b.cycle++; go('appear'); } }
        else if (b.state === 'appear') {
          b.extra = Math.min(1, b.t * 3); b.dir = towards;
          if (!b.fired && b.t > 0.6) {
            b.fired = true;
            for (let i = 0; i < 2 + Math.round(p - 0.6); i++) this.shots.push({ x: b.x + b.w / 2, y: b.y + 0.6, vx: (i - 1) * 1.5, vy: -1.5, r: 0.38, t: 0, life: 4.2, kind: 'spore' });
          }
          if (b.t > 2.2) {
            const nap = b.cycle % 3 === 0;
            go(nap ? 'sleepy' : 'a');
            // On Easy his spores fade as he nods off. Otherwise they are still in the way for most of his nap.
            if (nap && this.o.tune.pace < 1) for (const s of this.shots) s.life = Math.min(s.life, s.t + 1);
          }
        } else if (b.state === 'sleepy') {
          b.extra = 1;
          if (b.y + b.h < floorY) b.y = Math.min(floorY - b.h, b.y + dt * 5);
          else { b.vulnerable = true; }
          if (b.t > vulnFor(2.4)) { b.vulnerable = false; go('a'); }
        }
        break;
      }
      case 'bluster': {
        // Blows wind across the room, drops puffs, then lands out of breath
        if (b.state === 'a') {
          b.vulnerable = false; this.wind = 0;
          if (!b.vx) b.vx = 3 * p;
          walk(0);
          b.y += (3.5 - b.y) * Math.min(1, dt * 2);
          if (b.t > 2.2) go('gust');
        } else if (b.state === 'gust') {
          b.dir = towards;
          this.wind = -towards * 11 * Math.min(1, b.t * 2) * p;
          b.extra = 1;
          if (b.t > 0.5 && b.cycle < Math.floor(b.t / 0.6)) {
            b.cycle++;
            this.shots.push({ x: b.x + b.w / 2 + (Math.random() - 0.5) * 2, y: b.y + b.h, vx: 0, vy: 1, r: 0.4, t: 0, life: 4, kind: 'puff' });
          }
          if (b.t > 2.4) { this.wind = 0; b.cycle = 0; b.extra = 0; go('land'); }
        } else if (b.state === 'land') {
          b.y = Math.min(floorY - b.h, b.y + dt * 6);
          if (b.y >= floorY - b.h) { b.vulnerable = true; if (b.t > 0.5 + vulnFor(1.8)) { b.vulnerable = false; go('a'); } }
        }
        break;
      }
    }

    // Touching the keeper
    if (b.state === 'intro' || b.hurtT > 0) return;
    if (!overlaps(h, b)) return;
    const fromAbove = h.vy > 0.3 && h.y + h.h - b.y < 0.7;
    if (fromAbove && b.vulnerable) {
      b.hp--; b.hurtT = 0.9; b.vulnerable = false;
      h.vy = -17; h.vx = (h.x < b.x + b.w / 2 ? -1 : 1) * 6;
      this.wind = 0; b.extra = 0;
      if (b.hp <= 0) {
        go('giveup');
        this.shots = [];
        this.items.push({ x: Math.round((x0 + x1) / 2 - 0.5), y: 4, kind: 'coin', i: 0, taken: false, t: 0 });
        this.emit({ t: 'bossDown' });
      } else {
        b.pace *= 1.14;
        this.emit({ t: 'bossHit', hp: b.hp });
        go('a');
      }
    } else if (fromAbove && (b.id === 'bristle' || b.id === 'pinchy') && b.extra === 0 && b.state !== 'roll') {
      // Bounce off harmlessly
      h.vy = -13; this.emit({ t: 'bounceOff' });
    } else this.hurt();
  }
}
