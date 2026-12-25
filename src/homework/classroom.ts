/**
 * A child's own classroom: walk (thumb stick, keys, or tap) to a table to
 * start its practice, see today's goal fill up on the whiteboard, and go out
 * of the station door to catch the train to Brick Town once a ticket is earned.
 */
import { openNumberRocket } from './rocket/world';
import * as THREE from 'three';
import { pickRay } from '../core/bake';
import { sfx, tune } from '../core/audio';
import { setMusic } from '../core/music';
import { buildAvatar } from '../core/avatar3d';
import { createStage } from '../core/engine';
import { input } from '../core/input';
import { avatarFor } from './look';
import { signSprite } from '../hub/signs';
import { cyl, mat, put, rbox, sphere } from '../hub/toy';
import { avatarIcon } from '../ui/avatarIcon';
import { button, h, htmlEl, toast } from '../ui/dom';
import { touchControls } from '../ui/touchControls';
import { PADLOCK, TICKET_ICON, progressRing } from '../family/art';
import { activeTickets, goalProgress, goldCarriage, onFamily, progressFor, ruleNow, ticketSeconds, type Child } from '../family/family';
import { clockFace, ticketCard, trainRide } from '../family/train';
import { ACTIVITIES, type ActivityId } from './activities';
import { CORNERS, CUPBOARD, DOOR, dwell, keepIn, layoutFor, ROOM, route, RUG, standAt, WAIT, type Dwell, type Place, type Spot } from './room';
import { openRound } from './round';
import { guideFor, type Guide } from './guides3d';
import { dress, kitPiece, kitStools, kitTable, loadKit } from './kit3d';
import { hasTable3d, loadTable3d, table3d, waveTable } from './workshop/table3d';
import { openTimesTables } from './workshop/world';
import { openMathsQuest } from './quest/world';
import { openAgency as openTricky } from './detective/agency';
import { openWordWorkshop } from './spell/workshop';
import { openArcade } from './arcade/arcade';
import { openFrench } from './french';
import { openDiscovery } from './discovery';
import { testSoon } from '../family/wordLists';
import { speak } from './speech';
import { catchUp, openStickerBook, payPages } from './stickerBook';
import { hubArt, award, clearStickerQueue, PLAN_STICKER, showStickers } from './stickers';
import { drawPlanBoard } from './planBoard';
import { cardDone, planCards, planDone, planSays } from './plan';
import { confettiBurst } from './celebrate';
import { TROPHIES, trophySays, trophyShelf, type TrophyId } from './trophies';
import { mix } from './worlds/locked';
import { isCalm } from '../core/calm';
import { getSave } from '../core/state';
import { besideTable, BISCUIT_ART, BISCUIT_STICKER, biscuitMind, biscuitModel, CARROT_ART, feed, hasCarrot, hutch, HUTCH } from './biscuit';
import { BIG_BED, FLOWER_STICKER, flowerBox, flowersFor } from './flowerBox';
import { AT_PRINTER, PRINT, PRINTER, printStep, ticketPrinter } from './printer';
import { PAL } from '../core/palette';

export interface ClassroomOpts {
  child: Child;
  arrived: boolean;
  onLeave(to: 'launcher' | 'bricktown'): void;
  onGrownups(): void;
}

interface TableSpot extends Place { group: THREE.Group; sign: THREE.Sprite; signY: number; dwell: Dwell; ring: Ring }

type Goal = ActivityId | 'door' | 'book';
interface Ring { base: THREE.Mesh; fill: THREE.Mesh }

/** Pictures on the back wall, and things against it: name, where, which way, how big. */
const FACE_Z = -ROOM.d / 2 + 0.2;
const DECOR: [string, number, number, number, number, number][] = [
  ['frame_house', -3.55, 3.55, FACE_Z, 0, 1.1], ['frame_rainbow', -3.55, 2.5, FACE_Z, 0, 1.1], ['frame_biscuit', 2.4, 3.1, FACE_Z, 0, 1.15],
  ['book_stack', -11.2, 0, -6.6, 0.5, 1.5], ['paint_pots', -10.2, 0, -6.7, 0.2, 1.5], ['crayon_pot', 11.2, 0, -6.6, 0, 1.7],
];

export function classroom(root: HTMLElement, o: ClassroomOpts): () => void {
  const c = o.child;
  clearStickerQueue();
  catchUp(c);
  const young = c.yearGroup === 'R' || c.yearGroup === '1';
  const rocket = c.track === 'rocket';
  const screen = h('div', { class: 'screen classroom', 'data-child': c.key });
  root.replaceChildren(screen);
  let disposed = false;
  // Anything said or shown a little later is dropped if the child has gone by then
  const timers = new Set<number>();
  const later = (ms: number, fn: () => void) => { const id = window.setTimeout(() => { timers.delete(id); fn(); }, ms); timers.add(id); };
  const stage = createStage(screen, { sky: rocket ? '#BFE6FF' : '#C9A7FF', fov: 45, oneRoom: true, hidden: () => !!screen.querySelector(':scope > .hw-round, :scope > .ft') });
  const { scene, camera, sun } = stage;
  scene.fog = null;
  sun.position.set(4, 14, 8);

  // ---------------------------------------------------------------- the room
  const wall = rocket ? '#7DD3FC' : '#C9A7FF';
  const trim = rocket ? '#3BA7E8' : '#8B5CF6';
  const room = new THREE.Group(), boardFrame = new THREE.Group(), decor = new THREE.Group(), rugs = new Map<string, THREE.Group>();
  boardFrame.position.set(-0.6, 2.9, -ROOM.d / 2 + 0.2);
  scene.add(room, boardFrame, decor);
  put(room, rbox(ROOM.w, 0.4, ROOM.d, 0.1, 1), mat('#D9C9A8', 0.8), 0, -0.2, 0, false);
  for (let i = 0; i < ROOM.w / 2; i++) put(room, rbox(0.04, 0.02, ROOM.d - 0.2, 0.01, 1), mat('#D9A066', 0.8), -ROOM.w / 2 + 2 * i + 1, 0.01, 0, false);
  const back = put(room, rbox(ROOM.w, 5, 0.4, 0.1, 1), mat(wall, 0.9), 0, 2.5, -ROOM.d / 2, false);
  back.receiveShadow = true;
  for (const s of [-1, 1]) put(room, rbox(0.4, 3.2, ROOM.d, 0.1, 1), mat(wall, 0.9), s * ROOM.w / 2, 1.6, 0, false);
  put(room, rbox(ROOM.w, 0.3, 0.5, 0.1, 1), mat(trim, 0.6), 0, 0.15, -ROOM.d / 2 + 0.1, false);
  // Windows with sky
  for (const x of [-9.4, -5.6]) {
    put(room, rbox(2.6, 2, 0.2, 0.08, 1), mat('#FFFFFF', 0.5), x, 3, -ROOM.d / 2 + 0.25, false);
    put(room, rbox(2.3, 1.7, 0.22, 0.06, 1), mat('#BFE6FF', 0.15, '#7DD3FC'), x, 3, -ROOM.d / 2 + 0.27, false);
    put(room, rbox(0.08, 1.7, 0.25, 0.02, 1), mat('#FFFFFF', 0.5), x, 3, -ROOM.d / 2 + 0.3, false);
  }
  // Whiteboard with today's goal
  const board = document.createElement('canvas');
  board.width = 1024; board.height = 512;
  const boardTex = new THREE.CanvasTexture(board);
  boardTex.colorSpace = THREE.SRGBColorSpace;
  put(boardFrame, rbox(4.4, 2.4, 0.16, 0.06, 1), mat('#94A3B8', 0.4), 0, 0, 0.06, false);
  const boardFace = new THREE.Mesh(new THREE.PlaneGeometry(4.1, 2.05), new THREE.MeshBasicMaterial({ map: boardTex }));
  boardFace.position.set(-0.6, 2.9, -ROOM.d / 2 + 0.36);
  scene.add(boardFace);
  // What they have built in the worlds, on a shelf
  const shelf = trophyShelf(scene, c, () => confettiBurst(screen, { amount: 40, colours: ['yellow', 'orange'] }), () => pos);
  const mats = (name: string, x: number, z: number, size: number, colour: string, y = 0.05) => {
    const at = new THREE.Group();
    at.position.set(x, 0.015, z);
    rugs.set(name, at); scene.add(at);
    const m = new THREE.Mesh(new THREE.CircleGeometry(size, 48), mat(colour, 0.9));
    m.rotation.x = -Math.PI / 2;
    m.position.y = y - 0.015;
    m.receiveShadow = true;
    at.add(m);
  };
  mats('main', 0, 1.6, 2.4, rocket ? PAL.yellow : PAL.pink);
  // One rug for each corner, in its own soft colour
  for (const [i, k] of CORNERS.entries()) mats(k.id, k.x, k.z, RUG, mix(PAL.cream, k.colour, 0.25), i < 2 ? 0.07 : 0.05);

  // Station door, with a train sign over it
  const doorGroup = new THREE.Group();
  doorGroup.position.set(DOOR.x, 0, -ROOM.d / 2 + 0.22);
  put(doorGroup, rbox(2.2, 3.4, 0.3, 0.08, 1), mat('#FFFFFF', 0.5), 0, 1.7, 0, false);
  let doorLeaf: THREE.Object3D = new THREE.Group();
  doorLeaf.position.set(-0.9, 0, 0.1);
  put(doorLeaf, rbox(1.8, 3, 0.16, 0.08, 1), mat('#E5484D', 0.5), 0.9, 1.5, 0);
  put(doorLeaf, sphere(0.1, 12, 10), mat('#FFD84D', 0.3), 1.55, 1.5, 0.12);
  put(doorLeaf, rbox(1.1, 0.9, 0.18, 0.06, 1), mat('#BFE6FF', 0.15), 0.9, 2.3, 0.02);
  doorGroup.add(doorLeaf);
  scene.add(doorGroup);
  const TRAIN_SIGN = `<svg viewBox="0 0 64 64" width="200" height="200" xmlns="http://www.w3.org/2000/svg"><rect x="8" y="14" width="34" height="30" rx="6" fill="#E5484D" stroke="#23324A" stroke-width="3"/><rect x="40" y="26" width="18" height="18" rx="6" fill="#7BC74D" stroke="#23324A" stroke-width="3"/><rect x="14" y="20" width="14" height="12" rx="3" fill="#BFE6FF"/><rect x="46" y="12" width="7" height="14" rx="2" fill="#23324A"/><circle cx="18" cy="48" r="6" fill="#23324A"/><circle cx="34" cy="48" r="6" fill="#23324A"/><circle cx="50" cy="48" r="6" fill="#23324A"/><circle cx="54" cy="6" r="4" fill="#CBD5E1"/></svg>`;
  const doorSign = signSprite(TRAIN_SIGN, 'Train', '#E5484D');
  doorSign.position.set(DOOR.x, 4.25, -ROOM.d / 2 + 0.9);
  doorSign.scale.set(2.2, 1.95, 1);
  scene.add(doorSign);

  // The sticker cupboard: a cream door with a big sticker, and a book on top
  const cupboard = new THREE.Group();
  cupboard.position.set(CUPBOARD.x, 0, -ROOM.d / 2 + 0.55);
  put(cupboard, rbox(1.3, 1.9, 0.7, 0.08, 2), mat(PAL.wood, 0.7), 0, 0.95, 0);
  for (const k of [-1, 1]) {
    put(cupboard, rbox(0.56, 1.6, 0.06, 0.04, 1), mat(PAL.cream, 0.6), k * 0.3, 0.95, 0.36);
    put(cupboard, sphere(0.05, 10, 8), mat(PAL.yellow, 0.3), k * 0.08, 0.95, 0.42);
    put(cupboard, cyl(0.17, 0.17, 0.03, 24), mat(k < 0 ? PAL.pink : PAL.teal, 0.3), k * 0.32, 1.35, 0.4).rotation.x = Math.PI / 2;
  }
  put(cupboard, rbox(0.7, 0.14, 0.5, 0.04, 1), mat(PAL.pink, 0.6), 0, 1.98, 0.02).rotation.y = 0.2;
  scene.add(cupboard);

  // The ticket printer by the door, Biscuit's hutch, and the window box
  const printer = ticketPrinter();
  scene.add(printer.group);
  const home = hutch();
  home.position.set(HUTCH.x, 0, HUTCH.z);
  scene.add(home);
  let box = flowerBox(flowersFor(progressFor(c.key)));
  scene.add(box.group);
  const drawFlowers = () => {
    const f = flowersFor(progressFor(c.key));
    if (f.days.filter(Boolean).length !== box.count || (f.total >= BIG_BED) !== box.big) { scene.remove(box.group); box = flowerBox(f); scene.add(box.group); }
    if (f.total >= BIG_BED) award(c, FLOWER_STICKER.id, { art: hubArt('flowers', FLOWER_STICKER.art), kind: 'special' });
  };

  // ---------------------------------------------------------------- tables
  // A ring on the floor that fills while the child stands still, so they see it is about to open
  const ringFor = (at: Spot, colour: string, inner: number): Ring => {
    const geo = new THREE.RingGeometry(inner, inner + 0.22, 48, 1, Math.PI / 2, -Math.PI * 2);
    const part = (col: string, opacity: number, y: number) => {
      const m = new THREE.Mesh(geo.clone(), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity, side: THREE.DoubleSide, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(at.x, y, at.z);
      m.visible = false;
      scene.add(m);
      return m;
    };
    return { base: part(PAL.white, 0.6, 0.1), fill: part(colour, 1, 0.12) };
  };
  const showRing = (r: Ring, held: number) => {
    r.base.visible = r.fill.visible = held > 0;
    if (held > 0) r.fill.geometry.setDrawRange(0, Math.ceil(Math.min(1, held / WAIT) * 48) * 6);
  };
  let bench: THREE.Object3D | null = null;
  let hopper: THREE.Object3D | null = null, hop = 0, hopY: number | undefined;
  const fits: (() => void)[] = [], guides: Guide[] = [];
  const tables: TableSpot[] = layoutFor(c).map((place) => {
    const { id, x, z } = place;
    const a = ACTIVITIES[id];
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const top = [put(g, cyl(1.15, 1.15, 0.16, 32), mat(a.colour, 0.45), 0, 0.82, 0), put(g, cyl(0.12, 0.18, 0.8, 12), mat('#23324A', 0.5), 0, 0.4, 0),
      put(g, cyl(0.5, 0.6, 0.06, 20), mat('#23324A', 0.5), 0, 0.03, 0)];
    for (let k = 0; k < 3; k++) {
      const ang = (k / 3) * Math.PI * 2 + 0.5;
      put(g, cyl(0.32, 0.3, 0.42, 16), mat('#FFFFFF', 0.5), Math.cos(ang) * 1.55, 0.21, Math.sin(ang) * 1.55);
    }
    const stools = g.children.slice(top.length);
    // Something on each table: a little rocket, number blocks, a pencil pot, a timer
    const prop = new THREE.Group();
    prop.position.y = 0.9;
    if (id === 'rocket') { put(prop, cyl(0.16, 0.22, 0.6, 14), mat('#FFFFFF'), 0, 0.3, 0); put(prop, sphere(0.16, 12, 10), mat('#E5484D'), 0, 0.62, 0); }
    else if (id === 'tables' || id === 'maths3') { ['#F2729B', '#FFD84D', '#3BA7E8'].forEach((col, k) => put(prop, rbox(0.3, 0.3, 0.3, 0.05, 2), mat(col), -0.35 + k * 0.35, 0.15 + (k === 1 ? 0.3 : 0), 0)); }
    else if (id === 'discover') {
      // A globe on a stand and a magnifying glass
      put(prop, cyl(0.05, 0.18, 0.3, 10), mat('#A86B3C'), -0.3, 0.15, 0);
      put(prop, sphere(0.32, 20, 16), mat('#3BA7E8', 0.4), -0.3, 0.62, 0);
      put(prop, sphere(0.14, 12, 10), mat('#7BC74D', 0.6), -0.42, 0.72, 0.2);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.05, 10, 24), mat('#23324A'));
      ring.position.set(0.42, 0.32, 0.1); ring.rotation.x = -1.1; prop.add(ring);
      put(prop, cyl(0.04, 0.04, 0.36, 8), mat('#A86B3C'), 0.6, 0.12, 0.32).rotation.x = 1.2;
    }
    else if (id === 'arcade') { put(prop, rbox(0.46, 0.7, 0.36, 0.06, 2), mat('#5B3FA8'), 0, 0.35, 0); put(prop, rbox(0.34, 0.24, 0.04, 0.03, 2), mat('#23324A'), 0, 0.48, 0.18); put(prop, sphere(0.06, 10, 8), mat('#FFD84D'), 0, 0.48, 0.21); }
    else if (id === 'spell') { put(prop, cyl(0.2, 0.18, 0.36, 14), mat('#FFD84D'), 0, 0.18, 0); for (let k = 0; k < 3; k++) put(prop, cyl(0.03, 0.03, 0.5, 6), mat(['#E5484D', '#3BA7E8', '#7BC74D'][k]), -0.06 + k * 0.06, 0.45, 0); }
    else { put(prop, cyl(0.3, 0.3, 0.12, 20), mat('#FFFFFF'), 0, 0.25, 0).rotation.x = Math.PI / 2; put(prop, cyl(0.34, 0.34, 0.1, 20), mat('#E5484D'), 0, 0.25, -0.04).rotation.x = Math.PI / 2; }
    g.add(prop);
    const sign = signSprite(a.icon.replace('class="icon"', 'width="200" height="200"'), a.name, a.colour);
    // The tables behind another have theirs a little higher, so that no sign hides the next
    const signY = z > 0 && z < 4 ? 3.2 : 2.6;
    sign.position.set(0, signY, 0);
    sign.scale.set(1.85, 1.64, 1);
    sign.userData.table = id;
    g.add(sign);
    const guide = guideFor(id);
    if (guide) { g.add(guide.sprite); guides.push(guide); }
    g.traverse((m) => (m.userData.table = id));
    scene.add(g);
    /** Its Blender table, and the things on it, if they're here. */
    const fit = () => {
      const seats = kitStools(a.colour), made = g.userData.set ? null : kitTable(id, a.colour);
      // (the workbench and the board game are close, with Tilly between, so their seats are turned to keep out of the way)
      if (seats) { seats.rotation.y = id === 'tables' || id === 'maths3' ? 1.05 : 0; g.remove(...stools); g.add(seats); stools.splice(0, stools.length, seats); }
      if (made) { g.remove(prop, ...top); g.add(made); }
      if (id === 'rocket' && made) hopper = made.getObjectByName('rocket_mini') ?? null;
      g.traverse((m) => (m.userData.table = id));
    };
    fits.push(fit);
    // The times tables have a workbench of their own, Maths Quest its board game, and Word Detectives its kiosk. The plain table stands in until it is here
    if (hasTable3d(id)) void loadTable3d(id).then(() => {
      const made = disposed ? null : table3d(id);
      if (!made) return;
      g.userData.set = true;
      g.remove(prop, ...top);
      made.traverse((m) => (m.userData.table = id));
      g.add(made);
      if (id === 'tables') bench = made;
      spot.signY = signY + 0.55; // clear of what stands at its back
    });
    const spot: TableSpot = { ...place, group: g, sign, signY, dwell: { near: false, held: 0 }, ring: ringFor(place, a.colour, 1.72) };
    return spot;
  });

  const doorRing = ringFor({ x: DOOR.x, z: DOOR.z + 1 }, PAL.red, 0.7);
  const bookRing = ringFor({ x: CUPBOARD.x, z: CUPBOARD.z + 0.7 }, PAL.pink, 0.5);

  // ---------------------------------------------------------------- Biscuit
  const pet = biscuitMind(tables), petToy = biscuitModel();
  scene.add(petToy.group);
  const zzz = h('div', { class: 'biscuit-zzz', 'aria-hidden': 'true' }, 'z', 'Z', 'Z');
  function tapPet() {
    const did = pet.tap();
    if (!did) return;
    sfx('wheek');
    if (did === 'sneeze') later(620, () => { sfx('pop'); puffAt(pet.pos, 6); });
  }
  /** A few dandelion seeds. */
  const seeds: { m: THREE.Mesh; v: THREE.Vector3; t: number }[] = [];
  function puffAt(at: Spot, many: number) {
    for (let i = 0; i < many; i++) {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), new THREE.MeshBasicMaterial({ color: PAL.white, transparent: true }));
      m.position.set(at.x + Math.sin(pet.facing) * 0.6, 0.4, at.z + Math.cos(pet.facing) * 0.6);
      scene.add(m); seeds.push({ m, v: new THREE.Vector3(Math.sin(pet.facing + (i - many / 2) * 0.25) * 1.3, 0.8 + (i % 3) * 0.3, Math.cos(pet.facing + (i - many / 2) * 0.25) * 1.3), t: 0 });
    }
  }

  // ---------------------------------------------------------------- the Blender room, a piece at a time
  function furnish() {
    if (disposed) return;
    const paint = { accent: wall, accent2: rocket ? PAL.yellow : PAL.pink };
    dress(room, 'classroom_shell', { accent: wall, accent2: trim });
    dress(boardFrame, 'whiteboard');
    for (const [id, at] of rugs) dress(at, `rug_${id}`, paint);
    const made = dress(doorGroup, 'station_door'), leaf = made?.getObjectByName('door_leaf');
    if (leaf) { leaf.rotation.y = doorLeaf.rotation.y; doorLeaf = leaf; }
    dress(cupboard, 'sticker_cupboard');
    dress(home, 'hutch');
    printer.use(); petToy.use(); shelf.use();
    for (const f of fits) f();
    scene.remove(box.group); box = flowerBox(flowersFor(progressFor(c.key))); scene.add(box.group);
    // The children's pictures on the wall, and a few things left on the floor
    if (!decor.children.length) for (const [name, x, y, z, turn, big] of DECOR) { const m = kitPiece(name); if (m) { m.position.set(x, y, z); m.rotation.y = turn; m.scale.setScalar(big); decor.add(m); } }
  }
  furnish();
  void loadKit().then(furnish);

  // ---------------------------------------------------------------- the child
  const look = avatarFor(c);
  const av = buildAvatar(look.animal, look.colour);
  scene.add(av.group);
  const pos = o.arrived ? new THREE.Vector3(DOOR.x, 0, DOOR.z + 1.6) : new THREE.Vector3(0, 0, 3.4);
  const vel = new THREE.Vector3();
  let facing = o.arrived ? 0 : Math.PI;
  av.group.rotation.y = facing;
  let path: Spot[] = [];
  let pathGoal: Goal | null = null;
  let busy = false;
  const doorDwell: Dwell = { near: o.arrived, held: 0 }, bookDwell: Dwell = { near: false, held: 0 };

  function walkTo(goal: Goal) {
    if (busy) return;
    path = route(pos, goal === 'door' ? { x: DOOR.x, z: DOOR.z + 0.2 } : goal === 'book' ? { x: CUPBOARD.x, z: CUPBOARD.z + 0.4 } : standAt(tables.find((x) => x.id === goal)!), tables);
    pathGoal = goal;
  }

  // ---------------------------------------------------------------- HUD
  const goalPill = h('div', { class: 'pill goal-pill', role: 'status' });
  const ticketPill = h('div', { class: 'pill ticket-pill', role: 'status' });
  const homeBtn = button({ icon: 'home', aria: 'Back to the front door', colour: 'white', round: true, onClick: () => { dispose(); o.onLeave('launcher'); } });
  const sayBtn = button({ icon: 'soundOn', aria: 'What do I do?', colour: 'white', round: true, onClick: () => explain() });
  const bookBtn = button({ icon: 'book', aria: 'Sticker Book', colour: 'white', round: true, onClick: () => openBook() });
  bookBtn.classList.add('book-btn');
  const topbar = h('div', { class: 'topbar' }, homeBtn, h('div', { class: 'pill' }, htmlEl(avatarIcon(look.animal, look.colour)), c.displayName), goalPill, ticketPill, h('div', { class: 'spacer' }), bookBtn, sayBtn);
  const tableDock = h('div', { class: 'above-touch table-dock', role: 'group', 'aria-label': 'Tables' });
  for (const t of tables) {
    const a = ACTIVITIES[t.id];
    const b = h('button', { class: 'table-btn', type: 'button', 'aria-label': a.name, style: `--act:${a.colour}` }, htmlEl(a.icon));
    b.addEventListener('click', () => { sfx('tap'); walkTo(t.id); });
    b.dataset.table = t.id;
    tableDock.append(b);
  }
  const trainBtn = h('button', { class: 'table-btn train-btn', type: 'button', 'aria-label': 'Train to Brick Town', style: '--act:#E5484D' }, htmlEl(TICKET_ICON));
  trainBtn.addEventListener('click', () => { sfx('tap'); walkTo('door'); });
  tableDock.append(trainBtn);
  const grown = button({ icon: 'grownups', aria: 'Grown-ups', colour: 'white', round: true, onClick: o.onGrownups });
  const leftDock = h('div', { class: 'above-touch', style: 'left:16px;bottom:22px' }, grown);
  // The day's carrot: drag it to Biscuit, or just tap it
  const carrotBtn = h('button', { class: 'table-btn carrot-btn', type: 'button', 'aria-label': 'A carrot for Biscuit', style: `--act:${PAL.orange}` }, htmlEl(CARROT_ART));
  tableDock.prepend(carrotBtn);
  const drawCarrot = () => { carrotBtn.hidden = !hasCarrot(c); };
  function giveCarrot() {
    if (busy || !feed(c)) return;
    drawCarrot();
    pet.eat(pos);
    sfx('wheek');
    later(900, () => sfx('munch'));
    speak('Munch munch! Biscuit loves it!');
    if (award(c, BISCUIT_STICKER, { art: hubArt('biscuit', BISCUIT_ART), kind: 'special' })) later(3000, () => { if (!busy) showStickers(screen, c); });
    settlePages();
  }
  let held: { id: number; x: number; y: number } | null = null;
  carrotBtn.addEventListener('pointerdown', (e) => { held = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { carrotBtn.setPointerCapture(e.pointerId); } catch { /* fine */ } });
  carrotBtn.addEventListener('pointermove', (e) => { if (held?.id === e.pointerId) carrotBtn.style.transform = `translate(${e.clientX - held.x}px, ${e.clientY - held.y}px)`; });
  const drop = (e: PointerEvent) => {
    if (held?.id !== e.pointerId) return;
    const far = Math.hypot(e.clientX - held.x, e.clientY - held.y);
    held = null; carrotBtn.style.transform = '';
    if (far < 14) return; // a tap: the click does it
    const p = new THREE.Vector3(pet.pos.x, 0.4, pet.pos.z).project(camera), r = stage.renderer.domElement.getBoundingClientRect();
    if (Math.hypot(e.clientX - (r.left + (p.x + 1) / 2 * r.width), e.clientY - (r.top + (1 - p.y) / 2 * r.height)) < 110) giveCarrot();
  };
  carrotBtn.addEventListener('pointerup', drop);
  carrotBtn.addEventListener('pointercancel', () => { held = null; carrotBtn.style.transform = ''; });
  let dragged = 0;
  carrotBtn.addEventListener('pointermove', (e) => { if (held) dragged = Math.hypot(e.clientX - held.x, e.clientY - held.y); });
  carrotBtn.addEventListener('click', () => { if (dragged < 14) giveCarrot(); dragged = 0; });
  screen.append(topbar, tableDock, leftDock, zzz);
  const offTouch = touchControls(screen, [], { onTap: (e) => tapAt(e) });

  /** A finished sticker page brings a present in Brick Town, once. */
  function settlePages() {
    const coins = payPages(c, getSave().players.find((p) => p.child === c.key));
    if (coins) later(1400, () => { toast(screen, `${coins} coins for you in Brick Town!`, 'coin', 3000); sfx('coin'); });
  }

  function drawBoard() {
    const g = goalProgress(c.key);
    drawPlanBoard(board, { cards: planCards(c), frac: g.frac, count: young ? '' : `${Math.min(g.done, g.target)} / ${g.target}`, young, again: drawBoard });
    boardTex.needsUpdate = true;
  }

  function drawHud() {
    const g = goalProgress(c.key);
    goalPill.replaceChildren(htmlEl(progressRing(g.frac)), young ? '' : `${Math.min(g.done, g.target)}/${g.target}`);
    goalPill.setAttribute('aria-label', `Today's goal: ${g.done} of ${g.target}`);
    const left = ticketSeconds(c.key);
    ticketPill.style.display = left > 0 ? '' : 'none';
    ticketPill.replaceChildren(htmlEl(TICKET_ICON), htmlEl(clockFace(Math.min(1, left / (Math.max(1, activeTickets(c.key)[0]?.minutes ?? 30) * 60)))), young ? '' : `${Math.ceil(left / 60)} min`);
    ticketPill.setAttribute('aria-label', `Train ticket: ${Math.ceil(left / 60)} minutes of Brick Town`);
    trainBtn.classList.toggle('locked', !canRide());
    trainBtn.replaceChildren(htmlEl(canRide() ? TICKET_ICON : PADLOCK));
    // The plan's tables glow in the row of buttons until they're done
    const todo = planCards(c).filter((i) => !cardDone(i)).map((i) => i.id);
    tableDock.querySelectorAll<HTMLElement>('[data-table]').forEach((b) => b.classList.toggle('quest', todo.includes(b.dataset.table as ActivityId)));
    drawBoard();
    drawCarrot();
    drawFlowers();
  }
  const canRide = () => ruleNow(c.key) !== 'on' || ticketSeconds(c.key) > 0;
  drawHud();
  document.fonts?.ready.then(drawBoard);
  const offFamily = onFamily(() => drawHud());

  function explain() {
    const g = goalProgress(c.key);
    if (g.frac >= 1 || canRide()) speak('Go to the red door to catch the train to Brick Town! Or do some more practice.');
    else if (!planDone(c)) speak(`${planSays(c)}${testSoon(c.key) && planCards(c).some((i) => i.id === 'spell' && !cardDone(i)) ? ' Your spelling test is coming up!' : ''}`);
    else speak(young ? 'You did it all! Do a bit more to fill up the stars.' : `Today's plan is done! ${g.target - g.done} more to earn your train ticket.`);
  }

  // ---------------------------------------------------------------- tables and the door
  let closeRound: (() => void) | null = null;
  function openTable(id: ActivityId) {
    if (busy) return;
    busy = true;
    const planned = planDone(c);
    path = []; pathGoal = null;
    const at = tables.find((x) => x.id === id);
    // Not again until the child has walked away from it
    if (at) { at.dwell.near = true; showRing(at.ring, 0); if (Math.hypot(at.x - pos.x, at.z - pos.z) < 2.2) facing = Math.atan2(at.x - pos.x, at.z - pos.z); }
    vel.set(0, 0, 0);
    input.reset();
    tune([0, 4, 7, 12], { step: 0.08 });
    // While a table's activity is open the classroom behind is not drawn at all (keeps tablets cool)
    screen.classList.add('hw-busy');
    stage.stop(); setMusic(null);
    const onClose = (sum: { ticket: unknown; again?: boolean; right?: number; wrong?: number; early?: boolean }) => {
      screen.classList.remove('hw-busy');
      stage.start(); if (!disposed) setMusic('classroom');
      closeRound = null;
      busy = false;
      shelf.refresh();
      drawHud();
      if (!planned && planDone(c)) { finishedPlan(); pet.cheer(); }
      // Two stars or more
      if (!sum.early && (sum.right ?? 0) > 0 && (sum.right ?? 0) >= ((sum.right ?? 0) + (sum.wrong ?? 0)) * 0.6) { pet.cheer(); later(300, () => sfx('wheek', 3)); }
      settlePages();
      if (sum.ticket) award(c, 'hub:ticket', { art: hubArt('ticket', TICKET_ICON), kind: 'special' });
      if (sum.again) openTable(id);
      else if (sum.ticket) printTicket();
      else { showStickers(screen, c); celebrateTrophy(); }
    };
    const opener = { rocket: openNumberRocket, tables: openTimesTables, maths3: openMathsQuest, tricky: openTricky, spell: openWordWorkshop, arcade: openArcade, french: openFrench, discover: openDiscovery }[id as 'tables'];
    closeRound = opener ? opener(screen, { child: c, onClose }) : openRound(screen, { child: c, activity: id, onClose });
  }

  /** A trophy says how far along it is and shows the way to its table; a finished one plays. */
  function tapTrophy(id: TrophyId) {
    speak(trophySays(c, id));
    const table = TROPHIES.find((t) => t.id === id)!.table;
    // The chest always opens Maths Quest; the others are for playing with once they're finished
    if ((!shelf.play(id, true) || id === 'quest') && tables.some((t) => t.id === table)) walkTo(table);
  }
  /** All three cards in one day: a gold sticker the first time, and well done every time. */
  function finishedPlan() {
    award(c, PLAN_STICKER.id, { art: PLAN_STICKER.art, kind: 'special' });
    toast(screen, "Today's Plan is done!", 'star', 2600);
    confettiBurst(screen, { amount: 40 });
    speak("You finished today's plan! Well done!");
  }
  /** Something finished since last time: its big moment, once. */
  function celebrateTrophy(): boolean {
    const id = busy ? null : shelf.due();
    if (!id) return false;
    shelf.play(id);
    tune([0, 4, 7, 12, 16], { step: 0.1 });
    speak(trophySays(c, id));
    return true;
  }

  function openBook() {
    if (busy) return;
    busy = true;
    path = []; pathGoal = null;
    vel.set(0, 0, 0);
    bookDwell.near = true; showRing(bookRing, 0);
    input.reset();
    screen.classList.add('hw-busy');
    stage.stop();
    closeRound = openStickerBook(screen, c, () => { screen.classList.remove('hw-busy'); stage.start(); closeRound = null; busy = false; });
  }

  // ---------------------------------------------------------------- the ticket printer
  let printing: { t: number; fed: boolean; up: THREE.Group | null } | null = null;
  function printTicket() {
    busy = true;
    path = route(pos, AT_PRINTER, tables); pathGoal = null;
    printer.load(goldCarriage(c.key));
    printing = { t: 0, fed: false, up: null };
    speak('Look! Your ticket is printing!');
    later(PRINT.shake * 1000, () => sfx('printer'));
    // If the drawing has stopped for some reason, the ticket still comes
    later(PRINT.end * 1000 + 3500, endPrint);
  }
  function endPrint() {
    if (!printing) return;
    printing.up?.removeFromParent();
    printer.take(); printer.pose(printStep(0, true), 0);
    printing = null; path = [];
    showTicket();
  }
  function stepPrint(dt: number, t: number) {
    const p = printing!;
    p.t += dt;
    const s = printStep(p.t, isCalm());
    printer.pose(s, t);
    // The child walks over while it prints, and turns to look
    if (path.length) { const n = path[0], dx = n.x - pos.x, dz = n.z - pos.z, d = Math.hypot(dx, dz), go = 6.5 * dt; facing = Math.atan2(dx, dz); if (d <= go) { pos.x = n.x; pos.z = n.z; path.shift(); } else { pos.x += (dx / d) * go; pos.z += (dz / d) * go; } }
    else facing = s.held ? 0 : Math.PI;
    if (s.feed > 0 && !p.fed) { p.fed = true; sfx('clunk'); }
    if (s.held && !p.up) {
      Object.assign(pos, AT_PRINTER, { y: 0 }); path = [];
      p.up = printer.take();
      if (p.up) { p.up.rotation.set(0, 0, 0); scene.add(p.up); }
      sfx('ding'); later(350, () => sfx('wheek', 3));
      pet.cheer();
      confettiBurst(screen, { amount: isCalm() ? 20 : 40 });
    }
    p.up?.position.set(pos.x, 1.2 + s.held * 1.25, pos.z + 0.1);
    if (s.done) endPrint();
  }

  function showTicket() {
    const t = activeTickets(c.key)[activeTickets(c.key).length - 1];
    if (!t) { busy = false; return; }
    busy = true;
    tune([7, 7, 7, 4, 12], { step: 0.14, type: 'square', volume: 0.05 });
    speak('Toot toot! You earned a train ticket to Brick Town!');
    ticketCard(screen, c, t, {
      gold: goldCarriage(c.key),
      onGo: () => ride(),
      onLater: () => { busy = false; drawCarrot(); showStickers(screen, c); celebrateTrophy(); toast(screen, 'Your ticket will wait for you', 'tick', 2400); },
    });
  }

  function atDoor() {
    if (busy) return;
    doorDwell.near = true;
    showRing(doorRing, 0);
    path = []; pathGoal = null;
    if (canRide()) {
      busy = true;
      const left = ticketSeconds(c.key);
      const card = h('div', { class: 'panel', role: 'dialog', 'aria-label': 'Train to Brick Town' });
      const go = button({ icon: 'play', label: 'All aboard!', colour: 'green', big: true, onClick: () => { card.remove(); ride(); } });
      const stay = button({ label: 'Stay here', colour: 'white', onClick: () => { card.remove(); busy = false; pos.z += 1.2; } });
      card.append(h('div', { class: 'card', style: 'text-align:center' }, h('h2', {}, 'Train to Brick Town'), h('div', { class: 'station-pic', html: TICKET_ICON }), left > 0 ? h('div', { class: 'station-clock', html: clockFace(1) }) : null, h('div', { class: 'row' }, stay, go)));
      screen.append(card);
      speak('Train to Brick Town! All aboard?');
      setTimeout(() => go.focus(), 30);
      return;
    }
    // No ticket yet: the train waits with its doors shut
    busy = true;
    const g = goalProgress(c.key);
    const card = h('div', { class: 'panel', role: 'dialog', 'aria-label': 'You need a train ticket' });
    const ok = button({ icon: 'tick', label: 'OK', colour: 'blue', big: true, onClick: () => { card.remove(); busy = false; pos.z += 1.4; } });
    card.append(h('div', { class: 'card', style: 'text-align:center' },
      h('h2', {}, 'The train is waiting'),
      h('div', { class: 'station-lock' }, htmlEl(PADLOCK), htmlEl(progressRing(g.frac))),
      h('p', { style: 'font-size:20px' }, young ? '' : `Get ${g.target - g.done} more to earn your ticket.`),
      h('div', { class: 'row' }, ok)));
    screen.append(card);
    sfx('wobble');
    speak(young ? 'The train needs a ticket! Practise at the tables to fill up the stars.' : `The train needs a ticket. ${g.target - g.done} more to go!`);
    setTimeout(() => ok.focus(), 30);
  }

  function ride() {
    busy = true;
    trainRide(screen, { to: 'bricktown', child: c, gold: goldCarriage(c.key), onDone: () => { dispose(); o.onLeave('bricktown'); } });
  }

  // ---------------------------------------------------------------- taps
  const ray = pickRay();
  const ndc = new THREE.Vector2();
  const floor = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  function tapAt(ev: PointerEvent) {
    if (printing && printing.t > 0.6) { endPrint(); return; }
    if (busy) return;
    const rect = stage.renderer.domElement.getBoundingClientRect();
    ndc.set(((ev.clientX - rect.left) / rect.width) * 2 - 1, -((ev.clientY - rect.top) / rect.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects([...tables.map((t) => t.group), doorGroup, doorSign, cupboard, shelf.group, petToy.group, home], true);
    const hit = hits[0]?.object;
    const prize = shelf.hit(hit ?? null);
    if (hit?.userData.biscuit) { tapPet(); return; }
    if (prize) { sfx('tap'); tapTrophy(prize); return; }
    if (hit) {
      let o2: THREE.Object3D | null = hit;
      while (o2 && !o2.userData.table && o2 !== doorGroup && o2 !== doorSign && o2 !== cupboard) o2 = o2.parent;
      if (o2 === doorGroup || o2 === doorSign) { sfx('tap'); walkTo('door'); return; }
      if (o2 === cupboard) { sfx('tap'); walkTo('book'); return; }
      if (o2?.userData.table) { sfx('tap'); walkTo(o2.userData.table as ActivityId); return; }
    }
    const p = new THREE.Vector3();
    if (ray.ray.intersectPlane(floor, p)) { path = route(pos, p, tables); pathGoal = null; }
  }
  const canvas = stage.renderer.domElement;
  canvas.addEventListener('pointerup', tapAt);

  // ---------------------------------------------------------------- frame
  const camTarget = new THREE.Vector3(), aim = new THREE.Vector3();
  const seat = new THREE.Vector3();
  let push: Spot | null = null, close = 0;
  // Far enough back that the front tables, the nearest and widest things, fit whatever the shape of the screen
  let fitted = 0, far = 12;
  const EDGE = new THREE.Vector3(10.7, 0.5, 4.3);
  const howFar = (aspect: number) => {
    let d = 11;
    for (; d < 30; d += 0.25) {
      const eye = new THREE.Vector3(0, d * 0.72, 2.5 + d * 0.8), dir = new THREE.Vector3(0, 0.8, 0.4).sub(eye).normalize();
      if (EDGE.x <= EDGE.clone().sub(eye).dot(dir) * Math.tan((camera.fov * Math.PI) / 360) * aspect) break;
    }
    return d;
  };
  stage.onFrame((dt, t) => {
    input.update();
    if (printing) stepPrint(dt, t);
    if (!busy) {
      let mx = push?.x ?? input.move.x, mz = push?.z ?? -input.move.y;
      if (Math.hypot(mx, mz) > 0.1) { path = []; pathGoal = null; }
      else if (path.length) {
        const next = path[0];
        const dx = next.x - pos.x, dz = next.z - pos.z, d = Math.hypot(dx, dz);
        if (d < 0.3) {
          path.shift();
          if (!path.length && pathGoal) { const g = pathGoal; pathGoal = null; if (g === 'door') atDoor(); else if (g === 'book') openBook(); else openTable(g); }
          mx = mz = 0;
        } else { mx = dx / d; mz = dz / d; }
      }
      const speed = 5;
      const mag = Math.min(1, Math.hypot(mx, mz));
      const k = Math.min(1, dt * (mag > 0.05 ? 10 : 14));
      vel.x += ((mag > 0.05 ? (mx / Math.hypot(mx, mz)) * mag * speed : 0) - vel.x) * k;
      vel.z += ((mag > 0.05 ? (mz / Math.hypot(mx, mz)) * mag * speed : 0) - vel.z) * k;
      const was = { x: pos.x, z: pos.z };
      pos.x += vel.x * dt; pos.z += vel.z * dt;
      if (mag > 0.05) facing = Math.atan2(mx, mz);
      keepIn(pos, tables);
      // Stopping next to a table or the door, and looking at it. How far they really went counts, so pushing against a table is standing still
      const real = Math.hypot(pos.x - was.x, pos.z - was.z) / Math.max(dt, 1e-3);
      const look2 = (dx: number, dz: number) => (dx * Math.sin(facing) + dz * Math.cos(facing)) / (Math.hypot(dx, dz) || 1);
      for (const tb of tables) {
        const dx = tb.x - pos.x, dz = tb.z - pos.z;
        const open = dwell(tb.dwell, dt, { dist: Math.hypot(dx, dz), range: pathGoal ? 0 : 2, speed: real, facing: look2(dx, dz) });
        showRing(tb.ring, tb.dwell.held);
        if (open) { openTable(tb.id); break; }
      }
      if (!busy) {
        const open = dwell(doorDwell, dt, { dist: Math.hypot(DOOR.x - pos.x, DOOR.z - pos.z), range: pathGoal ? 0 : 1.6, speed: real, facing: look2(0, -1) });
        showRing(doorRing, doorDwell.held);
        if (open) atDoor();
        else if (dwell(bookDwell, dt, { dist: Math.hypot(CUPBOARD.x - pos.x, CUPBOARD.z - pos.z), range: pathGoal ? 0 : 1.1, speed: real, facing: look2(0, -1) })) openBook();
        showRing(bookRing, bookDwell.held);
      }
    }
    const moving = (Math.hypot(vel.x, vel.z) > 0.4 && !busy) || (!!printing && path.length > 0);
    // Biscuit keeps the child company at whichever table they are by
    const by = tables.find((tb) => Math.hypot(tb.x - pos.x, tb.z - pos.z) < 2.6);
    pet.update(dt, pos, by ? besideTable(standAt(by), by, tables) : null);
    petToy.pose(pet, dt, t, isCalm());
    box.update(t);
    for (let i = seeds.length - 1; i >= 0; i--) { const q = seeds[i]; q.t += dt; q.v.y -= dt * 0.7; q.m.position.addScaledVector(q.v, dt); (q.m.material as THREE.MeshBasicMaterial).opacity = 1 - q.t / 1.6; if (q.t > 1.6) { scene.remove(q.m); q.m.geometry.dispose(); seeds.splice(i, 1); } }
    zzz.hidden = pet.mood !== 'sleep' || busy;
    av.group.position.set(pos.x, 0, pos.z);
    av.speed = moving ? 1 : 0;
    let dr = facing - av.group.rotation.y;
    dr = Math.atan2(Math.sin(dr), Math.cos(dr));
    av.group.rotation.y += dr * Math.min(1, dt * 10);
    av.update(dt, t);
    shelf.update(dt);
    for (const g of guides) g.update(pos);
    // Door swings open when you are close and allowed through
    const want = Math.hypot(DOOR.x - pos.x, DOOR.z - pos.z) < 2.5 && canRide() ? -1.3 : 0;
    doorLeaf.rotation.y += (want - doorLeaf.rotation.y) * Math.min(1, dt * 6);
    // The toy rocket hops as someone walks up to it
    if (hopper) {
      const here = by?.id === 'rocket' && !isCalm();
      hop = here ? Math.min(1.6, hop + dt) : 0;
      hopper.position.y = (hopY ??= hopper.position.y) + (hop < 1.6 ? Math.abs(Math.sin((hop / 0.8) * Math.PI)) * 0.22 : 0);
    }
    if (bench) waveTable(bench, !isCalm() && tables.some((tb) => tb.id === 'tables' && Math.hypot(tb.x - pos.x, tb.z - pos.z) < 3), t);
    for (const tb of tables) tb.sign.position.y = tb.signY + Math.sin(t * 2 + tb.x) * 0.08 + (tb.dwell.held > 0 && !isCalm() ? Math.abs(Math.sin(tb.dwell.held * 12)) * 0.35 : 0);
    // Camera: in front and above, following gently
    if (camera.aspect !== fitted) { fitted = camera.aspect; far = howFar(fitted); }
    // While a ticket prints the view goes over to it, unless things are to stay calm
    const near = printing && !isCalm() ? 1 : 0;
    close += (near - close) * Math.min(1, dt * 3.2);
    camTarget.lerp(aim.set(pos.x * 0.12, 0, pos.z * 0.2), Math.min(1, dt * 4));
    camera.position.set(camTarget.x + (PRINTER.x - camTarget.x) * close, far * 0.72 + (4 - far * 0.72) * close, camTarget.z + 2.5 + far * 0.8 + (PRINTER.z + 8 - (camTarget.z + 2.5 + far * 0.8)) * close);
    camera.lookAt(camTarget.x + (PRINTER.x - camTarget.x) * close, 0.8 + 0.6 * close, camTarget.z + 0.4 + (PRINTER.z - camTarget.z - 0.4) * close);
    if (!zzz.hidden) { const q = seat.set(HUTCH.x + 0.3, 1.5, HUTCH.z + 0.5).project(camera), r = canvas.getBoundingClientRect(); zzz.style.left = `${((q.x + 1) / 2) * r.width}px`; zzz.style.top = `${((1 - q.y) / 2) * r.height}px`; }
  });
  stage.start(); setMusic('classroom');

  if (o.arrived) {
    tune([12, 7, 4, 0], { step: 0.12, type: 'square', volume: 0.05 });
    later(300, () => toast(screen, `Welcome back, ${c.displayName}!`, 'star', 2400));
  }
  // A finished trophy has its say first; otherwise, what to do
  later(900, () => { if (!celebrateTrophy()) explain(); });
  settlePages();

  if (location.search.includes('test')) {
    (window as any).__classroom = {
      walkTo: (g: Goal) => walkTo(g),
      open: (id: ActivityId) => openTable(id),
      book: () => openBook(),
      trophy: (id: TrophyId) => tapTrophy(id),
      push: (v: Spot | null) => { push = v; },
      print: () => printTicket(),
      pet: () => ({ ...pet.pos, mood: pet.mood }),
      tapPet, cheer: () => pet.cheer(),
      draw: () => ({ calls: stage.renderer.info.render.calls, triangles: stage.renderer.info.render.triangles }),
      put: (x: number, z: number) => { pos.set(x, 0, z); path = []; pathGoal = null; },
      state: () => ({ x: pos.x, z: pos.z, busy, spots: tables.map(({ id, x, z }) => ({ id, x, z })), tables: tables.map((tb) => tb.id) }),
    };
  }

  function dispose() {
    if (disposed) return;
    disposed = true;
    timers.forEach(clearTimeout); timers.clear();
    canvas.removeEventListener('pointerup', tapAt);
    closeRound?.();
    offFamily(); offTouch(); stage.dispose(); setMusic(null);
  }
  return dispose;
}
