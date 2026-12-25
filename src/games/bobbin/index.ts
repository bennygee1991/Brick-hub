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
import { visualSvg } from '../../homework/visuals';
import { button, h, toast } from '../../ui/dom';
import { touchControls } from '../../ui/touchControls';
import { levelInfo, loadLevel, parseLevel, type LevelData, type NpcKind } from './levels';
import { mapBook, spreadOf, startSpread, type MapHit } from './mapBook';
import { bobbinModel, cluePicture } from './models';
import { OUTFITS, outfitById, type Outfit, type OutfitId } from './outfits';
import { profileFor, type BobbinProfile } from './profiles';
import { ALL_COINS, bridgeOpen, isOpen, levelProg, mapPath, nextOnPath, progress, totals, type BobbinProgress } from './progress';
import { levelStars, shopButtons, townCoins } from './rewards';
import { Sim, type SimEvent, type SimInput } from './sim';
import { doorState, openTheDoor, playEnding, type Ending } from './ending';
import { finaleCards, FOUND, INTRO, PAGE_ORDER, PAGES, storyCards, WELCOME, type Card } from './story';
import { createView, type View } from './view';
import { artReady, loadRest } from './toys';
import { COMING, FINDS, WORLDS, worldOfLevel } from './worlds';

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
const LANTERN_ICON = (on: boolean) => svg(`<path d="M32 4v8" stroke="#7A5233" stroke-width="5" stroke-linecap="round"/><ellipse cx="32" cy="34" rx="19" ry="21" fill="${on ? '#FFD84D' : '#CBD5E1'}" stroke="${on ? '#F5A524' : '#94A3B8'}" stroke-width="4"/><path d="M32 13v42M21 17q-7 17 0 34M43 17q7 17 0 34" fill="none" stroke="${on ? '#F5A524' : '#94A3B8'}" stroke-width="3"/><rect x="21" y="9" width="22" height="8" rx="3" fill="#E5484D"/><rect x="21" y="51" width="22" height="8" rx="3" fill="#E5484D"/>`);
/** A friend's face, for their speech bubble. */
const npcPicture = (who: NpcKind) => who === 'countess'
  ? svg('<path d="M24 60V34a13 13 0 1 1 16 0v26z" fill="#FFFFFF" stroke="#CBD5E1" stroke-width="3"/><path d="M42 26l16 5-16 5z" fill="#F5A524"/><circle cx="36" cy="24" r="3" fill="#23324A"/><path d="M20 14l3-10 5 6 4-8 4 8 5-6 3 10z" fill="#FFD84D" stroke="#F5A524" stroke-width="2"/>')
  : who === 'owl'
    ? svg('<path d="M10 14l12 6h20l12-6v26a22 22 0 0 1-44 0z" fill="#A86B3C"/><circle cx="23" cy="30" r="10" fill="#FFFFFF"/><circle cx="41" cy="30" r="10" fill="#FFFFFF"/><circle cx="24" cy="30" r="5" fill="#23324A"/><circle cx="40" cy="30" r="5" fill="#23324A"/><path d="M28 38h8l-4 8z" fill="#F5A524"/>')
    : svg(`<circle cx="13" cy="20" r="10" fill="${who === 'dozy' ? '#D9A066' : '#C8B6A6'}"/><circle cx="51" cy="20" r="10" fill="${who === 'dozy' ? '#D9A066' : '#C8B6A6'}"/><circle cx="32" cy="36" r="23" fill="${who === 'dozy' ? '#D9A066' : '#C8B6A6'}"/><ellipse cx="32" cy="46" rx="12" ry="9" fill="#FFF1DC"/><ellipse cx="32" cy="42" rx="4" ry="3" fill="#E86A8A"/>${who === 'dozy' ? '<path d="M19 34q4 4 8 0M37 34q4 4 8 0" fill="none" stroke="#23324A" stroke-width="3" stroke-linecap="round"/><path d="M12 22Q30-6 58 10L50 24Q30 12 12 22z" fill="#3B5BDB"/><circle cx="58" cy="11" r="5" fill="#FFF8EC"/>' : '<circle cx="23" cy="33" r="3" fill="#23324A"/><circle cx="41" cy="33" r="3" fill="#23324A"/><circle cx="23" cy="33" r="8" fill="none" stroke="#FFD84D" stroke-width="3"/><circle cx="41" cy="33" r="8" fill="none" stroke="#FFD84D" stroke-width="3"/><circle cx="32" cy="8" r="8" fill="#FFF8EC"/>'}`);
const WISP_ICON = svg(`<circle cx="32" cy="32" r="26" fill="#FFF1A8" opacity=".55"/><circle cx="32" cy="32" r="14" fill="#FFD84D"/><ellipse cx="22" cy="20" rx="9" ry="5" fill="#FFFFFF" opacity=".85" transform="rotate(-30 22 20)"/><ellipse cx="42" cy="20" rx="9" ry="5" fill="#FFFFFF" opacity=".85" transform="rotate(30 42 20)"/><circle cx="28" cy="32" r="2.5" fill="#23324A"/><circle cx="36" cy="32" r="2.5" fill="#23324A"/>`);
const BRIDGE_ICON = svg(`<path d="M4 44q28-30 56 0" fill="none" stroke="#D9A066" stroke-width="8" stroke-linecap="round"/><path d="M10 38v16M54 38v16M22 28v26M42 28v26" stroke="#7A5233" stroke-width="5" stroke-linecap="round"/><path d="M2 56h60" stroke="#7DD3FC" stroke-width="6" stroke-linecap="round"/>`);
/** A page corner curling over, with an arrow. */
const PAGE_TURN = svg(`<path d="M10 10h36l8 8v36H10z" fill="#FFF8EC" stroke="#A86B3C" stroke-width="4" stroke-linejoin="round"/><path d="M54 34v20H34z" fill="#D9C9A8" stroke="#A86B3C" stroke-width="4" stroke-linejoin="round"/><path d="M20 32h20M33 23l9 9-9 9" fill="none" stroke="#23324A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`);
const PLANK = svg(`<rect x="4" y="22" width="56" height="20" rx="5" fill="#D9A066" stroke="#7A5233" stroke-width="4"/><circle cx="12" cy="32" r="3" fill="#7A5233"/><circle cx="52" cy="32" r="3" fill="#7A5233"/>`);

/** Bobbin's face in an outfit, for the shop. */
export function outfitPicture(o: Outfit): string {
  const stripes = o.scarf.map((c, i) => `<rect x="${14 + i * (52 / o.scarf.length)}" y="62" width="${52 / o.scarf.length + 0.5}" height="10" fill="${c}"/>`).join('');
  const topper = o.topper === 'horns' ? '<path d="M26 16l-3-13 10 8zM54 16l3-13-10 8z" fill="#FFF1DC" stroke="#23324A" stroke-width="2" stroke-linejoin="round"/><path d="M36 11l4-8 4 8z" fill="#FFD84D"/>'
    : o.topper === 'leaf' ? '<path d="M40 8c6-6 14-4 16 0-6 4-12 4-16 0z" fill="#5DB143"/>'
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
  /** The door asked for more coins: the map and Wisp point at every one still hidden, until the game is left. */
  hunt?: boolean;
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

  const map = mapBook(scene, prog, path, startSpread(prog), !!s.hunt);

  // Bobbin on the map
  const bob = bobbinModel(outfitById(prog.outfit));
  bob.group.scale.setScalar(1.25);
  scene.add(bob.group);
  const place = (i: number) => { const [x, z] = map.spot(path[i]); bob.group.position.set(x, 0.26, z + 0.15); };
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
  // The next bridge that is still up
  const ahead = [...WORLDS, ...COMING].filter((w) => w.n > 1);
  const over = ahead.find((w) => !bridgeOpen(prog, w.n)) ?? ahead[ahead.length - 1], across = bridgeOpen(prog, over.n);
  const gate = h('div', { class: 'pill bb-gate', 'aria-label': across ? `The bridge to ${over.name} is open` : `The bridge needs ${over.gate} Dragon Coins` },
    iconSpan(BRIDGE_ICON, 34), iconSpan(MOON_COIN(across), 28), across ? over.name : `${Math.min(tt.coins, over.gate)}/${over.gate}`);
  const play = button({ icon: 'play', label: 'Play', colour: 'green', big: true, onClick: () => enter() });
  play.classList.add('ds-play');
  const book = button({ icon: 'book', aria: 'Storybook', colour: 'white', round: true, onClick: () => openBook() });
  const shopBtn = h('button', { class: 'btn round white bb-shop-btn', type: 'button', 'aria-label': "Mrs Thimbleby's shop" });
  shopBtn.innerHTML = THIMBLE_ICON;
  shopBtn.addEventListener('click', () => { sfx('tap'); openShop(bob); });
  const bottom = h('div', { class: 'ds-bottom above-touch' }, book, shopBtn, play);
  const turner = h('button', { class: 'btn round white bb-turn', type: 'button' });
  turner.addEventListener('click', () => turnPage(map.spread ? 0 : 1));
  s.root.append(top, gate, bottom, turner);
  s.screen.push(() => { top.remove(); gate.remove(); bottom.remove(); turner.remove(); });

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

  const turned = () => {
    const back = map.spread === 1;
    turner.innerHTML = PAGE_TURN;
    turner.classList.toggle('back', back);
    turner.setAttribute('aria-label', back ? 'Turn back to Worlds 1 and 2' : 'Turn the page to Worlds 3 and 4');
    if (walk) walk.t = 1;
  };
  const turnPage = (to: 0 | 1) => {
    if (!map.turn(to)) return;
    sfx('whoosh');
  };
  map.onTurned = turned;
  turned();
  const tell = (text: string) => { sfx('oops'); toast(s.root, text, 'star'); speak(text); };
  /** A bridge that is up, or a page that has nothing to walk to yet. */
  const notYet = (n: number) => {
    const w = [...WORLDS, ...COMING].find((x) => x.n === n)!, before = WORLDS.find((x) => x.n === (n > 2 ? 2 : 1))!;
    if (!prog.worlds[before.n].done) tell(`Finish ${before.name} first!`);
    else if (!bridgeOpen(prog, n)) tell(`The bridge needs ${w.gate} Dragon Coins. You have ${tt.coins}!`);
    else if (COMING.includes(w as never)) tell(`${w.name} is still being painted!`);
  };

  const walkTo = (i: number) => {
    if (walk || map.turning) return;
    // Off the end of a spread: the page turns to see what is next
    if (i >= path.length) { turnPage(1); return; }
    if (map.spread !== spreadOf(path[at])) { turnPage(spreadOf(path[at])); return; }
    if (i < 0 || i === at) return;
    if (!isOpen(prog, path[i])) { sfx('oops'); toast(s.root, 'Finish the level before first!', 'star'); return; }
    const step = i > at ? at + 1 : at - 1;
    if (!isOpen(prog, path[step])) { sfx('oops'); return; }
    walk = { from: at, to: step, t: 0 };
    target = step === i ? -1 : i;
    sfx('tap');
  };
  let enterAfter = false;
  const enter = () => {
    if (map.turning) return;
    if (map.spread !== spreadOf(path[at])) { turnPage(spreadOf(path[at])); return; }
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
  // A tap walks to a spot; a swipe across the book turns the page
  let from: { x: number; y: number } | null = null;
  const onDown = (e: PointerEvent) => { from = { x: e.clientX, y: e.clientY }; };
  const onUp = (e: PointerEvent) => {
    if (!from) return;
    const dx = e.clientX - from.x, dy = e.clientY - from.y;
    from = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 1.5) { turnPage(dx < 0 ? 1 : 0); return; }
    if (Math.hypot(dx, dy) > 40) return;
    const r = stage.renderer.domElement.getBoundingClientRect();
    ray.setFromCamera(new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1), camera);
    const hit = ray.intersectObjects(map.hits())[0]?.object.userData.hit as MapHit | undefined;
    if (!hit) return;
    if (hit.book2) { map.wobble(); sfx('whoosh'); toast(s.root, 'Book 2. Coming one day!', 'book'); speak('Book 2. Coming one day!'); }
    else if (hit.i === undefined) notYet(hit.world!);
    else if (hit.i === at && !walk) enter(); else walkTo(hit.i);
  };
  stage.renderer.domElement.addEventListener('pointerdown', onDown);
  stage.renderer.domElement.addEventListener('pointerup', onUp);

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
      if (mx < -0.5 && prevX >= -0.5) { if (map.spread > spreadOf(path[at])) turnPage(0); else walkTo(at - 1); }
      if (input.pressed('a')) enter();
      if (input.pressed('pause')) { s.ctx.menu(); return; }
    }
    panelWas = panelOpen;
    prevX = mx;
    map.update(dt, time);
    let speed = 0;
    // Over to the next spread: up to the edge, round with the page, and on
    if (walk && spreadOf(path[walk.from]) !== spreadOf(path[walk.to])) { if (map.spread !== spreadOf(path[walk.to])) turnPage(spreadOf(path[walk.to])); }
    if (walk && !map.turning) {
      walk.t += dt / 0.55;
      const [ax, az] = map.spot(path[walk.from]), [bx, bz] = map.spot(path[walk.to]);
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
    bob.group.visible = !map.turning && map.spread === spreadOf(path[walk ? walk.to : at]);
  });
  stage.start();

  if (isTest()) (window as any).__bobbin = { screen: 'map', prog, openLevel, openMap, openShop: () => openShop(bob), openBook, turnPage, get spread() { return map.spread; }, get turning() { return map.turning; }, get book2() { return map.book2; } };
}

// ---------------------------------------------------------------- storybook and shop

/** The Moonscale Door: the end of the story, or how many more coins it needs. */
function openEnding() {
  const s = S!, prog = s.prog;
  clearScreen(s);
  s.ctx.setMenuExtras(null);
  const scene: Ending = playEnding(s.root, prog, outfitById(prog.outfit), {
    onShort: () => { s.hunt = true; openMap(); },
    onOpen: () => {
      const first = openTheDoor(prog);
      if (first) {
        town.report({ game: 'bobbin', event: 'world_done', data: { world: 4 } }, s.player);
        town.report({ game: 'bobbin', event: 'door_opened', data: { coins: totals(prog).coins } }, s.player);
      }
      town.report({ game: 'bobbin', event: 'level_finished', data: { level: '4-f', how: 'door' } }, s.player);
      commit();
      s.ctx.finish({ stars: 3, coins: first ? 30 : 2, headline: 'The Moonscale Door!' }, { continueLabel: 'Map', onContinue: () => openMap(), onAgain: () => openEnding() });
    },
  });
  s.screen.push(() => scene.dispose());
  if (isTest()) (window as any).__bobbin = { screen: 'ending', prog, scene, state: doorState(prog), openLevel, openMap };
}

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
        class: `bb-outfit ${wearing ? 'on' : ''} ${!owned && (o.gift || prog.buttons < o.price) ? 'dim' : ''}`, type: 'button',
        'aria-label': `${o.name}. ${wearing ? 'Wearing it' : owned ? 'Wear it' : o.gift ?? `${o.price} Buttons`}`,
      });
      card.innerHTML = outfitPicture(o);
      const tag = wearing ? h('span', { class: 'bb-tag on' }, iconSpan(TICK_ICON, 22), 'On')
        : owned ? h('span', { class: 'bb-tag' }, 'Wear')
          : o.gift ? h('span', { class: 'bb-tag' }, iconSpan(MOON_COIN(), 22), 'Gift') : h('span', { class: 'bb-tag' }, iconSpan(BUTTON_ICON, 22), String(o.price));
      card.append(h('b', {}, o.name), tag);
      card.addEventListener('click', () => pick(o.id));
      return card;
    }));
  };
  const pick = (id: OutfitId) => {
    const o = outfitById(id);
    if (!prog.owned.includes(id) && o.gift) { sfx('oops'); speak(o.gift); return; }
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
  spool: 'checkpoint', secret: 'sparkle', door: 'whoosh', jump: 'jump', land: 'land', scamper: 'skid', planks: 'gear', bell: 'cheer', exit: 'cheer', zip: 'whoosh', sock: 'boing', puff: 'boing', stairs: 'sparkle', cloud: 'pop', pointy: 'boing', lantern: 'sparkle',
};

/** ?test only: a map to play in place of the level's own. */
let tryOut: LevelData | null = null;

async function openLevel(id: string) {
  const s = S!;
  if (levelInfo(id)?.scene) { await artReady(); if (S === s) openEnding(); return; }
  clearScreen(s);
  const info = levelInfo(id)!;
  const prog = s.prog;
  const lp = levelProg(prog, id);
  let data: LevelData;
  try { data = tryOut ?? await loadLevel(id); tryOut = null; if (worldOfLevel(id)!.n > 1) await artReady(); } catch { toast(s.root, 'That page is stuck. Try another!', 'star'); openMap(); return; }
  if (S !== s) return;
  const sim = new Sim(data, { profile: s.prof, coinsHad: [...lp.coins], pageHad: lp.page, buttonsHad: prog.buttonsTaken[id] });
  const holder = h('div', { class: 'bb-stage' });
  s.root.append(holder);
  const view: View = createView(holder, sim, { outfit: outfitById(prog.outfit), wispTrail: s.prof.wispTrail || !!s.hunt, calmCamera: prog.calmCamera ?? s.ctx.tune.id === 'easy' });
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
  // Never more than three things beside the pause button and Buttons: with lanterns to light, the page sits with the coins
  const lampP = h('div', { class: 'pill', 'aria-label': 'Lanterns' });
  if (data.lanterns.length) top.append(lampP); else if (data.page) top.append(pageP);
  s.root.append(top);
  const timer: RunTimer = runTimer(s.root, 'bobbin', board, s.player);
  const bubble = h('div', { class: 'ds-bubble bb-bubble', role: 'status' });
  s.root.append(bubble);
  const easy = s.ctx.tune.id === 'easy';
  const bigButtons = () => prog.bigButtons ?? easy, calmCamera = () => prog.calmCamera ?? easy;
  let offTouch = () => {}, actionBtn: HTMLElement | null = null, jumpBtn: HTMLElement | null = null;
  let actionMode = 'none';
  /** With nothing to do, the Action button is out of the way for little ones, and only faint for the rest. */
  const showAction = () => { const c = actionBtn?.parentElement; c?.classList.toggle('bb-off', actionMode === 'none' && bigButtons()); c?.classList.toggle('bb-dim', actionMode === 'none' && !bigButtons()); };
  const pad = () => {
    offTouch();
    offTouch = touchControls(s.root, [
      { button: 'b', label: 'Action', colour: 'orange', small: true, icon: ACTION_BTN, size: bigButtons() ? 84 : undefined },
      { button: 'a', label: 'Jump', colour: 'green', size: bigButtons() ? 112 : undefined },
    ], { mode: bigButtons() ? 'arrows' : 'stick' });
    actionBtn = s.root.querySelector('.touch .tcell.small .tbtn'); jumpBtn = s.root.querySelector('.touch .tcell:not(.small) .tbtn');
    actionMode = 'none';
    showAction();
  };
  pad();
  // Falling without the scarf: a little picture of it by the Jump button, until gliding is an old friend
  let fall = 0, sinceHint = 6;
  const glideHint = (dt: number, falling: boolean, held: boolean) => {
    sinceHint += dt;
    fall = falling && !held ? fall + dt : 0;
    if (fall < 0.3 || sinceHint < 6 || (prog.glideSeconds ?? 0) >= 30 || !/^[12]-/.test(id)) return;
    sinceHint = 0;
    jumpBtn?.classList.add('bb-glide-hint');
    s.ctx.timers.after(1.5, () => jumpBtn?.classList.remove('bb-glide-hint'));
  };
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
    if (sim.lit.length) { const n = sim.lit.filter(Boolean).length; lampP.replaceChildren(iconSpan(LANTERN_ICON(n > 0), 30), `${n}/${sim.lit.length}`); lampP.setAttribute('aria-label', `Lanterns: ${n} of ${sim.lit.length}`); }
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
    (sim.lit.length ? page : pageP).style.opacity = lp.page && !sim.pageRun ? '0.5' : '1';
    if (!sim.lit.length) pageP.replaceChildren(page); else if (data.page) coinsP.append(page);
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
      case 'bonk': if (e.kind === 'pigeon') view.burst(e.x, -e.y, 14, '#C9A7FF', 'fluff', 3); else view.burst(e.x, -e.y, 10, '#FFD84D', 'star', 4); break;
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
        say(id === '3-f' ? 'There goes the Countess, in a laundry basket balloon! She dropped a page. Ring the bell!' : 'The cart stopped at Goose Gate! Countess Honkington flaps away. Ring the bell!', WISP_ICON, 5000);
        break;
      case 'pointy': say('Too pointy to bonk! Jump over.', WISP_ICON, 3500); break;
      case 'puff': view.burst(e.x + 0.5, -e.y, 5, '#FFFFFF', 'fluff', 2); break;
      case 'npc': { const n = sim.d.npcs[e.i]; say(n.say, npcPicture(n.who), 6000); break; }
      case 'lantern': {
        const l = sim.d.lanterns[e.i];
        view.burst(l.x + 0.5, -l.y - 0.3, 12, '#FFD84D', 'star', 4);
        if (e.all) { [0, 4, 7, 12].forEach((n, i) => setTimeout(() => { if (live) sfx('sparkle', n); }, 200 + i * 130)); say('Every lantern is lit!', LANTERN_ICON(true), 3500); }
        break;
      }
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
  const extras = () => s.ctx.setMenuExtras([
    { label: 'Start again', icon: 'again', colour: 'orange', onClick: () => { void openLevel(id); } },
    { label: 'Map', icon: 'back', colour: 'blue', onClick: () => openMap() },
    { label: `Big buttons: ${bigButtons() ? 'on' : 'off'}`, icon: 'play', colour: 'white', onClick: () => { prog.bigButtons = !bigButtons(); commit(); pad(); extras(); } },
    { label: `Calm camera: ${calmCamera() ? 'on' : 'off'}`, icon: 'moon', colour: 'white', onClick: () => { prog.calmCamera = !calmCamera(); commit(); view.setCalm(calmCamera()); extras(); } },
  ]);
  extras();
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
    if (sim.lit.length) prog.lanterns[id] = Math.max(prog.lanterns[id] ?? 0, sim.lit.filter(Boolean).length);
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
        const glid = sim.glideTime;
        const n = Math.max(1, Math.ceil(dt / (1 / 60)));
        let changed = false;
        for (let i = 0; i < n && !sim.finished; i++) {
          sim.step(dt / n, i === 0 ? inp : { ...inp, jumpPressed: false });
          for (const e of sim.events) handle(e);
          if (sim.events.length) changed = true;
          if (sim.waiting) break;
        }
        if (changed) drawHud();
        if (sim.glideTime > glid) prog.glideSeconds = Math.min(30, (prog.glideSeconds ?? 0) + sim.glideTime - glid);
        glideHint(dt, sim.hero.vy > 3 && !sim.hero.onGround && !sim.hero.ride, inp.jumpHeld);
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
      actionBtn.classList.toggle('bb-new', mode !== 'none');
      showAction();
    }
    view.update(dt, vt);
  });
  stage.start();

  if (isTest()) {
    (window as any).__bobbin = {
      screen: 'level', sim, view, level: id, prog, openLevel, openMap, input,
      tryMap: (text: string) => { tryOut = parseLevel('test', text); void openLevel('1-1'); },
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
    void loadRest();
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
