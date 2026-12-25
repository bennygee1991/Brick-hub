import { describe, expect, it } from 'vitest';
import * as THREE from 'three';
import {
  applyShipOp, baseLevels, flyStats, MAX_SEED_STARS, MAX_SHIP_SPEED, mendWallet, newCometWallet, SHIPS, shipById, slotCost, STAR_CREDITS,
  type CometWallet, type ShipOp,
} from '../src/games/comet/economy/rules';
import { deviceComet } from '../src/games/comet/economy/deviceBank';
import { buildShip, defaultShip, HULLS } from '../src/games/comet/ship';
import { buildInterior } from '../src/games/comet/interior';
import { hullIcon, openShowroom } from '../src/games/comet/showroom';
import { openHangar } from '../src/games/comet/hangar';
import { cometSave } from '../src/games/comet/progress';
import { addPlayer } from '../src/core/profiles';
import type { CometBank } from '../src/games/comet/economy/bank';

// jsdom has no 2D canvas: a do-nothing one is enough to build the scene
const noop = (): unknown => new Proxy(() => {}, { get: (_t, k) => (k === 'then' ? undefined : noop()), apply: () => noop() });
HTMLCanvasElement.prototype.getContext = (() => noop()) as never;

const rich = (credits = 5000, rep = 30): CometWallet => ({ ...newCometWallet(), credits, rep, seeded: true });
const ok = (r: ReturnType<typeof applyShipOp>) => { if ('error' in r) throw new Error(r.error); return r.wallet; };

describe('Comet Showroom: the ships', () => {
  it('has ten original ships in six kinds, every one with its own shape', () => {
    expect(SHIPS).toHaveLength(10);
    expect(new Set(SHIPS.map((s) => s.id)).size).toBe(10);
    expect(new Set(SHIPS.map((s) => s.cls))).toEqual(new Set(['starter', 'courier', 'hauler', 'racer', 'explorer', 'special']));
    for (const s of SHIPS) expect(HULLS[s.id], s.id).toBeTruthy();
    expect(SHIPS[0]).toMatchObject({ id: 'dipper', price: 0, rep: 0 });
    // Dearer ships ask for more reputation, and nothing outruns the server's speed check
    for (let i = 1; i < SHIPS.length; i++) expect(SHIPS[i].price).toBeGreaterThanOrEqual(SHIPS[i - 1].price);
    for (const s of SHIPS) expect(flyStats(s, { engine: 3, cargo: 3, beam: 3 }).boost).toBeLessThan(MAX_SHIP_SPEED);
  });

  it('the Little Dipper flies just as it did before', () => {
    const d = shipById('dipper')!;
    expect(flyStats(d, baseLevels())).toMatchObject({ speed: 26, boost: 46, accel: 1, turn: 1, grip: 1, cargo: 1, beam: 1, beamRadius: 2.2, beamReload: 0.9 });
    expect(flyStats(d, { engine: 3, cargo: 3, beam: 3 })).toMatchObject({ speed: 34, boost: 62, accel: 1.3, cargo: 3, beamRadius: 3.8, beamReload: 0.45 });
  });

  it('haulers carry more, racers go faster', () => {
    const f = (id: string) => flyStats(shipById(id)!, baseLevels());
    expect(f('barge').cargo).toBeGreaterThan(f('dipper').cargo);
    expect(f('mule').cargo).toBeGreaterThan(f('sparrow').cargo);
    expect(f('streak').speed).toBeGreaterThan(f('mule').speed);
    expect(f('pathfinder').turn).toBeGreaterThan(f('barge').turn);
  });

  it('Workshop upgrades cost more for dearer ships and for the top level', () => {
    const d = shipById('dipper')!, g = shipById('glider')!;
    expect(slotCost(d, 1)).toBeLessThan(slotCost(d, 2)!);
    expect(slotCost(d, 1)).toBeLessThan(slotCost(g, 1)!);
    expect(slotCost(d, 3)).toBeNull();
    for (const s of SHIPS) for (const lv of [1, 2]) expect(slotCost(s, lv)! % 10).toBe(0);
  });
});

describe('Comet Showroom: buying, picking and upgrading', () => {
  it('buys a ship with credits and flies it straight away', () => {
    const w = ok(applyShipOp(rich(1000, 0), { op: 'buy', ship: 'sparrow' }));
    expect(w.credits).toBe(400);
    expect(w.active).toBe('sparrow');
    expect(w.ships.sparrow).toEqual(baseLevels());
    expect(w.ships.dipper).toBeTruthy();
  });

  it('refuses what you cannot have', () => {
    const w = rich(500, 0);
    expect(applyShipOp(w, { op: 'buy', ship: 'sparrow' })).toEqual({ error: 'Not enough tokens yet' });
    expect(applyShipOp(rich(9999, 2), { op: 'buy', ship: 'pathfinder' })).toEqual({ error: 'Needs more thank-you stamps' });
    expect(applyShipOp(w, { op: 'buy', ship: 'dipper' })).toEqual({ error: 'You already have this ship' });
    expect(applyShipOp(w, { op: 'buy', ship: 'tardis' })).toEqual({ error: 'No such ship' });
    expect(applyShipOp(w, { op: 'select', ship: 'glider' })).toEqual({ error: 'You do not have this ship' });
    expect(applyShipOp(w, { op: 'upgrade', ship: 'dipper', slot: 'wings' } as unknown as ShipOp)).toEqual({ error: 'No such part' });
  });

  it('picks any ship you own', () => {
    let w = ok(applyShipOp(rich(), { op: 'buy', ship: 'mule' }));
    w = ok(applyShipOp(w, { op: 'select', ship: 'dipper' }));
    expect(w.active).toBe('dipper');
  });

  it('upgrades each ship on its own, up to level 3', () => {
    let w = ok(applyShipOp(rich(5000), { op: 'buy', ship: 'sparrow' }));
    const before = w.credits;
    w = ok(applyShipOp(w, { op: 'upgrade', ship: 'sparrow', slot: 'engine' }));
    expect(w.credits).toBe(before - slotCost(shipById('sparrow')!, 1)!);
    w = ok(applyShipOp(w, { op: 'upgrade', ship: 'sparrow', slot: 'engine' }));
    expect(w.ships.sparrow.engine).toBe(3);
    expect(w.ships.dipper.engine).toBe(1);
    expect(applyShipOp(w, { op: 'upgrade', ship: 'sparrow', slot: 'engine' })).toEqual({ error: 'Already the best' });
    expect(applyShipOp({ ...w, credits: 0 }, { op: 'upgrade', ship: 'sparrow', slot: 'cargo' })).toEqual({ error: 'Not enough tokens yet' });
  });

  it('brings old stars and star upgrades over once', () => {
    const w0 = newCometWallet();
    const w = ok(applyShipOp(w0, { op: 'seed', stars: 24, levels: { engine: 2, cargo: 1, beam: 3 } }));
    expect(w.credits).toBe(24 * STAR_CREDITS);
    expect(w.ships.dipper).toEqual({ engine: 2, cargo: 1, beam: 3 });
    expect(w.seeded).toBe(true);
    expect(applyShipOp(w, { op: 'seed', stars: 24, levels: baseLevels() })).toEqual({ error: 'Already brought over' });
    // Silly numbers are capped
    expect(ok(applyShipOp(w0, { op: 'seed', stars: 1e9, levels: baseLevels() })).credits).toBe(MAX_SEED_STARS * STAR_CREDITS);
    expect(ok(applyShipOp(w0, { op: 'seed', stars: -5, levels: { engine: 9 } as never })).credits).toBe(0);
  });

  it('mends a wallet from before there were ships', () => {
    const old = { credits: 130, rep: 1, day: '2026-12-10', done: [], today: 0, delivered: 1 } as unknown as CometWallet;
    const w = mendWallet(old);
    expect(w).toMatchObject({ credits: 130, active: 'dipper', seeded: false });
    expect(w.ships).toEqual({ dipper: baseLevels() });
    const odd = mendWallet({ ...w, ships: { dipper: baseLevels(), unicorn: baseLevels(), mule: { engine: 7 } } as never, active: 'unicorn' });
    expect(Object.keys(odd.ships)).toEqual(['dipper']);
    expect(odd.active).toBe('dipper');
  });

  it('works on this device when there is no home server', () => {
    localStorage.clear();
    const p = 'p-ships';
    expect((deviceComet(p, { op: 'seed', stars: 100, levels: baseLevels() }).body.wallet as CometWallet).credits).toBe(1000);
    const buy = deviceComet(p, { op: 'buy', ship: 'sparrow' });
    expect(buy.status).toBe(200);
    expect(buy.body.wallet).toMatchObject({ credits: 400, active: 'sparrow' });
    expect(deviceComet(p, { op: 'buy', ship: 'mule' }).status).toBe(400);
    expect((deviceComet(p, { op: 'get' }).body.wallet as CometWallet).ships.sparrow).toEqual(baseLevels());
  });
});

describe('Comet Showroom: models and screens', () => {
  it('builds every ship, each a different size', () => {
    const sizes = SHIPS.map((s) => {
      const m = buildShip(defaultShip(), null, baseLevels(), s.id);
      const box = new THREE.Box3().setFromObject(m.body);
      m.update(0.016, 1, 0.3, true, 1);
      return Math.round(box.getSize(new THREE.Vector3()).length() * 10);
    });
    expect(new Set(sizes).size).toBeGreaterThanOrEqual(8);
  });

  it('draws a picture of each ship, in your paint or its own colours', () => {
    for (const s of SHIPS) expect(hullIcon(s.id)).toContain('<svg');
    expect(hullIcon('mule', { colour: '#123456', trim: '#654321' })).toContain('#123456');
    expect(hullIcon('mule')).toContain(HULLS.mule.factory[0]);
  });

  it('the Showroom and Hangar rooms are in Comet Central', () => {
    const im = buildInterior({ animal: 'fox', colour: '#E8443A' }, '#FFB84D');
    const cam = new THREE.PerspectiveCamera();
    im.showroomCam(cam, true);
    expect(Math.hypot(cam.position.x, cam.position.z)).toBeLessThan(30);
    im.setShowroomShip(buildShip(defaultShip(), null, baseLevels(), 'glider').group);
    im.spinShowroom(1);
    im.setFleet([buildShip(defaultShip(), null, baseLevels(), 'mule').group]);
    im.update(0.1, 1, null);
    im.setShowroomShip(null);
    im.dispose();
  });

  // A pretend wallet that follows the same rules
  const fakeBank = (w: CometWallet) => {
    const bank = { wallet: w, act: async (o: ShipOp) => { const r = applyShipOp(bank.wallet, o); if ('error' in r) return r.error; bank.wallet = r.wallet; return null; } };
    return bank as unknown as CometBank;
  };
  const tick = () => new Promise((r) => setTimeout(r, 0));

  it('the Showroom shows each ship and buys one', async () => {
    const root = document.createElement('div');
    const bank = fakeBank(rich(700, 0));
    const shown: string[] = [];
    let active = 0, done = 0;
    const said: string[] = [];
    openShowroom(root, { bank, paint: defaultShip(), show: (id) => shown.push(id), onActive: () => active++, say: (l) => said.push(l), onDone: () => done++ });
    expect(shown).toEqual(['sparrow']);
    expect(root.querySelector('.showroom-name')!.textContent).toBe('Swift Sparrow');
    expect(root.querySelectorAll('.showroom-stat')).toHaveLength(4);
    (root.querySelector('[aria-label="Next ship"]') as HTMLButtonElement).click();
    expect(root.querySelector('.showroom-name')!.textContent).toBe('Moon Mule');
    // Too dear: it says so and nothing is bought
    (root.querySelector('[aria-label^="Buy the Moon Mule"]') as HTMLButtonElement).click();
    await tick();
    expect(bank.wallet.ships.mule).toBeUndefined();
    expect(said.at(-1)).toMatch(/100 more tokens/);
    (root.querySelector('[aria-label="Previous ship"]') as HTMLButtonElement).click();
    (root.querySelector('[aria-label^="Buy the Swift Sparrow"]') as HTMLButtonElement).click();
    await tick();
    expect(bank.wallet.active).toBe('sparrow');
    expect(active).toBe(1);
    expect(root.querySelector('.showroom-price.own')).toBeTruthy();
    (root.querySelector('[aria-label="Back"]') as HTMLButtonElement).click();
    expect(done).toBe(1);
    expect(root.querySelector('.showroom-panel')).toBeNull();
  });

  it('the Hangar picks your ship and upgrades it in the Workshop', async () => {
    const root = document.createElement('div');
    const bank = fakeBank(ok(applyShipOp(rich(2000, 0), { op: 'buy', ship: 'mule' })));
    const save = cometSave(addPlayer('Kit', 'fox'));
    let changes = 0;
    openHangar(root, { save, bank, onChange: () => changes++, onDone: () => {}, tab: 'fleet' });
    const tiles = root.querySelectorAll('.hangar-fleet .garage-tile');
    expect(tiles).toHaveLength(2);
    (root.querySelector('[aria-label="Fly the Little Dipper"]') as HTMLButtonElement).click();
    await tick();
    expect(bank.wallet.active).toBe('dipper');
    (root.querySelector('[aria-label="Workshop"]') as HTMLButtonElement).click();
    const cost = slotCost(shipById('dipper')!, 1)!;
    (root.querySelector(`[aria-label="Upgrade engine for ${cost} tokens"]`) as HTMLButtonElement).click();
    await tick();
    expect(bank.wallet.ships.dipper.engine).toBe(2);
    expect(bank.wallet.credits).toBe(2000 - 800 - cost);
    expect(changes).toBe(2);
  });
});

describe('Comet first ship', () => {
  it('a new courier gets one starter ship free, once', () => {
    const w = newCometWallet();
    const r = applyShipOp(w, { op: 'starter', ship: 'mule' });
    expect('wallet' in r).toBe(true);
    const w2 = (r as { wallet: CometWallet }).wallet;
    expect(Object.keys(w2.ships).sort()).toEqual(['dipper', 'mule']);
    expect(w2.active).toBe('mule');
    expect(w2.credits).toBe(0);
    expect(applyShipOp(w2, { op: 'starter', ship: 'sparrow' })).toEqual({ error: 'Already picked' });
    expect(applyShipOp(w, { op: 'starter', ship: 'zoomtail' })).toEqual({ error: 'Not a starter ship' });
    expect(applyShipOp({ ...w, delivered: 1 }, { op: 'starter', ship: 'sparrow' })).toEqual({ error: 'Already picked' });
    // Picking the Little Dipper just marks it picked
    const d = applyShipOp(w, { op: 'starter', ship: 'dipper' }) as { wallet: CometWallet };
    expect(d.wallet.picked).toBe(true);
    expect(Object.keys(d.wallet.ships)).toEqual(['dipper']);
  });
});
