/**
 * Block Builder, re-skinned. A side-on slice of hillside the child can dig
 * into and build on with chunky toy bricks: gems hidden in the stone, TNT
 * that goes "boom" in a puff of confetti, and a day that turns into a
 * starry night with glowing lamps. "Snap" saves the build; a tiny copy
 * appears in the village quarry.
 */
import * as THREE from 'three';
import { pickRay } from '../../core/bake';
import { sfx, tune } from '../../core/audio';
import { buildAvatar, type Avatar } from '../../core/avatar3d';
import { createStage, type Stage } from '../../core/engine';
import type { GameContext, GameModule } from '../../core/game';
import { input } from '../../core/input';
import { addCoins, addScore } from '../../core/rewards';
import { commit } from '../../core/state';
import { town } from '../../core/town';
import type { Profile } from '../../core/types';
import { button, h, toast } from '../../ui/dom';
import { touchControls } from '../../ui/touchControls';
import { createBlocksHud, JUMP_ICON, type BlocksHud, type Tool } from './hud';
import { freshSave, loadBlocks, storeBlocks, type BlocksSave } from './save';
import { createView, type View } from './view';
import { CHALLENGE_COINS, CHALLENGES, checkChallenges } from './challenges';
import {
  B, BLOCKS, blast, canDig, canPlace, dig, flowWater, get, H, idx, inside, PALETTE, place, placedCount, settleSand, snapshot, solidAt, W, type World,
} from './world';

export const DAY_LEN = 240;
const GRAV = 28, JUMP = 10.2, SPEED = 5, HALF = 0.35, TALL = 1.6;
const FUSE = 2.2;

/** 1 at noon, 0 at midnight; days are longer than nights. */
export function daylightAt(time: number): number {
  const p = (time % DAY_LEN) / DAY_LEN;
  return THREE.MathUtils.clamp(0.5 + 0.8 * Math.sin(p * Math.PI * 2), 0, 1);
}

interface Lit { x: number; y: number; t: number }

interface Session {
  root: HTMLElement; profile: Profile; ctx: GameContext; stage: Stage; view: View; hud: BlocksHud;
  save: BlocksSave; world: World; av: Avatar;
  p: { x: number; y: number; vx: number; vy: number; ground: boolean; facing: 1 | -1; walkT: number };
  tool: Tool; block: number; lit: Lit[]; dirty: boolean;
  cam: THREE.Vector2; shake: number; paused: boolean; t: number; saveT: number; flowT: number; flashT: number;
  sessionGems: number; lampAtNight: boolean;
  pointer: { id: number; last: number } | null;
  hover: number;
  offs: (() => void)[];
}

let S: Session | null = null;

// ---------------------------------------------------------------- movement

function hits(w: World, x: number, y: number): boolean {
  for (let cy = Math.floor(y); cy < Math.ceil(y + TALL - 1e-6); cy++)
    for (let cx = Math.floor(x - HALF); cx < Math.ceil(x + HALF - 1e-6); cx++)
      if (solidAt(w, cx, cy)) return true;
  return false;
}
const inWater = (w: World, x: number, y: number) => get(w, Math.floor(x), Math.floor(y + 0.5)) === B.Water || get(w, Math.floor(x), Math.floor(y + 1.2)) === B.Water;

export function stepPlayer(s: Pick<Session, 'p' | 'world'>, dt: number, mx: number, jumpHeld: boolean, jumpPressed: boolean, assist: boolean): void {
  const { p, world: w } = s;
  const wet = inWater(w, p.x, p.y);
  const target = mx * SPEED * (wet ? 0.6 : 1);
  p.vx += (target - p.vx) * Math.min(1, dt * (p.ground ? 14 : 6));
  if (Math.abs(mx) > 0.2) p.facing = mx > 0 ? 1 : -1;
  if (jumpPressed && p.ground) { p.vy = JUMP; p.ground = false; sfx('jump'); }
  if (wet) { p.vy -= GRAV * 0.3 * dt; if (jumpHeld) p.vy = Math.max(p.vy, 4); p.vy = Math.max(p.vy, -3); }
  else p.vy -= GRAV * dt;
  p.vy = Math.max(p.vy, -22);

  // Across, with a little hop up single steps (and a helper climb when assist is on)
  const nx = THREE.MathUtils.clamp(p.x + p.vx * dt, HALF, W - HALF);
  if (!hits(w, nx, p.y)) p.x = nx;
  else if (p.ground && Math.abs(mx) > 0.2 && !hits(w, nx, Math.floor(p.y) + 1) && !hits(w, p.x, Math.floor(p.y) + 1)) {
    p.y = Math.floor(p.y) + 1; p.x = nx;
  } else {
    if (assist && jumpHeld && Math.abs(mx) > 0.2) p.vy = Math.max(p.vy, 5);
    p.vx = 0;
  }
  // Up and down
  const ny = p.y + p.vy * dt;
  if (!hits(w, p.x, ny)) { p.y = ny; p.ground = false; }
  else if (p.vy < 0) {
    p.y = Math.floor(ny) + 1;
    if (!p.ground && p.vy < -12) sfx('land');
    p.vy = 0; p.ground = true;
  } else { p.y = Math.floor(ny + TALL) - TALL - 1e-4; p.vy = 0; }
  // Never stuck inside a block (a falling sand block, a build): pop up on top
  let guard = 0;
  while (hits(w, p.x, p.y) && guard++ < H) p.y = Math.floor(p.y) + 1;
  if (p.y < 1) { p.y = 1; p.vy = 0; p.ground = true; }
}

// ---------------------------------------------------------------- acting on blocks

function reach(s: Session) { return s.ctx.assist ? 9 : 5.5; }
function inReach(s: Session, x: number, y: number) { return Math.hypot(x + 0.5 - s.p.x, y + 0.5 - (s.p.y + 0.9)) <= reach(s); }

function light(s: Session, x: number, y: number) {
  if (s.lit.some((l) => l.x === x && l.y === y)) return;
  s.lit.push({ x, y, t: FUSE });
  tune([12, 12, 12], { step: 0.12, type: 'square', volume: 0.05 });
}

/** What a tap or key does at a cell with the current tool. `drag` repeats only simple digging/building. */
function act(s: Session, x: number, y: number, drag = false): boolean {
  if (!inside(x, y)) return false;
  if (!inReach(s, x, y)) { if (!drag) sfx('oops'); return false; }
  const here = get(s.world, x, y);
  if (here === B.Tnt && !drag) { light(s, x, y); return true; }
  if (s.tool === 'dig') {
    if (!canDig(s.world, x, y)) { if (!drag && here !== B.Air) sfx('oops'); return false; }
    dig(s.world, x, y);
    s.view.burst(x, y, here, drag ? 3 : 6);
    if (here === B.Gem) gemFound(s);
    else sfx('pop');
    s.dirty = true;
    challenges(s);
    return true;
  }
  if (!canPlace(s.world, x, y, s.block as B, s.p)) { if (!drag) sfx('oops'); return false; }
  place(s.world, x, y, s.block as B, s.p);
  sfx('land'); tune([7 + (y % 5)], { step: 0.06, volume: 0.04 });
  if (s.block === B.Lamp && daylightAt(s.save.time) < 0.25 && !s.lampAtNight) { s.lampAtNight = true; town.report({ game: 'blocks', event: 'lamp_night' }, s.profile); }
  s.dirty = true;
  challenges(s);
  return true;
}

/** Cheers any build challenge just done, with a few coins. */
function challenges(s: Session) {
  const fresh = checkChallenges(s.world, s.save);
  for (const c of fresh) {
    addCoins(CHALLENGE_COINS, s.profile);
    town.report({ game: 'blocks', event: 'challenge_done', data: { id: c.id } }, s.profile);
    s.hud.challengeDone(c, s.save.challenges?.length ?? 0, CHALLENGES.length);
    tune([0, 4, 7, 12], { step: 0.08, volume: 0.08 });
    if (s.save.challenges?.length === CHALLENGES.length) town.report({ game: 'blocks', event: 'all_challenges' }, s.profile);
  }
  if (fresh.length) persist(s);
}

function gemFound(s: Session) {
  s.save.gems++; s.sessionGems++;
  s.hud.setGems(s.save.gems);
  sfx('gear');
  town.report({ game: 'blocks', event: 'gem_found' }, s.profile);
}

function boom(s: Session, l: Lit) {
  const { popped, chain } = blast(s.world, l.x, l.y);
  s.view.puff(l.x, l.y, 2.6);
  const per = popped.length > 20 ? 1 : 3;
  for (const c of popped) { s.view.burst(c.x, c.y, c.from, per); if (c.from === B.Gem) gemFound(s); }
  for (const [x, y] of chain) {
    const had = s.lit.find((q) => q.x === x && q.y === y);
    if (had) had.t = Math.min(had.t, 0.25); else s.lit.push({ x, y, t: 0.25 });
  }
  sfx('pound'); sfx('pop');
  s.shake = 0.4;
  // A friendly bounce if the child is close
  const dx = s.p.x - (l.x + 0.5), dy = s.p.y + 0.8 - (l.y + 0.5);
  const d = Math.hypot(dx, dy);
  if (d < 4.5) { s.p.vx += Math.sign(dx || 1) * 7; s.p.vy = Math.max(s.p.vy, 9); s.p.ground = false; sfx('boing'); }
  town.report({ game: 'blocks', event: 'tnt_boom' }, s.profile);
  s.save.booms = (s.save.booms ?? 0) + 1;
  s.dirty = true;
  challenges(s);
}

/** The block in front of the child, for keyboard and buttons. */
function frontCell(s: Session, forPlace: boolean): [number, number] {
  const fx = Math.floor(s.p.x + s.p.facing * 0.9), feet = Math.floor(s.p.y + 0.1);
  if (input.move.y < -0.4) {
    const below = [Math.floor(s.p.x), feet - 1] as [number, number];
    return Math.abs(input.move.x) > 0.4 ? [fx, feet - 1] : below;
  }
  if (input.move.y > 0.4) return [fx, feet + 2];
  if (forPlace) return get(s.world, fx, feet) === B.Air || get(s.world, fx, feet) === B.Water ? [fx, feet] : [fx, feet + 1];
  return solidAt(s.world, fx, feet + 1) || get(s.world, fx, feet + 1) === B.Tnt ? [fx, feet + 1] : [fx, feet];
}

// ---------------------------------------------------------------- camera and pointer

function placeCamera(s: Session, dt: number) {
  const cam = s.stage.camera;
  const fov = (cam.fov * Math.PI) / 180;
  const tan = Math.tan(fov / 2);
  const halfW = 12.5;
  const dist = Math.max(halfW / (tan * cam.aspect), 8 / tan);
  const hw = tan * dist * cam.aspect, hh = tan * dist;
  const tx = THREE.MathUtils.clamp(s.p.x, Math.min(W / 2, hw - 0.5), Math.max(W / 2, W - hw + 0.5));
  const ty = THREE.MathUtils.clamp(s.p.y + 2, hh - 1.5, H - hh + 4);
  const k = dt ? Math.min(1, dt * 4) : 1;
  s.cam.x += (tx - s.cam.x) * k; s.cam.y += (ty - s.cam.y) * k;
  const sx = s.shake > 0 ? (Math.random() - 0.5) * s.shake : 0, sy = s.shake > 0 ? (Math.random() - 0.5) * s.shake : 0;
  cam.position.set(s.cam.x + sx, s.cam.y + 1.6 + sy, dist);
  cam.lookAt(s.cam.x + sx, s.cam.y + sy, 0);
  const sun = s.stage.sun;
  sun.position.set(s.cam.x + 8, s.cam.y + 16, 14);
  sun.target.position.set(s.cam.x, s.cam.y, 0);
  sun.target.updateMatrixWorld();
}

const ray = pickRay();
const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.49);
const hitV = new THREE.Vector3();

function cellAtPointer(s: Session, clientX: number, clientY: number): [number, number] | null {
  const r = s.stage.renderer.domElement.getBoundingClientRect();
  const ndc = new THREE.Vector2(((clientX - r.left) / r.width) * 2 - 1, -((clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, s.stage.camera);
  if (!ray.ray.intersectPlane(plane, hitV)) return null;
  return [Math.floor(hitV.x), Math.floor(hitV.y)];
}

/** Screen position of a cell's centre (for tests and screenshots). */
function cellToScreen(s: Session, x: number, y: number): [number, number] {
  const v = new THREE.Vector3(x + 0.5, y + 0.5, 0.49).project(s.stage.camera);
  const r = s.stage.renderer.domElement.getBoundingClientRect();
  return [r.left + ((v.x + 1) / 2) * r.width, r.top + ((1 - v.y) / 2) * r.height];
}

function bindPointer(s: Session) {
  const el = s.stage.renderer.domElement;
  const down = (e: PointerEvent) => {
    if (s.paused || e.button > 0) return;
    const c = cellAtPointer(s, e.clientX, e.clientY);
    if (!c) return;
    s.pointer = { id: e.pointerId, last: idx(Math.max(0, Math.min(W - 1, c[0])), Math.max(0, Math.min(H - 1, c[1]))) };
    act(s, c[0], c[1]);
  };
  const move = (e: PointerEvent) => {
    const c = cellAtPointer(s, e.clientX, e.clientY);
    if (!c) return;
    s.hover = inside(c[0], c[1]) ? idx(c[0], c[1]) : -1;
    if (!s.pointer || s.pointer.id !== e.pointerId || s.paused) return;
    if (!inside(c[0], c[1])) return;
    const i = idx(c[0], c[1]);
    if (i === s.pointer.last) return;
    s.pointer.last = i;
    act(s, c[0], c[1], true);
  };
  const up = (e: PointerEvent) => { if (s.pointer?.id === e.pointerId) s.pointer = null; };
  const leave = () => { s.hover = -1; };
  el.addEventListener('pointerdown', down);
  el.addEventListener('pointermove', move);
  el.addEventListener('pointerleave', leave);
  window.addEventListener('pointerup', up);
  window.addEventListener('pointercancel', up);
  s.offs.push(() => {
    el.removeEventListener('pointerdown', down); el.removeEventListener('pointermove', move); el.removeEventListener('pointerleave', leave);
    window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
  });
  // Number keys pick blocks; Q and E step through them; Tab swaps dig and build
  const key = (e: KeyboardEvent) => {
    if (s.paused) return;
    const n = Number(e.key);
    if (e.key >= '1' && e.key <= '9' && PALETTE[n - 1] !== undefined) { setBlock(s, PALETTE[n - 1]); setTool(s, 'build'); }
    else if (e.key === '0') setTool(s, 'dig');
    else if (e.code === 'KeyQ' || e.code === 'KeyE') {
      const i = PALETTE.indexOf(s.block as B);
      setBlock(s, PALETTE[(i + (e.code === 'KeyE' ? 1 : PALETTE.length - 1)) % PALETTE.length]);
      setTool(s, 'build');
    } else if (e.code === 'KeyT' && e.target === document.body) { setTool(s, s.tool === 'dig' ? 'build' : 'dig'); }
  };
  window.addEventListener('keydown', key);
  s.offs.push(() => window.removeEventListener('keydown', key));
}

function setTool(s: Session, t: Tool) { s.tool = t; s.hud.setTool(t); }
function setBlock(s: Session, k: number) { s.block = k; s.hud.setBlock(k); }

// ---------------------------------------------------------------- snap and finish

function persist(s: Session) {
  storeBlocks(s.profile, s.save, s.world);
  commit();
}

function snap(s: Session) {
  const shot = snapshot(s.world);
  if (!shot) { sfx('oops'); toast(s.root, 'Build something first!', 'plus', 1800); return; }
  const count = placedCount(s.world);
  const fresh = Math.max(0, count - s.save.paid);
  s.save.paid = Math.max(s.save.paid, count);
  const coins = Math.min(12, 1 + Math.floor(fresh / 6) + s.sessionGems);
  s.sessionGems = 0;
  s.save.snap = shot;
  s.save.snaps++;
  persist(s);
  town.report({ game: 'blocks', event: 'build_saved', data: { w: shot.w, h: shot.h, blocks: count } }, s.profile);
  if (s.save.gems > 0) addScore({ game: 'blocks', board: 'gems', value: s.save.gems, lowerIsBetter: false, assist: s.ctx.assist }, s.profile);
  s.paused = true;
  tune([0, 4, 7, 12, 16], { step: 0.08, volume: 0.08 });
  s.ctx.finish({
    coins,
    stars: count >= 40 ? 3 : count >= 15 ? 2 : 1,
    headline: 'What a build!',
    score: { board: 'biggest-build', value: count, label: `${count} blocks` },
  }, { continueLabel: 'Keep building', onContinue: () => { s.paused = false; }, onAgain: () => { s.paused = false; } });
}

function newWorld(s: Session) {
  s.paused = true;
  const card = h('div', { class: 'card', role: 'dialog', 'aria-label': 'Start a new world?' });
  const panel = h('div', { class: 'panel' }, card);
  const close = () => { panel.remove(); s.paused = false; };
  card.append(
    h('h2', {}, 'A new world?'),
    h('p', { style: 'font-size:20px;margin:6px 0 14px' }, 'Your last snap stays in the quarry.'),
    h('div', { class: 'row' },
      button({ icon: 'cross', aria: 'No, keep this world', colour: 'grey', big: true, onClick: close }),
      button({ icon: 'tick', aria: 'Yes, a new world', colour: 'green', big: true, onClick: () => {
        const f = freshSave();
        f.save.snap = s.save.snap; f.save.gems = s.save.gems; f.save.snaps = s.save.snaps; f.save.booms = s.save.booms; f.save.challenges = s.save.challenges;
        s.save = f.save;
        s.world.cells.set(f.world.cells); s.world.placed.set(f.world.placed); s.world.seed = f.world.seed;
        s.p.x = f.save.px; s.p.y = f.save.py; s.p.vx = s.p.vy = 0;
        s.lit = [];
        rebuildView(s);
        persist(s);
        sfx('sparkle');
        close();
      } })),
  );
  s.root.append(panel);
  (card.querySelector('.btn.green') as HTMLElement | null)?.focus();
}

function rebuildView(s: Session) {
  s.view.dispose();
  s.stage.scene.remove(s.view.group);
  s.view = createView(s.stage, s.world);
  s.view.setDaylight(daylightAt(s.save.time));
}

// ---------------------------------------------------------------- frame

function frame(s: Session, dt: number, t: number) {
  input.update();
  if (input.pressed('pause') && !s.paused) { s.ctx.menu(); return; }
  s.t = t;
  if (!s.paused) {
    stepPlayer(s, dt, input.move.x, input.held('a'), input.pressed('a'), s.ctx.assist);
    if (input.pressed('b')) { const [x, y] = frontCell(s, false); const was = s.tool; s.tool = 'dig'; act(s, x, y); s.tool = was; }
    if (input.pressed('c')) { const [x, y] = frontCell(s, true); const was = s.tool; s.tool = 'build'; act(s, x, y); s.tool = was; }
    // Fuses
    for (let i = s.lit.length - 1; i >= 0; i--) {
      const l = s.lit[i];
      l.t -= dt;
      if (get(s.world, l.x, l.y) !== B.Tnt) { s.lit.splice(i, 1); continue; }
      if (l.t <= 0) { s.lit.splice(i, 1); boom(s, l); }
    }
    s.flashT += dt;
    if (s.lit.length) s.view.setFlash(new Set(s.lit.map((l) => idx(l.x, l.y))), Math.floor(s.flashT * 6) % 2 === 0);
    // Sand falls and water flows a few times a second
    s.flowT += dt;
    if (s.flowT > 0.18) {
      s.flowT = 0;
      if (settleSand(s.world).length) s.dirty = true;
      if (flowWater(s.world).length) s.dirty = true;
    }
    const before = daylightAt(s.save.time) < 0.25;
    s.save.time += dt;
    const d = daylightAt(s.save.time);
    s.view.setDaylight(d);
    if ((d < 0.25) !== before) { s.hud.setNight(d < 0.25); if (d < 0.25) tune([12, 7, 4, 0], { step: 0.25, type: 'sine', volume: 0.05 }); }
    s.saveT += dt;
    if (s.saveT > 6) { s.saveT = 0; s.save.px = s.p.x; s.save.py = s.p.y; persist(s); }
  }
  if (s.dirty) { s.dirty = false; s.view.refresh(); }
  s.shake = Math.max(0, s.shake - dt);

  // The child: faces the way they walk, waddles, hops
  const g = s.av.group;
  g.position.set(s.p.x, s.p.y, 0.05);
  const face = s.p.facing > 0 ? Math.PI / 2 - 0.45 : -Math.PI / 2 + 0.45;
  g.rotation.y += (face - g.rotation.y) * Math.min(1, dt * 12);
  const walking = s.p.ground && Math.abs(s.p.vx) > 0.4;
  if (walking) s.p.walkT += dt * 12;
  g.rotation.z = walking ? Math.sin(s.p.walkT) * 0.05 : 0;
  s.av.speed = walking ? Math.min(1, Math.abs(s.p.vx) / 4) : 0;
  s.av.update(dt, t);

  // Cursor: mouse hover, or the block in front for keys and buttons
  if (s.hover >= 0 && input.device !== 'touch') {
    const x = s.hover % W, y = Math.floor(s.hover / W);
    const ok = inReach(s, x, y) && (s.tool === 'dig' ? canDig(s.world, x, y) : canPlace(s.world, x, y, s.block as B, s.p) || get(s.world, x, y) === B.Tnt);
    s.view.setCursor(x, y, ok, s.tool === 'build' ? s.block : null);
  } else if (input.device !== 'touch') {
    const [x, y] = frontCell(s, s.tool === 'build');
    const ok = s.tool === 'dig' ? canDig(s.world, x, y) : canPlace(s.world, x, y, s.block as B, s.p);
    s.view.setCursor(x, y, ok, s.tool === 'build' ? s.block : null);
  } else s.view.hideCursor();

  placeCamera(s, dt);
  s.view.update(dt, t, s.cam.x);
}

// ---------------------------------------------------------------- module

const game: GameModule = {
  start(container, profile, ctx) {
    const root = h('div', { class: 'blocks-root' });
    container.append(root);
    const stage = createStage(root, { sky: '#9ED8FF', fov: 35 });
    stage.scene.fog = new THREE.Fog('#9ED8FF', 70, 160);
    const sh = stage.sun.shadow.camera;
    sh.left = -22; sh.right = 22; sh.top = 18; sh.bottom = -18; sh.far = 60; sh.updateProjectionMatrix();
    stage.renderer.domElement.setAttribute('role', 'img');
    stage.renderer.domElement.setAttribute('aria-label', 'Block Builder world');
    const { save, world } = loadBlocks(profile);
    const view = createView(stage, world);
    const av = buildAvatar(profile.animal, profile.colour);
    av.group.scale.setScalar(0.82);
    stage.scene.add(av.group);
    const s: Session = {
      root, profile, ctx, stage, view, hud: null as unknown as BlocksHud, save, world, av,
      p: { x: save.px, y: save.py, vx: 0, vy: 0, ground: false, facing: 1, walkT: 0 },
      tool: 'dig', block: B.Red, lit: [], dirty: false, cam: new THREE.Vector2(save.px, save.py + 2), shake: 0, paused: false, t: 0, saveT: 0, flowT: 0, flashT: 0,
      sessionGems: 0, lampAtNight: false, pointer: null, hover: -1, offs: [],
    };
    S = s;
    s.hud = createBlocksHud(root, {
      onHome: () => ctx.menu(),
      onTool: (t) => setTool(s, t),
      onBlock: (k) => { setBlock(s, k); setTool(s, 'build'); },
      onSnap: () => snap(s),
      onNewWorld: () => newWorld(s),
      onChallenges: () => { s.paused = true; s.hud.openChallenges(CHALLENGES, s.world, s.save, () => { s.paused = false; }); },
    });
    setTool(s, 'dig'); setBlock(s, B.Red);
    s.hud.setGems(save.gems);
    s.hud.setChallengeCount(save.challenges?.length ?? 0);
    s.hud.setNight(daylightAt(save.time) < 0.25);
    view.setDaylight(daylightAt(save.time));
    // Touch: the stick walks, a quick tap on its side still digs or builds
    const offTouch = touchControls(root, [{ button: 'a', label: 'Jump', colour: 'green' }], {
      onTap: (e) => { const c = cellAtPointer(s, e.clientX, e.clientY); if (c && !s.paused) act(s, c[0], c[1]); },
    });
    const jb = root.querySelector('.touch .tbtn');
    if (jb) jb.innerHTML = JUMP_ICON;
    s.offs.push(offTouch);
    bindPointer(s);
    placeCamera(s, 0);
    stage.onFrame((dt, t) => frame(s, dt, t));
    stage.start();
    if (!save.snaps) toast(root, 'Dig, build and find gems!', 'star', 2600);

    (window as unknown as { __blocks?: unknown }).__blocks = {
      get state() { return { p: { ...s.p }, tool: s.tool, block: s.block, gems: s.save.gems, time: s.save.time, lit: s.lit.length, placed: placedCount(s.world) }; },
      world: s.world,
      act: (x: number, y: number) => act(s, x, y),
      setTool: (t: Tool) => setTool(s, t),
      setBlock: (k: number) => setBlock(s, k),
      teleport: (x: number, y: number) => { s.p.x = x; s.p.y = y; s.p.vx = s.p.vy = 0; placeCamera(s, 0); },
      setTime: (t: number) => { s.save.time = t; },
      cellToScreen: (x: number, y: number) => cellToScreen(s, x, y),
      snap: () => snap(s),
      challenges: () => [...(s.save.challenges ?? [])],
      names: BLOCKS.map((b) => b.name),
    };
  },
  stop() {
    const s = S;
    if (!s) return;
    s.save.px = s.p.x; s.save.py = s.p.y;
    persist(s);
    s.offs.forEach((f) => f());
    s.hud.dispose();
    s.view.dispose();
    s.stage.dispose();
    s.root.remove();
    S = null;
    delete (window as unknown as { __blocks?: unknown }).__blocks;
  },
};

export default game;
