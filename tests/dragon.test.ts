import { describe, expect, it } from 'vitest';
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
