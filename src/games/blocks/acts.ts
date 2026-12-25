/** What a tap, a key or a button does to the world: digging, building, booms, undo and Snap. */
import { sfx, tune } from '../../core/audio';
import { jolt } from '../../core/calm';
import { town } from '../../core/town';
import { toast } from '../../ui/dom';
import { CHALLENGES, checkChallenges } from './challenges';
import { onBelt, type Tool } from './hud';
import { fillGhost, isGhost, jobChanged, putJob } from './job';
import { afterPay, gemScore, persist } from './keep';
import { inReach as within, REACH, REACH_EASY } from './pathing';
import { earn, paySnap, RATE, snapStars, tallest } from './rewards';
import type { Lit, Session } from './session';
import { B, blast, canDig, canPlace, dig, get, inside, place, placedCount, snapshot, solidAt } from './world';

const FUSE = 2.2;
/** Seconds before Snap with nothing new is worth another card. */
export const SNAP_WAIT = 20;

export const reach = (s: Session): number => (s.ctx.assist ? REACH_EASY : REACH);
export const inReach = (s: Session, x: number, y: number): boolean => within(s.p, x, y, reach(s));

export function setTool(s: Session, t: Tool): void { s.tool = t; s.hud.setTool(t); }
export function setBlock(s: Session, k: number): void {
  s.block = k; s.save.recent = onBelt(s.save.recent, k);
  s.hud.setBlock(k, s.save.recent);
}
/** The kind that really goes down: stairs climb the way the child is facing. */
const kindFor = (s: Session): B => (s.block === B.Stairs && s.p.facing < 0 ? B.StairsL : s.block) as B;

/** Before the first change of a tap or a drag, so Undo takes the whole of it back. */
function step(s: Session): void { if (s.fresh) { s.history.begin(); s.fresh = false; } }
export function changed(s: Session): void {
  s.dirty = true; s.history.note(); s.hud.setUndo(s.history.can);
  jobChanged(s); challenges(s);
}

function light(s: Session, x: number, y: number): void {
  if (s.lit.some((l) => l.x === x && l.y === y)) return;
  s.lit.push({ x, y, t: FUSE });
  tune([12, 12, 12], { step: 0.12, type: 'square', volume: 0.05 });
}

/** What a tap or key does at a cell with the current tool. `drag` repeats only simple digging and building. Far away, the child walks over first. */
export function act(s: Session, x: number, y: number, drag = false, tool: Tool = s.tool): boolean {
  if (!inside(x, y)) return false;
  if (!drag) s.fresh = true;
  s.walk = null; s.view.setMarker(null);
  if (s.job?.spot) { if (!drag) putJob(s, x); return !drag; }
  const here = get(s.world, x, y);
  // A glowing block is filled in from anywhere, with any tool
  if (isGhost(s, x, y) || (s.job?.ghost && tool === 'build')) {
    const c = fillGhost(s, x, y, drag ? 0 : tool === 'build' ? 2 : 0);
    if (c) { s.built++; s.kinds.add(c.k); changed(s); return true; }
    if (tool === 'build' && here !== B.Tnt) { if (!drag) sfx('tap'); return false; }
  }
  if (!inReach(s, x, y)) {
    if (drag) return false;
    const only = tool === 'dig' && !canDig(s.world, x, y);
    s.walk = { x, y: only ? Math.floor(s.p.y + 0.1) : y, only, r: only ? 0.9 : reach(s), still: 0, best: Infinity };
    s.view.setMarker({ x, y: groundNear(s, x, y) });
    sfx('tap');
    return false;
  }
  if (here === B.Tnt && !drag) { light(s, x, y); return true; }
  if (tool === 'dig') {
    if (!canDig(s.world, x, y)) { if (!drag && here !== B.Air) sfx('oops'); return false; }
    step(s); dig(s.world, x, y);
    s.view.burst(x, y, here, drag ? 3 : 6);
    if (here === B.Gem) gemFound(s); else sfx(here === B.Water ? 'splash' : 'pop', here === B.Water ? 4 : 0);
    if (here !== B.Gem) s.digby.tip('dig');
    changed(s);
    return true;
  }
  const k = kindFor(s);
  if (!canPlace(s.world, x, y, k, s.p)) { if (!drag) sfx('oops'); return false; }
  step(s); place(s.world, x, y, k, s.p);
  s.built++; s.kinds.add(s.block);
  sfx('land'); tune([7 + (y % 5)], { step: 0.06, volume: 0.04 });
  if (k === B.Tnt) s.digby.tip('tnt');
  if (k === B.Lamp && s.night && !s.lampAtNight) { s.lampAtNight = true; town.report({ game: 'blocks', event: 'lamp_night' }, s.profile); }
  changed(s);
  return true;
}
/** Where feet would stand near a tapped cell, for the footprints. */
function groundNear(s: Session, x: number, y: number): number {
  let g = Math.max(1, y);
  while (g > 1 && !solidAt(s.world, x, g - 1)) g--;
  while (solidAt(s.world, x, g) && g < y + 4) g++;
  return g;
}

/** Cheers any build challenge just done, with a few coins. */
function challenges(s: Session): void {
  const fresh = checkChallenges(s.world, s.save);
  for (const c of fresh) {
    earn(s.profile, s.save, RATE.challenge, `challenge:${c.id}`);
    town.report({ game: 'blocks', event: 'challenge_done', data: { id: c.id } }, s.profile);
    s.hud.challengeDone(c, s.save.challenges.length, CHALLENGES.length);
    tune([0, 4, 7, 12], { step: 0.08, volume: 0.08 });
    if (s.save.challenges.length === CHALLENGES.length) town.report({ game: 'blocks', event: 'all_challenges' }, s.profile);
  }
  if (fresh.length) { afterPay(s); persist(s); }
}

function gemFound(s: Session): void {
  s.save.gems++; s.save.gemsFound++;
  s.hud.setGems(s.save.gems);
  sfx('gear');
  s.digby.tip('gem');
  town.report({ game: 'blocks', event: 'gem_found' }, s.profile);
}

export function boom(s: Session, l: Lit): void {
  if (!l.chain) s.history.begin(); // the whole chain is one step
  const { popped, chain } = blast(s.world, l.x, l.y);
  s.view.puff(l.x, l.y, 2.6);
  const per = popped.length > 20 ? 1 : 3;
  for (const c of popped) { s.view.burst(c.x, c.y, c.from, per); if (c.from === B.Gem) gemFound(s); }
  for (const [x, y] of chain) {
    const had = s.lit.find((q) => q.x === x && q.y === y);
    if (had) { had.t = Math.min(had.t, 0.25); had.chain = true; } else s.lit.push({ x, y, t: 0.25, chain: true });
  }
  sfx('pound'); sfx('pop');
  s.shake = jolt(0.4); s.digby.boom();
  // A friendly bounce if the child is close
  const dx = s.p.x - (l.x + 0.5), dy = s.p.y + 0.8 - (l.y + 0.5);
  if (Math.hypot(dx, dy) < 4.5) { s.p.vx += Math.sign(dx || 1) * 7; s.p.vy = Math.max(s.p.vy, 9); s.p.ground = false; sfx('boing'); }
  town.report({ game: 'blocks', event: 'tnt_boom' }, s.profile);
  s.save.booms++;
  changed(s);
}

export function undo(s: Session): void {
  const back = s.history.undo();
  s.hud.setUndo(s.history.can);
  if (!back) { sfx('tap'); return; }
  s.lit = s.lit.filter((l) => get(s.world, l.x, l.y) === B.Tnt);
  sfx('whoosh', 5); tune([12, 7, 4, 0], { step: 0.05, type: 'sine', volume: 0.05 });
  s.view.pop(back);
  s.dirty = true; jobChanged(s);
}

/** Builds the ladder being offered, all in one go. */
export function buildLadder(s: Session): void {
  const cells = s.ladder;
  if (!cells) return;
  s.history.begin();
  for (const c of cells) if (place(s.world, c.x, c.y, B.Ladder)) s.built++;
  s.view.pop(cells); sfx('sparkle'); tune([0, 4, 7], { step: 0.07, volume: 0.06 });
  s.ladder = null; s.hud.offer(false);
  changed(s);
}

export function snap(s: Session): void {
  const shot = snapshot(s.world);
  if (!shot) { sfx('oops'); toast(s.root, 'Build something first!', 'plus', 1800); return; }
  if (!s.built && s.t - s.snapAt < SNAP_WAIT) { tune([14, 9], { step: 0.05, type: 'square', volume: 0.04 }); toast(s.root, 'Already snapped!', 'tick', 1800); return; }
  const count = placedCount(s.world), fresh = s.built > 0;
  const stars = snapStars(s.built, s.kinds.size, tallest(s.world));
  const coins = paySnap(s.profile, s.save, s.world);
  s.built = 0; s.kinds.clear(); s.snapAt = s.t;
  s.save.snap = shot;
  s.save.gallery = [shot, ...s.save.gallery].slice(0, 3);
  s.save.snaps++;
  persist(s); gemScore(s);
  town.report({ game: 'blocks', event: 'build_saved', data: { w: shot.w, h: shot.h, blocks: count } }, s.profile);
  s.paused = true;
  tune([0, 4, 7, 12, 16], { step: 0.08, volume: 0.08 });
  s.ctx.finish({
    coins, paid: true, stars, headline: fresh ? 'What a build!' : 'Looking good!',
    score: { board: 'biggest-build', value: count, label: `${count} blocks` },
  }, { againLabel: 'Keep building', onAgain: () => { s.paused = false; afterPay(s); } });
}

