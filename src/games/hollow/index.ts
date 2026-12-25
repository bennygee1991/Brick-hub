/**
 * Pebble Hollow v1. A cosy cut-away hillside where little Pebblings live.
 * The child paints jobs (Dig, Build, Farm, Store, Tidy, room templates) and
 * the Pebblings choose what to do, fetch things, eat snacks, nap and play on
 * their own. Old Granite's goals teach the game, floor by floor: Topsoil, the
 * Crystal Caves, Glowworm Lake, the Mushroom Forest, the Warm Rocks and the
 * Deep Glow. After that, Pebblings always have wishes. Nobody is ever hurt, leaves or dies.
 */
import * as THREE from 'three';
import { pickRay } from '../../core/bake';
import { sfx, tune } from '../../core/audio';
import { createStage, type Stage } from '../../core/engine';
import type { GameContext, GameModule } from '../../core/game';
import { isCalm } from '../../core/calm';
import { input } from '../../core/input';
import { PAL } from '../../core/palette';
import { addCoins, addScore } from '../../core/rewards';
import { commit } from '../../core/state';
import { town } from '../../core/town';
import type { Profile } from '../../core/types';
import { sparkleBurst } from '../../hub/props';
import { h } from '../../ui/dom';
import { autoStep } from './autoplay';
import {
  BUILD_ICON, buildItems, createHollowHud, face, FEEL_ICON, FLOOR_NAMES, GRANITE, GRUB, HAZEL, ideaItems, LUMEN, WISH_ICON, CROP_ICON, cropItems, PEBBLING, RES_ICON, ROOM_ICON, roomItems, SEASON_NAMES, TOOL_ICON, tradeItems,
  type HollowHud, type Tool, type Who,
} from './hud';
import {
  boing, buildable, building, buildingAt, BUILDINGS, buyIdea, canAfford, canPlace, canStamp, chapterOf, CHAPTERS, chapterStarsNow, deepest, feeling, FESTIVAL_GOAL, goalNow, GOALS, hazelHere, IDEAS, ideasOpen, floorOpen, meetToasty, sing, wideOf, isNight, loadHollow, placeBuilding,
  readyStores, saveHollow, seasonOf, shooAt, soilInReach, stamp, step, storeRoom, TEMPLATES, trade, TRADES,
  type BuildingKind, type Crop, type HollowState, type Res, type SimEvent, type TemplateId,
} from './sim';
import { openArrival } from './arrival';
import { treasure } from './finds';
import { newWishes, wish, wishDone, WISHES_FROM, type WishTool } from './wishes';
import { playParty, type Party } from './party';
import { openStorybook } from './storybook';
import { onChalk, suggest, useSuggestion, type Suggestion } from './suggest';
import { fits, keepIn, newStroke, onPreview, PAINT_MOVE, PAINT_WAIT, sizeOf, strokeCell, undoStroke, type PaintTool, type Pending, type Placing, type Stroke } from './touch';
import { cellAt, createView, floorY, wx, wy, type View } from './view';
import { DIGGABLE, FLOORS, floorOf, H, idx, inside, PLACES, W, type Cell } from './world';

const PAINT_TOOLS: Tool[] = ['dig', 'farm', 'store', 'tidy'];
const CYCLE: Tool[] = ['look', 'dig', 'build', 'farm', 'store', 'tidy', 'room'];
const JOB_NAME = { dig: 'digging', build: 'building', farm: 'farming' } as const;
const FLOOR_CY = [-3.2, -10.5, -17.6, -23.6, -29.6, -35.6];
/** What each floor sounds like when it's first found. */
const FLOOR_TUNE = [[], [0, 4, 7, 11, 14], [0, 7, 12, 16, 19], [0, 12, 4, 16, 7, 19], [12, 9, 7, 4, 0], [0, 7, 14, 21, 24]];
const FLOOR_COL = ['', PAL.lilac, PAL.sky, PAL.pink, PAL.peach, PAL.butter];
const FLOOR_EVENT = ['', 'crystal_caves_reached', 'glowworm_lake_reached', 'mushroom_forest_reached', 'warm_rocks_reached', 'deep_glow_reached'];
const SNORES = ['Mmm. So warm. So cosy.', 'Five more minutes, please.', 'Is it morning? No? Night night, then.', 'Snuggle up. There is room for everyone.'];
const HUMS = ['Hmm hmm hmm. What a lovely song.', 'Thank you for waking me, little ones.', 'I can feel the whole hill smiling.'];
const TOASTY = face('toasty', `<svg class="icon" viewBox="0 0 64 64" aria-hidden="true"><path d="M6 56a26 38 0 0 1 52 0z" fill="${PAL.brick}"/><path d="M18 28l7 6 5-7 8 6M46 34l5 7" stroke="${PAL.orange}" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 42q4 4 8 0M37 42q4 4 8 0M28 49q4 3 8 0" stroke="${PAL.ink}" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`);

interface Session {
  root: HTMLElement; profile: Profile; ctx: GameContext; stage: Stage; view: View; hud: HollowHud; s: HollowState;
  tool: Tool; build: BuildingKind; template: TemplateId; crop: Crop; snore: number;
  /** Seconds until the next twinkle over a treasure, and a tool to point at for a wish just tapped. */
  twinkle: number; nudge: { tool: WishTool; t: number };
  cam: { cx: number; cy: number; w: number };
  cur: { x: number; y: number; t: number; shown: boolean };
  paused: boolean; effects: ((dt: number) => boolean)[]; saveT: number; t: number;
  paint: Stroke | null;
  /** A finger just down with a brush: painting, once it's clear this isn't a pinch. */
  wait: { cell: [number, number]; timer: number } | null;
  /** A room or building shown on the hill, waiting for the tick (touch only). */
  pending: Pending | null; dragging: { dx: number; dy: number } | null;
  pointers: Map<number, { x: number; y: number; sx: number; sy: number; moved: boolean; button: number }>;
  pinch: { d: number; w: number; mx: number; my: number } | null;
  /** What Old Granite suggests, and whether its chalk marks are up. */
  sug: Suggestion | null; sugKey: string; sugT: number; stuckT: number; lastHave: number; asked: boolean;
  /** The view gliding to somewhere new. */
  glide: { x: number; y: number } | null;
  party: Party | null; book: { close: () => void } | null;
  /** For rising taps along a stroke, a marimba for lots of digging, and the knock of hammers. */
  run: { n: number; t: number }; digs: number[]; knock: number; bump: number;
  said: Set<string>; speed: number; auto: boolean; autoT: number;
  offs: (() => void)[];
}

let S: Session | null = null;

// ---------------------------------------------------------------- camera

function aspect(s: Session) { return s.stage.camera.aspect || 1.6; }
function clampCam(s: Session) {
  const c = s.cam;
  c.w = THREE.MathUtils.clamp(c.w, 7, W + 4);
  const hw = (W + 2) / 2;
  c.cx = c.w >= W + 2 ? 0 : THREE.MathUtils.clamp(c.cx, -hw + c.w / 2, hw - c.w / 2);
  const hh = c.w / aspect(s) / 2;
  // Room for the goal card above and the tool bar below
  const top = 4.5, bottom = -Math.min(H, deepest(s.s) + 2) - 2.6;
  c.cy = top - bottom <= hh * 2 ? (top + bottom) / 2 : THREE.MathUtils.clamp(c.cy, bottom + hh, top - hh);
}
function placeCamera(s: Session) {
  clampCam(s);
  const cam = s.stage.camera;
  const fov = (cam.fov * Math.PI) / 180;
  const dist = (s.cam.w / 2) / (Math.tan(fov / 2) * aspect(s));
  cam.position.set(s.cam.cx, s.cam.cy + dist * 0.1, dist);
  cam.lookAt(s.cam.cx, s.cam.cy, 0);
  s.stage.sun.position.set(s.cam.cx + 6, s.cam.cy + 14, 12);
  s.stage.sun.target.position.set(s.cam.cx, s.cam.cy, 0);
  s.stage.sun.target.updateMatrixWorld();
  // The camera looks a little down, and the back wall is further away than the front
  const half = (s.cam.w / aspect(s) / 2) * 1.12;
  s.view.look(-s.cam.cy - half - 0.5, -s.cam.cy + half + 1);
}
function goFloor(s: Session, i: number) {
  s.glide = null;
  s.cam.cy = FLOOR_CY[i];
  s.cur.y = Math.min(H - 1, Math.max(0, FLOORS[i].top + (i === 0 ? 3 : 2)));
  placeCamera(s);
}
const currentFloor = (s: Session) => floorOf(Math.max(0, Math.round(-s.cam.cy)));
const floorsOpen = (s: Session) => FLOORS.map((_, i) => floorOpen(s.s, i));

/** Screen point to cell, through the front of the hill. */
const ray = pickRay();
const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), -0.45);
function cellFromScreen(s: Session, px: number, py: number): [number, number] | null {
  const r = s.stage.renderer.domElement.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((px - r.left) / r.width) * 2 - 1, -((py - r.top) / r.height) * 2 + 1), s.stage.camera);
  const p = new THREE.Vector3();
  if (!ray.ray.intersectPlane(plane, p)) return null;
  const [x, y] = cellAt(p);
  return inside(x, y) ? [x, y] : null;
}
function worldFromScreen(s: Session, px: number, py: number): THREE.Vector3 | null {
  const r = s.stage.renderer.domElement.getBoundingClientRect();
  ray.setFromCamera(new THREE.Vector2(((px - r.left) / r.width) * 2 - 1, -((py - r.top) / r.height) * 2 + 1), s.stage.camera);
  const p = new THREE.Vector3();
  return ray.ray.intersectPlane(plane, p) ? p : null;
}

/** Where a cell is, in pixels inside the game's own box. */
function cellToScreen(s: Session, x: number, y: number) {
  const v = new THREE.Vector3(wx(x), wy(y), 0.45).project(s.stage.camera);
  const r = s.stage.renderer.domElement.getBoundingClientRect(), box = s.root.getBoundingClientRect();
  return { x: r.left - box.left + (v.x + 1) / 2 * r.width, y: r.top - box.top + (1 - v.y) / 2 * r.height };
}

// ---------------------------------------------------------------- doing things

const little = (s: Session) => s.s.mode === 'little';
/** Rooms open for a Little Keeper with the goal that needs them. */
const roomsOpen = (s: Session) => s.s.goal >= 5;
/** At most six things, whatever the goal needs first. */
function littleBuilds(s: Session): BuildingKind[] {
  const first: BuildingKind[] = s.sug?.tool === 'build' ? [s.sug.build] : [];
  for (const w of s.s.wishes) { const t = wish(w.id); if (t?.tool === 'build') first.push(t.pick as BuildingKind); }
  const rest: BuildingKind[] = ['bed', ...(s.s.flags.mushrooms ? ['shroomlamp'] as const : ['lamp'] as const), 'rug', 'table', 'toybox', 'stove', ...(s.s.goal >= 8 ? ['door'] as const : []), ...(s.s.flags.lake ? ['bridge'] as const : [])];
  return [...new Set([...first, ...rest])].slice(0, 6);
}

function setTool(s: Session, t: Tool) {
  s.hud.quiet();
  dropPreview(s);
  if (t === 'build') {
    // A Little Keeper can plan anything: the Pebblings build it once they have what they need
    const items = little(s) ? buildItems(() => true, littleBuilds(s)) : buildItems((k) => canAfford(s.s, building(k).cost), buildable(s.s).map((b) => b.id));
    s.hud.picker('Build', TOOL_ICON.build, items, (id) => {
      s.build = id as BuildingKind;
      s.tool = 'build';
      s.hud.tool('build', BUILD_ICON[s.build]);
      if (s.build === 'bridge') hint(s, 'bridge', GRANITE, little(s) ? 'Tap the chalk on the water!' : 'Bridges go on the top of the water in Glowworm Lake.');
      if (s.build === 'pool') hint(s, 'pool', GRANITE, little(s) ? 'Tap the chalk by the Warm Rocks!' : 'The warm pool goes on a dug-out floor by the Warm Rocks. It needs two squares.');
      if (s.build === 'pipe') hint(s, 'pipe', GRANITE, little(s) ? 'Tap the chalk, and the pipes get lovely and warm!' : 'Start next to the pool, and join each pipe to the last. They keep everyone nearby warm.');
    }, s.sug?.tool === 'build' ? s.sug.build : undefined);
    return;
  }
  if (t === 'room') {
    s.hud.picker('Room templates', TOOL_ICON.room, roomItems(little(s) ? ['bedroom', 'kitchen', 'playroom'] : undefined), (id) => {
      s.template = id as TemplateId;
      s.tool = 'room';
      s.hud.tool('room', ROOM_ICON[s.template]);
      hint(s, 'room', GRANITE, little(s) && s.sug?.tool === 'room' ? 'Tap the chalk squares, and the Pebblings make the room!' : input.device === 'touch' ? 'Tap the hill to try the room. Press the tick to keep it.' : 'Pick where the bottom left of the room should go.');
    }, s.sug?.tool === 'room' ? s.sug.room : undefined);
    return;
  }
  if (t === 'ideas') { ideaTree(s); return; }
  if (t === 'farm') {
    s.hud.picker('Farm', TOOL_ICON.farm, cropItems(s.s.flags.mushrooms), (id) => {
      s.crop = id as Session['crop'];
      s.tool = 'farm';
      s.hud.tool('farm', CROP_ICON[s.crop]);
      if (s.crop === 'tree') hint(s, 'tool-tree', GRANITE, 'Plant acorns on the grass. Trees give lots of wood!');
      else if (s.crop === 'giant') hint(s, 'tool-giant', GRANITE, little(s) ? 'Tap the chalk in the Mushroom Forest!' : 'Plant them on a dug-out floor in the Mushroom Forest.');
      else hint(s, 'tool-farm', GRANITE, little(s) ? 'Tap the chalk on the grass!' : 'Paint farm patches on the grass, or on a dug floor.');
    }, s.sug?.tool === 'farm' ? s.sug.crop : undefined);
    return;
  }
  s.tool = t;
  s.hud.tool(t);
  const tips: Partial<Record<Tool, string>> = {
    dig: little(s) ? 'Tap the chalk squares, and the Pebblings will dig!' : 'Paint earth to dig it out. Tap again to rub it out.',
    store: 'Paint store spots on a dug floor. Finds go there.',
    tidy: 'Sweep up mud, or rub out a plan.',
    look: 'Tap a Pebbling to see how they feel.',
  };
  if (tips[t]) hint(s, `tool-${t}`, GRANITE, tips[t]!);
}

function ideaTree(s: Session) {
  s.hud.picker('The Idea Tree', TOOL_ICON.ideas, ideaItems(ideasOpen(s.s), s.s.inv.gem, s.s.ideas), (id) => {
    const idea = IDEAS.find((i) => i.id === id)!;
    if (buyIdea(s.s, idea.id)) { sfx('sparkle'); s.hud.say(GRANITE, `A new idea: ${idea.name}! ${idea.says}.`, 4200, 'granite'); saveNow(s); }
  });
}

function hazelPanel(s: Session) {
  if (!hazelHere(s.s)) return;
  s.hud.picker('Swap with Hazel', HAZEL, tradeItems((i) => canAfford(s.s, TRADES[i].give)), (id) => {
    if (trade(s.s, Number(id))) { sfx('coin'); s.hud.say(HAZEL, 'Thank you kindly! Come back for more.', 4200, 'hazel'); }
  });
}

const WHO = new Map<string, Who>([[GRANITE, 'granite'], [HAZEL, 'hazel'], [GRUB, 'grub']]);
function hint(s: Session, key: string, face: string, text: string) {
  if (s.said.has(key)) return;
  s.said.add(key);
  s.hud.say(face, text, 4200, WHO.get(face) ?? 'granite');
}

/** Is the right thing in hand for this suggestion? */
function rightTool(s: Session, g: Suggestion): boolean {
  return s.tool === g.tool && (g.tool !== 'build' || g.build === s.build) && (g.tool !== 'room' || g.room === s.template) && (g.tool !== 'farm' || g.crop === s.crop);
}
function wipeChalk(s: Session) {
  s.sugKey = '';
  s.asked = false;
  s.stuckT = 0;
  // Give the Pebblings a moment before suggesting anything else
  s.sugT = 1.2;
  s.view.chalk([]);
}
/** Seconds without getting any further before a Hollow Keeper is shown where to go. */
const STUCK = 45;
/** Looks again at what to suggest, a couple of times a second. */
function look(s: Session, dt: number) {
  const g = goalNow(s.s);
  const have = g ? g.have(s.s) : 0;
  s.stuckT = have > s.lastHave ? 0 : s.stuckT + dt;
  s.lastHave = have;
  s.sugT -= dt;
  if (s.sugT > 0) return;
  s.sugT = 0.5;
  s.sug = suggest(s.s);
  const show = !!s.sug && (little(s) || s.asked || s.stuckT > STUCK);
  s.hud.point(s.nudge.t > s.t ? s.nudge.tool : s.sug && (show || !s.s.stats.dug) ? s.sug.tool : null);
  const key = show ? JSON.stringify(s.sug) : '';
  if (key === s.sugKey) return;
  s.sugKey = key;
  s.view.chalk(show ? s.sug!.cells : []);
  // Slide the view along if the marks can't be seen
  if (show && !s.pointers.size) {
    const [x, y] = s.sug!.cells[0], hw = s.cam.w / 2 - 1.5, hh = s.cam.w / aspect(s) / 2 - 1.6;
    if (Math.abs(wx(x) - s.cam.cx) > hw || Math.abs(wy(y) - s.cam.cy) > hh) s.glide = { x: wx(x), y: wy(y) };
  }
}

const placing = (s: Session): Placing | null => (s.tool === 'build' ? { tool: 'build', id: s.build } : s.tool === 'room' ? { tool: 'room', id: s.template } : null);
function dropPreview(s: Session) {
  s.pending = null;
  s.dragging = null;
  s.hud.confirm(null);
}
/** Shows the room or building see-through at a cell, waiting for the tick. */
function preview(s: Session, x: number, y: number) {
  const p = placing(s);
  if (!p) return;
  const at = keepIn(p, x, y);
  if (s.pending?.x !== at.x || s.pending?.y !== at.y) sfx('tap');
  s.pending = at;
  s.cur.x = at.x; s.cur.y = at.y; s.cur.shown = true;
}
function confirmPreview(s: Session, yes: boolean) {
  const at = s.pending;
  if (!at) return;
  // A room that doesn't fit stays, so it can be moved (act says why)
  if (!yes || act(s, at.x, at.y, true)) dropPreview(s);
}

/** Paint, place or stamp at a cell with the current tool. Returns false when nothing could happen. */
function act(s: Session, x: number, y: number, first: boolean): boolean {
  const st = s.s;
  const i = idx(x, y);
  const chalk = s.sug;
  if (chalk && s.sugKey && rightTool(s, chalk) && onChalk(chalk, x, y)) {
    if (first && little(s) && useSuggestion(st, chalk)) {
      // Magic chalk: one tap does the lot
      sfx('sparkle');
      for (const [cx, cy] of chalk.cells.slice(0, 8)) s.effects.push(sparkleBurst(s.stage.scene, new THREE.Vector3(wx(cx), wy(cy), 0.7), '#FFFFFF'));
      wipeChalk(s);
      // The finger is still down: it carries on painting, and doesn't rub the first one out again
      if (PAINT_TOOLS.includes(s.tool)) s.paint = { tool: s.tool as PaintTool, crop: s.crop, on: true, last: i, undo: [] };
      return true;
    }
    wipeChalk(s);
  }
  switch (s.tool) {
    case 'dig': case 'farm': case 'store': case 'tidy': {
      const tool: PaintTool = s.tool;
      if (first || !s.paint || s.paint.tool !== tool) s.paint = newStroke(st, tool, x, y, s.crop);
      const did = strokeCell(st, s.paint, x, y);
      if (did === 'same') return true;
      if (did) {
        // Each cell along a stroke sounds one step higher
        s.run.n = s.t - s.run.t < 0.6 ? Math.min(12, s.run.n + 1) : 0;
        s.run.t = s.t;
        sfx(tool === 'tidy' ? 'whoosh' : s.paint.on ? 'tap' : 'pop', tool === 'tidy' ? 0 : s.run.n);
      }
      else if (first && tool === 'dig' && DIGGABLE.has(st.grid[i])) hint(s, 'hold', GRANITE, 'Something sits on top of that. Dig somewhere else!');
      else if (first && tool === 'farm' && s.crop === 'tree') hint(s, 'treewhere', GRANITE, 'Trees like to be outside, on the grass.');
      else if (first && tool === 'farm' && s.crop === 'giant') hint(s, 'giantwhere', GRANITE, 'Giant mushrooms only grow on a dug-out floor in the Mushroom Forest.');
      else if (first && tool === 'dig' && st.grid[i] === 'bedrock') notYet(s);
      else if (first && tool === 'farm') hint(s, 'farmwhere', GRANITE, 'Farms go on the grass outside, or on a dug-out floor.');
      else if (first && tool === 'store') hint(s, 'storewhere', GRANITE, 'Stores go on a dug-out floor.');
      else if (first && tool === 'tidy') hint(s, 'nomess', GRANITE, 'Nothing to sweep there. Look for muddy puddles!');
      return did;
    }
    case 'build': {
      if (!first) return false;
      const b = building(s.build);
      if (!canPlace(st, s.build, x, y)) {
        sfx('oops');
        hint(s, `where-${s.build}`, GRANITE, s.build === 'bridge' ? 'Bridges go on the top of the water in Glowworm Lake.' : s.build === 'pool' ? 'The warm pool goes on a dug-out floor by the Warm Rocks. It needs two squares.' : 'Things go on a dug-out floor.');
        return false;
      }
      placeBuilding(st, s.build, x, y);
      sfx('pop');
      if (!canAfford(st, b.cost)) {
        const short = Object.keys(b.cost).find((k) => st.inv[k as Res] < b.cost[k as Res]!) ?? 'wood', soil = short !== 'wood' || soilInReach(st);
        hint(s, `need-${short}${soil ? '' : '-trees'}`, GRANITE, short === 'food' ? 'We need more snacks! Plant some farm patches.' : short !== 'wood' ? 'We need more stone! Dig rock to find some.' : soil ? 'We need more wood! Dig soil to find roots.' : 'Plant acorns on the grass. Trees give lots of wood!');
      }
      return true;
    }
    case 'room': {
      if (!first) return false;
      if (!stamp(st, s.template, x, y)) {
        sfx('oops');
        hint(s, 'roomwhere', GRANITE, 'Rooms need earth or a dug space underground, with nothing sitting on top.');
        return false;
      }
      sfx('sparkle');
      return true;
    }
    default: return false;
  }
}

const LOCKED = `<svg class="icon" viewBox="0 0 64 64" aria-hidden="true"><path d="M20 30V20a12 12 0 0 1 24 0v10" fill="none" stroke="${PAL.steel}" stroke-width="7"/><rect x="12" y="28" width="40" height="30" rx="8" fill="${PAL.orange}"/><circle cx="32" cy="41" r="5" fill="${PAL.ink}"/><rect x="29.5" y="41" width="5" height="10" fill="${PAL.ink}"/></svg>`;
function notYet(s: Session) {
  s.hud.say(GRANITE, 'Not yet! Finish this chapter first, and I will open it up.', 4200, 'granite');
  s.hud.inspect({ title: 'Smooth stone', icon: LOCKED, lines: ['Old Granite says: not yet!'], colour: PAL.navy });
}
/** Taps on the Hollow's own characters and toys. */
function tapToy(s: Session, x: number, y: number): boolean {
  const st = s.s, [tx, ty] = PLACES.toasty;
  if (boing(st, x, y)) return true;
  if (st.grid[idx(x, y)] === 'bedrock') { notYet(s); return true; }
  if (floorOf(y) === 4 && Math.abs(x - tx) <= 1 && (y === ty || y === ty - 1) && !buildingAt(st, x, y) && st.grid[idx(x, y)] === 'open' && deepest(st) >= ty) {
    s.view.yawn();
    if (!st.flags.warm) return true;
    wishDone(st, 'tap:toasty');
    if (!st.flags.toasty) meetToasty(st);
    else s.hud.say(TOASTY, SNORES[s.snore++ % SNORES.length], 4200, 'toasty');
    return true;
  }
  const c = st.grid[idx(x, y)];
  if (c === 'lumen') {
    if (st.flags.sung) { s.view.hum(); tune([0, 7, 12, 16, 12], { step: 0.22, type: 'sine', volume: 0.14 }); s.hud.say(LUMEN, HUMS[s.snore++ % HUMS.length], 4200, 'lumen'); return true; }
  }
  if (c === 'glow') wishDone(st, 'tap:glow');
  return false;
}

function inspectAt(s: Session, px: number, py: number, cell: [number, number] | null) {
  const p = worldFromScreen(s, px, py);
  const st = s.s;
  if (cell && tapToy(s, ...cell)) { s.hud.inspect(null); return; }
  if (p) {
    let best: { d: number; id: number } | null = null;
    for (const peb of st.pebblings) {
      const d = Math.hypot(wx(peb.x) - p.x, floorY(peb.y) + 0.45 - p.y);
      if (d < 0.9 && (!best || d < best.d)) best = { d, id: peb.id };
    }
    if (best) {
      const peb = st.pebblings.find((q) => q.id === best!.id)!;
      const f = feeling(peb);
      // A wish is said out loud, and the tool that helps is shown
      const w = st.wishes.find((q) => q.who === peb.id), t = w && wish(w.id);
      wishDone(st, 'tap:pebbling', peb);
      if (t && t.key !== 'tap:pebbling') { s.hud.say(PEBBLING(peb.hat), t.say(peb.name), 5000, 'pebbling'); s.nudge = { tool: t.tool, t: s.t + 9 }; sfx('pop'); return; }
      const doing = peb.asleep ? 'Having a nap' : peb.task ? ({ dig: 'Digging', build: 'Building', fetch: 'Fetching things', plant: 'Planting', harvest: 'Picking snacks', haul: 'Carrying a find', deliver: 'Carrying a find', tidy: 'Tidying up', eat: 'Having a snack', sleep: 'Off to bed', play: 'Playing', warm: 'Getting cosy', wander: 'Going for a stroll', shoo: 'Shooing a Gobblegrub', bounce: 'Bouncing! Boing!', bathe: 'Having a splash' } as const)[peb.task.kind] : 'Looking for a job';
      const feelText = { happy: 'Happy! Works faster and sings', hungry: 'Hungry. Needs a snack', sleepy: 'Sleepy. Needs a bed', bored: 'Bored. Needs a toy box', cold: 'Chilly. Needs a warm stove' }[f];
      s.hud.inspect({ title: peb.name, icon: PEBBLING(peb.hat, f), lines: [feelText, doing, `Loves ${JOB_NAME[peb.fav]}`], colour: peb.hat });
      sfx('pop');
      return;
    }
  }
  if (!cell) { s.hud.inspect(null); return; }
  const [x, y] = cell;
  const b = buildingAt(st, x, y) ?? st.buildings.find((q) => q.x === x && q.y === y);
  if (b) {
    const def = building(b.kind);
    s.hud.inspect({ title: def.name, icon: BUILD_ICON[b.kind], lines: [def.says, b.built ? 'Ready!' : canAfford(st, def.cost) || b.paid ? 'Waiting for a builder' : 'Waiting for things to build with'] });
    return;
  }
  const f = st.farms.get(idx(x, y));
  if (f) {
    s.hud.inspect({ title: f.kind === 'berries' ? 'Berry patch' : f.kind === 'tree' ? 'Acorn tree' : f.kind === 'giant' ? 'Giant mushroom' : 'Mushroom patch', icon: f.kind === 'tree' ? CROP_ICON.tree : f.kind === 'giant' ? CROP_ICON.giant : TOOL_ICON.farm, lines: [f.stage === 0 ? 'Waiting to be planted' : f.stage === 1 ? `Growing: ${Math.round(f.grow * 100)}%` : f.kind === 'tree' ? 'Ready! It gives 3 wood' : 'Ready to pick!', f.kind === 'berries' ? 'Berries sleep in winter' : f.kind === 'tree' ? 'It always grows back' : f.kind === 'giant' ? 'It turns into a bouncy cap' : 'Lamps help them grow'] });
    return;
  }
  if (st.stores.has(idx(x, y))) {
    s.hud.inspect({ title: 'Store', icon: TOOL_ICON.store, lines: [readyStores(st).includes(idx(x, y)) ? 'Finds are kept here' : 'Dig it out first', storeRoom(st) <= 0 ? 'The store is full! Paint more' : `Room for ${storeRoom(st)} more`] });
    return;
  }
  const c = st.grid[idx(x, y)];
  const names: Record<string, [string, string]> = {
    soil: ['Soil', 'Dig it for stones and roots'], rock: ['Rock', 'Slow to dig, full of stone'], crystal: ['Crystal', 'Dig it for a gem!'], grass: ['Grass', 'Farm berries on top'],
    cap: ['Mushroom cap', 'Dig it for tasty spores'], warmrock: ['Warm rock', 'Slow to dig, full of stone'], vein: ['Glowing gems', 'Dig it for a gem!'], lumen: ['A sleepy crystal', 'Shh. It is fast asleep'],
    glow: ['The Glow Stone', 'The heart of the Hollow'], water: ['Water', 'Build a bridge across'], river: ['The river', 'Rafts bring new friends'], open: ['A dug-out space', FLOOR_NAMES[floorOf(y)]], bridge: ['Bridge', 'Planks over the water'], air: ['Outside', 'The sky over the hill'],
  };
  const [title, line] = names[c] ?? ['?', ''];
  s.hud.inspect({ title, icon: c === 'crystal' || c === 'vein' || c === 'lumen' ? RES_ICON.gem : c === 'water' || c === 'river' ? BUILD_ICON.bridge : TOOL_ICON.dig, lines: [line] });
}

// ---------------------------------------------------------------- events from the world

/** Is this cell on the screen? */
const seen = (s: Session, x: number, y: number) => Math.abs(wx(x) - s.cam.cx) < s.cam.w / 2 && Math.abs(wy(y) - s.cam.cy) < s.cam.w / aspect(s) / 2;

/** Opens the Storybook. Everything waits until it's closed. */
function openBook(s: Session, then?: () => void) {
  if (s.book || s.party) return;
  s.hud.quiet();
  s.hud.closePicker();
  dropPreview(s);
  const was = s.paused;
  s.paused = true;
  s.book = openStorybook(s.root, s.s, () => { s.book = null; s.paused = was; then?.(); });
}

function onEvents(s: Session, events: SimEvent[]) {
  const st = s.s;
  for (const e of events) {
    switch (e.type) {
      case 'dug': {
        sfx('pop', [-3, 0, 2][Math.floor(Math.random() * 3)]);
        if (seen(s, e.x!, e.y!)) {
          s.view.puff(e.x!, e.y!, (e.text ?? 'soil') as Cell);
          if (!isCalm()) s.bump = 0.09;
        }
        // Five digs in ten seconds: a run on the marimba
        s.digs = [...s.digs.filter((q) => st.time - q < 10), st.time];
        if (s.digs.length >= 5) { s.digs = []; tune([0, 4, 7, 12, 16], { step: 0.08, type: 'sine', volume: 0.16 }); }
        break;
      }
      case 'stored': if (seen(s, e.x!, e.y!)) s.hud.fly(e.text as Res, cellToScreen(s, e.x!, e.y!)); break;
      case 'proud': s.view.proud(e.n!); break;
      case 'gem':
        sfx('sparkle');
        s.effects.push(sparkleBurst(s.stage.scene, new THREE.Vector3(wx(e.x!), wy(e.y!), 0.6), '#C9A7FF'));
        town.report({ game: 'hollow', event: 'gem_found' }, s.profile);
        hint(s, 'gem', GRANITE, little(s) ? 'A sparkly gem! Gems give us clever new ideas.' : 'A gem! Spend gems on the Idea Tree.');
        break;
      case 'built':
        sfx('block');
        sfx('gear');
        s.effects.push(sparkleBurst(s.stage.scene, new THREE.Vector3(wx(e.x!), floorY(e.y!) + 0.5, 0.6), '#FFE680'));
        if (e.text === 'broom') hint(s, 'broom', GRANITE, 'Now the Pebblings will shoo Gobblegrubs too!');
        break;
      case 'harvest': sfx('coin'); break;
      case 'stamp': hint(s, 'stamped', GRANITE, 'The Pebblings will dig it out and fill it up.'); break;
      case 'arrived': {
        const p = st.pebblings[st.pebblings.length - 1];
        s.view.float('raft');
        sfx('cheer');
        s.hud.say(PEBBLING(p.hat), `${e.text} came by raft! Welcome home, ${e.text}!`, 4200, 'pebbling');
        town.report({ game: 'hollow', event: 'pebbling_arrived' }, s.profile);
        reportSize(s);
        break;
      }
      case 'floor': {
        const i = FLOORS.findIndex((f) => f.id === e.text);
        sfx('cheer');
        s.hud.big(FLOOR_NAMES[i], FLOOR_COL[i]);
        tune(FLOOR_TUNE[i], { step: 0.14, type: 'triangle' });
        town.report({ game: 'hollow', event: 'floor_reached', data: { floor: i } }, s.profile);
        town.report({ game: 'hollow', event: FLOOR_EVENT[i] }, s.profile);
        s.hud.floors(floorsOpen(s), currentFloor(s));
        break;
      }
      case 'season':
        s.hud.big(SEASON_NAMES[e.n!], ['#F2A0C4', '#F2C14E', '#E8A33D', '#BFE6FF'][e.n!]);
        if (e.n === 3) hint(s, 'winter', FEEL_ICON.cold, 'Brr, winter! Build a warm stove so nobody gets chilly.');
        break;
      case 'hazel':
        s.hud.say(HAZEL, 'Hello, hello! Hazel here, with my red bag. Want to swap?', 4200, 'hazel');
        break;
      case 'rain': hint(s, 'rain', GRANITE, little(s) ? 'Rain! Splish, splosh! The mud dries up by itself.' : 'Rain! Muddy feet make a mess. Use the Tidy broom.'); break;
      case 'grub':
        sfx('boing');
        if (e.text === 'wave') hint(s, 'grubwave', GRUB, 'A Gobblegrub popped in to say hello!');
        else s.hud.say(GRUB, 'A Gobblegrub is after our snacks! Tap it to shoo it away.', 4200, 'grub');
        break;
      case 'grubBlocked': hint(s, 'grubBlocked', GRANITE, 'The door kept the Gobblegrubs out. Well done!'); break;
      case 'shoo':
        sfx('whoosh');
        town.report({ game: 'hollow', event: 'grub_shooed' }, s.profile);
        break;
      case 'munch': hint(s, 'munch', GRUB, 'Munch munch! Shoo it, or build a door at the front.'); break;
      case 'crossed':
        s.effects.push(sparkleBurst(s.stage.scene, new THREE.Vector3(wx(23.5), floorY(18) + 1, 0.6), '#9FE8FF'));
        break;
      case 'boing':
        sfx('boing');
        s.view.boing(e.x!, e.y!);
        break;
      case 'toasty':
        s.view.yawn();
        s.glide = { x: wx(e.x! - 1), y: wy(e.y! - 1) };
        s.hud.say(TOASTY, 'Oh! Hello, little ones. I am Toasty. Come and get warm.', 5000, 'toasty');
        break;
      case 'splash':
        if (seen(s, e.x!, e.y!)) { sfx('pop', 5); s.view.puff(e.x!, e.y!, 'water'); }
        break;
      case 'grown':
        sfx('boing');
        s.view.boing(e.x!, e.y!);
        hint(s, 'grown', GRANITE, 'A bouncy cap! Tap it with Look, and see what happens.');
        break;
      case 'treasure': {
        const f = treasure(e.text!);
        sfx('rescue');
        s.effects.push(sparkleBurst(s.stage.scene, new THREE.Vector3(wx(e.x!), wy(e.y!), 0.7), PAL.yellow));
        s.hud.found(f.pic, f.name);
        s.hud.say(GRANITE, `You found ${f.name}!`, 4200, 'granite');
        town.report({ game: 'hollow', event: 'treasure_found' }, s.profile);
        break;
      }
      case 'path':
        tune([0, 7, 12, 16], { step: 0.12, type: 'sine', volume: 0.16 });
        hint(s, `path${st.stats.paths}`, GRANITE, ['A glow path! Did you see Lumen shine?', 'Two paths! Lumen is dreaming of light.', 'So bright! Lumen is smiling, fast asleep.'][Math.min(2, st.stats.paths - 1)]);
        break;
      case 'wish': {
        const w = wish(e.text!)!, p = st.pebblings.find((q) => q.id === e.n);
        addCoins(w.coins, s.profile);
        sfx('sparkle');
        town.report({ game: 'hollow', event: 'wish_granted' }, s.profile);
        if (p) {
          s.view.jump(p.id);
          const on = seen(s, p.x, p.y);
          s.hud.sticker(WISH_ICON[w.id], on ? cellToScreen(s, p.x, p.y) : { x: s.root.clientWidth / 2, y: s.root.clientHeight / 2 });
          s.hud.say(PEBBLING(p.hat), `${p.name}'s wish came true. Thank you!`, 4200, 'pebbling');
        }
        saveNow(s);
        break;
      }
      case 'goal': goalDone(s, e.n!); break;
      case 'festival':
        town.report({ game: 'hollow', event: 'festival' }, s.profile);
        break;
      case 'party':
        town.report({ game: 'hollow', event: 'glow_party' }, s.profile);
        break;
      case 'idea': {
        const idea = IDEAS.find((i) => i.id === e.text)!;
        sfx('sparkle');
        s.hud.say(GRANITE, `A new idea: ${idea.name}! ${idea.says}.`, 4200, 'granite');
        break;
      }
      case 'driftwood':
        s.view.float('driftwood');
        hint(s, 'driftwood', GRANITE, 'Driftwood! The river brings us a little every morning.');
        break;
      case 'morning':
        if (st.inv.food <= 1 && st.pebblings.some((p) => p.hunger > 0.5)) s.hud.say(GRANITE, 'We are low on snacks! Plant some more farm patches.', 4200, 'granite');
        else if (storeRoom(st) <= 0) s.hud.say(GRANITE, 'The store is full! Paint some more store spots.', 4200, 'granite');
        break;
      default: break;
    }
  }
}

function reportSize(s: Session) {
  const size = s.s.pebblings.length;
  town.report({ game: 'hollow', event: 'hollow_size', data: { size } }, s.profile);
  addScore({ game: 'hollow', board: 'hollow-size', value: size, assist: s.ctx.assist }, s.profile);
}

function goalDone(s: Session, n: number) {
  town.report({ game: 'hollow', event: 'goal_done', data: { goal: n + 1 } }, s.profile);
  const last = n === GOALS.length - 1, ch = chapterOf(n), chapter = CHAPTERS[ch], party = chapter.last === n;
  const coins = 12 + 3 * n;
  if (party) town.report({ game: 'hollow', event: 'chapter_done', data: { chapter: ch + 1 } }, s.profile);
  const day = ({ forest: 'bounce_day', warm: 'splash_day', deep: 'lumen_woken' } as Record<string, string>)[chapter.id];
  if (day) town.report({ game: 'hollow', event: day }, s.profile);
  sfx('cheer');
  s.hud.big(party ? `${chapter.party}!` : 'Goal done!', '#F2C14E');
  s.paused = true;
  s.asked = false;
  s.stuckT = 0;
  s.hud.quiet();
  const next = () => {
    s.paused = false;
    const g = goalNow(s.s);
    if (g && n === FESTIVAL_GOAL - 1) s.hud.say(GRANITE, `What a party! There is more to do in the Hollow. ${g.text}`, 7000, 'granite');
    else if (g) s.hud.say(GRANITE, g.text, 6000, 'granite');
    else s.hud.say(GRANITE, 'The Hollow is complete. But Pebblings always have wishes!', 7000, 'granite');
  };
  if (!party) {
    // An ordinary goal: a quick cheer, coins straight away, and on with the next
    addCoins(coins, s.profile);
    addScore({ game: 'hollow', board: 'goals', value: n + 1, assist: s.ctx.assist, difficulty: s.ctx.difficulty }, s.profile);
    s.hud.coins(coins);
    saveNow(s);
    window.setTimeout(() => { if (S === s) next(); }, 1600);
    return;
  }
  saveNow(s);
  s.glide = null;
  s.view.chalk([]); s.sugKey = '';
  dropPreview(s);
  s.hud.closePicker();
  const back = s.cam.w;
  s.party = playParty(s.root, s.view, s.s, ch, { get: () => ({ ...s.cam }), set: (cx, cy, w) => { Object.assign(s.cam, { cx, cy, w }); placeCamera(s); } }, () => {
    s.party = null;
    if (S !== s) return;
    newWishes(s.s, today());
    saveNow(s); // the bunting stays up
    const carryOn = () => { s.cam.w = back; placeCamera(s); next(); };
    s.ctx.finish({
      stars: s.s.chapterStars[ch] || chapterStarsNow(s.s, ch),
      coins: coins + chapter.coins,
      headline: `${chapter.party}!`,
      score: { board: 'goals', value: n + 1, label: last ? 'Every goal done!' : `${n + 1} of ${GOALS.length} goals` },
    }, { continueLabel: 'Keep building', onContinue: carryOn, againLabel: 'Storybook', onAgain: () => openBook(s, carryOn) });
  });
}

/** The real date where the child is, such as 2026-12-22. */
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
function saveNow(s: Session) {
  s.profile.games.hollow = saveHollow(s.s);
  commit();
}

// ---------------------------------------------------------------- input

function bindPointers(s: Session) {
  const cv = s.stage.renderer.domElement;
  cv.style.touchAction = 'none';
  const pick = (c: [number, number]) => { s.cur.x = c[0]; s.cur.y = c[1]; s.cur.shown = true; };
  /** It wasn't a pinch: paint the cell the finger went down on. */
  const startPaint = () => {
    if (!s.wait) return;
    const { cell, timer } = s.wait;
    clearTimeout(timer);
    s.wait = null;
    if (S !== s || s.paused) return;
    act(s, cell[0], cell[1], true);
    pick(cell);
  };
  const down = (e: PointerEvent) => {
    if (s.paused) return;
    e.preventDefault();
    s.glide = null;
    try { cv.setPointerCapture(e.pointerId); } catch { /* gone */ }
    s.pointers.set(e.pointerId, { x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false, button: e.button });
    s.hud.closePicker();
    if (s.pointers.size === 2) {
      // Two fingers: pinch to zoom and slide. Anything the first finger painted goes back
      if (s.wait) { clearTimeout(s.wait.timer); s.wait = null; }
      if (s.paint) { undoStroke(s.paint); s.paint = null; }
      s.dragging = null;
      for (const p of s.pointers.values()) p.moved = true;
      const [a, b] = [...s.pointers.values()];
      s.pinch = { d: Math.hypot(a.x - b.x, a.y - b.y), w: s.cam.w, mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 };
      return;
    }
    if (s.pointers.size > 2) return;
    // A tap on a Gobblegrub always shoos it
    const p = worldFromScreen(s, e.clientX, e.clientY);
    if (p) {
      if (shooAt(s.s, p.x + W / 2 - 0.5, -p.y - 0.3, 1.2)) { e.stopPropagation(); s.pointers.get(e.pointerId)!.moved = true; return; }
    }
    if (e.button === 0 && PAINT_TOOLS.includes(s.tool)) {
      const c = cellFromScreen(s, e.clientX, e.clientY);
      if (!c) return;
      if (e.pointerType === 'touch') s.wait = { cell: c, timer: window.setTimeout(startPaint, PAINT_WAIT) };
      else { act(s, c[0], c[1], true); pick(c); }
    } else if (e.pointerType === 'touch' && s.pending) {
      // A finger on the preview slides it along, cell by cell
      const c = cellFromScreen(s, e.clientX, e.clientY), p = placing(s);
      if (c && p && onPreview(p, s.pending, c[0], c[1])) s.dragging = { dx: s.pending.x - c[0], dy: s.pending.y - c[1] };
    }
  };
  const move = (e: PointerEvent) => {
    const pt = s.pointers.get(e.pointerId);
    if (!pt) {
      // A mouse hovering shows where a tap would go
      if (e.pointerType === 'mouse') { const c = cellFromScreen(s, e.clientX, e.clientY); if (c) pick(c); }
      return;
    }
    const dx = e.clientX - pt.x, dy = e.clientY - pt.y;
    pt.x = e.clientX; pt.y = e.clientY;
    if (Math.hypot(pt.x - pt.sx, pt.y - pt.sy) > 9) pt.moved = true;
    const perPx = s.cam.w / (cv.clientWidth || 1);
    if (s.pinch && s.pointers.size >= 2) {
      const [a, b] = [...s.pointers.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
      s.cam.w = s.pinch.w * (s.pinch.d / Math.max(20, d));
      s.cam.cx -= (mx - s.pinch.mx) * perPx;
      s.cam.cy += (my - s.pinch.my) * perPx;
      s.pinch.mx = mx; s.pinch.my = my;
      placeCamera(s);
      return;
    }
    if (s.wait) {
      if (Math.hypot(pt.x - pt.sx, pt.y - pt.sy) <= PAINT_MOVE) return;
      startPaint();
    }
    if (s.paint && pt.button === 0) {
      const c = cellFromScreen(s, e.clientX, e.clientY);
      if (c) { act(s, c[0], c[1], false); pick(c); }
      return;
    }
    if (s.dragging) {
      const c = cellFromScreen(s, e.clientX, e.clientY);
      if (c) preview(s, c[0] + s.dragging.dx, c[1] + s.dragging.dy);
      return;
    }
    if (pt.moved) {
      s.cam.cx -= dx * perPx;
      s.cam.cy += dy * perPx;
      placeCamera(s);
    }
  };
  const up = (e: PointerEvent) => {
    const pt = s.pointers.get(e.pointerId);
    s.pointers.delete(e.pointerId);
    if (s.pointers.size < 2) s.pinch = null;
    if (!pt) return;
    if (e.type === 'pointerup') startPaint();
    else if (s.wait) { clearTimeout(s.wait.timer); s.wait = null; }
    const wasPaint = !!s.paint, wasDrag = !!s.dragging;
    if (s.pointers.size === 0) { s.paint = null; s.dragging = null; }
    if (pt.moved || wasPaint || wasDrag || e.type !== 'pointerup') return;
    const c = cellFromScreen(s, e.clientX, e.clientY);
    const magic = c && little(s) && s.sug && s.sugKey && rightTool(s, s.sug) && onChalk(s.sug, c[0], c[1]);
    if (c && !magic && placing(s) && e.pointerType === 'touch') { preview(s, c[0], c[1]); return; }
    if (c) pick(c);
    if (s.tool === 'look' || !c) inspectAt(s, e.clientX, e.clientY, c);
    else { act(s, c[0], c[1], true); s.paint = null; }
  };
  const wheel = (e: WheelEvent) => {
    e.preventDefault();
    s.cam.w *= e.deltaY > 0 ? 1.1 : 0.9;
    placeCamera(s);
  };
  cv.addEventListener('pointerdown', down);
  cv.addEventListener('pointermove', move);
  cv.addEventListener('pointerup', up);
  cv.addEventListener('pointercancel', up);
  cv.addEventListener('lostpointercapture', up);
  cv.addEventListener('wheel', wheel, { passive: false });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());
  s.offs.push(() => {
    cv.removeEventListener('pointerdown', down); cv.removeEventListener('pointermove', move); cv.removeEventListener('pointerup', up);
    cv.removeEventListener('pointercancel', up); cv.removeEventListener('lostpointercapture', up); cv.removeEventListener('wheel', wheel);
  });
}

/** Keyboard and gamepad: a cursor moved with the arrows, A to do, B to change tool, C to change floor. */
function keys(s: Session, dt: number) {
  const mx = Math.round(input.move.x), my = Math.round(-input.move.y);
  s.cur.t -= dt;
  if ((mx || my) && s.cur.t <= 0) {
    s.cur.t = s.cur.shown ? 0.13 : 0;
    s.cur.shown = true;
    s.cur.x = THREE.MathUtils.clamp(s.cur.x + mx, 0, W - 1);
    s.cur.y = THREE.MathUtils.clamp(s.cur.y + my, 0, H - 1);
    // Keep the cursor in view
    const hw = s.cam.w / 2 - 1.5, hh = s.cam.w / aspect(s) / 2 - 1.5;
    if (wx(s.cur.x) < s.cam.cx - hw) s.cam.cx = wx(s.cur.x) + hw;
    if (wx(s.cur.x) > s.cam.cx + hw) s.cam.cx = wx(s.cur.x) - hw;
    if (wy(s.cur.y) < s.cam.cy - hh) s.cam.cy = wy(s.cur.y) + hh;
    if (wy(s.cur.y) > s.cam.cy + hh) s.cam.cy = wy(s.cur.y) - hh;
    placeCamera(s);
    if (input.held('a') && PAINT_TOOLS.includes(s.tool)) act(s, s.cur.x, s.cur.y, false);
  }
  if (!mx && !my) s.cur.t = 0;
  if (input.pressed('a')) {
    s.cur.shown = true;
    const g = s.s.grubs.find((q) => q.state !== 'out' && Math.abs(q.x - s.cur.x) + Math.abs(q.y - s.cur.y) <= 1.5);
    if (g) shooAt(s.s, g.x, g.y);
    else if (s.tool === 'look') {
      const peb = s.s.pebblings.find((p) => Math.round(p.x) === s.cur.x && Math.round(p.y) === s.cur.y);
      if (peb) { const v = new THREE.Vector3(wx(peb.x), floorY(peb.y) + 0.45, 0.45).project(s.stage.camera); const r = s.stage.renderer.domElement.getBoundingClientRect(); inspectAt(s, r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height, [s.cur.x, s.cur.y]); }
      else inspectAt(s, -9999, -9999, [s.cur.x, s.cur.y]);
    } else act(s, s.cur.x, s.cur.y, true);
  }
  if (input.released('a')) s.paint = null;
  if (input.pressed('b')) {
    const cycle = little(s) ? CYCLE.filter((t) => ['look', 'dig', 'build', 'farm'].includes(t) || (t === 'room' && roomsOpen(s))) : CYCLE;
    const next = cycle[(cycle.indexOf(s.tool) + 1) % cycle.length];
    s.hud.quiet();
    dropPreview(s);
    if (next === 'farm') { s.tool = next; s.hud.tool(next, CROP_ICON[s.crop]); }
    else if (next === 'build' || next === 'room') {
      // Keyboard: keep the last picked building or room, no picker needed
      s.tool = next;
      s.hud.tool(next, next === 'build' ? BUILD_ICON[s.build] : ROOM_ICON[s.template]);
    } else setTool(s, next);
  }
  if (input.pressed('c')) {
    const open = floorsOpen(s);
    let f = currentFloor(s);
    for (let k = 0; k < FLOORS.length; k++) { f = (f + 1) % FLOORS.length; if (open[f]) break; }
    goFloor(s, f);
  }
}

// ---------------------------------------------------------------- the module

const hollow: GameModule = {
  start(container, profile, ctx) {
    const root = h('div', { class: 'screen game-hollow', style: 'position:absolute;inset:0' });
    container.append(root);
    const stage = createStage(root, { sky: '#BFE6FF', fov: 34 });
    stage.scene.fog = null;
    stage.sun.shadow.camera.left = -18; stage.sun.shadow.camera.right = 18;
    stage.sun.shadow.camera.top = 14; stage.sun.shadow.camera.bottom = -14;
    stage.sun.shadow.camera.updateProjectionMatrix();
    let hemi: THREE.HemisphereLight | null = null;
    stage.scene.traverse((o) => { if ((o as THREE.HemisphereLight).isHemisphereLight) hemi = o as THREE.HemisphereLight; });
    // Easy is always Little Keeper; a grown-up changes it with the player's difficulty
    const st = loadHollow(profile.games.hollow, ctx.difficulty === 'easy' ? 'little' : 'keeper');
    const view = createView(stage.scene);
    const sess: Session = {
      root, profile, ctx, stage, view, hud: null as unknown as HollowHud, s: st,
      tool: 'look', build: 'bed', template: 'bedroom', crop: 'snacks', snore: 0, twinkle: 8, nudge: { tool: null, t: 0 },
      cam: { cx: 0, cy: FLOOR_CY[0], w: 24 }, cur: { x: 9, y: 3, t: 0, shown: false },
      paused: false, effects: [], saveT: 15, t: 0, paint: null, wait: null, pending: null, dragging: null, pointers: new Map(), pinch: null,
      sug: null, sugKey: '', sugT: 0, stuckT: 0, lastHave: 0, asked: false, glide: null,
      party: null, book: null, run: { n: 0, t: 0 }, digs: [], knock: 0, bump: 0,
      said: new Set(), speed: 1, auto: false, autoT: 0, offs: [],
    };
    S = sess;
    sess.hud = createHollowHud(root, {
      onHome: () => { sess.hud.quiet(); saveNow(sess); ctx.menu(); },
      onConfirm: (yes) => confirmPreview(sess, yes),
      onTool: (t) => setTool(sess, t),
      onFloor: (i) => goFloor(sess, i),
      onZoom: (k) => { sess.cam.w *= k > 0 ? 1.25 : 0.8; placeCamera(sess); },
      onHazel: () => hazelPanel(sess),
      onBook: () => openBook(sess),
      onSing: () => { if (sing(sess.s)) { sfx('sparkle'); sess.hud.sing(false); } },
      onGoal: () => {
        const g = goalNow(sess.s);
        if (!g) return;
        sess.hud.say(GRANITE, g.text, 6000, 'granite');
        sess.asked = true; sess.sugT = 0; sess.sugKey = '';
      },
    });
    newWishes(st, today());
    profile.games.hollow = saveHollow(st);
    commit();
    // A comfortable zoom: cells big enough for little fingers, 52 px on a phone and 60 on a tablet
    const px = root.clientWidth || window.innerWidth;
    sess.cam.w = THREE.MathUtils.clamp(px / ((root.clientHeight || window.innerHeight) < 500 ? 52 : 60), 13, W + 2);
    sess.cur.x = 9; sess.cur.y = 3;
    goFloor(sess, 0);
    sess.cam.cx = THREE.MathUtils.clamp(wx(9) + sess.cam.w * 0.22, -W, W);
    placeCamera(sess);
    view.rebuild(st);
    sess.hud.tool('look');
    sess.hud.floors(floorsOpen(sess), 0);
    bindPointers(sess);
    const first = st.goal === 0 && st.stats.dug === 0;
    if (st.goal >= WISHES_FROM && st.wishes.length) {
      // Today's wishes first. Nothing moves until they go in
      sess.paused = true;
      sess.hud.inv(st.inv, storeRoom(st), st.pebblings.length, st.buildings.filter((b) => b.kind === 'bed' && b.built).length);
      const hello = () => { sess.book = null; sess.paused = false; sess.hud.say(GRANITE, goalNow(st)?.text ?? 'Everyone is happy to see you. Who has a wish?', 6000, 'granite'); };
      sess.book = openArrival(root, st, { go: hello, book: () => { sess.book = null; openBook(sess, hello); } });
    } else sess.hud.say(GRANITE, first ? `Welcome to Pebble Hollow! I'm Old Granite. ${goalNow(st)!.text}` : goalNow(st)?.text ?? 'Welcome back! Everyone missed you.', 7000, 'granite');
    if (first) reportSize(sess);

    let lastGoal = -1;
    stage.onFrame((dt, t) => {
      sess.t = t;
      input.update();
      if (sess.party) { if (input.pressed('a') || input.pressed('pause')) sess.party.tap(); sess.party?.update(dt); view.sync(st, dt, t); return; }
      if (sess.book) { if (input.pressed('pause')) sess.book.close(); return; }
      if (input.pressed('pause')) { if (sess.pending) dropPreview(sess); else if (!sess.hud.closePicker()) { sess.hud.quiet(); saveNow(sess); ctx.menu(); } return; }
      for (let i = sess.effects.length - 1; i >= 0; i--) if (!sess.effects[i](dt)) sess.effects.splice(i, 1);
      if (!sess.paused) {
        keys(sess, dt);
        const k = sess.speed;
        const steps = Math.max(1, Math.ceil(k));
        for (let i = 0; i < steps && !sess.paused; i++) {
          step(st, (dt * k) / steps);
          const ev = st.events;
          st.events = [];
          onEvents(sess, ev);
          if (sess.auto) { sess.autoT -= (dt * k) / steps; if (sess.autoT <= 0) { sess.autoT = 1; autoStep(st); } }
        }
        sess.saveT -= dt;
        if (sess.saveT <= 0) { sess.saveT = 15; saveNow(sess); }
      }
      // Knock, knock: whoever is building where we can see them
      sess.knock -= dt;
      if (!sess.paused && sess.knock <= 0 && st.pebblings.some((p) => p.task?.kind === 'build' && !p.path.length && seen(sess, p.x, p.y))) { sess.knock = 0.5; sfx('block', -5); }
      if (sess.bump > 0) { sess.bump -= dt; placeCamera(sess); if (sess.bump > 0) stage.camera.position.y -= 0.04; }
      view.sync(st, dt, t);
      if (hemi) view.daylight(st, stage.scene.background as THREE.Color, hemi, stage.sun);
      // The cursor: shown for keyboard play, and for building and rooms under the mouse
      // On touch, only a preview waiting for its tick
      const showCur = !!sess.pending || (sess.cur.shown && input.device !== 'touch');
      if (showCur) {
        const ok = sess.tool === 'room' ? canStamp(st, sess.template, sess.cur.x, sess.cur.y)
          : sess.tool === 'build' ? canPlace(st, sess.build, sess.cur.x, sess.cur.y)
            : sess.tool === 'dig' ? DIGGABLE.has(st.grid[idx(sess.cur.x, sess.cur.y)]) || st.marks.has(idx(sess.cur.x, sess.cur.y)) : true;
        view.cursor(sess.cur.x, sess.cur.y, sess.pending ? 'pending' : sess.tool, sess.tool === 'room' ? sess.template : null, ok, sess.tool === 'build' ? wideOf(sess.build) : 1);
      } else view.hideCursor();
      const p = placing(sess);
      if (sess.pending && p) {
        const { w, h: tall } = sizeOf(p);
        const at = cellToScreen(sess, sess.pending.x + (w - 1) / 2, sess.pending.y - tall + 0.5);
        sess.hud.confirm({ x: at.x, y: at.y - 56, ok: fits(st, p, sess.pending) });
      }
      // Screen bits
      sess.hud.inv(st.inv, storeRoom(st), st.pebblings.length, st.buildings.filter((b) => b.kind === 'bed' && b.built).length);
      sess.hud.time(seasonOf(st), isNight(st), st.day);
      sess.hud.hazel(hazelHere(st));
      const g = goalNow(st);
      sess.hud.sing(g?.id === 'sing' && !sess.paused);
      sess.hud.goal(st.goal, GOALS.length, g?.text ?? '', g ? g.have(st) : 1, g?.need ?? 1, g?.tool as Tool ?? null);
      if (st.goal !== lastGoal) {
        lastGoal = st.goal;
        sess.lastHave = 0; sess.stuckT = 0; sess.sugT = 0;
        sess.hud.style(little(sess), roomsOpen(sess));
      }
      if (!sess.paused) look(sess, dt);
      // Now and then, the nearest buried treasure on this floor twinkles
      sess.twinkle -= dt;
      if (!sess.paused && sess.twinkle <= 0) {
        sess.twinkle = 8;
        const f = currentFloor(sess), near = st.goal >= 7 ? [...st.treasureAt.keys()].map((i) => [i % W, (i / W) | 0] as const).filter(([x, y]) => floorOf(y) === f && seen(sess, x, y)).sort((a, b) => Math.hypot(wx(a[0]) - sess.cam.cx, wy(a[1]) - sess.cam.cy) - Math.hypot(wx(b[0]) - sess.cam.cx, wy(b[1]) - sess.cam.cy))[0] : undefined;
        if (near) view.twinkle(...near);
      }
      if (sess.glide) {
        const k = Math.min(1, dt * 3.5), before = [sess.cam.cx, sess.cam.cy];
        sess.cam.cx += (sess.glide.x - sess.cam.cx) * k; sess.cam.cy += (sess.glide.y - sess.cam.cy) * k;
        placeCamera(sess);
        if (Math.hypot(sess.cam.cx - before[0], sess.cam.cy - before[1]) < 0.004) sess.glide = null;
      }
      sess.hud.floors(floorsOpen(sess), currentFloor(sess));
    });
    stage.start();

    if (new URLSearchParams(location.search).has('test')) {
      (window as unknown as { __hollow: unknown }).__hollow = {
        state: () => ({ goal: st.goal, mode: st.mode, sug: sess.sug, chalk: !!sess.sugKey, inv: { ...st.inv }, pebblings: st.pebblings.length, flags: { ...st.flags }, stats: { ...st.stats }, marks: st.marks.size, tool: sess.tool, pending: sess.pending, tidy: st.tidy.size, buildings: st.buildings.length, cam: { ...sess.cam }, paused: sess.paused, time: st.time, season: seasonOf(st), grubs: st.grubs.length, hazel: hazelHere(st) }),
        sim: st,
        speed: (k: number) => { sess.speed = k; },
        auto: (on = true) => { sess.auto = on; },
        floor: (i: number) => goFloor(sess, i),
        zoom: (w: number) => { sess.cam.w = w; placeCamera(sess); },
        look: (cx: number, cy: number, w?: number) => { sess.cam.cx = cx; sess.cam.cy = cy; if (w) sess.cam.w = w; placeCamera(sess); },
        tool: (t: Tool) => setTool(sess, t),
        cellToScreen: (x: number, y: number) => { const p = cellToScreen(sess, x, y), box = root.getBoundingClientRect(); return { x: p.x + box.left, y: p.y + box.top }; },
        forward: (sec: number) => { const was = sess.paused; for (let t = 0; t < sec && !sess.paused; t += 0.1) { step(st, 0.1); const ev = st.events; st.events = []; onEvents(sess, ev); if (sess.auto) { sess.autoT -= 0.1; if (sess.autoT <= 0) { sess.autoT = 1; autoStep(st); } } } return { was, now: sess.paused }; },
        time: (t: number) => { st.time = t; },
        save: () => saveNow(sess),
        party: () => !!sess.party,
        scene: stage.scene,
        info: () => ({ calls: stage.renderer.info.render.calls, triangles: stage.renderer.info.render.triangles }),
        book: () => openBook(sess),
        buildings: BUILDINGS.map((b) => b.id), templates: TEMPLATES.map((t) => t.id),
      };
    }
  },
  stop() {
    if (!S) return;
    saveNow(S);
    if (S.wait) clearTimeout(S.wait.timer);
    S.book?.close();
    for (const off of S.offs) off();
    S.view.dispose();
    S.hud.dispose();
    S.stage.dispose();
    S = null;
  },
};

export default hollow;
