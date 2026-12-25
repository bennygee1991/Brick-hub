/**
 * Bobbin and the Moonscale Door: a side-scroller in a pop-up storybook.
 * Bobbin the mouse runs, glides on a teal scarf and bonks baddies with a
 * thimble helmet, collecting Buttons, Dragon Coins and Story Pages on the
 * way to Goose Gate. Hearts only send Bobbin back to the last spool: there
 * are no lives to lose.
 *
 * Screens: the storybook map, Mrs Thimbleby's shop, the storybook, and a level.
 */
import * as THREE from 'three';
import { pickRay } from '../../core/bake';
import { sfx, type Sfx } from '../../core/audio';
import { createStage } from '../../core/engine';
import type { GameContext, GameModule } from '../../core/game';
import { input } from '../../core/input';
import { setMusic } from '../../core/music';
import { addScore } from '../../core/rewards';
import { commit } from '../../core/state';
import { fmtClock, runTimer, type RunTimer } from '../../core/timing';
import { town } from '../../core/town';
import type { Profile } from '../../core/types';
import { child, progressFor, touchProgress } from '../../family/family';
import { currentStage, pickSkill, record } from '../../homework/adaptive';
import { ROCKET, seeded, YEAR3, type Question } from '../../homework/questions';
import { hush, speak } from '../../homework/speech';
import { PAL } from '../../core/palette';
import { visualSvg } from '../../homework/visuals';
import { cyl, mat, put, rbox, sphere } from '../../hub/toy';
import { button, h, toast } from '../../ui/dom';
import { touchControls } from '../../ui/touchControls';
import { levelInfo, loadLevel, type LevelData } from './levels';
import { popUp } from './mapPops';
import { bobbinModel, cluePicture } from './models';
import { OUTFITS, outfitById, type Outfit, type OutfitId } from './outfits';
import { profileFor, type BobbinProfile } from './profiles';
import { ALL_COINS, bridgeOpen, isOpen, levelProg, mapPath, nextOnPath, progress, totals, type BobbinProgress } from './progress';
import { levelStars, shopButtons, townCoins } from './rewards';
import { Sim, type SimEvent, type SimInput } from './sim';
import { finaleCards, FOUND, INTRO, PAGE_ORDER, PAGES, storyCards, WELCOME, type Card } from './story';
import { createView, type View } from './view';
import { FINDS, WORLDS, worldOfLevel } from './worlds';

// ---------------------------------------------------------------- little pictures

const svg = (b: string, vb = '0 0 64 64') => `<svg viewBox="${vb}" class="icon" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
export const BUTTON_ICON = svg(`<circle cx="32" cy="32" r="26" fill="#F2729B" stroke="#E86A8A" stroke-width="4"/><circle cx="32" cy="32" r="17" fill="none" stroke="#F7A8B8" stroke-width="3"/><circle cx="26" cy="26" r="4" fill="#E86A8A"/><circle cx="38" cy="26" r="4" fill="#E86A8A"/><circle cx="26" cy="38" r="4" fill="#E86A8A"/><circle cx="38" cy="38" r="4" fill="#E86A8A"/>`);
export const MOON_COIN = (on = true) => svg(`<circle cx="32" cy="32" r="27" fill="${on ? '#FFD84D' : '#CBD5E1'}" stroke="${on ? '#F5A524' : '#CBD5E1'}" stroke-width="5"/><path d="M38 14a18 18 0 1 0 0 36a14 14 0 1 1 0-36z" fill="${on ? '#F5A524' : '#CBD5E1'}"/><path d="M44 24l2 4 4 1-3 3 1 4-4-2-4 2 1-4-3-3 4-1z" fill="${on ? '#FFF1A8' : '#FFFFFF'}"/>`);
export const PAGE_ICON = (on = true) => svg(`<path d="M12 10h30l10 10v34H12z" fill="${on ? '#FFF8EC' : '#CBD5E1'}" stroke="${on ? '#A86B3C' : '#CBD5E1'}" stroke-width="4" stroke-linejoin="round"/><path d="M42 10v10h10" fill="none" stroke="${on ? '#A86B3C' : '#CBD5E1'}" stroke-width="4"/><path d="M20 30h22M20 38h22M20 46h14" stroke="${on ? '#2EC4B6' : '#CBD5E1'}" stroke-width="4" stroke-linecap="round"/>`);
const HEART = (on: boolean) => svg(`<path d="M32 54C14 41 6 32 6 21a12 12 0 0 1 26-6 12 12 0 0 1 26 6c0 11-8 20-26 33z" fill="${on ? '#F2729B' : '#CBD5E1'}" stroke="${on ? '#E86A8A' : '#CBD5E1'}" stroke-width="4"/>`);
const PAUSE_ICON = svg(`<rect x="16" y="12" width="11" height="40" rx="4" fill="#23324A"/><rect x="37" y="12" width="11" height="40" rx="4" fill="#23324A"/>`);
const THIMBLE_ICON = svg(`<path d="M14 54V28a18 18 0 0 1 36 0v26z" fill="#CBD5E1" stroke="#23324A" stroke-width="4" stroke-linejoin="round"/><rect x="10" y="50" width="44" height="8" rx="4" fill="#94A3B8" stroke="#23324A" stroke-width="4"/>${[20, 28, 36, 44].flatMap((x) => [20, 30, 40].map((y) => `<circle cx="${x}" cy="${y}" r="2.4" fill="#94A3B8"/>`)).join('')}`);
const ACTION_BTN = svg(`<path d="M20 52V30a12 12 0 0 1 24 0v22z" fill="#FFFFFF"/><rect x="16" y="48" width="32" height="8" rx="4" fill="#FFFFFF"/><path d="M32 6v10M18 12l5 7M46 12l-5 7" stroke="#FFFFFF" stroke-width="5" stroke-linecap="round"/>`);
const DOOR_BTN = svg(`<path d="M14 58V30a18 18 0 0 1 36 0v28z" fill="#FFFFFF"/><circle cx="42" cy="40" r="3.5" fill="#F5A524"/>`);
const SEED_BTN = svg(`<ellipse cx="32" cy="40" rx="12" ry="15" fill="#FFFFFF"/><path d="M32 24c0-10 8-16 16-14-2 8-8 12-16 14zM32 24c0-8-6-12-12-12 0 6 4 10 12 12" fill="#FFFFFF"/>`);
const WISP_ICON = svg(`<circle cx="32" cy="32" r="26" fill="#FFF1A8" opacity=".55"/><circle cx="32" cy="32" r="14" fill="#FFD84D"/><ellipse cx="22" cy="20" rx="9" ry="5" fill="#FFFFFF" opacity=".85" transform="rotate(-30 22 20)"/><ellipse cx="42" cy="20" rx="9" ry="5" fill="#FFFFFF" opacity=".85" transform="rotate(30 42 20)"/><circle cx="28" cy="32" r="2.5" fill="#23324A"/><circle cx="36" cy="32" r="2.5" fill="#23324A"/>`);
const BRIDGE_ICON = svg(`<path d="M4 44q28-30 56 0" fill="none" stroke="#D9A066" stroke-width="8" stroke-linecap="round"/><path d="M10 38v16M54 38v16M22 28v26M42 28v26" stroke="#7A5233" stroke-width="5" stroke-linecap="round"/><path d="M2 56h60" stroke="#7DD3FC" stroke-width="6" stroke-linecap="round"/>`);
const PLANK = svg(`<rect x="4" y="22" width="56" height="20" rx="5" fill="#D9A066" stroke="#7A5233" stroke-width="4"/><circle cx="12" cy="32" r="3" fill="#7A5233"/><circle cx="52" cy="32" r="3" fill="#7A5233"/>`);

/** Bobbin's face in an outfit, for the shop. */
export function outfitPicture(o: Outfit): string {
  const stripes = o.scarf.map((c, i) => `<rect x="${14 + i * (52 / o.scarf.length)}" y="62" width="${52 / o.scarf.length + 0.5}" height="10" fill="${c}"/>`).join('');
  const topper = o.topper === 'leaf' ? '<path d="M40 8c6-6 14-4 16 0-6 4-12 4-16 0z" fill="#5DB143"/>'
    : o.topper === 'stalk' ? '<rect x="38" y="4" width="5" height="10" rx="2" fill="#A86B3C"/>'
      : o.topper === 'star' ? '<path d="M40 1l3 6 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#FFD84D" stroke="#F5A524" stroke-width="1.5"/>'
        : o.topper === 'feather' ? '<path d="M44 14c4-10 12-12 16-12-2 6-8 12-16 12z" fill="#2F3B52"/>' : '';
  const dimples = [30, 38, 46, 54].flatMap((x) => [20, 27].map((y) => `<circle cx="${x - 2}" cy="${y}" r="1.8" fill="${o.dimple}"/>`)).join('');
  return svg(`
    <circle cx="20" cy="30" r="11" fill="#B08968"/><circle cx="20" cy="30" r="6" fill="#F7A8B8"/>
    <circle cx="60" cy="30" r="11" fill="#B08968"/><circle cx="60" cy="30" r="6" fill="#F7A8B8"/>
    <ellipse cx="40" cy="46" rx="20" ry="18" fill="#B08968"/>
    <ellipse cx="40" cy="54" rx="11" ry="8" fill="#FFF1DC"/>
    <circle cx="33" cy="45" r="3" fill="#23324A"/><circle cx="47" cy="45" r="3" fill="#23324A"/>
    <circle cx="34" cy="44" r="1" fill="#FFFFFF"/><circle cx="48" cy="44" r="1" fill="#FFFFFF"/>
    <ellipse cx="40" cy="52" rx="3.2" ry="2.4" fill="#E86A8A"/>
    <path d="M24 32V24a16 13 0 0 1 32 0v8z" fill="${o.thimble}" stroke="#23324A" stroke-width="2"/>
    <rect x="22" y="30" width="36" height="5" rx="2.5" fill="${o.thimble}" stroke="#23324A" stroke-width="2"/>
    ${dimples}${topper}
    <g clip-path="inset(0 round 4px)">${stripes}</g>
    <rect x="14" y="62" width="52" height="10" rx="4" fill="none" stroke="#23324A" stroke-width="2"/>
    <path d="M54 70l6 8h-8l-2-8z" fill="${o.scarf[0]}" stroke="#23324A" stroke-width="2"/>`, '0 0 80 80');
}

const iconSpan = (markup: string | HTMLElement, size = 34) => {
  const s = h('span', { class: 'ds-ic', style: `width:${size}px;height:${size}px` });
  if (typeof markup === 'string') s.innerHTML = markup; else s.append(markup);
  return s;
};

// ---------------------------------------------------------------- session

interface Session {
  root: HTMLElement;
  player: Profile;
  ctx: GameContext;
  prog: BobbinProgress;
  prof: BobbinProfile;
  offs: (() => void)[];
  /** Things to remove when leaving the current screen. */
  screen: (() => void)[];
}

let S: Session | null = null;

function clearScreen(s: Session) {
  s.screen.splice(0).reverse().forEach((f) => f());
  hush();
  input.reset();
}

const isTest = () => typeof location !== 'undefined' && location.search.includes('test');

// ---------------------------------------------------------------- the storybook map

/** The number on a map spot: a hidden level is a star, and each world counts from 1. */
const mapNum = (id: string) => String(levelInfo(id)!.n || '★');
/** Bobbin's spots on the map, from every world on it. */
const SPOT: Record<string, [number, number]> = Object.assign({}, ...WORLDS.map((w) => w.spots));

/** Three little stars under a finished spot: the ones earned are filled. */
function starSlots(n: number): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = 192; c.height = 64;
  const x = c.getContext('2d')!;
  for (let i = 0; i < 3; i++) {
    x.beginPath();
    for (let k = 0; k < 10; k++) { const a = -Math.PI / 2 + (k * Math.PI) / 5, r = k % 2 ? 13 : 27; x.lineTo(32 + i * 64 + Math.cos(a) * r, 34 + Math.sin(a) * r); }
    x.closePath(); x.lineJoin = 'round'; x.lineWidth = 7;
    x.fillStyle = i < n ? '#FFD84D' : '#FFF8EC'; x.strokeStyle = i < n ? '#F5A524' : '#CBD5E1';
    x.stroke(); x.fill();
  }
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map, depthTest: false }));
  sp.scale.set(1.5, 0.5, 1);
  sp.renderOrder = 5;
  return sp;
}

function numberSprite(text: string, colour: string): THREE.Sprite {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  x.fillStyle = colour; x.strokeStyle = '#23324A'; x.lineWidth = 8;
  x.beginPath(); x.arc(64, 64, 52, 0, Math.PI * 2); x.fill(); x.stroke();
  x.fillStyle = '#23324A'; x.font = '700 56px Fredoka, ui-rounded, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(text, 64, 68);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthTest: false }));
  sp.scale.setScalar(0.75);
  sp.renderOrder = 5;
  return sp;
}

/** A palette colour washed towards another, like thin paint on the page. */
const tinted = (a: string, b: string, k: number) => `#${new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString()}`;

function openMap() {
  const s = S!;
  clearScreen(s);
  setMusic('bobbin');
  const prog = s.prog;
  const path = mapPath().filter((id) => !levelInfo(id)!.hidden || prog.found[id]);
  if (!path.includes(prog.at) || !isOpen(prog, prog.at)) prog.at = path[0];
  let at = path.indexOf(prog.at);
  const tt = totals(prog);

  const holder = h('div', { class: 'bb-stage' });
  s.root.append(holder);
  const stage = createStage(holder, { sky: '#FFF4DC', fov: 40 });
  const { scene, camera } = stage;
  s.screen.push(() => { stage.dispose(); holder.remove(); });
  const fitCamera = () => {
    // Keep the whole open book in view, whatever the screen shape
    const back = Math.max(21.5, 31.5 / Math.max(0.9, camera.aspect));
    camera.position.set(0, back * 0.78, back * 0.62);
    camera.lookAt(0, 0, 0.9);
  };
  fitCamera();
  stage.sun.position.set(-6, 16, 10);

  // The table and the open book
  put(scene, rbox(60, 0.5, 40, 0.2), mat('#D9A066', 0.9), 0, -0.55, 0);
  put(scene, rbox(23.2, 0.3, 9.4, 0.15), mat(tinted(PAL.teal, 'black', 0.3), 0.7), 0, -0.2, 0.2);
  const paper = mat('#FFF8EC', 0.95);
  const leftPage = put(scene, rbox(11, 0.22, 8.8, 0.08), paper, -5.55, 0.05, 0.2); leftPage.rotation.z = 0.035;
  const rightPage = put(scene, rbox(11, 0.22, 8.8, 0.08), paper, 5.55, 0.05, 0.2); rightPage.rotation.z = -0.035;
  put(scene, cyl(0.16, 0.16, 8.8, 10), mat('#D9C9A8', 0.9), 0, 0.02, 0.2).rotation.x = Math.PI / 2;
  // A ribbon bookmark
  put(scene, rbox(0.3, 0.04, 2.4, 0.02), mat('#E5484D', 0.6), 0.6, 0.18, 4.6);
  // Painted meadow on the left page
  put(scene, cyl(4.6, 4.6, 0.02, 40), mat(tinted(PAL.grass, PAL.paper, 0.65), 0.95), -5.5, 0.18, 0.3).scale.set(1.1, 1, 0.85);

  // Painted woods on the right page, past the bridge
  const woods = put(scene, cyl(2.2, 2.2, 0.02, 40), mat(bridgeOpen(prog, 2) ? tinted(PAL.leaf, PAL.paper, 0.65) : PAL.ivory, 0.95), 9.1, 0.18, -0.3);
  woods.scale.set(0.85, 1, 1.9);

  // Dotted path
  const dotGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.03, 10);
  const dotOn = mat('#A86B3C', 0.8), dotOff = mat('#D9C9A8', 0.9);
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, az] = SPOT[path[i]], [bx, bz] = SPOT[path[i + 1]];
    const n = Math.floor(Math.hypot(bx - ax, bz - az) / 0.4);
    const open = isOpen(prog, path[i + 1]);
    for (let k = 1; k < n; k++) put(scene, dotGeo, open ? dotOn : dotOff, ax + (bx - ax) * (k / n), 0.2, az + (bz - az) * (k / n), false);
  }

  // The pop-up spots, folding up one after another
  const pops: { g: THREE.Group; open: boolean; delay: number }[] = [];
  const hits: THREE.Mesh[] = [];
  const hitMat = new THREE.MeshBasicMaterial({ visible: false });
  path.forEach((id, i) => {
    const [x, z] = SPOT[id];
    const open = isOpen(prog, id);
    const lp = levelProg(prog, id), done = lp.done;
    put(scene, cyl(0.72, 0.72, 0.08, 28), mat(done ? '#FFD84D' : open ? '#2EC4B6' : '#CBD5E1', 0.6), x, 0.2, z);
    const g = popUp(id);
    g.position.set(x, 0.22, z);
    g.rotation.x = -Math.PI / 2;
    g.visible = open;
    scene.add(g);
    pops.push({ g, open, delay: 0.25 + i * 0.18 });
    const num = numberSprite(mapNum(id), open ? (done ? '#FFD84D' : '#FFFFFF') : '#CBD5E1');
    num.position.set(x + 0.75, 0.9, z + 0.6);
    scene.add(num);
    if (done) { const st = starSlots(levelStars(lp, FINDS[id])); st.position.set(x, 0.42, z + 1.05); scene.add(st); }
    const hit = put(scene, cyl(1.1, 1.1, 2, 10), hitMat, x, 1, z, false);
    hit.userData.i = i;
    hits.push(hit);
  });

  // Moonscale Door on the right page: a slot for every Dragon Coin
  const door = new THREE.Group();
  put(door, cyl(2.3, 2.4, 0.4, 40), mat('#B9AE9A', 0.85), 0, 0, 0).rotation.x = Math.PI / 2;
  put(door, cyl(1.55, 1.55, 0.45, 40), mat('#5B3FA8', 0.6), 0, 0, 0.02).rotation.x = Math.PI / 2;
  put(door, new THREE.TorusGeometry(1.55, 0.08, 10, 40), mat('#FFD84D', 0.3, '#7A5233'), 0, 0, 0.25);
  put(door, sphere(0.12, 10, 8), mat('#FFD84D', 0.3), 0.9, 0, 0.3);
  for (let i = 0; i < ALL_COINS; i++) {
    const a = Math.PI / 2 - (i / ALL_COINS) * Math.PI * 2;
    const on = i < tt.coins;
    const m = put(door, cyl(0.2, 0.2, 0.08, 14), on ? mat('#FFD84D', 0.25, '#7A5233') : mat('#2F3B52', 0.9), Math.cos(a) * 1.95, Math.sin(a) * 1.95, 0.22);
    m.rotation.x = Math.PI / 2;
    m.scale.setScalar(0.8);
  }
  const doorPivot = new THREE.Group();
  door.position.set(0, 2.45, 0);
  doorPivot.add(door);
  doorPivot.position.set(5.4, 0.2, -0.9);
  doorPivot.rotation.x = -Math.PI / 2;
  scene.add(doorPivot);
  pops.push({ g: doorPivot, open: true, delay: 0.3 + path.length * 0.18 });
  // The bridge to the next world: it pops up once there are enough Dragon Coins
  const bridge = new THREE.Group();
  const plankMat = mat('#D9A066', 0.8);
  for (let i = 0; i < 8; i++) {
    const a = Math.PI * ((i + 0.5) / 8);
    const p = put(bridge, rbox(0.46, 0.12, 1.2, 0.04), plankMat, -1.9 * Math.cos(a), 0.9 * Math.sin(a) + 0.12, 0);
    p.rotation.z = Math.atan2(0.9 * Math.cos(a), 1.9 * Math.sin(a));
  }
  put(bridge, rbox(0.12, 1, 0.12, 0.03), plankMat, -2, 0.5, 0.6);
  put(bridge, rbox(0.12, 1, 0.12, 0.03), plankMat, 2, 0.5, 0.6);
  bridge.position.set(5.4, 0.22, 2.9);
  bridge.rotation.x = -Math.PI / 2;
  scene.add(bridge);
  pops.push({ g: bridge, open: bridgeOpen(prog, 2), delay: 0.5 + path.length * 0.18 });

  // Bobbin on the map
  const bob = bobbinModel(outfitById(prog.outfit));
  bob.group.scale.setScalar(1.25);
  scene.add(bob.group);
  const place = (i: number) => { const [x, z] = SPOT[path[i]]; bob.group.position.set(x, 0.26, z + 0.15); };
  place(at);
  let walk: { from: number; to: number; t: number } | null = null;
  let facing: 1 | -1 = 1;
  let target = -1;

  // HUD
  const top = h('div', { class: 'topbar ds-top bb-top' });
  const home = button({ icon: 'pause', aria: 'Pause', colour: 'white', round: true, onClick: () => s.ctx.menu() });
  s.ctx.setMenuExtras(null);
  const title = h('div', { class: 'pill ds-title' });
  top.append(home, title, h('div', { class: 'spacer' }),
    h('div', { class: 'pill', 'aria-label': `${prog.buttons} Buttons` }, iconSpan(BUTTON_ICON, 28), String(prog.buttons)),
    h('div', { class: 'pill', 'aria-label': `Dragon Coins: ${tt.coins} of ${ALL_COINS}` }, iconSpan(MOON_COIN(), 28), `${tt.coins}/${ALL_COINS}`),
    h('div', { class: 'pill', 'aria-label': `Story Pages: ${tt.pages} of ${PAGE_ORDER.length}` }, iconSpan(PAGE_ICON(), 28), `${tt.pages}/${PAGE_ORDER.length}`));
  const over = WORLDS[1], across = bridgeOpen(prog, over.n);
  const gate = h('div', { class: 'pill bb-gate', 'aria-label': across ? `The bridge to ${over.name} is open` : `The bridge needs ${over.gate} Dragon Coins` },
    iconSpan(BRIDGE_ICON, 34), iconSpan(MOON_COIN(across), 28), across ? over.name : `${Math.min(tt.coins, over.gate)}/${over.gate}`);
  const play = button({ icon: 'play', label: 'Play', colour: 'green', big: true, onClick: () => enter() });
  play.classList.add('ds-play');
  const book = button({ icon: 'book', aria: 'Storybook', colour: 'white', round: true, onClick: () => openBook() });
  const shopBtn = h('button', { class: 'btn round white bb-shop-btn', type: 'button', 'aria-label': "Mrs Thimbleby's shop" });
  shopBtn.innerHTML = THIMBLE_ICON;
  shopBtn.addEventListener('click', () => { sfx('tap'); openShop(bob); });
  const bottom = h('div', { class: 'ds-bottom above-touch' }, book, shopBtn, play);
  s.root.append(top, gate, bottom);
  s.screen.push(() => { top.remove(); gate.remove(); bottom.remove(); });

  const describe = () => {
    const id = path[at];
    const info = levelInfo(id)!;
    const lp = levelProg(prog, id);
    const have = lp.coins.filter(Boolean).length;
    title.replaceChildren(h('b', { class: 'ds-num' }, mapNum(id)), info.name,
      ...lp.coins.map((c) => iconSpan(MOON_COIN(c), 24)));
    title.setAttribute('aria-label', `${info.name}. ${info.teaches}. Dragon Coins ${have} of ${lp.coins.length}`);
    play.setAttribute('aria-label', `Play ${info.name}`);
  };
  describe();

  const walkTo = (i: number) => {
    if (i < 0 || i >= path.length || i === at || walk) return;
    if (!isOpen(prog, path[i])) { sfx('oops'); toast(s.root, 'Finish the level before first!', 'star'); return; }
    const step = i > at ? at + 1 : at - 1;
    if (!isOpen(prog, path[step])) { sfx('oops'); return; }
    walk = { from: at, to: step, t: 0 };
    target = step === i ? -1 : i;
    sfx('tap');
  };
  let enterAfter = false;
  const enter = () => {
    if (walk) { enterAfter = true; return; }
    if (!isOpen(prog, path[at])) return;
    sfx('go');
    const id = path[at], w = worldOfLevel(id)!;
    if (id === w.levels[0] && WELCOME[w.n] && !prog.worlds[w.n].seenWelcome) {
      // Over the bridge for the first time: a little welcome
      prog.worlds[w.n].seenWelcome = true; commit();
      s.screen.push(storyCards(s.root, WELCOME[w.n], () => void openLevel(id)));
      return;
    }
    void openLevel(path[at]);
  };

  const ray = pickRay();
  const onDown = (e: PointerEvent) => {
    const r = stage.renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = ray.intersectObjects(hits)[0];
    if (!hit) return;
    const i = hit.object.userData.i as number;
    if (i === at && !walk) enter(); else walkTo(i);
  };
  stage.renderer.domElement.addEventListener('pointerdown', onDown);

  let prevX = 0, time = 0, panelWas = false;
  stage.onFrame((dtRaw) => {
    const dt = Math.max(0, dtRaw);
    time += dt;
    fitCamera();
    input.update();
    const mx = input.move.x;
    // A key that closed a panel (Escape) must not also act on the map
    const panelOpen = !!document.querySelector('.panel');
    if (!panelOpen && !panelWas) {
      if (mx > 0.5 && prevX <= 0.5) walkTo(at + 1);
      if (mx < -0.5 && prevX >= -0.5) walkTo(at - 1);
      if (input.pressed('a')) enter();
      if (input.pressed('pause')) { s.ctx.menu(); return; }
    }
    panelWas = panelOpen;
    prevX = mx;
    // Pop-ups fold up from the page
    for (const p of pops) {
      const goal = p.open ? 0 : -Math.PI / 2 + 0.02;
      const k = time > p.delay ? Math.min(1, dt * 7) : 0;
      p.g.rotation.x += (goal - p.g.rotation.x) * k;
      const sails = p.g.userData.sails as THREE.Object3D | undefined;
      if (sails) sails.rotation.z = -time * 1.4;
    }
    let speed = 0;
    if (walk) {
      walk.t += dt / 0.55;
      const [ax, az] = SPOT[path[walk.from]], [bx, bz] = SPOT[path[walk.to]];
      const k = Math.min(1, walk.t);
      const e = k * k * (3 - 2 * k);
      bob.group.position.set(ax + (bx - ax) * e, 0.26 + Math.abs(Math.sin(k * Math.PI * 3)) * 0.12, az + (bz - az) * e + 0.15);
      facing = bx >= ax ? 1 : -1;
      speed = 1;
      if (k >= 1) {
        at = walk.to; walk = null; prog.at = path[at]; commit(); describe(); sfx('land');
        if (target >= 0) { const t2 = target; target = -1; walkTo(t2); } else if (enterAfter) { enterAfter = false; enter(); }
      }
    }
    bob.update(dt, time, { speed, air: false, vy: 0, glide: false, scamper: false, facing, tumble: 0, flash: false, bubble: false });
    bob.group.rotation.y = walk ? 0 : Math.sin(time * 0.8) * 0.25;
  });
  stage.start();

  if (isTest()) (window as any).__bobbin = { screen: 'map', prog, openLevel, openMap, openShop: () => openShop(bob), openBook };
}

// ---------------------------------------------------------------- storybook and shop

function openBook() {
  const s = S!;
  const prog = s.prog;
  const pages = PAGE_ORDER.filter((id) => prog.levels[id]?.page).map((id) => PAGES[id]);
  if (!pages.length) { sfx('oops'); toast(s.root, 'Find Story Pages in the levels to fill the book!', 'star'); return; }
  const cards: Card[] = [INTRO[0], ...pages, ...WORLDS.filter((w) => prog.worlds[w.n].done).flatMap((w) => finaleCards(w.n, totals(prog).coins))];
  const close = storyCards(s.root, cards, () => {});
  s.screen.push(close);
}

function openShop(bob?: { setOutfit(o: Outfit): void }) {
  const s = S!;
  const prog = s.prog;
  const panel = h('div', { class: 'panel bb-shop', role: 'dialog', 'aria-label': "Mrs Thimbleby's shop" });
  const wallet = h('div', { class: 'pill' });
  const grid = h('div', { class: 'bb-outfits' });
  const close = () => { panel.remove(); window.removeEventListener('keydown', onKey); };
  const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.preventDefault(); close(); } };
  window.addEventListener('keydown', onKey);
  const draw = () => {
    wallet.replaceChildren(iconSpan(BUTTON_ICON, 30), String(prog.buttons));
    wallet.setAttribute('aria-label', `${prog.buttons} Buttons to spend`);
    grid.replaceChildren(...OUTFITS.map((o) => {
      const owned = prog.owned.includes(o.id);
      const wearing = prog.outfit === o.id;
      const card = h('button', {
        class: `bb-outfit ${wearing ? 'on' : ''} ${!owned && prog.buttons < o.price ? 'dim' : ''}`, type: 'button',
        'aria-label': `${o.name}. ${wearing ? 'Wearing it' : owned ? 'Wear it' : `${o.price} Buttons`}`,
      });
      card.innerHTML = outfitPicture(o);
      const tag = wearing ? h('span', { class: 'bb-tag on' }, iconSpan(TICK_ICON, 22), 'On')
        : owned ? h('span', { class: 'bb-tag' }, 'Wear')
          : h('span', { class: 'bb-tag' }, iconSpan(BUTTON_ICON, 22), String(o.price));
      card.append(h('b', {}, o.name), tag);
      card.addEventListener('click', () => pick(o.id));
      return card;
    }));
  };
  const pick = (id: OutfitId) => {
    const o = outfitById(id);
    if (!prog.owned.includes(id)) {
      if (prog.buttons < o.price) { sfx('oops'); speak(`You need ${o.price - prog.buttons} more Buttons for that one.`); return; }
      prog.buttons -= o.price;
      prog.owned.push(id);
      sfx('cheer');
      speak(`The ${o.name} outfit! Mrs Thimbleby says it suits you.`);
      town.report({ game: 'bobbin', event: 'outfit_bought', data: { outfit: id } }, s.player);
    } else sfx('pop');
    prog.outfit = id;
    commit();
    bob?.setOutfit(o);
    draw();
  };
  const card = h('div', { class: 'card bb-shop-card' },
    h('div', { class: 'row bb-shop-head' }, iconSpan(THIMBLE_ICON, 48), h('h2', {}, "Mrs Thimbleby's Shop"), h('div', { class: 'spacer' }), wallet),
    grid,
    h('div', { class: 'row' }, button({ icon: 'back', label: 'Back', colour: 'blue', big: true, onClick: () => { close(); openMap(); } })));
  panel.append(card);
  s.root.append(panel);
  s.screen.push(close);
  draw();
  speak('Hello, dear! Spend your Buttons on a new outfit for Bobbin.');
  (grid.querySelector('button') as HTMLButtonElement | null)?.focus({ preventScroll: true });
}
const TICK_ICON = svg(`<path d="M12 34l13 13 27-29" fill="none" stroke="#5DB143" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`);

// ---------------------------------------------------------------- the Counting Bridge

interface BridgeAsk { done: () => void }

function counting(s: Session): { mode: 'tap' } | { mode: 'question'; key: string; track: 'rocket' | 'quest' } {
  const key = s.player.child;
  const c = key ? child(key) : undefined;
  if (!key || !c) return { mode: 'tap' };
  if (c.track === 'rocket' && currentStage(progressFor(key), ROCKET) <= 2) return { mode: 'tap' };
  return { mode: 'question', key, track: c.track };
}

/** Planks to count, tapping each one: for little ones and anyone without homework. */
function tapBridge(s: Session, n: number, a: BridgeAsk) {
  const panel = h('div', { class: 'panel bb-bridge', role: 'dialog', 'aria-label': 'Count the planks' });
  let count = 0;
  const planks = Array.from({ length: n }, () => {
    const b = h('button', { class: 'bb-plank', type: 'button', 'aria-label': 'Plank' });
    b.innerHTML = PLANK;
    b.addEventListener('click', () => {
      if (b.classList.contains('on')) return;
      count++;
      b.classList.add('on');
      b.append(h('b', {}, String(count)));
      sfx('pop');
      speak(String(count));
      if (count === n) setTimeout(askHowMany, 700);
    });
    return b;
  });
  const row = h('div', { class: 'bb-planks' }, ...planks);
  const answers = h('div', { class: 'row bb-answers' });
  const askHowMany = () => {
    speak('How many planks?');
    const opts = [...new Set([n - 1, n, n + 1].filter((x) => x > 0))].sort(() => Math.random() - 0.5);
    answers.replaceChildren(...opts.map((v) => button({ label: String(v), colour: 'white', big: true, onClick: () => {
      if (v === n) {
        sfx('cheer');
        speak(`${n} planks! The bridge is ready.`);
        town.report({ game: 'bobbin', event: 'learning_answer', data: { skill: 'count-planks', right: true } }, s.player);
        panel.remove();
        a.done();
      } else { sfx('oops'); speak('Count again!'); }
    } })));
  };
  panel.append(h('div', { class: 'card bb-bridge-card' }, iconSpan(WISP_ICON, 56), h('h2', {}, 'Count the planks!'), row, answers));
  s.root.append(panel);
  S!.screen.push(() => panel.remove());
  speak('Help Bobbin build the bridge! Tap each plank and count.');
}

function questionBridge(s: Session, key: string, track: 'rocket' | 'quest', a: BridgeAsk) {
  const prog = progressFor(key);
  const skills = track === 'rocket' ? ROCKET : YEAR3;
  const rng = seeded((Date.now() & 0xffffff) ^ 0x5eed);
  let q: Question = pickSkill(prog, skills, rng).gen(rng);
  let choices = q.choices;
  if (!choices || q.input !== 'choice') {
    const n = Number(q.answer);
    if (!Number.isFinite(n)) { tapBridge(s, 5, a); return; }
    const set = new Set([n]);
    for (const d of [1, -1, 2, 10, -2, 3]) { if (set.size >= 3) break; if (n + d >= 0) set.add(n + d); }
    choices = [...set].map(String).sort(() => rng() - 0.5);
  }
  const t0 = performance.now();
  let wrong = 0;
  const panel = h('div', { class: 'panel bb-bridge', role: 'dialog', 'aria-label': 'Bridge question' });
  const pic = h('div', { class: 'bb-visual' });
  if (q.visual) pic.innerHTML = visualSvg(q.visual);
  const hint = h('p', { class: 'bb-hint' });
  const answers = h('div', { class: 'row bb-answers' });
  const btns = choices.map((c) => {
    const b = button({ label: c, colour: 'white', big: true, onClick: () => {
      const right = c === q.answer;
      if (right) {
        if (wrong === 0) record(prog, q, true, (performance.now() - t0) / 1000, { young: track === 'rocket' });
        touchProgress(key);
        town.report({ game: 'bobbin', event: 'learning_answer', data: { skill: q.skill, right: wrong === 0 } }, s.player);
        sfx('cheer');
        speak('Yes! The planks fly into place.');
        panel.remove();
        a.done();
        return;
      }
      sfx('oops');
      if (wrong === 0) { record(prog, q, false, (performance.now() - t0) / 1000, { young: track === 'rocket' }); touchProgress(key); }
      wrong++;
      b.setAttribute('disabled', '');
      if (wrong >= 2) {
        hint.textContent = q.hint ?? `It is ${q.answer}.`;
        btns.find((x) => x.textContent?.trim() === q.answer)?.classList.add('glow');
        speak(q.hint ?? `It is ${q.answer}.`);
      } else speak('Nearly! Try again.');
    } });
    return b;
  });
  answers.append(...btns);
  const say = button({ icon: 'soundOn', aria: 'Read it again', colour: 'white', round: true, onClick: () => speak(q.say) });
  panel.append(h('div', { class: 'card bb-bridge-card' },
    h('div', { class: 'row' }, iconSpan(WISP_ICON, 56), h('h2', {}, 'Build the bridge!'), say),
    q.text ? h('div', { class: 'bb-sum' }, q.text) : '', pic, answers, hint));
  s.root.append(panel);
  S!.screen.push(() => panel.remove());
  speak(q.say);
  btns[0]?.focus({ preventScroll: true });
}

// ---------------------------------------------------------------- a level

const SOUND: Partial<Record<SimEvent['t'], Sfx>> = {
  button: 'coin', coin: 'rescue', page: 'sparkle', item: 'pop', plant: 'pop', boing: 'boing', bonk: 'bonk', hurt: 'oops', tumble: 'whoosh',
  spool: 'checkpoint', secret: 'sparkle', door: 'whoosh', jump: 'jump', land: 'land', scamper: 'skid', planks: 'gear', bell: 'cheer', exit: 'cheer',
};

async function openLevel(id: string) {
  const s = S!;
  clearScreen(s);
  const info = levelInfo(id)!;
  const prog = s.prog;
  const lp = levelProg(prog, id);
  let data: LevelData;
  try { data = await loadLevel(id); } catch { toast(s.root, 'That page is stuck. Try another!', 'star'); openMap(); return; }
  if (S !== s) return;
  const sim = new Sim(data, { profile: s.prof, coinsHad: [...lp.coins], pageHad: lp.page, buttonsHad: prog.buttonsTaken[id] });
  const holder = h('div', { class: 'bb-stage' });
  s.root.append(holder);
  const view: View = createView(holder, sim, { outfit: outfitById(prog.outfit), wispTrail: s.prof.wispTrail });
  s.screen.push(() => { view.dispose(); holder.remove(); });
  setMusic(info.finale ? 'goose' : worldOfLevel(id)!.music);
  const board = `bb-${id}-time`;
  let ended = false, endT = -1;
  let vt = 0;

  // HUD
  const top = h('div', { class: 'topbar ds-top bb-top' });
  const pauseBtn = h('button', { class: 'btn white round', type: 'button', 'aria-label': 'Pause' });
  pauseBtn.innerHTML = PAUSE_ICON;
  pauseBtn.addEventListener('click', () => { sfx('tap'); pause(); });
  const heartsP = h('div', { class: 'pill bb-hearts', 'aria-label': 'Hearts' });
  const buttonsP = h('div', { class: 'pill', 'aria-label': 'Buttons' });
  const coinsP = h('div', { class: 'pill ds-scales', 'aria-label': 'Dragon Coins' });
  const pageP = h('div', { class: 'pill', 'aria-label': 'Story Page' });
  top.append(pauseBtn, heartsP, buttonsP, h('div', { class: 'spacer' }), coinsP);
  if (data.page) top.append(pageP);
  s.root.append(top);
  const timer: RunTimer = runTimer(s.root, 'bobbin', board, s.player);
  const bubble = h('div', { class: 'ds-bubble bb-bubble', role: 'status' });
  s.root.append(bubble);
  const offTouch = touchControls(s.root, [
    { button: 'b', label: 'Action', colour: 'orange', small: true, icon: ACTION_BTN },
    { button: 'a', label: 'Jump', colour: 'green' },
  ]);
  const actionBtn = s.root.querySelector('.touch .tbtn.small') as HTMLElement | null;
  let actionMode = 'none';
  s.screen.push(() => { top.remove(); timer.dispose(); bubble.remove(); offTouch(); });

  // E is Bobbin's Action key (it is not a shared key: Block Builder uses it)
  let eHeld = false;
  const kd = (e: KeyboardEvent) => { if (e.code === 'KeyE') { eHeld = true; e.preventDefault(); } };
  const ku = (e: KeyboardEvent) => { if (e.code === 'KeyE') eHeld = false; };
  window.addEventListener('keydown', kd);
  window.addEventListener('keyup', ku);
  s.screen.push(() => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); });

  /** What is full on the coin and page chips now, so the one that has just changed can pop. */
  let shown = '';
  const drawHud = () => {
    heartsP.replaceChildren(...Array.from({ length: sim.maxHearts }, (_, i) => iconSpan(HEART(i < sim.hearts), 28)));
    heartsP.setAttribute('aria-label', `${sim.hearts} of ${sim.maxHearts} hearts`);
    buttonsP.replaceChildren(iconSpan(BUTTON_ICON, 26), String(sim.buttonsRun));
    const now = [...sim.coinsRun, sim.pageRun].map(Number).join('');
    if (now === shown) return;
    const pops = (i: number) => (shown && now[i] !== shown[i] ? ['bb-pop'] : []);
    coinsP.replaceChildren(...lp.coins.map((had, i) => {
      const sp = iconSpan(MOON_COIN(had || sim.coinsRun[i]), 30);
      sp.style.opacity = had && !sim.coinsRun[i] ? '0.45' : '1';
      sp.classList.add(...pops(i));
      return sp;
    }));
    const page = iconSpan(PAGE_ICON(sim.pageRun || lp.page), 30);
    page.classList.add(...pops(sim.coinsRun.length));
    pageP.replaceChildren(page);
    pageP.style.opacity = lp.page && !sim.pageRun ? '0.6' : '1';
    shown = now;
  };
  drawHud();

  let bubbleT = 0;
  const say = (text: string, icon: string | HTMLElement = WISP_ICON, ms = 5500) => {
    bubble.replaceChildren(iconSpan(icon, 48), h('span', {}, text));
    bubble.classList.add('on');
    bubbleT = ms / 1000;
    speak(text);
  };
  let live = true;
  s.screen.push(() => { live = false; });
  setTimeout(() => { if (live && !ended) say(`${info.name}. ${data.intro}`, WISP_ICON, 4000); }, 400);

  const hx = () => sim.hero.x + sim.hero.w / 2, hy = () => -(sim.hero.y + sim.hero.h / 2);
  const handle = (e: SimEvent) => {
    const snd = SOUND[e.t];
    if (snd) sfx(snd, e.t === 'button' && e.ghost ? -7 : 0);
    switch (e.t) {
      case 'button': if (!e.ghost) view.burst(e.x + 0.5, -e.y - 0.5, 4, '#F2729B', 'dot', 3); break;
      case 'coin':
        view.burst(e.x + 0.5, -e.y - 0.5, 18, '#FFD84D', 'star', 6);
        if (!e.had) toast(s.root, 'A Dragon Coin!', 'star');
        break;
      case 'page': view.burst(e.x + 0.5, -e.y - 0.5, 16, '#FFF8EC', 'star', 5); say('A Story Page! Read it in the storybook on the map.', PAGE_ICON(), 4000); break;
      case 'item':
        view.burst(hx(), hy(), 12, e.kind === 'berry' ? '#8B5CF6' : e.kind === 'puff' ? '#FFFFFF' : '#7BC74D', e.kind === 'puff' ? 'fluff' : 'star', 4);
        if (e.kind === 'seed') say('A Bounce Bloom seed! Press Action on the ground to plant it.', SEED_ICON);
        if (e.kind === 'berry') say('A Bubble Berry! Bobbin floats up in a bubble.', WISP_ICON, 3500);
        if (e.kind === 'puff') say('A Dandelion Puff! Hold Jump to float down softly.', WISP_ICON, 3500);
        break;
      case 'plant': view.burst(e.x + 0.5, -e.y - 1, 10, '#7BC74D', 'leaf', 3); break;
      case 'bonk': view.burst(e.x, -e.y, 10, '#FFD84D', 'star', 4); break;
      case 'hurt': view.burst(hx(), hy(), 8, '#F2729B', 'dot', 4); break;
      case 'tumble':
        view.burst(hx(), hy(), 14, '#FFFFFF', 'fluff', 3);
        if (e.cause === 'pond') toast(s.root, 'Splash! Back to the spool.', 'helper');
        break;
      case 'spool': view.burst(sim.d.spools[e.i].x + 0.5, -sim.d.spools[e.i].y, 12, '#2EC4B6', 'star', 4); break;
      case 'secret': view.burst(hx(), hy(), 20, '#FFF1A8', 'star', 5); toast(s.root, 'You found a secret!', 'star'); break;
      case 'stone': if (e.text) say(e.text, cluePicture(e.pic, 96), 6000); break;
      case 'bridge': askBridge(); break;
      case 'planks': view.burst(hx() + 2, hy(), 16, '#D9A066', 'dot', 5); break;
      case 'honk': if (Math.random() < 0.5) sfx('beep'); break;
      case 'cartEnd':
        view.honkAway(vt);
        say('The cart stopped at Goose Gate! Countess Honkington flaps away. Ring the bell!', WISP_ICON, 5000);
        break;
      case 'bell': view.ringBell(); endT = 1.4; break;
      case 'exit': endT = 0.6; break;
      case 'stuck': say(sim.d.plantSpots.length && sim.seeds ? 'Plant your seed near a high ledge, then jump on the bloom!' : 'Try a big jump, then hold Jump to glide on your scarf!', WISP_ICON); break;
    }
  };

  function askBridge() {
    const done = () => sim.buildBridge();
    const how = counting(s);
    const w = sim.d.bridges[0]?.w ?? 5;
    if (how.mode === 'tap') tapBridge(s, Math.max(3, Math.min(8, w)), { done });
    else questionBridge(s, how.key, how.track, { done });
  }
  // The shared pause card, with this level's own Start again and Map
  s.ctx.setMenuExtras([
    { label: 'Start again', icon: 'again', colour: 'orange', onClick: () => { void openLevel(id); } },
    { label: 'Map', icon: 'back', colour: 'blue', onClick: () => openMap() },
  ]);
  const pause = () => { if (!ended && !sim.waiting) s.ctx.menu(); };

  const finish = () => {
    ended = true;
    const t = Math.round(sim.time * 10) / 10;
    const how = sim.finished!;
    timer.stop(t);
    const firstClear = !lp.done;
    const newCoins = sim.coinsRun.filter((v, i) => v && !lp.coins[i]).length;
    sim.coinsRun.forEach((v, i) => { if (v) lp.coins[i] = true; });
    const newPage = sim.pageRun && !lp.page;
    if (newPage) lp.page = true;
    const newSecrets = [...sim.found].filter((x) => !lp.secrets.includes(x));
    lp.secrets.push(...newSecrets);
    lp.done = true;
    if (how === 'bell') lp.bestTime = lp.bestTime === null ? t : Math.min(lp.bestTime, t);
    // Buttons collected now are only ghosts next time
    const taken = new Set(prog.buttonsTaken[id] ?? []);
    sim.buttons.forEach((b, i) => { if (b.taken) taken.add(i); });
    prog.buttonsTaken[id] = [...taken].sort((a, b) => a - b);
    const w = worldOfLevel(id)!, worldDone = id === w.finale && !prog.worlds[w.n].done;
    const run = { firstClear, bell: how === 'bell', newButtons: sim.buttonsRun, ghosts: sim.ghostsRun, newCoins, newSecrets: newSecrets.length, worldDone };
    prog.buttons += shopButtons(run);
    prog.buttonsAll += shopButtons(run);
    for (let i = 0; i < newCoins; i++) town.report({ game: 'bobbin', event: 'dragon_coin', data: { level: id } }, s.player);
    if (newPage) town.report({ game: 'bobbin', event: 'story_page', data: { level: id } }, s.player);
    for (const sec of newSecrets) town.report({ game: 'bobbin', event: 'secret_found', data: { level: id, secret: sec } }, s.player);
    town.report({ game: 'bobbin', event: 'level_finished', data: { level: id, time: t, buttons: sim.buttonsRun, how } }, s.player);
    const cards: Card[] = [];
    if (how === 'exit') {
      const to = sim.exitTo ?? id;
      if (levelInfo(to)?.hidden && !prog.found[to]) { prog.found[to] = true; if (FOUND[to]) cards.push(FOUND[to]); town.report({ game: 'bobbin', event: 'glade_found', data: { level: to } }, s.player); }
      prog.at = to;
    } else {
      // Move on to the next open spot along the path (the glade is skipped until found)
      let next = nextOnPath(id);
      while (next && !isOpen(prog, next)) next = nextOnPath(next);
      if (next) prog.at = next;
    }
    if (newPage && PAGES[id]) cards.push(PAGES[id]);
    if (worldDone) {
      prog.worlds[w.n].done = true;
      cards.push(...finaleCards(w.n, totals(prog).coins));
      town.report({ game: 'bobbin', event: 'world_done', data: { world: w.n } }, s.player);
    }
    const tt = totals(prog);
    addScore({ game: 'bobbin', board: 'bb-coins', value: tt.coins, lowerIsBetter: false, assist: s.ctx.assist }, s.player);
    addScore({ game: 'bobbin', board: 'bb-secrets', value: tt.secrets, lowerIsBetter: false, assist: s.ctx.assist }, s.player);
    commit();
    const have = lp.coins.filter(Boolean).length;
    const stars = levelStars(lp, FINDS[id]);
    const coins = townCoins(run);
    const left = lp.coins.length - have;
    const results = () => s.ctx.finish({
      stars,
      coins,
      headline: worldDone ? w.cheer : how === 'exit' ? 'A secret way!' : left === 0 ? 'Every Dragon Coin!' : 'Ding! Level done!',
      score: how === 'bell'
        ? { board, value: t, lowerIsBetter: true, label: `Time ${fmtClock(t)} · New Buttons: ${sim.buttonsRun}${left ? ` · ${left} Dragon Coin${left === 1 ? '' : 's'} still hidden` : ''}` }
        : undefined,
    }, { continueLabel: 'Map', onContinue: () => openMap(), onAgain: () => void openLevel(id) });
    if (cards.length) {
      const close = storyCards(s.root, cards, results);
      s.screen.push(close);
    } else results();
  };

  const stage = view.stage;
  stage.onFrame((dtRaw) => {
    const dt = Math.max(0, Math.min(0.05, dtRaw));
    vt += dt;
    input.update();
    if (input.pressed('pause') && !ended && !sim.waiting) pause();
    if (!ended) {
      if (!sim.waiting) {
        const inp: SimInput = { x: input.move.x, jumpHeld: input.held('a'), jumpPressed: input.pressed('a'), down: input.move.y < -0.6, up: input.move.y > 0.6, action: input.held('b') || eHeld };
        const n = Math.max(1, Math.ceil(dt / (1 / 60)));
        let changed = false;
        for (let i = 0; i < n && !sim.finished; i++) {
          sim.step(dt / n, i === 0 ? inp : { ...inp, jumpPressed: false });
          for (const e of sim.events) handle(e);
          if (sim.events.length) changed = true;
          if (sim.waiting) break;
        }
        if (changed) drawHud();
        timer.set(sim.time);
      }
      if (endT >= 0 || sim.finished) {
        if (endT < 0) endT = 0.8;
        endT -= dt;
        if (endT <= 0) finish();
      }
    }
    bubbleT -= dt;
    if (bubbleT <= 0) bubble.classList.remove('on');
    // The Action button shows what it will do
    const mode = sim.atDoor ? 'door' : sim.seeds > 0 ? 'seed' : 'none';
    if (mode !== actionMode && actionBtn) {
      actionMode = mode;
      actionBtn.innerHTML = mode === 'door' ? DOOR_BTN : mode === 'seed' ? SEED_BTN : ACTION_BTN;
      actionBtn.setAttribute('aria-label', mode === 'door' ? 'Go in' : mode === 'seed' ? 'Plant' : 'Action');
      actionBtn.classList.toggle('bb-ready', mode !== 'none');
    }
    view.update(dt, vt);
  });
  stage.start();

  if (isTest()) {
    (window as any).__bobbin = {
      screen: 'level', sim, view, level: id, prog, openLevel, openMap, input,
      teleport: (x: number, y: number) => { sim.hero.x = x; sim.hero.y = y; sim.hero.vx = 0; sim.hero.vy = 0; },
      drawCalls: () => ({ calls: view.stage.renderer.info.render.calls, geometries: view.stage.renderer.info.memory.geometries, tris: view.stage.renderer.info.render.triangles }),
      ring: () => { sim.finished = 'bell'; endT = 0.1; },
    };
  }
}
const SEED_ICON = svg(`<ellipse cx="32" cy="40" rx="12" ry="15" fill="#A86B3C"/><path d="M32 24c0-10 8-16 16-14-2 8-8 12-16 14z" fill="#7BC74D"/>`);

// ---------------------------------------------------------------- module

const game: GameModule = {
  start(container, profile, ctx) {
    container.classList.add('bobbin-game');
    const s: Session = { root: container, player: profile, ctx, prog: progress(profile), prof: profileFor(ctx.tune.id, profile.child), offs: [], screen: [] };
    S = s;
    if (!s.prog.seenIntro) {
      const close = storyCards(container, INTRO, () => { s.prog.seenIntro = true; commit(); openMap(); });
      s.screen.push(close);
    } else openMap();
  },
  stop() {
    if (!S) return;
    clearScreen(S);
    S.offs.forEach((f) => f());
    S.root.classList.remove('bobbin-game');
    S = null;
  },
};

export default game;
