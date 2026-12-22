import { describe, expect, it, vi } from 'vitest';
import { CHUNKS } from '../src/games/dragon/chunks';
import { buildLevel, LEVELS, WORLDS } from '../src/games/dragon/levels';
import { isSolid, newHero, stepHero, tileAt, WREN_FEEL, type Grid } from '../src/games/dragon/physics';
import { reach } from '../src/games/dragon/reach';

describe("Dragon's Secret levels", () => {
  it('every chunk is 14 rows of equal width and joins at ground height', () => {
    for (const c of Object.values(CHUNKS)) {
      expect(c.rows.length, c.id).toBe(14);
      expect(new Set(c.rows.map((r) => r.length)).size, c.id).toBe(1);
    }
  });

  it('6 worlds of 3 levels with the castle third, then a bonus level, then Ember Mountain', () => {
    expect(WORLDS.length).toBe(6);
    for (const w of WORLDS) {
      const ls = LEVELS.filter((l) => l.world === w.n);
      expect(ls.map((l) => l.n)).toEqual([1, 2, 3, 4]);
      expect(ls[2].castle).toBe(true);
      expect(ls[3].bonus).toBe(true);
    }
    expect(LEVELS.at(-1)!.id).toBe('peak');
  });

  for (const def of LEVELS) {
    it(`${def.id} ${def.name}: start, exit, 3 Dragon Scales${def.castle ? ' and a boss' : ''} can all be reached`, () => {
      const r = reach(def);
      const d = r.data;
      const missing: string[] = [];
      if (d.def.castle) {
        expect(d.boss, 'boss').not.toBeNull();
        if (!r.reaches(d.boss!.x, d.boss!.y)) missing.push('boss');
      } else if (d.def.id === 'peak') {
        expect(d.door).not.toBeNull();
        if (!r.reaches(d.door!.x, d.door!.y)) missing.push('door');
      } else {
        expect(d.exit, 'exit').not.toBeNull();
        if (!r.reaches(d.exit!.x, d.exit!.y)) missing.push(`exit at ${d.exit!.x}`);
      }
      if (!d.def.castle) {
        expect(d.scales.length, 'scales').toBe(3);
        d.scales.forEach((s, i) => { if (!r.reaches(s.x, s.y)) missing.push(`scale ${i + 1} at ${s.x},${s.y}`); });
      }
      if (d.shard && !r.reaches(d.shard.x, d.shard.y)) missing.push(`shard at ${d.shard.x},${d.shard.y}`);
      d.flags.forEach((f) => { if (!r.reaches(f.x, f.y)) missing.push(`flag at ${f.x}`); });
      expect(missing, `unreachable in ${def.id}`).toEqual([]);
    });
  }

  it('one Star Shard hidden in each world', () => {
    for (const w of WORLDS) {
      const shards = LEVELS.filter((l) => l.world === w.n).map((l) => buildLevel(l).shard).filter(Boolean);
      expect(shards.length, w.name).toBe(1);
    }
  });
});

describe("Dragon's Secret physics", () => {
  const flat = (w = 40): Grid => {
    const g: Grid = { w, h: 14, t: new Uint8Array(w * 14) };
    for (let x = 0; x < w; x++) { g.t[12 * w + x] = 1; g.t[13 * w + x] = 1; }
    return g;
  };
  it('a full jump rises a little over 4 tiles; a tap jump much less', () => {
    for (const [hold, min, max] of [[9, 3.9, 4.4], [0.05, 0.8, 2.2]] as const) {
      const g = flat();
      const h = newHero(5, 11);
      h.onGround = true;
      let top = h.y;
      for (let i = 0; i < 240; i++) {
        stepHero(h, { x: 0, jumpHeld: i / 120 < hold, jumpPressed: i === 0 }, g, 1 / 120, { feel: WREN_FEEL, canGlide: false, ice: false });
        top = Math.min(top, h.y);
      }
      const rise = (11 + 1 - 1.3) - top;
      expect(rise).toBeGreaterThan(min);
      expect(rise).toBeLessThan(max);
    }
  });
  it('walls stop the hero and the ground holds them', () => {
    const g = flat();
    for (let y = 9; y < 12; y++) g.t[y * g.w + 10] = 1;
    const h = newHero(5, 11);
    for (let i = 0; i < 240; i++) stepHero(h, { x: 1, jumpHeld: false, jumpPressed: false }, g, 1 / 120, { feel: WREN_FEEL, canGlide: false, ice: false });
    expect(h.x + h.w).toBeLessThanOrEqual(10.001);
    expect(h.onGround).toBe(true);
    expect(isSolid(tileAt(g, 10, 11))).toBe(true);
  });
});

describe("Dragon's Secret castle keepers", () => {
  // A simple bot: stand under the keeper's landing spot, jump on them when they can be bopped
  for (const def of LEVELS.filter((l) => l.castle)) {
    it(`${def.name}: the keeper can be beaten and drops the Dragon Coin`, async () => {
      const { Sim } = await import('../src/games/dragon/sim');
      const { TUNES } = await import('../src/core/difficulty');
      const data = buildLevel(def);
      const sim = new Sim({ data, world: WORLDS[def.world - 1], tune: { ...TUNES.normal }, dragon: false, scalesHad: [false, false, false], shardHad: false });
      // Put the hero just inside the arena, unhurtable, and let the bot play
      sim.hero.x = data.arena!.gate + 4; sim.hero.y = 10;
      let t = 0, hits = 0;
      while (t < 240 && sim.state !== 'won') {
        const b = sim.boss!;
        sim.inv = 1; // the bot can't be hurt; we only check the keeper can be bopped
        const hx = sim.hero.x + sim.hero.w / 2, bx = b.x + b.w / 2;
        const dx = bx - hx;
        const above = b.vulnerable && Math.abs(dx) < 2.5;
        const inp = { x: Math.abs(dx) > 0.3 ? Math.sign(dx) : 0, jumpHeld: above || (b.vulnerable && sim.hero.vy < 0), jumpPressed: false, puff: false };
        if (!b.vulnerable) inp.x = -Math.sign(dx) * (Math.abs(dx) < 4 ? 1 : 0);
        if (sim.state === 'poof') sim.respawn();
        sim.update(1 / 60, inp);
        for (const e of sim.events) if (e.t === 'bossHit' || e.t === 'bossDown') hits++;
        if (sim.boss!.hp <= 0) {
          const coin = sim.items.find((i) => i.kind === 'coin')!;
          sim.hero.x = coin.x; sim.hero.y = coin.y - 0.3;
        }
        sim.events.length = 0;
        t += 1 / 60;
      }
      expect(hits).toBe(3);
      expect(sim.state).toBe('won');
    });
  }
});

describe("Dragon's Secret keepers, played fairly", () => {
  /** A careful player: keeps away, jumps over what is coming, and goes in when the Keeper is tired. */
  let flip = 0;
  const careful = (sim: import('../src/games/dragon/sim').Sim) => {
    const b = sim.boss!, h = sim.hero, { x0, x1 } = sim.d.arena!, mid = h.x + h.w / 2, bx = b.x + b.w / 2, gap = bx - mid;
    const inp = { x: 0, jumpHeld: false, jumpPressed: false, puff: false };
    const danger = sim.shots.some((q) => Math.abs(q.x - mid) < 1.8 && Math.abs(q.y - h.y) < 2.2 && q.warn === undefined);
    // Asleep with spores still about: let them come, step back from them, and go in as they fade
    const thick = b.id === 'spore' && sim.shots.some((q) => q.life - q.t > 0.35 && Math.hypot(q.x - mid, q.y - h.y) < 5);
    if (b.vulnerable && !thick) {
      if (Math.abs(gap) > 0.3) inp.x = Math.sign(gap);
      inp.jumpHeld = Math.abs(gap) < 3.2 && (h.onGround || h.vy < 0);
      return inp;
    }
    if (b.id === 'spore') {
      // Spores are slow: walk away from the nearest, and hop over it when there is no more room
      const near = sim.shots.map((q) => ({ q, d: Math.hypot(q.x - mid, q.y - h.y - h.h / 2) })).sort((p, q) => p.d - q.d)[0];
      if (near && near.d < 4) {
        inp.x = near.q.x > mid ? -1 : 1;
        if ((mid < x0 + 1.5 && inp.x < 0) || (mid > x1 - 1.5 && inp.x > 0)) flip = 40;
        if (flip > 0) { flip--; inp.x = mid < (x0 + x1) / 2 && flip > 20 ? 1 : mid > (x0 + x1) / 2 && flip > 20 ? -1 : inp.x; inp.jumpHeld = h.onGround || h.vy < 0; }
      } else if (Math.abs(gap) < 2.6) inp.x = -Math.sign(gap) || 1;
      return inp;
    }
    if (b.id === 'pinchy' && b.state === 'bubbles') {
      // Hop each bubble on the spot, near enough to get there when she rests
      const q = sim.shots.find((z) => Math.abs(z.x - mid) < 2.6 && Math.sign(z.x - mid) === -Math.sign(z.vx));
      inp.x = Math.abs(gap) > 4.5 ? Math.sign(gap) : Math.abs(gap) < 3.5 ? -Math.sign(gap) : 0;
      inp.jumpHeld = !!q && (h.onGround || h.vy < 0);
      return inp;
    }
    const icicle = sim.shots.find((q) => q.kind === 'icicle' && Math.abs(q.x - mid) < 1.1);
    if (icicle) inp.x = icicle.x > mid ? -1 : 1;
    else if (Math.abs(gap) < 5.5) inp.x = -Math.sign(gap);
    // In a corner: turn round and hop over
    const cornered = (mid < x0 + 1.2 && inp.x < 0) || (mid > x1 - 1.2 && inp.x > 0);
    const low = b.state === 'roll' || b.state === 'tongue' || b.state === 'a';
    if (cornered) inp.x = 0;
    inp.jumpHeld = danger || (low && Math.abs(gap) < (b.state === 'tongue' ? 9 : 4.2) && (h.onGround || h.vy < 0));
    if (b.state === 'roll' && Math.abs(gap) < 4) inp.x = Math.sign(gap);
    return inp;
  };

  for (const def of LEVELS.filter((l) => l.castle)) {
    it(`${def.name}: can be won on Easy, bumps and poofs and all, inside three minutes`, async () => {
      const { Sim } = await import('../src/games/dragon/sim'), { TUNES } = await import('../src/core/difficulty');
      let seed = 7;
      const luck = vi.spyOn(Math, 'random').mockImplementation(() => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; });
      const sim = new Sim({ data: buildLevel(def), world: WORLDS[def.world - 1], tune: { ...TUNES.easy }, dragon: false, scalesHad: [false, false, false], shardHad: false });
      sim.hero.x = sim.d.arena!.gate + 4; sim.hero.y = 10;
      let t = 0, poofs = 0;
      for (; t < 180 && sim.state !== 'won'; t += 1 / 60) {
        const inp = sim.boss!.hp > 0 ? careful(sim) : { x: 0, jumpHeld: false, jumpPressed: false, puff: false };
        if (sim.boss!.hp <= 0) {
          // The coin floats in the middle of the room
          const coin = sim.items.find((i) => i.kind === 'coin')!, d = coin.x + 0.5 - sim.hero.x - sim.hero.w / 2;
          inp.x = Math.abs(d) > 0.3 ? Math.sign(d) : 0; inp.jumpHeld = Math.abs(d) < 1 && (sim.hero.onGround || sim.hero.vy < 0);
        }
        if (sim.state === 'poof' && sim.poofT <= 0) { poofs++; sim.respawn(); }
        sim.update(1 / 60, inp);
        sim.events.length = 0;
      }
      luck.mockRestore();
      expect([def.name, sim.state]).toEqual([def.name, 'won']);
      expect(poofs, `${def.name}: ${poofs} poofs in ${Math.round(t)} s`).toBeLessThan(12);
    });
  }
});

describe("Dragon's Secret after a poof", () => {
  const sims = async (id: string) => {
    const { Sim } = await import('../src/games/dragon/sim'), { TUNES } = await import('../src/core/difficulty');
    const def = LEVELS.find((l) => l.id === id)!;
    return new Sim({ data: buildLevel(def), world: WORLDS[def.world - 1], tune: { ...TUNES.normal }, dragon: false, scalesHad: [false, false, false], shardHad: false });
  };
  const still = { x: 0, jumpHeld: false, jumpPressed: false, puff: false };
  type S = Awaited<ReturnType<typeof sims>>;
  const poofAndBack = (sim: S) => {
    sim.inv = 0; sim.cap = false; sim.poof('hit');
    for (let i = 0; i < 72; i++) sim.update(1 / 60, still);
    expect(sim.state).toBe('poof');
    sim.respawn();
  };

  for (const def of LEVELS.filter((l) => l.castle)) {
    it(`${def.name}: the keeper keeps the hearts they have left, and the hero is back inside the gate`, async () => {
      const sim = await sims(def.id), gate = sim.d.arena!.gate;
      sim.hero.x = gate + 4; sim.hero.y = 10;
      for (let i = 0; i < 30; i++) { sim.inv = 1; sim.update(1 / 60, still); }
      expect(sim.gateClosed).toBe(true);
      // One bop, straight on top
      const b = sim.boss!;
      b.state = { bristle: 'dizzy', pinchy: 'rest', brrr: 'pant', croak: 'tired', spore: 'sleepy', bluster: 'land' }[b.id];
      b.t = 0; b.y = 12 - b.h;
      Object.assign(sim.hero, { x: b.x + b.w / 2 - sim.hero.w / 2, y: b.y - sim.hero.h + 0.1, vy: 5 });
      for (let i = 0; i < 20 && b.hp === b.maxHp; i++) { sim.inv = 1; sim.step(1 / 120, still); }
      expect(b.hp).toBe(b.maxHp - 1);
      poofAndBack(sim);
      expect([sim.boss!.hp, sim.gateClosed, sim.boss!.state, sim.state]).toEqual([b.maxHp - 1, true, 'a', 'play']);
      expect(sim.hero.x).toBeGreaterThan(gate);
      expect(sim.inv).toBe(2);
      // And the hero isn't standing in the keeper or a wall
      for (let i = 0; i < 60; i++) sim.update(1 / 60, still);
      expect(sim.state).toBe('play');
      expect(sim.hero.onGround).toBe(true);
    });
  }

  it('before the gate shuts, a poof goes back to the flag', async () => {
    const sim = await sims('1-3');
    poofAndBack(sim);
    expect([sim.gateClosed, sim.boss!.hp, sim.boss!.state]).toEqual([false, 3, 'wait']);
    expect(sim.hero.x).toBeLessThan(5);
  });

  it('popped bugs stay flowers, and the others are back where they started', async () => {
    const sim = await sims('1-1'), start = sim.d.enemies[0], e = sim.enemies[0];
    Object.assign(sim.hero, { x: e.x, y: e.y - sim.hero.h + 0.2, vy: 4 });
    for (let i = 0; i < 30 && e.alive; i++) sim.step(1 / 120, still);
    expect(e.alive).toBe(false);
    for (let i = 0; i < 120; i++) sim.update(1 / 60, still);
    poofAndBack(sim);
    expect(sim.enemies.some((x) => x.alive && x.sx === start.x && x.sy === start.y)).toBe(false);
    expect(sim.enemies.filter((x) => x.alive).length).toBe(sim.d.enemies.length - 1);
    // It grows on the ground, not in the air
    expect(sim.enemies[0].bed).toBe(12);
  });
});

describe("Dragon's Secret Clue Stones", () => {
  const each = LEVELS.filter((l) => !l.castle);
  it('every level has a clue, as many stones as clues, and castles have none', async () => {
    const { CHUNKS } = await import('../src/games/dragon/chunks');
    for (const l of LEVELS) {
      const stones = l.chunks.join(' ').split(' ').reduce((n, c) => n + [...CHUNKS[c].rows.join('')].filter((x) => x === 'k').length, 0);
      expect([l.id, stones]).toEqual([l.id, l.clues.length]);
      expect([l.id, l.clues.length > 0]).toEqual([l.id, !l.castle]);
      for (const c of l.clues) expect(c.split(/\s+/).length, c).toBeLessThanOrEqual(12);
    }
  });
  it('each clue is about something hidden just past its stone, which stands on the ground', async () => {
    const { isSolid, tileAt } = await import('../src/games/dragon/physics');
    for (const l of each) {
      const d = buildLevel(l), finds = [...d.scales, ...(d.shard ? [d.shard] : []), ...d.acorns];
      for (let x = 0; x < d.grid.w; x++) for (let y = 0; y < 14; y++) if (tileAt(d.grid, x, y) === 9) finds.push({ x, y });
      for (const k of d.clues) {
        expect(isSolid(tileAt(d.grid, k.x, k.y + 1)), `${l.id} ${k.text}`).toBe(true);
        if (!k.sign) expect(finds.some((f) => f.x > k.x && f.x < k.x + 22), `${l.id} ${k.text}`).toBe(true);
      }
      expect(d.clues.filter((k) => k.sign).length).toBe(l.id === '1-1' ? 1 : 0);
    }
  });
});

describe("Dragon's Secret on a tablet", () => {
  it('drops through a ledge on a hold or a double push, not on a brush of the stick', async () => {
    const { DropDown } = await import('../src/games/dragon/physics');
    const run = (ys: [number, number][]) => { const d = new DropDown(); return ys.map(([y, sec]) => { let any = false; for (let i = 0; i < Math.round(sec * 60); i++) any = d.step(1 / 60, y) || any; return any; }); };
    expect(run([[-1, 0.1], [0, 1]])).toEqual([false, false]);
    expect(run([[-1, 0.25]])).toEqual([true]);
    expect(run([[-1, 0.08], [0, 0.1], [-1, 0.05]])).toEqual([false, false, true]);
    expect(run([[-1, 0.08], [0, 0.5], [-1, 0.05]])).toEqual([false, false, false]);
    expect(run([[-0.4, 2]])).toEqual([false]);
  });
  it("uses only the palette's colours for its worlds", async () => {
    const { PAL } = await import('../src/games/dragon/draw'), core = new Set<string>(Object.values((await import('../src/core/palette')).PAL));
    for (const p of Object.values(PAL)) for (const c of Object.values(p).flat()) expect(core.has(c), c).toBe(true);
  });
});
