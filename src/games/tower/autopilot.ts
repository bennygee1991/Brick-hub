/** Tumbledown Tower: plays by itself, for tests only (?test and `__tower.test.autopilot`). */
import { ROOM } from './room';
import { pathToEnd } from './rules';
import { TEST, type Session } from './session';
import { canPuff, stepWalk, walkTo, type Spot2 } from './walk';

// ---------------------------------------------------------------- test autopilot

export function autopilot(s: Session): { mx: number; mz: number; puff: boolean; power: boolean } {
  const out = { mx: 0, mz: 0, puff: false, power: false };
  const steer = (x: number, z: number) => { const dx = x - s.pos.x, dz = z - s.pos.z, d = Math.hypot(dx, dz) || 1; out.mx = dx / d; out.mz = dz / d; return d; };
  // Round the furniture, by the same way a tap goes
  const to = (p: Spot2) => { if (!s.walk) walkTo(s, p); const w = stepWalk(s, 0.016); if (w) { out.mx = w.x; out.mz = w.z; } };
  if (!s.run) { to({ x: 0, z: -ROOM.hd - 1 }); return out; }
  const foes = s.baddies.filter((b) => b.spawn <= 0).map((b) => b.p);
  if (s.boss && s.boss.dying <= 0) foes.push(s.boss.p);
  if (foes.length && !TEST.taps) {
    const t = foes.reduce((a, b) => (a.distanceTo(s.pos) < b.distanceTo(s.pos) ? a : b));
    const d = t.distanceTo(s.pos);
    if (d > 4.5 || !canPuff(s, t)) { s.walk = null; to(t); } else if (d < 2.5) { steer(t.x, t.z); out.mx = -out.mx; out.mz = -out.mz; }
    else { steer(t.x, t.z); out.mx *= 0.05; out.mz *= 0.05; }
    out.puff = true;
    out.power = true;
    return out;
  }
  if (s.lantern || (s.stairs && (!s.star || s.star.on))) { to({ x: 0, z: s.lantern ? 0.6 : -1.6 }); return out; }
  const run = s.run;
  if (!run.cleared.has(run.roomId)) return out;
  const room = run.floor.rooms[run.roomId];
  if (s.star && !s.star.on && s.state === 'room') { to(s.star.at); return out; }
  if (room.kind === 'treasure' && !run.opened.has(room.id)) { to({ x: 0, z: 0.1 }); return out; }
  const d = pathToEnd(run.floor, run.roomId);
  if (d) to({ n: { x: 0, z: -ROOM.hd - 1 }, s: { x: 0, z: ROOM.hd + 1 }, e: { x: ROOM.hw + 1, z: 0 }, w: { x: -ROOM.hw - 1, z: 0 } }[d]);
  return out;
}

/** Takes a charm the way a child would: tap a card, then the tick. */
export function autoPick(): void {
  const tick = document.querySelector<HTMLElement>('.tower-pick .tower-tick.on');
  (tick ?? document.querySelector<HTMLElement>('.tower-charm-card'))?.click();
}
