/**
 * Can Bolt get there? A careful guess, a bit under what he can really do, so a level that
 * passes is comfortable for small hands. Used by the level tests.
 */
import type { LevelDef, Piece, PlatformDef, V3 } from '../src/games/platformer/levels';

export interface Box { x0: number; x1: number; z0: number; z1: number; yLo: number; yHi: number }
export type Gadget = NonNullable<LevelDef['gadgetSpots']>[number]['gadget'];

/** Footprint of a platform, swept over its whole path when it moves. */
export function box(p: Pick<PlatformDef, 'at' | 'w' | 'd' | 'round' | 'move'>): Box {
  const hw = p.w / 2, hd = (p.round ? p.w : p.d ?? p.w) / 2, a = p.at, b = p.move?.to ?? p.at;
  return {
    x0: Math.min(a[0], b[0]) - hw, x1: Math.max(a[0], b[0]) + hw,
    z0: Math.min(a[2], b[2]) - hd, z1: Math.max(a[2], b[2]) + hd,
    yLo: Math.min(a[1], b[1]), yHi: Math.max(a[1], b[1]),
  };
}
export const gap = (a: Box, b: Box) => Math.hypot(Math.max(0, a.x0 - b.x1, b.x0 - a.x1), Math.max(0, a.z0 - b.z1, b.z0 - a.z1));
export const over = (pt: V3, q: Box, slack = 0.05) => pt[0] >= q.x0 - slack && pt[0] <= q.x1 + slack && pt[2] >= q.z0 - slack && pt[2] <= q.z1 + slack;
/** Standing on it: over it, and at its height (anywhere along a moving one's path). */
export const standsOn = (pt: V3, q: Box) => over(pt, q) && pt[1] >= q.yLo - 0.1 && pt[1] <= q.yHi + 0.1;

/** Something to stand on. `needs` is a button that has to be pressed before it is there. */
export interface Floor { what: string; box: Box; needs?: string; cloud?: boolean }

const BELOW: Record<string, string> = { conveyor: 'belt', turner: 'turning gear', wobble: 'plank bridge', cloudPuff: 'cloud', bridge: 'bridge', lift: 'lift' };
export function floors(l: LevelDef): Floor[] {
  const out: Floor[] = l.platforms.map((p) => ({ what: `platform at ${p.at.join(', ')}`, box: box(p) }));
  const add = (k: Piece, at: V3, b: Box, more: Partial<Floor> = {}) => out.push({ what: `${BELOW[k.type]} at ${at.join(', ')}`, box: b, ...more });
  for (const k of l.kit ?? []) {
    if (k.type === 'conveyor') add(k, k.at, box(k));
    else if (k.type === 'turner') add(k, k.at, box({ at: k.at, w: k.r * 2, round: true }));
    else if (k.type === 'cloudPuff') add(k, k.at, box({ at: k.at, w: k.w, round: true }), { cloud: true });
    else if (k.type === 'bridge') add(k, k.at, box(k), { needs: k.listen });
    else if (k.type === 'lift') add(k, k.at, box({ at: k.at, w: k.w, d: k.d, move: { to: k.to, period: 1 } }), { needs: k.listen });
    else if (k.type === 'wobble') {
      const w = (k.w ?? 2.2) / 2, alongX = Math.abs(k.to[0] - k.from[0]) > Math.abs(k.to[2] - k.from[2]);
      add(k, k.from, { x0: Math.min(k.from[0], k.to[0]) - (alongX ? 0 : w), x1: Math.max(k.from[0], k.to[0]) + (alongX ? 0 : w), z0: Math.min(k.from[2], k.to[2]) - (alongX ? w : 0), z1: Math.max(k.from[2], k.to[2]) + (alongX ? w : 0), yLo: k.from[1], yHi: k.from[1] });
    }
  }
  return out;
}

/** Which floors Bolt can stand on, starting from the start. With no clouds, or with a gadget, if asked. */
export function reach(l: LevelDef, o: { clouds?: boolean; gadget?: Gadget } = {}): { all: Floor[]; got: Set<Floor>; buttons: Set<string> } {
  const all = floors(l), kit = l.kit ?? [];
  const got = new Set<Floor>(all.filter((f) => standsOn(l.start, f.box))), buttons = new Set<string>();
  const usable = (f: Floor) => (!f.needs || buttons.has(f.needs)) && (!f.cloud || o.clouds !== false);
  /** A single jump goes about 2 up and 4.5 along; a double one about 3.4 up. The Puff Brolly glides a long way, but no higher. */
  const far = o.gadget === 'brolly' ? 11 : 4;
  const jump = (a: Box, b: Box) => {
    const rise = b.yLo - a.yHi, g = gap(a, b);
    const up = (most: number, along: number) => rise <= most && g <= along;
    return rise <= 0 ? g <= far : up(1.8, o.gadget ? far : 3.5) || up(3.2, 2.5) || (o.gadget === 'boots' && up(5, 3));
  };
  for (let more = true; more;) {
    more = false;
    const take = (f: Floor) => { if (!got.has(f) && usable(f)) { got.add(f); more = true; } };
    for (const a of [...got]) {
      const here = (pt: V3) => over(pt, a.box) && Math.abs(pt[1] - a.box.yHi) < 0.15;
      for (const k of kit) if (k.type === 'button' && here(k.at) && !buttons.has(k.id)) { buttons.add(k.id); more = true; }
      // How much higher the things standing on this floor send him, and how far he can drift on the way
      let lift = 0;
      if (l.mushrooms.some(here)) lift = 4.2;
      for (const k of kit) {
        if (k.type === 'spring' && here(k.at)) lift = Math.max(lift, 6);
        if (k.type === 'fan' && k.dir[1] > 0.7 && here(k.at)) lift = Math.max(lift, Math.min(k.reach, 3.2 + 3));
      }
      for (const b of all) {
        if (got.has(b) || !usable(b)) continue;
        if (jump(a.box, b.box) || (lift && b.box.yLo - a.box.yHi <= lift && gap(a.box, b.box) <= 3)) take(b);
      }
      for (const k of kit) {
        if (k.type !== 'bubble') continue;
        // In by a hop from this floor, and out onto whatever is under the other end
        const [x, y, z] = k.from, b = a.box;
        const inHop = Math.hypot(Math.max(0, b.x0 - x, x - b.x1), Math.max(0, b.z0 - z, z - b.z1)) <= 2 && y - b.yHi >= 0 && y - b.yHi <= 2.6;
        if (!inHop) continue;
        for (const f of all) if (Math.hypot(Math.max(0, f.box.x0 - k.to[0], k.to[0] - f.box.x1), Math.max(0, f.box.z0 - k.to[2], k.to[2] - f.box.z1)) <= 1.2 && k.to[1] - 0.7 >= f.box.yHi - 0.2) take(f);
      }
    }
  }
  return { all, got, buttons };
}

/** Everything in a level that Bolt couldn't get to, in words. Empty when all is well. */
export function lost(l: LevelDef, o: Parameters<typeof reach>[1] = {}): string[] {
  const { all, got, buttons } = reach(l, o), at = (pt: V3) => [...got].some((f) => standsOn(pt, f.box));
  const out: string[] = [], say = (what: string, pt: V3) => out.push(`${l.name} (${l.id}): can't get to ${what} at ${pt.join(', ')}`);
  for (const t of l.tinkerbots) if (!at(t.at)) say(`the Tinkerbot ${t.id}`, t.at);
  for (const c of l.checkpoints) if (!at(c)) say('the checkpoint', c);
  if (l.finish && !at(l.finish)) say('the finish', l.finish);
  // It floats up to 2 above the floor
  if (l.gear && ![...got].some((f) => over(l.gear!, f.box) && l.gear![1] - f.box.yHi > 0.5 && l.gear![1] - f.box.yHi < 2)) say('the Golden Gear', l.gear);
  for (const k of l.kit ?? []) {
    if (k.type === 'button' && !buttons.has(k.id)) say(`the button "${k.id}"`, k.at);
    // A gate may never shut its own button in
    if (k.type === 'gate' && !(l.kit ?? []).some((b) => b.type === 'button' && b.id === k.listen && b.at[2] > k.at[2] + 0.5)) say(`a button in front of the gate "${k.listen}"`, k.at);
  }
  // Floors below the ground line are far-off scenery
  const secret = (f: Floor) => f.box.yHi < 0 || (l.gadgetSpots ?? []).some((s) => over(s.at, f.box));
  if (o.clouds !== false) for (const f of all) if (!got.has(f) && !secret(f)) out.push(`${l.name} (${l.id}): can't get to the ${f.what}`);
  return out;
}
