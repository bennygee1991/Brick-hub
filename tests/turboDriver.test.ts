// @vitest-environment jsdom
/** The child's own animal drives their car, in races, in town and parked in Brick Town. */
import * as THREE from 'three';
import { beforeEach, describe, expect, it } from 'vitest';
import { unlockModel } from '../src/hub/decor3d';
import { addPlayer, choosePlayer } from '../src/core/profiles';
import { activePlayer } from '../src/core/state';
import { VEHICLES, buildVehicle, driverFor } from '../src/games/turbo/art/vehicles';
import { cachedTurboWallet } from '../src/games/turbo/economy/bank';
import { applyOp, newWallet, type Wallet } from '../src/games/turbo/economy/rules';

const noop = (): unknown => new Proxy(() => {}, { get: (_t, k) => (k === 'then' ? undefined : noop()), apply: () => noop() });
HTMLCanvasElement.prototype.getContext = (() => noop()) as never;
beforeEach(() => { localStorage.clear(); choosePlayer(addPlayer('Test', 'frog').id); });
const colours = (o: THREE.Object3D) => { const s = new Set<string>(); o.traverse((m) => { const c = ((m as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined)?.color; if (c) s.add(`#${c.getHexString().toUpperCase()}`); }); return s; };

describe('who drives', () => {
  it("picks the player's animal, with the helmet in the car's colour", () => {
    const p = activePlayer()!;
    expect(driverFor(p, 'zoomer', { c1: '#3BA7E8', c2: '#FFFFFF' })).toMatchObject({ animal: 'frog', suit: '#3BA7E8', helmet: '#3BA7E8', stripe: '#FFFFFF' });
    expect(driverFor(p, 'zoomer', { c1: '#3BA7E8', helmet: '#8B5CF6' }).helmet).toBe('#8B5CF6');
    // Not painted yet: the car's own colours
    const v = VEHICLES.find((x) => x.id === 'pebble')!;
    expect(driverFor(p, 'pebble')).toMatchObject({ suit: v.colours[0], stripe: v.colours[1], number: v.driver.number });
  });
  it('every car can carry a driver who waves; the computer drivers stay in one piece', () => {
    for (const v of VEHICLES) {
      let rig = 0;
      buildVehicle(v.id, undefined, undefined, driverFor(activePlayer()!, v.id, {}, true)).traverse((o) => { if (o.userData.waves) rig++; });
      expect(rig, v.id).toBe(1);
      buildVehicle(v.id).traverse((o) => expect(o.userData.waves).toBeUndefined());
    }
  });
  it('keeps a helmet colour in the wallet, and an old wallet without one still works', () => {
    const w = (applyOp(newWallet(), { op: 'starter', car: 'zoomer' }) as { wallet: Wallet }).wallet;
    expect(w.cars.zoomer.helmet).toBeUndefined();
    const r = applyOp(w, { op: 'paint', car: 'zoomer', helmet: '#8B5CF6' }) as { wallet: Wallet };
    expect(r.wallet.cars.zoomer).toEqual({ ...w.cars.zoomer, helmet: '#8B5CF6' });
    expect(applyOp(w, { op: 'paint', car: 'zoomer', helmet: 'purple' })).toEqual({ error: 'Bad colour' });
  });
});

describe('the car parked at the Turbo Garage', () => {
  it('is the one they drive now, or the old one until there is a Turbo wallet', () => {
    const p = activePlayer()!;
    expect(cachedTurboWallet(p.id)).toBeNull();
    expect(unlockModel('player_car', p)!.anim).toBeDefined();
    let w = (applyOp(newWallet(), { op: 'starter', car: 'pebble' }) as { wallet: Wallet }).wallet;
    w = (applyOp(w, { op: 'paint', car: 'pebble', c1: '#8B5CF6' }) as { wallet: Wallet }).wallet;
    localStorage.setItem(`turbo_wallet_${p.id}`, JSON.stringify(w));
    const d = unlockModel('player_car', p)!;
    expect(d.anim).toBeUndefined();
    expect(colours(d.obj).has('#8B5CF6')).toBe(true);
    expect(new THREE.Box3().setFromObject(d.obj).getSize(new THREE.Vector3()).z).toBeCloseTo(2.3, 1);
  });
});
