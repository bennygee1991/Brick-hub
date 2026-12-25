/**
 * Block Builder. A side-on slice of hillside the child can dig into and build on with chunky toy bricks: gems hidden
 * in the stone, TNT that goes "boom" in a puff of confetti, ladders to climb, and a day that turns into a starry
 * night with glowing lamps. It opens at the Quarry gate: three worlds, and Digby the Mole's board of things to build.
 * "Snap" saves the build, and a tiny copy appears in the village quarry.
 */
import * as THREE from 'three';
import './blocks.css';
import { tune } from '../../core/audio';
import { profileAvatar } from '../../core/avatar3d';
import { createStage } from '../../core/engine';
import type { GameModule } from '../../core/game';
import { input } from '../../core/input';
import { touchControls } from '../../ui/touchControls';
import { act, boom, buildLadder, changed, inReach, reach, setBlock, setTool, snap, undo } from './acts';
import { bindPointer, cellAtPointer, cellToScreen, frontCell, placeCamera } from './aim';
import { blueprint } from './blueprints';
import { CHALLENGES } from './challenges';
import { C } from './colours';
import { createDigby, LINES, type Tip, TIPS } from './digby';
import { openGate } from './gate';
import { History } from './history';
import { createBlocksHud, JUMP_ICON, type BlocksHud, type Tool } from './hud';
import { finishJob, jobTick, preview, resumeJob, showGhosts, showMe, startJob, stopJob } from './job';
import { alwaysDay, cur, daylightAt, DAY_LEN, gemScore, isNight, lightNow, MIDNIGHT, NOON, persist } from './keep';
import { planWalk } from './pathing';
import { onLadder, stepPlayer, wallAhead } from './player';
import { payGems, payOwed } from './rewards';
import { clearSlot, loadBlocks, openSlot } from './save';
import type { Session } from './session';
import { createSky } from './sky';
import { createView } from './view';
import { B, BLOCKS, canDig, canPlace, flowWater, get, H, idx, PALETTE, placedCount, settleSand, solidAt, W, type World } from './world';

export { daylightAt, DAY_LEN, stepPlayer };

let S: Session | null = null;

// ---------------------------------------------------------------- worlds and the gate

/** Shows a world: the one from the shelf, or a brand-new one. */
function play(s: Session, world: World): void {
  s.world = world; s.history = new History(world);
  s.lit = []; s.walk = null; s.ladder = null; s.wallFor = 0; s.built = 0; s.kinds.clear(); s.snapAt = -99;
  Object.assign(s.p, { x: cur(s).px, y: cur(s).py, vx: 0, vy: 0, ground: false });
  s.view.dispose();
  s.view = createView(s.stage, world);
  s.hud.offer(false); s.hud.setUndo(false);
  s.light = lightNow(s); daylight(s);
  resumeJob(s); s.hud.setTool(s.tool);
  placeCamera(s, 0);
}

function gate(s: Session, at: 'worlds' | 'board' = 'worlds'): void {
  s.gate?.close();
  s.walk = null; s.view.setMarker(null); s.digby.quiet();
  persist(s);
  s.root.classList.add('at-gate');
  const enter = () => { s.gate?.close(); s.gate = null; s.root.classList.remove('at-gate'); input.reset(); };
  s.gate = openGate(s.root, s.save, s.ctx.timers, {
    onHome: () => s.ctx.menu(),
    onWorld: (slot) => { if (slot !== s.save.slot) { s.save.slot = slot; play(s, openSlot(s.save.worlds[slot])!); persist(s); } enter(); },
    onNew: (slot) => { play(s, clearSlot(s.save, slot)); persist(s); enter(); },
    onBlueprint: (b) => { enter(); startJob(s, b); },
    onChallenges: () => s.hud.openChallenges(CHALLENGES, s.save, () => {}),
  }, at);
}

// ---------------------------------------------------------------- frame

/** The ground beside the child, not the top of a tree or a tower over it. */
function standAt(s: Session, x: number): number {
  let y = Math.floor(s.p.y + 0.1);
  if (solidAt(s.world, x, y)) { while (y < H && solidAt(s.world, x, y)) y++; } else while (y > 1 && !solidAt(s.world, x, y - 1)) y--;
  return y;
}

function daylight(s: Session): void {
  s.view.setDaylight(s.light); s.sky.setDaylight(s.light);
  s.night = isNight(lightNow(s));
  s.hud.setNight(s.night);
}
/** The sun and moon button: straight on to night, or to day. */
function skipSky(s: Session): void {
  if (alwaysDay(s)) s.nightFor = s.nightFor > 0 ? 0 : 60;
  else cur(s).time = s.night ? DAY_LEN : DAY_LEN * 0.66;
}

/** Carries on walking to something tapped a long way off. */
function walkOn(s: Session, dt: number): { mx: number; my: number } {
  const w = s.walk!, go = planWalk(s.world, s.p, w, w.r);
  const stop = () => { s.walk = null; s.view.setMarker(null); };
  if (go.done) { stop(); if (!w.only) act(s, w.x, w.y); return { mx: 0, my: 0 }; }
  const left = Math.hypot(w.x + 0.5 - s.p.x, w.y - s.p.y);
  if (left < w.best - 0.05) { w.best = left; w.still = 0; } else w.still += dt;
  // At a wall it soon gives up; anything else gets four seconds
  if (w.still > (go.stuck ? 0.7 : 4)) {
    stop();
    if (!w.only) { s.ringFor = 1.6; tune([4, 0], { step: 0.12, type: 'sine', volume: 0.05 }); }
    if (go.stuck && go.dir === 0 && Math.abs(w.x + 0.5 - s.p.x) > 0.6) offerLadder(s, w.x + 0.5 > s.p.x ? 1 : -1);
    return { mx: 0, my: 0 };
  }
  return { mx: go.dir, my: go.up };
}
/** Stuck at a wall: Digby has an idea, and on Easy the ladder is ready to tap. */
function offerLadder(s: Session, dir: 1 | -1): void {
  const tall = wallAhead(s.world, s.p, dir);
  if (tall < 2 || s.ladder || onLadder(s.world, s.p.x, s.p.y)) return;
  s.digby.tip('wall');
  if (!s.ctx.assist) return;
  const x = Math.floor(s.p.x), y = Math.floor(s.p.y + 0.1), cells = [];
  for (let i = 0; i < tall && canPlace(s.world, x, y + i, B.Ladder); i++) cells.push({ x, y: y + i });
  if (!cells.length) return;
  s.ladder = cells; s.hud.offer(true); showGhosts(s);
}

function rules(s: Session, dt: number): void {
  let mx = input.move.x, my = input.move.y;
  if (s.walk) { if (Math.hypot(mx, my) > 0.3 || input.held('a')) { s.walk = null; s.view.setMarker(null); } else ({ mx, my } = walkOn(s, dt)); }
  stepPlayer(s, dt, mx, input.held('a'), input.pressed('a'), s.ctx.assist, my);
  if (s.job?.spot) {
    if (input.pressed('b') || input.pressed('c')) act(s, s.job.x + Math.floor(s.job.b.w / 2), s.job.y);
    else if (Math.abs(input.move.x) > 0.3) { preview(s, Math.floor(s.p.x) + s.p.facing * Math.ceil(s.job.b.w / 2 + 2)); showGhosts(s); }
  } else {
    if (input.pressed('b')) act(s, ...frontCell(s, false), false, 'dig');
    if (input.pressed('c')) act(s, ...frontCell(s, true), false, 'build');
  }

  // Walking into a wall for a while
  const dir = mx > 0.35 ? 1 : mx < -0.35 ? -1 : 0;
  s.wallFor = dir && Math.abs(s.p.vx) < 0.3 && wallAhead(s.world, s.p, dir) >= 2 ? s.wallFor + dt : 0;
  if (s.wallFor > 1.5) { s.wallFor = 0; offerLadder(s, dir as 1 | -1); }
  if (s.ladder && (Math.abs(s.ladder[0].x + 0.5 - s.p.x) > 2 || s.p.y > s.ladder[0].y + 2)) { s.ladder = null; s.hud.offer(false); showGhosts(s); }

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
    const fell = settleSand(s.world).length, ran = flowWater(s.world);
    if (fell || ran.length) changed(s);
    if (ran.some((c) => inReach(s, c.x, c.y)) || get(s.world, Math.floor(s.p.x), Math.floor(s.p.y + 0.5)) === B.Water) s.digby.tip('water');
  }
  jobTick(s, dt);

  s.nightFor = Math.max(0, s.nightFor - dt);
  if (!alwaysDay(s)) cur(s).time += dt;
  const was = s.night, want = lightNow(s);
  if (s.light !== want) { s.light += THREE.MathUtils.clamp(want - s.light, -dt * 0.6, dt * 0.6); daylight(s); }
  if (s.night && !was) { tune([12, 7, 4, 0], { step: 0.25, type: 'sine', volume: 0.05 }); s.digby.tip('night'); }
  s.saveT += dt;
  if (s.saveT > 6) { s.saveT = 0; persist(s); }
}

function frame(s: Session, dt: number, t: number): void {
  input.update();
  if (input.pressed('pause') && !s.paused) { s.ctx.menu(); return; }
  if (!s.paused) { s.t += dt; if (!s.gate) rules(s, dt); }
  if (s.dirty) { s.dirty = false; s.view.refresh(); }
  s.shake = Math.max(0, s.shake - dt);
  s.ringFor = Math.max(0, s.ringFor - dt);

  // The child: faces the way they walk, waddles, hops, and turns to the ladder to climb
  const g = s.av.group, climbing = !!s.p.climbing;
  g.position.set(s.p.x, s.p.y, climbing ? 0.55 : 0.05);
  const face = climbing ? Math.PI : s.p.facing > 0 ? Math.PI / 2 - 0.45 : -Math.PI / 2 + 0.45;
  g.rotation.y += (face - g.rotation.y) * Math.min(1, dt * 12);
  const walking = s.p.ground && Math.abs(s.p.vx) > 0.4, moving = walking || (climbing && Math.abs(s.p.vy) > 0.5);
  if (moving) s.p.walkT += dt * 12;
  g.rotation.z = moving ? Math.sin(s.p.walkT) * 0.05 : 0;
  s.av.speed = moving ? Math.min(1, Math.max(Math.abs(s.p.vx), Math.abs(s.p.vy)) / 4) : 0;
  s.av.update(dt, t);

  // Cursor: under the finger or the mouse, or the block in front for keys and buttons
  const touch = input.device === 'touch', at: [number, number] | null = s.gate || s.paused || s.job?.spot ? null
    : touch ? (s.pointer ? [s.pointer.x, s.pointer.y] : null) : s.hover >= 0 ? [s.hover % W, Math.floor(s.hover / W)] : frontCell(s, s.tool === 'build');
  if (at) {
    const [x, y] = at, build = s.tool === 'build' && !s.job?.ghost;
    const ok = inReach(s, x, y) && (s.tool === 'dig' ? canDig(s.world, x, y) : canPlace(s.world, x, y, s.block as B, s.p) || get(s.world, x, y) === B.Tnt);
    s.view.setCursor(x, y, ok, build ? s.block : null);
  } else s.view.hideCursor();
  s.view.setReach(s.p.x, s.p.y + 0.9, reach(s), !s.gate && !s.job?.ghost && ((touch && !!s.pointer) || s.ringFor > 0));

  placeCamera(s, dt, s.gate ? Math.sin(t * 0.12) * 7 : 0);
  s.view.update(dt, t);
  s.sky.lampAt(s.p.x + s.p.facing * 0.4, s.p.y + 1.5);
  s.sky.update(dt, t, s.cam.x, s.cam.y);
  s.digby.update(dt, t, { x: s.p.x, y: s.p.y, ground: (x) => standAt(s, Math.max(0, Math.min(W - 1, Math.floor(x)))) });
}

// ---------------------------------------------------------------- module

const game: GameModule = {
  start(container, profile, ctx) {
    const root = document.createElement('div');
    root.className = 'blocks-root';
    container.append(root);
    const stage = createStage(root, { sky: C.day, fov: 35 });
    stage.scene.fog = new THREE.Fog(C.day, 70, 160);
    const sh = stage.sun.shadow.camera;
    sh.left = -22; sh.right = 22; sh.top = 18; sh.bottom = -18; sh.far = 60; sh.updateProjectionMatrix();
    stage.renderer.domElement.setAttribute('role', 'img');
    stage.renderer.domElement.setAttribute('aria-label', 'Block Builder world');
    const { save, world } = loadBlocks(profile);
    const av = profileAvatar(profile);
    av.group.scale.setScalar(0.82);
    stage.scene.add(av.group);
    const s: Session = {
      root, profile, ctx, stage, sky: createSky(stage), view: createView(stage, world), hud: null as unknown as BlocksHud, digby: createDigby(stage.scene, root, ctx.timers, save.tips, () => persist(s)),
      save, world, av, history: new History(world),
      p: { x: 0, y: 0, vx: 0, vy: 0, ground: false, facing: 1, walkT: 0 },
      tool: 'dig', block: save.recent?.[0] ?? PALETTE[0], lit: [], dirty: false, cam: new THREE.Vector2(), shake: 0, paused: false, t: 0, saveT: 0, flowT: 0, flashT: 0,
      nightFor: 0, night: false, light: 1, lampAtNight: false, pointer: null, hover: -1, fresh: true, walk: null, ringFor: 0, wallFor: 0, ladder: null, job: null, matchT: 0,
      built: 0, kinds: new Set(), snapAt: -99, gate: null, openGate: (at) => gate(s, at), offs: [],
    };
    S = s;
    s.hud = createBlocksHud(root, {
      onHome: () => ctx.menu(),
      onTool: (t) => setTool(s, t),
      onBlock: (k) => { setBlock(s, k); setTool(s, 'build'); },
      onSnap: () => snap(s),
      onUndo: () => undo(s),
      onSky: () => skipSky(s),
      onShowMe: () => showMe(s),
      onFinished: () => finishJob(s),
      onLadder: () => { buildLadder(s); showGhosts(s); },
    });
    s.hud.setGems(save.gems); s.hud.setBlock(s.block, save.recent ?? []);
    const extras = () => ctx.setMenuExtras([
      ...(s.gate ? [] : [{ label: 'Quarry gate', icon: 'home' as const, colour: 'blue' as const, onClick: () => gate(s) }]),
      ...(s.job ? [{ label: 'Stop this job', icon: 'cross' as const, colour: 'orange' as const, onClick: () => stopJob(s) }] : []),
      { label: alwaysDay(s) ? 'Always day' : 'Day and night', icon: alwaysDay(s) ? 'sun' : 'moon', colour: 'white', onClick: () => { save.alwaysDay = !alwaysDay(s); s.nightFor = 0; if (!save.alwaysDay) cur(s).time = NOON; persist(s); } },
    ]);
    // Kept up to date for whenever the pause card opens
    s.offs.push(ctx.timers.every(0.3, extras));
    extras();
    // Touch: the stick walks, a quick tap on its side still digs or builds
    const offTouch = touchControls(root, [{ button: 'a', label: 'Jump', colour: 'green', icon: JUMP_ICON, size: 96 }], {
      onTap: (e) => { const c = cellAtPointer(s, e.clientX, e.clientY); if (c && !s.paused && !s.gate) act(s, c[0], c[1]); },
    });
    s.offs.push(offTouch);
    bindPointer(s);
    play(s, world);
    if (payOwed(profile, save)) persist(s);
    stage.onFrame((dt, t) => frame(s, dt, t));
    stage.start();
    gate(s);
    s.digby.say(LINES.gate);

    (window as unknown as { __blocks?: unknown }).__blocks = {
      get state() { return { p: { ...s.p }, tool: s.tool, block: s.block, gems: s.save.gems, time: cur(s).time, lit: s.lit.length, placed: placedCount(s.world), gate: !!s.gate, walking: !!s.walk, ladder: s.ladder?.length ?? 0, job: s.job && { id: s.job.b.id, spot: s.job.spot, ghost: s.job.ghost, x: s.job.x, y: s.job.y, left: s.job.left } }; },
      get world() { return s.world; },
      get save() { return s.save; },
      act: (x: number, y: number) => act(s, x, y),
      setTool: (t: Tool) => setTool(s, t),
      setBlock: (k: number) => setBlock(s, k),
      teleport: (x: number, y: number) => { s.p.x = x; s.p.y = y; s.p.vx = s.p.vy = 0; placeCamera(s, 0); },
      setTime: (t: number) => { cur(s).time = t; if (alwaysDay(s)) s.nightFor = isNight(daylightAt(t)) ? 60 : 0; s.light = lightNow(s); daylight(s); },
      midnight: MIDNIGHT,
      cellToScreen: (x: number, y: number) => cellToScreen(s, x, y),
      snap: () => snap(s),
      undo: () => undo(s),
      play: () => { s.root.querySelector<HTMLElement>('.gate-crate.now')?.click(); },
      job: (id: string) => { s.gate?.close(); s.gate = null; root.classList.remove('at-gate'); startJob(s, blueprint(id)!); },
      tip: (id: string) => { if (id in TIPS) s.digby.tip(id as Tip); },
      challenges: () => [...s.save.challenges],
      names: BLOCKS.map((b) => b.name),
    };
  },
  stop() {
    const s = S;
    if (!s) return;
    S = null;
    payGems(s.profile, s.save);
    gemScore(s);
    persist(s);
    s.offs.forEach((f) => f());
    s.gate?.close(); s.digby.dispose(); s.hud.dispose(); s.view.dispose(); s.sky.dispose();
    s.stage.dispose();
    s.root.remove();
    delete (window as unknown as { __blocks?: unknown }).__blocks;
  },
};

export default game;
