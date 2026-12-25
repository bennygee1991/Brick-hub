/** Pip's Bubble Lift: after a couple of falls at the same place, a ride over to the next big island. */
import type { LevelDef, PlatformDef, V3 } from './levels';

export const LIFT = { /** Falls this near each other are at the same place. */ near: 6, falls: 2, easy: 1 };

/** Counts falls by place. `fell` is true when it's time to offer a lift. */
export function fallCounter(need: number) {
  const places: { at: { x: number; y: number; z: number }; n: number }[] = [];
  return {
    fell(at: { x: number; y: number; z: number }): boolean {
      let p = places.find((q) => Math.hypot(q.at.x - at.x, q.at.y - at.y, q.at.z - at.z) < LIFT.near);
      if (!p) places.push((p = { at: { ...at }, n: 0 }));
      return ++p.n >= need;
    },
  };
}

const over = (p: PlatformDef, [x, y, z]: V3, slack = 0) => Math.abs(y - p.at[1]) < 1.6
  && (p.round ? Math.hypot(x - p.at[0], z - p.at[2]) < p.w / 2 + slack : Math.abs(x - p.at[0]) < p.w / 2 + slack && Math.abs(z - p.at[2]) < (p.d ?? p.w) / 2 + slack);

/** Somewhere big and still on the way to the flag: not a gear's island, a windmill's, or one only a gadget gets to. */
export function bigIslands(l: LevelDef): PlatformDef[] {
  const extras: V3[] = [...(l.gear ? [l.gear] : []), ...(l.deco.windmills ?? []).map((w) => w.slice(0, 3) as V3), ...(l.gadgetSpots ?? []).map((g) => g.at)];
  return l.platforms.filter((p) => !p.move && Math.min(p.w, p.round ? p.w : p.d ?? p.w) >= 4 && (over(p, l.finish ?? [0, 99, 0]) || !extras.some((e) => over(p, e))));
}

/** The next big island past where Bolt fell from, or null if this is the last. Every level runs away from the camera. */
export function nextIsland(l: LevelDef, from: V3): PlatformDef | null {
  if (l.boss || !l.finish) return null;
  const here = bigIslands(l).filter((p) => p.at[2] < from[2] - 3 && !over(p, from, 0.3));
  const near = Math.max(...here.map((p) => p.at[2]));
  return here.filter((p) => p.at[2] > near - 1).sort((a, b) => b.w * (b.d ?? b.w) - a.w * (a.d ?? a.w))[0] ?? null;
}

/** A clear bit of it to be put down on, as near the front as can be. */
export function landingSpot(l: LevelDef, p: PlatformDef): V3 {
  const hw = p.w / 2, hd = (p.round ? p.w : p.d ?? p.w) / 2;
  const things: [V3, number][] = [
    ...l.mushrooms.map((m) => [m, 1.7] as [V3, number]), ...l.enemies.flatMap((e) => ('to' in e && e.to ? [0, 0.25, 0.5, 0.75, 1].map((k) => [e.at.map((v, i) => v + (e.to[i] - v) * k) as V3, 1.5] as [V3, number]) : [[e.at, ('radius' in e ? e.radius ?? 1 : 1) + 1] as [V3, number]])),
    ...(l.kit ?? []).flatMap((k) => [[k.type === 'bubble' || k.type === 'wobble' ? k.from : k.at, 1.8] as [V3, number]]), ...(l.deco.trees ?? []).map((t) => [t.slice(0, 3) as V3, 1] as [V3, number]),
  ];
  let best: V3 = p.at, most = -Infinity;
  for (let z = hd - 1.1; z > -hd + 1; z -= 0.4) for (let x = 0; x <= hw - 1; x += 0.4) for (const s of [1, -1]) {
    if (p.round && Math.hypot(x, z) > hw - 1) continue;
    const spot: V3 = [p.at[0] + x * s, p.at[1], p.at[2] + z];
    const room = Math.min(0, ...things.filter(([t]) => Math.abs(t[1] - p.at[1]) < 2.5).map(([t, r]) => Math.hypot(t[0] - spot[0], t[2] - spot[2]) - r));
    const score = room * 10 + z * 0.3 - x * 0.2;
    if (score > most) { most = score; best = spot; }
  }
  return best;
}
