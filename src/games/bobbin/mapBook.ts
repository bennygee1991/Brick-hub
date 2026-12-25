/**
 * The open storybook Bobbin's map is drawn in: two spreads, a card page that turns on the spine, and
 * the pop-ups that fold flat before a turn and up again after it.
 */
import * as THREE from 'three';
import { PAL } from '../../core/palette';
import { cyl, mat, put, rbox, sphere } from '../../hub/toy';
import { isCalm } from '../../core/calm';
import { levelInfo } from './levels';
import { crumpetModel } from './marmalade';
import { popUp } from './mapPops';
import { bridgeOpen, gateOf, isOpen, levelProg, mapPath, totals, type BobbinProgress } from './progress';
import { levelStars } from './rewards';
import { ALL_COINS, COMING, FINDS, LANTERNS_IN, WORLDS, worldOfLevel } from './worlds';

type Side = 0 | 1;
export interface MapHit { /** Place on the path. */ i?: number; /** A world that is not open to walk to yet. */ world?: number; /** The closed book on the table. */ book2?: boolean }
export interface MapBook {
  readonly spread: 0 | 1;
  readonly turning: boolean;
  /** What a tap can land on, on the spread that is showing. */
  hits(): THREE.Object3D[];
  spot(id: string): [number, number];
  /** Turn to a spread; false if it is already there or a page is in the air. */
  turn(to: 0 | 1): boolean;
  update(dt: number, time: number): void;
  onTurned: () => void;
  /** The second book, when it is there. */
  readonly book2: THREE.Object3D | null;
  wobble(): void;
}

export const spreadOf = (id: string): 0 | 1 => worldOfLevel(id)?.spread ?? 0;
/** How long the page is in the air, after the pop-ups have had a moment to fold. */
export const TURN = 0.8, FOLD = 0.3;
const smooth = (k: number) => k * k * (3 - 2 * k);

/** A palette colour washed towards another, like thin paint on the page. */
const tinted = (a: string, b: string, k: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;

// ---------------------------------------------------------------- drawn signs

function picture(w: number, hh: number, draw: (x: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = w; c.height = hh;
  draw(c.getContext('2d')!);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function sign(map: THREE.Texture, w: number, hh: number): THREE.Sprite {
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false }));
  sp.scale.set(w, hh, 1);
  sp.renderOrder = 5;
  return sp;
}

/** Three little stars under a finished spot: the ones earned are filled. */
const starSlots = (n: number) => sign(picture(192, 64, (x) => {
  for (let i = 0; i < 3; i++) {
    x.beginPath();
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 13 : 27; x.lineTo(32 + i * 64 + Math.cos(a) * r, 34 + Math.sin(a) * r); }
    x.closePath(); x.lineJoin = 'round'; x.lineWidth = 7;
    x.fillStyle = i < n ? '#FFD84D' : '#FFF8EC'; x.strokeStyle = i < n ? '#F5A524' : '#CBD5E1';
    x.stroke(); x.fill();
  }
}), 1.5, 0.5);

const badge = (text: string, colour: string) => sign(picture(128, 128, (x) => {
  x.fillStyle = colour; x.strokeStyle = '#23324A'; x.lineWidth = 8;
  x.beginPath(); x.arc(64, 64, 52, 0, Math.PI * 2); x.fill(); x.stroke();
  x.fillStyle = '#23324A'; x.font = '700 56px Fredoka, ui-rounded, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 64, 68);
}), 0.75, 0.75);

const coinSign = () => sign(picture(96, 96, (x) => {
  x.fillStyle = '#FFD84D'; x.strokeStyle = '#F5A524'; x.lineWidth = 8; x.beginPath(); x.arc(48, 48, 40, 0, 7); x.fill(); x.stroke();
  x.fillStyle = '#F5A524'; x.beginPath(); x.arc(48, 48, 24, 0, 7); x.fill(); x.fillStyle = '#FFD84D'; x.beginPath(); x.arc(58, 44, 20, 0, 7); x.fill();
}), 0.8, 0.8);
/** A paper lantern, glowing when every lantern in the level has been lit. */
const lampSign = (on: boolean) => sign(picture(96, 128, (x) => {
  if (on) { x.fillStyle = 'rgba(255,241,168,.6)'; x.beginPath(); x.arc(48, 68, 46, 0, 7); x.fill(); }
  x.fillStyle = on ? '#FFD84D' : '#CBD5E1'; x.strokeStyle = on ? '#F5A524' : '#94A3B8'; x.lineWidth = 6;
  x.beginPath(); x.ellipse(48, 68, 30, 36, 0, 0, 7); x.fill(); x.stroke();
  x.beginPath(); x.moveTo(48, 32); x.lineTo(48, 104); x.stroke();
  x.fillStyle = '#E5484D'; x.fillRect(32, 24, 32, 12); x.fillRect(32, 100, 32, 12);
}), 0.52, 0.7);

/** A bridge's sign: how many Dragon Coins it needs, and a slot for each. */
const gateSign = (need: number, have: number) => sign(picture(320, 176, (x) => {
  x.fillStyle = '#FFF8EC'; x.strokeStyle = '#A86B3C'; x.lineWidth = 8;
  x.beginPath(); x.roundRect(6, 6, 308, 164, 26); x.fill(); x.stroke();
  x.fillStyle = '#FFD84D'; x.strokeStyle = '#F5A524'; x.beginPath(); x.arc(112, 56, 30, 0, Math.PI * 2); x.fill(); x.stroke();
  x.fillStyle = '#23324A'; x.font = '700 64px Fredoka, ui-rounded, sans-serif'; x.textAlign = 'left'; x.textBaseline = 'middle';
  x.fillText(String(need), 158, 60);
  const per = need > 14 ? Math.ceil(need / 2) : need, step = Math.min(36, 280 / per);
  for (let i = 0; i < need; i++) {
    const row = Math.floor(i / per), y = need > per ? 114 + row * 28 : 128;
    x.beginPath(); x.arc(160 + ((i % per) - (per - 1) / 2) * step, y, Math.min(10, step * 0.4), 0, Math.PI * 2);
    x.fillStyle = i < have ? '#F5A524' : '#CBD5E1'; x.fill();
  }
}), 1.7, 0.93);

// ---------------------------------------------------------------- painted pages

const cloud = (x: CanvasRenderingContext2D, cx: number, cy: number, s: number) => { x.fillStyle = '#FFFFFF'; for (const [dx, dy, r] of [[-52, 6, 30], [0, -10, 42], [50, 6, 32], [0, 14, 34]]) { x.beginPath(); x.ellipse(cx + dx * s, cy + dy * s, r * s * 1.3, r * s * 0.8, 0, 0, 7); x.fill(); } };

/** Puddlewick at night, under a big moon. Each house belongs to a level: light all its lanterns and the whole house lights up. */
function paintVillage(x: CanvasRenderingContext2D, lit: boolean[]): void {
  x.fillStyle = '#2B2F6B'; x.fillRect(0, 0, 1024, 800);
  x.strokeStyle = '#8B5CF6'; x.lineWidth = 10; x.beginPath(); x.arc(760, 150, 104, 0, 7); x.stroke();
  x.fillStyle = '#FFF1A8'; x.beginPath(); x.arc(760, 150, 82, 0, 7); x.fill();
  for (let i = 0; i < 34; i++) { x.beginPath(); x.arc((i * 197) % 1010, (i * 83) % 330, 2 + (i % 3), 0, 7); x.fill(); }
  const house = (hx: number, w: number, top: number, tall: string, on: boolean) => {
    x.fillStyle = tall; x.fillRect(hx, top, w, 760 - top);
    x.beginPath(); x.moveTo(hx - 18, top + 4); x.lineTo(hx + w / 2, top - w * 0.75); x.lineTo(hx + w + 18, top + 4); x.fill();
    let shown = 0;
    for (let r = 0; top + 40 + r * 84 < 690; r++) for (let c = 0; c < 2; c++) if (on || (r * 2 + c + hx) % 3) { x.fillStyle = on || !shown++ ? '#FFF1A8' : '#2B2F6B'; x.fillRect(hx + w * (0.2 + c * 0.42), top + 34 + r * 84, 30, 38); }
  };
  [[30, 130, 470], [196, 150, 400], [372, 110, 500], [498, 124, 300], [812, 130, 520]].forEach(([hx, w, t], i) => house(hx, w, t, i === 3 ? '#8B5CF6' : '#5B3FA8', !!lit[i]));
  house(636, 150, 450, '#5B3FA8', lit.length > 0 && lit.every(Boolean));
  x.fillStyle = '#FFF8EC'; x.beginPath(); x.arc(560, 360, 44, 0, 7); x.fill();
  x.strokeStyle = '#23324A'; x.lineWidth = 8; x.lineCap = 'round'; x.beginPath(); x.moveTo(560, 334); x.lineTo(560, 360); x.lineTo(580, 360); x.stroke();
  x.fillStyle = '#23324A'; x.fillRect(0, 750, 1024, 50);
}

/** Cloudpeak in golden light: a mountain among clouds with a rainbow at its foot. */
function paintPeak(x: CanvasRenderingContext2D): void {
  x.fillStyle = '#FFC2A1'; x.fillRect(0, 0, 1024, 800);
  x.fillStyle = '#FFF1A8'; x.beginPath(); x.arc(512, 210, 300, 0, 7); x.fill();
  x.fillStyle = '#B9AE9A'; x.beginPath(); x.moveTo(30, 800); x.quadraticCurveTo(330, 210, 512, 150); x.quadraticCurveTo(694, 210, 994, 800); x.fill();
  x.fillStyle = '#D9C9A8'; x.beginPath(); x.moveTo(430, 800); x.quadraticCurveTo(480, 330, 512, 150); x.quadraticCurveTo(694, 210, 994, 800); x.fill();
  x.lineWidth = 16; ['#E5484D', '#FFD84D', '#3BA7E8'].forEach((c, i) => { x.strokeStyle = c; x.beginPath(); x.arc(300, 800, 150 - i * 16, Math.PI * 1.02, Math.PI * 1.98); x.stroke(); });
  cloud(x, 150, 690, 1.3); cloud(x, 850, 610, 1.4); cloud(x, 240, 400, 0.9); cloud(x, 880, 300, 0.8);
}

// ---------------------------------------------------------------- the book

function bridgeModel(): THREE.Group {
  const bridge = new THREE.Group(), plank = mat('#D9A066', 0.8);
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * ((i + 0.5) / 8);
    put(bridge, rbox(0.46, 0.12, 1.2, 0.04), plank, -1.9 * Math.cos(a), 0.9 * Math.sin(a) + 0.12, 0).rotation.z = Math.atan2(0.9 * Math.cos(a), 1.9 * Math.sin(a));
  }
  for (const x of [-2, 2]) put(bridge, rbox(0.12, 1, 0.12, 0.03), plank, x, 0.5, 0.6);
  return bridge;
}

/** The Moonscale Door, standing up, with a slot for every Dragon Coin there is to find. */
function moonscaleDoor(coins: number, opened: boolean): THREE.Group {
  const door = new THREE.Group();
  put(door, cyl(2.3, 2.4, 0.4, 40), mat('#B9AE9A', 0.85), 0, 0, 0).rotation.x = Math.PI / 2;
  put(door, cyl(1.55, 1.55, 0.45, 40), mat('#5B3FA8', 0.6), 0, 0, 0.02).rotation.x = Math.PI / 2;
  put(door, new THREE.TorusGeometry(1.55, 0.08, 10, 40), mat('#FFD84D', 0.3, '#7A5233'), 0, 0, 0.25);
  put(door, sphere(0.12, 10, 8), mat('#FFD84D', 0.3), 0.9, 0, 0.3);
  const on = mat('#FFD84D', 0.25, '#7A5233'), off = mat('#2F3B52', 0.9), slot = cyl(0.2, 0.2, 0.08, 14);
  for (let i = 0; i < ALL_COINS; i++) {
    const a = Math.PI / 2 - (i / ALL_COINS) * Math.PI * 2;
    const m = put(door, slot, i < coins ? on : off, Math.cos(a) * 1.95, Math.sin(a) * 1.95, 0.22);
    m.rotation.x = Math.PI / 2;
    m.scale.setScalar(0.8);
  }
  door.position.y = 2.45;
  const g = new THREE.Group();
  g.scale.setScalar(0.82);
  if (opened) {
    // Rolled aside, with the warm light coming out
    door.position.x = 2.7; door.rotation.z = -1.2; door.scale.setScalar(0.9);
    put(g, cyl(2.3, 2.4, 0.3, 40), mat('#B9AE9A', 0.85), -0.9, 2.45, -0.3).rotation.x = Math.PI / 2;
    put(g, cyl(1.9, 1.9, 0.34, 40), mat('#F5A524', 0.9, '#B5523B'), -0.9, 2.45, -0.28).rotation.x = Math.PI / 2;
    const c = crumpetModel(); c.group.position.set(-0.9, 0.55, 0.1); c.group.scale.setScalar(2.3); g.add(c.group);
  }
  g.add(door);
  return g;
}

/** Book 2: teal cloth, a ribbon, and somebody small keeping the place. */
function closedBook(): THREE.Group {
  const g = new THREE.Group(), cloth = mat('#2EC4B6', 0.85);
  put(g, rbox(3, 0.12, 2.1, 0.05), cloth, 0, -0.2, 0);
  put(g, rbox(2.8, 0.3, 1.95, 0.05), mat('#FFF8EC', 0.95), 0.05, 0, 0);
  put(g, rbox(3, 0.12, 2.1, 0.05), cloth, 0, 0.2, 0);
  put(g, rbox(0.14, 0.5, 2.1, 0.05), cloth, -1.46, 0, 0);
  put(g, rbox(0.24, 0.55, 2.2, 0.04), mat('#FFD84D', 0.6), 0.75, 0, 0);
  for (const s of [-1, 1]) put(g, sphere(0.2, 10, 8), mat('#FFD84D', 0.6), 0.75 + 0.2 * s, 0.34, 0).scale.set(1.2, 0.5, 0.7);
  const two = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.1), new THREE.MeshBasicMaterial({ transparent: true, map: picture(128, 128, (x) => { x.fillStyle = '#FFF8EC'; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.fillStyle = '#23324A'; x.font = '700 92px Fredoka, ui-rounded, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('2', 64, 70); }) }));
  two.rotation.x = -Math.PI / 2; two.position.set(-0.4, 0.27, 0);
  g.add(two);
  const c = crumpetModel(false); c.group.position.set(1.35, 0.02, -0.5); c.group.scale.setScalar(1.1); g.add(c.group);
  g.rotation.y = 0.14;
  const out = new THREE.Group(); out.add(g);
  return out;
}

/** Is a world waiting for the one before it to be finished? */
export const worldWaiting = (prog: BobbinProgress, n: number): boolean => n > 1 && !prog.worlds[n - 1]?.done;

export function mapBook(scene: THREE.Scene, prog: BobbinProgress, path: string[], start: 0 | 1, hunt = false): MapBook {
  const spots: Record<string, [number, number]> = Object.assign({}, ...WORLDS.map((w) => w.spots));
  const have = totals(prog).coins;

  // The table, the cover and the spine
  put(scene, rbox(60, 0.5, 40, 0.2), mat('#D9A066', 0.9), 0, -0.55, 0);
  put(scene, rbox(23.2, 0.3, 9.4, 0.15), mat(tinted(PAL.teal, 'black', 0.3), 0.7), 0, -0.2, 0.2);
  put(scene, cyl(0.16, 0.16, 8.8, 10), mat('#D9C9A8', 0.9), 0, 0.02, 0.2).rotation.x = Math.PI / 2;
  put(scene, rbox(0.3, 0.04, 2.4, 0.02), mat('#E5484D', 0.6), 0.6, 0.18, 4.6);

  // Each half of each spread turns on the spine as one piece, with its paint, path and pop-ups on it
  const paper = mat('#FFF8EC', 0.95), pageGeo = rbox(11, 0.22, 8.8, 0.08);
  const halves = [0, 1].map(() => [0, 1].map((side) => {
    const g = new THREE.Group(), s = side ? 1 : -1;
    put(g, pageGeo, paper, 5.55 * s, 0.05, 0.2).rotation.z = -0.035 * s;
    scene.add(g);
    return g;
  }));
  const half = (spread: number, x: number) => halves[spread][x < 0 ? 0 : 1];

  // Painted meadow and woods
  const wash = (n: number, c: string) => mat(bridgeOpen(prog, n) ? tinted(c, PAL.paper, 0.65) : PAL.ivory, 0.95);
  put(halves[0][0], cyl(4.6, 4.6, 0.02, 40), wash(1, PAL.grass), -5.5, 0.175, 0.3);
  put(halves[0][1], cyl(4.4, 4.4, 0.02, 40), wash(2, PAL.leaf), 6, 0.17, 0.1);
  halves[0].forEach((g, side) => { const m = g.children[1]; m.rotation.z = side ? -0.035 : 0.035; m.scale.set(side ? 1 : 1.1, 1, side ? 0.88 : 0.85); });
  // The village and the mountain, grey until Whistlewood is finished
  const shut = !prog.worlds[2].done;
  [(x: CanvasRenderingContext2D) => paintVillage(x, Object.keys(LANTERNS_IN).map((id) => (prog.lanterns[id] ?? 0) >= LANTERNS_IN[id])), paintPeak].forEach((draw, side) => {
    const map = picture(1024, 800, (x) => { draw(x); if (shut) { x.globalAlpha = 0.72; x.fillStyle = '#CBD5E1'; x.fillRect(0, 0, 1024, 800); } });
    const page = new THREE.Mesh(new THREE.PlaneGeometry(10.5, 8.3), new THREE.MeshStandardMaterial({ map, roughness: 0.95 }));
    const s = side ? 1 : -1;
    page.rotation.set(-Math.PI / 2, 0.035 * s, 0);
    page.position.set(5.55 * s, 0.18, 0.2);
    page.receiveShadow = true;
    halves[1][side].add(page);
  });

  const labels: THREE.Object3D[][] = [[], []];
  const label = (spread: number, sp: THREE.Sprite, x: number, y: number, z: number) => { sp.position.set(x, y, z); half(spread, x).add(sp); labels[spread].push(sp); };

  // Dotted paths, walked and still to walk
  const dotGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.03, 10), dotOn = mat('#A86B3C', 0.8), dotOff = mat('#D9C9A8', 0.9);
  const dots = (spread: number, [ax, az]: [number, number], [bx, bz]: [number, number], open: boolean) => {
    const n = Math.floor(Math.hypot(bx - ax, bz - az) / 0.4);
    for (let k = 1; k < n; k++) { const x = ax + (bx - ax) * (k / n); put(half(spread, x), dotGeo, open ? dotOn : dotOff, x, 0.2, az + (bz - az) * (k / n), false); }
  };
  for (let i = 0; i < path.length - 1; i++) if (spreadOf(path[i]) === spreadOf(path[i + 1])) dots(spreadOf(path[i]), spots[path[i]], spots[path[i + 1]], isOpen(prog, path[i + 1]));

  const pops: { g: THREE.Group; spread: number; open: boolean; delay: number }[] = [];
  const pop = (g: THREE.Group, spread: number, x: number, z: number, open: boolean, n: number) => {
    g.position.set(x, 0.22, z);
    g.rotation.x = -Math.PI / 2;
    half(spread, x).add(g);
    pops.push({ g, spread, open, delay: 0.25 + n * 0.12 });
  };
  const taps: THREE.Object3D[][] = [[], []], pulses: THREE.Sprite[] = [];
  const hitMat = new THREE.MeshBasicMaterial({ visible: false }), hitGeo = cyl(1.1, 1.1, 2, 10), discGeo = cyl(0.72, 0.72, 0.08, 28);
  const tap = (spread: number, x: number, z: number, what: MapHit) => { const m = put(half(spread, x), hitGeo, hitMat, x, 1, z, false); m.userData.hit = what; taps[spread].push(m); };

  // A spot for every level, folding up one after another
  path.forEach((id, i) => {
    const [x, z] = spots[id], spread = spreadOf(id), open = isOpen(prog, id), lp = levelProg(prog, id);
    put(half(spread, x), discGeo, mat(lp.done ? '#FFD84D' : open ? '#2EC4B6' : '#CBD5E1', 0.6), x, 0.2, z);
    const g = popUp(id);
    g.visible = open;
    pop(g, spread, x, z, open, i);
    label(spread, badge(String(levelInfo(id)!.n || '★'), open ? (lp.done ? '#FFD84D' : '#FFFFFF') : '#CBD5E1'), x + 0.75, 0.9, z + 0.6);
    if (LANTERNS_IN[id] && open) label(spread, lampSign((prog.lanterns[id] ?? 0) >= LANTERNS_IN[id]), x - 0.8, 0.75, z + 0.6);
    if (hunt && open && lp.coins.some((c) => !c)) { const c = coinSign(); label(spread, c, x, 2.1, z + 0.4); pulses.push(c); }
    if (lp.done) label(spread, starSlots(levelStars(lp, FINDS[id])), x, 0.42, z + 1.05);
    tap(spread, x, z, { i });
  });
  // Worlds that have a page but no levels yet: a card with a question mark at each spot
  for (const w of COMING) {
    w.spots.forEach(([x, z], i) => {
      put(half(w.spread, x), discGeo, mat('#CBD5E1', 0.7), x, 0.2, z);
      const card = new THREE.Group();
      put(card, rbox(0.95, 1.15, 0.08, 0.06), mat('#94A3B8', 0.8), 0, 0.6, 0);
      put(card, rbox(0.78, 0.98, 0.09, 0.05), mat('#CBD5E1', 0.8), 0, 0.6, 0.01);
      const q = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.9), new THREE.MeshBasicMaterial({ transparent: true, map: picture(112, 144, (c) => { c.fillStyle = '#23324A'; c.font = '700 110px Fredoka, ui-rounded, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('?', 56, 78); }) }));
      q.position.set(0, 0.6, 0.07);
      card.add(q);
      pop(card, w.spread, x, z, true, i);
      tap(w.spread, x, z, { world: w.n });
      if (i) dots(w.spread, w.spots[i - 1], w.spots[i], false);
    });
  }

  // The bridges between the worlds: each folds up when there are enough Dragon Coins, beside its sign
  for (const [n, spread, x, z] of [[2, 0, 1.2, 3.2], [3, 0, 9.3, 0.9], [4, 1, 0.1, 3.0]] as const) {
    const b = bridgeModel();
    b.scale.setScalar(n === 3 ? 0.62 : 0.85);
    pop(b, spread, x, z, bridgeOpen(prog, n), path.length);
    label(spread, gateSign(gateOf(n), have), x, n === 3 ? 1.5 : 1.75, z - 0.6);
    tap(spread, x, z, { world: n });
  }
  pop(moonscaleDoor(have, prog.door.opened), 1, 5.4, -2.3, true, 3);

  // When the story is over there is another book on the table, still shut
  let book2: THREE.Group | null = null, wob = 0;
  if (prog.door.opened) {
    book2 = closedBook();
    book2.position.set(-2.6, 0, 6.7);
    scene.add(book2);
    const m = put(book2, cyl(1.6, 1.6, 1.6, 10), hitMat, 0, 0.5, 0, false); m.userData.hit = { book2: true } satisfies MapHit;
    taps[0].push(m); taps[1].push(m);
  }

  let spread = start, turn: { to: 0 | 1; t: number } | null = null, risen = 0;
  const show = () => halves.forEach((h2, k) => h2.forEach((g) => { g.visible = k === spread; g.rotation.z = 0; g.position.y = 0; }));
  const names = (on: boolean) => labels.forEach((l) => l.forEach((o) => { o.visible = on; }));
  show();

  const book: MapBook = {
    get spread() { return spread; },
    get turning() { return !!turn; },
    hits: () => (turn ? [] : taps[spread]),
    spot: (id) => spots[id],
    onTurned() {},
    get book2() { return book2; },
    wobble() { wob = 1; },
    turn(to) {
      if (turn || to === spread) return false;
      turn = { to, t: 0 };
      names(false);
      return true;
    },
    update(dt, time) {
      risen += dt;
      if (book2) { wob = Math.max(0, wob - dt); book2.rotation.z = Math.sin(time * 26) * 0.09 * wob; book2.position.y = Math.abs(Math.sin(time * 13)) * 0.18 * wob; }
      for (const c of pulses) c.scale.setScalar(isCalm() ? 0.8 : 0.8 + Math.sin(time * 4) * 0.12);
      for (const p of pops) {
        if (p.spread !== spread && !turn) continue;
        const goal = p.open && !turn ? 0 : -Math.PI / 2 + 0.02;
        const k = turn ? Math.min(1, dt * 14) : risen > p.delay ? Math.min(1, dt * 7) : 0;
        p.g.rotation.x += (goal - p.g.rotation.x) * k;
        const sails = p.g.userData.sails as THREE.Object3D | undefined;
        if (sails) sails.rotation.z = -time * 1.4;
      }
      if (!turn) return;
      turn.t += dt;
      const k = Math.min(1, Math.max(0, (turn.t - FOLD) / TURN));
      if (k <= 0) return;
      // Forwards, the right page lifts over to the left; backwards, the other way
      const on = turn.to > spread, lift = (on ? 1 : 0) as Side, land = (1 - lift) as Side;
      const angle = smooth(k) * Math.PI, dir = on ? 1 : -1;
      const old = halves[spread], next = halves[turn.to];
      next[lift].visible = true;
      old[lift].visible = angle < Math.PI / 2;
      old[lift].rotation.z = dir * angle; old[lift].position.y = 0.12;
      next[land].visible = angle >= Math.PI / 2;
      next[land].rotation.z = dir * (angle - Math.PI); next[land].position.y = 0.12;
      if (k >= 1) { spread = turn.to; turn = null; risen = 0; show(); names(true); book.onTurned(); }
    },
  };
  return book;
}

/** The spread to open the map on: the one Bobbin is standing on. */
export const startSpread = (prog: BobbinProgress): 0 | 1 => (mapPath().includes(prog.at) ? spreadOf(prog.at) : 0);
