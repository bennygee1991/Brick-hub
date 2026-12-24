/** Tumbledown Tower: plays by itself, for tests only (?test and `__tower.test.autopilot`). */
import { ROOM } from './room';
import { pathToEnd } from './rules';
import type { Session } from './session';

// ---------------------------------------------------------------- test autopilot

export function autopilot(s: Session): { mx: number; mz: number; puff: boolean; power: boolean } {
  const out = { mx: 0, mz: 0, puff: false, power: false };
  const pick = document.querySelector<HTMLElement>('.tower-charm-card');
  if (pick) { pick.click(); return out; }
  const steer = (x: number, z: number) => { const dx = x - s.pos.x, dz = z - s.pos.z, d = Math.hypot(dx, dz) || 1; out.mx = dx / d; out.mz = dz / d; return d; };
  if (!s.run) { steer(0, -ROOM.hd - 2); return out; }
  const foes = s.baddies.filter((b) => b.spawn <= 0).map((b) => b.p);
  if (s.boss && s.boss.dying <= 0) foes.push(s.boss.p);
  if (foes.length) {
    const t = foes.reduce((a, b) => (a.distanceTo(s.pos) < b.distanceTo(s.pos) ? a : b));
    const d = t.distanceTo(s.pos);
    if (d > 4.5) steer(t.x, t.z); else if (d < 2.5) { steer(t.x, t.z); out.mx = -out.mx; out.mz = -out.mz; }
    else { steer(t.x, t.z); out.mx *= 0.05; out.mz *= 0.05; }
    out.puff = true;
    out.power = true;
    return out;
  }
  if (s.lantern) { steer(0, -1.6); return out; }
  if (s.stairs) { steer(0, -1.6); return out; }
  const run = s.run;
  if (!run.cleared.has(run.roomId)) return out;
  const room = run.floor.rooms[run.roomId];
  if (room.kind === 'treasure' && !run.opened.has(room.id)) { steer(0, -1); return out; }
  const d = pathToEnd(run.floor, run.roomId);
  if (!d) return out;
  if (s.auto.phase === 0) { if (steer(0, 0) < 1.2) s.auto.phase = 1; return out; }
  const far = { n: [0, -ROOM.hd - 3], s: [0, ROOM.hd + 3], e: [ROOM.hw + 3, 0], w: [-ROOM.hw - 3, 0] }[d];
  steer(far[0], far[1]);
  return out;
}
