/**
 * Building one of Digby's blueprints. On Easy the blocks show in the world and a tap fills one in with the right
 * block, wherever it is. On Normal and up the child copies the picture, anywhere they like; "Show me" turns the
 * glowing blocks on for that job, for up to two stars. The build stays in the world afterwards.
 */
import { sfx, tune } from '../../core/audio';
import { town } from '../../core/town';
import { confettiBurst, fanfare } from '../../ui/celebrate';
import { type Blueprint, blueprint, cellsAt, fitBlueprint, ghostsLeft, matchBlueprint, matchStars } from './blueprints';
import { LINES } from './digby';
import { afterPay, cur, persist } from './keep';
import { payBlueprint } from './rewards';
import { GEM_ICON } from './icons';
import type { Session } from './session';
import { get, idx, B } from './world';

const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];

/** The glowing blocks to show: a ladder being offered, or what is left of the job. */
export function showGhosts(s: Session): void {
  const j = s.job;
  s.view.setGhosts(s.ladder ? s.ladder.map((c) => ({ ...c, k: B.Ladder })) : !j ? [] : j.spot ? cellsAt(j.b, j.x, j.y) : j.ghost ? ghostsLeft(s.world, j.b, j.x, j.y) : []);
}
function hud(s: Session): void {
  const j = s.job;
  s.hud.setJob(j ? { b: j.b, auto: j.ghost, show: !j.ghost } : null);
  if (j) progress(s);
}
function progress(s: Session): void {
  const j = s.job!;
  if (j.spot) { s.hud.setProgress(0, `0/${j.b.count}`, false); return; }
  if (j.ghost) { j.left = ghostsLeft(s.world, j.b, j.x, j.y).length; s.hud.setProgress(1 - j.left / j.b.count, `${j.b.count - j.left}/${j.b.count}`, false); return; }
  const m = matchBlueprint(s.world, j.b);
  s.hud.setProgress(m.shape, `${Math.round(m.shape * j.b.count)}/${j.b.count}`, matchStars(m) > 0);
}

export function startJob(s: Session, b: Blueprint): void {
  const ghost = s.ctx.difficulty === 'easy';
  s.job = { b, ghost, helped: false, spot: ghost, x: 0, y: 0, left: b.count, check: false, over: false };
  if (ghost) preview(s, Math.floor(s.p.x) + s.p.facing * Math.ceil(b.w / 2 + 2));
  s.tool = ghost ? 'build' : s.tool; s.hud.setTool(s.tool);
  hud(s); showGhosts(s); persist(s);
  s.digby.say(ghost ? LINES.spot : LINES.copy);
}
/** Shows where the build would go for a tap at this column. */
export function preview(s: Session, x: number): void {
  const at = fitBlueprint(s.world, s.job!.b, x, s.p.y);
  s.job!.x = at.x; s.job!.y = at.y;
}
/** The child has tapped a place for it. */
export function putJob(s: Session, x: number): void {
  const j = s.job!;
  preview(s, x); j.spot = false;
  sfx('sparkle'); hud(s); showGhosts(s); persist(s);
  s.digby.say(LINES.ghosts);
}
export function stopJob(s: Session): void { s.job = null; hud(s); showGhosts(s); persist(s); }
/** Carries on with the job saved in this world. */
export function resumeJob(s: Session): void {
  const w = cur(s).job, b = w && blueprint(w.id);
  s.job = b ? { b, ghost: w!.ghost, helped: !!w!.helped, spot: false, x: w!.x, y: w!.y, left: b.count, check: true, over: false } : null;
  if (s.job?.ghost) s.tool = 'build';
  hud(s); showGhosts(s);
}

/** "Show me": lights up the blocks round what has been built so far. */
export function showMe(s: Session): void {
  const j = s.job;
  if (!j || j.ghost) return;
  j.ghost = j.helped = true;
  const m = matchBlueprint(s.world, j.b);
  if (m.shape > 0.15) { j.x = m.x; j.y = m.y; j.spot = false; } else { j.spot = true; preview(s, Math.floor(s.p.x) + s.p.facing * 4); }
  s.tool = 'build'; s.hud.setTool('build');
  hud(s); showGhosts(s); persist(s);
  s.digby.say(j.spot ? LINES.spot : LINES.ghosts);
}

/** Fills in the glowing block that was tapped, or the nearest one to a small finger's near miss. */
export function fillGhost(s: Session, x: number, y: number, near: number): { x: number; y: number; k: B } | null {
  const j = s.job;
  if (!j?.ghost || j.spot || j.over) return null;
  let best: { x: number; y: number; k: B } | null = null, d = near + 1e-6;
  for (const c of ghostsLeft(s.world, j.b, j.x, j.y)) { const e = Math.hypot(c.x - x, c.y - y); if (e < d) { d = e; best = c; } }
  if (!best) return null;
  if (s.fresh) { s.history.begin(); s.fresh = false; }
  // Whatever is in the way (a block of another kind, water) makes room
  const i = idx(best.x, best.y);
  s.world.cells[i] = best.k; s.world.placed[i] = 1; s.world.wet[i] = 0;
  s.view.pop([best]); s.view.burst(best.x, best.y, best.k, 3);
  const n = j.b.count - j.left;
  sfx('land'); tune([SCALE[n % SCALE.length]], { step: 0.18, type: 'triangle', volume: 0.09 });
  s.history.note(); s.dirty = true;
  return best;
}

/** After any change to the world. The looking itself waits for the next quiet moment (see `jobTick`). */
export function jobChanged(s: Session): void { if (s.job) s.job.check = true; }
export function jobTick(s: Session, dt: number): void {
  const j = s.job;
  s.matchT -= dt;
  if (!j || !j.check || j.over || j.spot || s.matchT > 0) return;
  j.check = false; s.matchT = 0.25;
  progress(s); showGhosts(s);
  if (j.ghost ? j.left === 0 : matchStars(matchBlueprint(s.world, j.b)) === 3) finishJob(s);
}

export function finishJob(s: Session): void {
  const j = s.job;
  if (!j || j.over || j.spot) return;
  const stars = j.ghost ? (j.helped ? 2 : 3) : matchStars(matchBlueprint(s.world, j.b));
  if (!stars) return;
  j.over = true;
  const won = payBlueprint(s.profile, s.save, j.b.id, stars);
  s.hud.setGems(s.save.gems);
  town.report({ game: 'blocks', event: 'blueprint_done', data: { id: j.b.id, stars } }, s.profile);
  s.digby.say(LINES.done[j.b.count % LINES.done.length], true);
  s.job = null; showGhosts(s); persist(s);
  fanfare('part'); confettiBurst(s.root, { amount: 60 });
  s.ctx.timers.after(1.8, () => {
    hud(s); s.paused = true;
    const go = () => { s.paused = false; afterPay(s); };
    s.ctx.finish({ coins: won.coins, paid: true, stars, headline: 'Built it!', badges: won.gems ? [{ icon: GEM_ICON, text: `+${won.gems} gems` }] : undefined },
      { againLabel: 'Keep building', onAgain: go, continueLabel: 'More jobs', onContinue: () => { go(); s.openGate('board'); } });
  });
}
/** Is this block part of something still to be built? */
export const isGhost = (s: Session, x: number, y: number): boolean => !!s.job?.ghost && !s.job.spot && ghostsLeft(s.world, s.job.b, s.job.x, s.job.y).some((c) => c.x === x && c.y === y) && get(s.world, x, y) !== B.Tnt;
