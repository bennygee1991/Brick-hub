/**
 * The car you're driving and its paint, for the Stage 2-3 test pages. Kept on
 * this device for now; from Stage 4 the home server keeps it (with coins and
 * the cars you own) so nobody can give themselves money.
 */
import { VEHICLES } from '../art/vehicles';

export interface Ride { car: string; c1?: string; c2?: string }
const KEY = 'turbo_test_ride';

export function loadRide(): Ride {
  try {
    const r = JSON.parse(localStorage.getItem(KEY) ?? '{}') as Partial<Ride>;
    return { car: VEHICLES.some((v) => v.id === r.car) ? r.car! : 'zoomer', c1: r.c1, c2: r.c2 };
  } catch { return { car: 'zoomer' }; }
}
export function saveRide(r: Ride) { try { localStorage.setItem(KEY, JSON.stringify(r)); } catch { /* private mode */ } }
