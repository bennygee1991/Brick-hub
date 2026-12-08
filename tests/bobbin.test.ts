import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { parseLevel, type LevelData } from '../src/games/bobbin/levels';
import { profileFor } from '../src/games/bobbin/profiles';
import { validateLevel } from '../src/games/bobbin/reach';
import { NO_INPUT, Sim, type SimEvent, type SimInput } from '../src/games/bobbin/sim';
import { newHero } from '../src/games/bobbin/physics';

const load = (id: string) => parseLevel(id, readFileSync(`${process.cwd()}/src/games/bobbin/levels/${id}.tmj`, 'utf8'));
const normal = profileFor('normal');
const DT = 1 / 60;

function run(sim: Sim, secs: number, inp: (s: Sim) => Partial<SimInput>, until?: (e: SimEvent[], s: Sim) => boolean): SimEvent[] {
  const all: SimEvent[] = [];
  for (let i = 0; i < secs * 60; i++) {
    sim.step(DT, { ...NO_INPUT, ...inp(sim) });
    all.push(...sim.events);
    if (until?.(sim.events, sim) || sim.finished) break;
  }
  return all;
}
const place = (sim: Sim, x: number, y: number) => { const h = newHero(x, y); sim.hero.x = h.x; sim.hero.y = h.y; sim.hero.vx = 0; sim.hero.vy = 0; };

describe('Bobbin', () => {
  it('rides the hay cart to Goose Gate, jumping the goslings, then rings the bell', () => {
    const sim = new Sim(load('1-f'), { profile: normal });
    const ev = run(sim, 90, (s) => {
      const hx = s.hero.x;
      const goose = s.baddies.some((b) => b.state === 'walk' && b.x - hx > 0 && b.x - hx < 2.2);
      return s.cartDone ? { x: 1 } : { jumpPressed: goose && s.hero.onGround, jumpHeld: goose || !s.hero.onGround, x: s.riding ? 0 : (s.cart!.x + 1 - hx) * 0.8 };
    });
    expect(ev.some((e) => e.t === 'cartEnd')).toBe(true);
    expect(ev.some((e) => e.t === 'page')).toBe(true);
    expect(sim.finished).toBe('bell');
  });

  it('tumbles back to the spool after a splash, keeping Buttons and coins, with full hearts', () => {
    const sim = new Sim(load('1-1'), { profile: normal });
    place(sim, 43, 11);
    run(sim, 1, () => ({}));
    expect(sim.spool).toBe(0);
    place(sim, 52, 10);
    run(sim, 0.2, () => ({}));
    expect(sim.coinsRun[2]).toBe(true);
    sim.hearts = 1;
    place(sim, 65, 10);
    const ev = run(sim, 3, () => ({}), (e) => e.some((x) => x.t === 'back'));
    expect(ev.some((e) => e.t === 'tumble' && e.cause === 'pond')).toBe(true);
    expect(sim.hero.x).toBeGreaterThan(42.9);
    expect(sim.hero.x).toBeLessThan(44);
    expect(sim.hearts).toBe(normal.hearts);
    expect(sim.coinsRun[2]).toBe(true);
  });

  it('bonks a Bumblebeetle from above, and a bump from the side costs a heart', () => {
    const sim = new Sim(load('1-2'), { profile: normal });
    const b = sim.baddies[0];
    sim.hero.x = b.x; sim.hero.y = b.y - 1.2; sim.hero.vy = 4;
    const ev = run(sim, 0.5, () => ({}), (e) => e.some((x) => x.t === 'bonk'));
    expect(ev.some((e) => e.t === 'bonk' && e.kind === 'beetle')).toBe(true);
    expect(b.state).toBe('dizzy');
    const sim2 = new Sim(load('1-2'), { profile: normal });
    const b2 = sim2.baddies[0];
    sim2.hero.x = b2.x - 0.5; sim2.hero.y = b2.y + b2.h - sim2.hero.h;
    const ev2 = run(sim2, 0.5, () => ({ x: 1 }), (e) => e.some((x) => x.t === 'hurt'));
    expect(ev2.some((e) => e.t === 'hurt')).toBe(true);
    expect(sim2.hearts).toBe(normal.hearts - 1);
  });

  it('finds the hay room secret, and knows the Button trail was seen first', () => {
    const sim = new Sim(load('1-1'), { profile: normal });
    place(sim, 44, 11);
    const ev = run(sim, 3, () => ({ x: 1 }), (e) => e.some((x) => x.t === 'secret'));
    expect(ev.find((e) => e.t === 'secret')).toMatchObject({ id: 'hay-room', clueSeenFirst: true });
  });

  it('goes through the log and back, and the rabbit burrow is a secret exit', () => {
    const sim = new Sim(load('1-2'), { profile: normal });
    place(sim, 90, 11);
    run(sim, 0.3, () => ({}));
    run(sim, 0.1, () => ({ action: true }));
    expect(Math.floor(sim.hero.x + 0.3)).toBe(87);
    expect(Math.round(sim.hero.y + sim.hero.h)).toBe(15);
    const sim2 = new Sim(load('1-2'), { profile: normal });
    place(sim2, 53, 11);
    run(sim2, 0.3, () => ({}));
    run(sim2, 0.1, () => ({ down: true }));
    expect(sim2.finished).toBe('exit');
    expect(sim2.exitTo).toBe('1-g');
  });

  it('stops at the Counting Bridge until it is built', () => {
    const sim = new Sim(load('1-4'), { profile: normal });
    place(sim, 66, 11);
    const ev = run(sim, 2, () => ({ x: 1 }), (e) => e.some((x) => x.t === 'bridge'));
    expect(ev.some((e) => e.t === 'bridge')).toBe(true);
    expect(sim.waiting).toBe(true);
    sim.buildBridge();
    expect(sim.waiting).toBe(false);
    const ev2 = run(sim, 3, () => ({ x: 1 }), (_e, s) => s.hero.x > 79);
    expect(sim.hero.x).toBeGreaterThan(79);
    expect(ev2.some((e) => e.t === 'tumble')).toBe(false);
  });

  it('plants a Bounce Bloom that boings Bobbin up to the high shelf', () => {
    const sim = new Sim(load('1-3'), { profile: normal });
    place(sim, 41, 13);
    run(sim, 0.2, () => ({}));
    expect(sim.seeds).toBe(1);
    place(sim, 53, 13);
    run(sim, 0.3, () => ({}));
    run(sim, 0.05, () => ({ action: true }));
    expect(sim.blooms.length).toBe(1);
    place(sim, 53, 10);
    const ev = run(sim, 3, (s) => ({ x: s.hero.vy < 0 ? 0 : 0 }), (_e, s) => s.coinsRun[1]);
    expect(ev.some((e) => e.t === 'boing')).toBe(true);
    expect(sim.coinsRun[1]).toBe(true);
  });

  it('gives easy players more hearts and the helper ledges', () => {
    const easy = profileFor('easy');
    expect(easy.hearts).toBe(5);
    expect(easy.helpers).toBe(true);
    const d = load('1-4');
    const sim = new Sim(d, { profile: easy });
    const [hx, hy] = d.helpers[0];
    expect(sim.d.grid.t[hy * d.grid.w + hx]).not.toBe(0);
    expect(d.grid.t[hy * d.grid.w + hx]).toBe(0);
    expect(profileFor('normal', 'ezra', { children: { ezra: { hearts: 4 } } }).hearts).toBe(4);
  });

  it('the validator notices when a secret cannot be reached', () => {
    const d: LevelData = load('1-3');
    expect(validateLevel({ ...d, plantSpots: [] }).map((p) => p.what)).toContain('Dragon Coin 2');
  });
});

describe('Bobbin in Brick Town', () => {
  it('has the Dragon Gate building, its unlocks and boards', async () => {
    const { BUILDINGS, SPOTS } = await import('../src/town/buildings');
    const { UNLOCKS } = await import('../src/town/unlocks');
    const { BOARDS, BADGES } = await import('../src/core/leaderboards');
    const gate = BUILDINGS.find((b) => b.id === 'dragongate');
    expect(gate?.game).toBe('bobbin');
    expect(gate?.model).toBe('dragongate');
    const mine = UNLOCKS.filter((u) => u.game === 'bobbin');
    expect(mine.map((u) => u.spawn).sort()).toEqual(['paper_tree', 'pond_goslings']);
    for (const u of mine) expect(SPOTS[u.spot], u.id).toBeDefined();
    const boards = BOARDS.filter((b) => b.game === 'bobbin').map((b) => b.board);
    expect(boards).toContain('bb-1-1-time');
    expect(boards).toContain('bb-coins');
    expect(boards).toContain('bb-secrets');
    expect(BADGES.some((b) => b.game === 'bobbin' && b.title === 'Secret Finder')).toBe(true);
  });

  it('opens levels along the storybook path, with the glade only once found', async () => {
    const { progress, isOpen, levelProg, nextOnPath } = await import('../src/games/bobbin/progress');
    const p = { games: {} } as never;
    const prog = progress(p);
    expect(isOpen(prog, '1-1')).toBe(true);
    expect(isOpen(prog, '1-2')).toBe(false);
    levelProg(prog, '1-1').done = true;
    levelProg(prog, '1-2').done = true;
    expect(isOpen(prog, '1-3')).toBe(true);
    expect(isOpen(prog, '1-g')).toBe(false);
    expect(nextOnPath('1-2')).toBe('1-g');
    prog.glade = true;
    expect(isOpen(prog, '1-g')).toBe(true);
  });

  it('opens Whistlewood once Goose Gate is done and the bridge has 6 Dragon Coins', async () => {
    const { progress, isOpen, levelProg, nextOnPath, ALL_COINS } = await import('../src/games/bobbin/progress');
    const prog = progress({ games: {} } as never);
    for (const id of ['1-1', '1-2', '1-3', '1-4', '1-f']) levelProg(prog, id).done = true;
    levelProg(prog, '1-1').coins = [true, true, true];
    expect(isOpen(prog, '2-1')).toBe(false);
    levelProg(prog, '1-2').coins = [true, true, true];
    expect(isOpen(prog, '2-1')).toBe(true);
    expect(isOpen(prog, '2-2')).toBe(false);
    levelProg(prog, '2-1').done = true;
    expect(isOpen(prog, '2-2')).toBe(true);
    expect(nextOnPath('1-f')).toBe('2-1');
    expect(ALL_COINS).toBe(24);
  });
});

describe('Whistlewood', () => {
  it('a leaf drifts down while Bobbin stands on it, and floats back up after', () => {
    const d = load('2-1');
    const sim = new Sim(d, { profile: normal });
    const leaf = sim.platforms.find((p) => p.def.kind === 'leaf')!;
    place(sim, leaf.def.x, leaf.def.y - 2);
    run(sim, 0.6, () => ({}));
    expect(sim.riding).toBe(leaf);
    run(sim, 1.2, () => ({}));
    const low = leaf.y;
    expect(low).toBeGreaterThan(leaf.def.y + 0.8);
    expect(low).toBeLessThanOrEqual(leaf.def.y + 0.15 + leaf.def.range + 0.01);
    place(sim, 0, 11);
    run(sim, 4, () => ({}));
    expect(leaf.sink).toBe(0);
  });

  it('a gust lifts a gliding Bobbin up the cliff', () => {
    const d = load('2-2');
    const sim = new Sim(d, { profile: normal });
    place(sim, 10, 16);
    run(sim, 0.2, () => ({}));
    const startY = sim.hero.y;
    run(sim, 2.5, (s) => ({ x: 1, jumpHeld: true, jumpPressed: s.time < 0.25 }));
    expect(sim.hero.y).toBeLessThan(startY - 6);
    expect(sim.hero.x).toBeGreaterThan(15);
  });
});
