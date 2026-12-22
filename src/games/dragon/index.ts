import { batterySaver, gamePause } from '../../core/engine';
/**
 * Dragon's Secret: a side-on platformer in six worlds of three levels.
 * Wren the explorer collects Dragon Scales, finds secrets with the help of
 * Clue Stones, wins a Dragon Coin from each castle Keeper, and opens Ember
 * Mountain. Three endings; after any of them every level can be flown as
 * Ember the dragon. Every level is timed.
 */
import { sfx, type Sfx } from '../../core/audio';
import type { GameContext, GameModule } from '../../core/game';
import { input } from '../../core/input';
import { setMusic } from '../../core/music';
import { PAL as CPAL } from '../../core/palette';
import { commit, getSave } from '../../core/state';
import { fmtClock, GhostRecorder, ghostAt, runTimer, type Ghost, type RunTimer } from '../../core/timing';
import { town } from '../../core/town';
import type { Profile } from '../../core/types';
import { button, h, toast } from '../../ui/dom';
import { touchControls } from '../../ui/touchControls';
import { hush, speak } from '../../homework/speech';
import {
  clearTileCache, drawBackground, drawBoss, drawClue, drawDoor, drawDragonCoin, drawEmber, drawEnemy, drawFlag, drawFlower, drawGate, drawItem,
  drawParticles, drawPlatform, drawScale, drawShot, drawSpring, drawTiles, drawWren, INK, PAL, star, type Particle,
} from './draw';
import { buildLevel, castleOf, LEVELS, levelById, ORDER, PEAK, stepTowards, WORLDS, type LevelDef, type Theme } from './levels';
import { ROWS } from './physics';
import {
  endingFor, hasCoin, isOpen, levelProg, levelPuffs, lockedText, MAX_SCALES, nextMainLevel, peekLevel, progress, spendPuff, totals, type DragonProgress, type EndingId,
} from './progress';
import { Sim, type SimEvent } from './sim';
import {
  coinCard, ENDING_GOLDEN, ENDING_SECRET, ENDING_SECRET_TAIL, ENDING_WAKE, ENDING_WAKE_TAIL, INTRO, storyCards, type Card,
} from './story';

// ---------------------------------------------------------------- little pictures for the HUD

const svg = (b: string, vb = '0 0 64 64') => `<svg viewBox="${vb}" class="icon" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
export const SCALE_ICON = (on = true) => svg(`<path d="M32 6Q56 14 52 36Q46 56 32 58Q18 56 12 36Q8 14 32 6z" fill="${on ? '#FF7A45' : '#E2E8F0'}" stroke="${on ? '#B9461F' : '#CBD5E1'}" stroke-width="5"/><path d="M18 30Q32 44 46 30" fill="none" stroke="${on ? '#FFC48A' : '#fff'}" stroke-width="5"/>`);
export const SHARD_ICON = (on = true) => svg(`<path d="M32 4l8 18 20 2-15 13 5 20-18-10-18 10 5-20L4 24l20-2z" fill="${on ? '#FFE14D' : '#E2E8F0'}" stroke="${on ? '#C98A12' : '#CBD5E1'}" stroke-width="4" stroke-linejoin="round"/>`);
export const COIN_ICON = (on = true) => svg(`<circle cx="32" cy="32" r="26" fill="${on ? '#FFD84D' : '#E2E8F0'}" stroke="${on ? '#C98A12' : '#CBD5E1'}" stroke-width="5"/><ellipse cx="30" cy="34" rx="12" ry="9" fill="${on ? '#C98A12' : '#CBD5E1'}"/><path d="M22 28l-3-10 9 7M32 26l2-11 5 11" fill="${on ? '#C98A12' : '#CBD5E1'}"/>`);
const GEM_ICON = svg(`<path d="M32 6l20 26-20 26-20-26z" fill="#4DD8D0" stroke="#1E8F8A" stroke-width="5" stroke-linejoin="round"/><path d="M32 14l8 18-8 4z" fill="#fff" opacity=".6"/>`);
export const WREN_ICON = svg(`<circle cx="32" cy="36" r="18" fill="#F5C9A5" stroke="#2F3B52" stroke-width="4"/><path d="M14 38q0-16 18-16 6 0 10 3" fill="#5A3A24"/><ellipse cx="32" cy="22" rx="26" ry="7" fill="#E8C37A" stroke="#2F3B52" stroke-width="4"/><path d="M18 22q14-22 28 0" fill="#E8C37A" stroke="#2F3B52" stroke-width="4"/><circle cx="38" cy="36" r="3" fill="#2F3B52"/><circle cx="46" cy="36" r="2.5" fill="#2F3B52"/>`);
export const EMBER_ICON = svg(`<ellipse cx="30" cy="38" rx="20" ry="17" fill="#F28C28" stroke="#2F3B52" stroke-width="4"/><ellipse cx="46" cy="42" rx="11" ry="8" fill="#F28C28"/><path d="M20 24l-4-14 12 10M34 22l2-14 6 14" fill="#FFF1C9"/><circle cx="36" cy="32" r="6" fill="#fff"/><circle cx="38" cy="32" r="3.5" fill="#2F3B52"/>`);
const PAUSE_ICON = svg(`<rect x="16" y="12" width="11" height="40" rx="4" fill="#fff"/><rect x="37" y="12" width="11" height="40" rx="4" fill="#fff"/>`);
const STONE_ICON = svg(`<rect x="12" y="8" width="40" height="50" rx="18" fill="#A7B0C0" stroke="#2F3B52" stroke-width="4"/><path d="M20 32q12-14 24 0q-12 14-24 0z" fill="none" stroke="#2BB3C0" stroke-width="5"/><circle cx="32" cy="32" r="4" fill="#2BB3C0"/>`);
const HEART = (on: boolean) => svg(`<path d="M32 54C14 41 6 32 6 21a12 12 0 0 1 26-6 12 12 0 0 1 26 6c0 11-8 20-26 33z" fill="${on ? '#F2729B' : '#E2E8F0'}" stroke="${on ? '#C94F78' : '#CBD5E1'}" stroke-width="4"/>`);

const FLAP_BTN = svg(`<path d="M32 40C22 22 10 18 4 22c6 4 8 10 8 16 8-4 14-2 20 2zM32 40c10-18 22-22 28-18-6 4-8 10-8 16-8-4-14-2-20 2z" fill="#fff"/><path d="M32 30v26" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`);
const PUFF_BTN = svg(`<circle cx="22" cy="34" r="10" fill="#fff"/><circle cx="36" cy="28" r="12" fill="#fff"/><circle cx="48" cy="38" r="9" fill="#fff"/><path d="M6 20h12M4 30h8M6 44h10" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`);
const iconSpan = (markup: string, size = 34) => { const s = h('span', { class: 'ds-ic', style: `width:${size}px;height:${size}px` }); s.innerHTML = markup; return s; };

// ---------------------------------------------------------------- session

interface Session {
  root: HTMLElement;
  player: Profile;
  ctx: GameContext;
  prog: DragonProgress;
  canvas: HTMLCanvasElement;
  c: CanvasRenderingContext2D;
  raf: number;
  offs: (() => void)[];
  /** Things to remove when leaving the current screen. */
  screen: (() => void)[];
  W: number; H: number;
}

let S: Session | null = null;

function fit(s: Session) {
  const r = s.canvas.getBoundingClientRect();
  const dpr = Math.min(batterySaver() ? 1.5 : 2, devicePixelRatio || 1);
  const w = Math.max(1, Math.round(r.width * dpr)), hgt = Math.max(1, Math.round(r.height * dpr));
  if (w !== s.canvas.width || hgt !== s.canvas.height) { s.canvas.width = w; s.canvas.height = hgt; clearTileCache(); }
  s.W = w; s.H = hgt;
}

function clearScreen(s: Session) {
  cancelAnimationFrame(s.raf);
  s.screen.splice(0).forEach((f) => f());
  hush();
  input.reset();
}

const tuneOf = (s: Session) => s.ctx.tune;
const worldOf = (def: LevelDef) => (def.id === PEAK ? 7 : def.world);
const worldName = (n: number) => (n === 7 ? 'Ember Mountain' : WORLDS[n - 1].name);

// ---------------------------------------------------------------- the map

interface MapNode { id: string; x: number; y: number; def: LevelDef }

/** The main path from left to right, with each world's bonus level on a little branch above its castle. */
function mapNodes(): MapNode[] {
  let x = 3, i = 0, castle: MapNode | null = null;
  return LEVELS.map((def) => {
    if (def.bonus) return { id: def.id, x: castle!.x + 1.5, y: castle!.y - 1.75, def };
    if (def.n === 1 && def.world > 1 || def.id === PEAK) x += 2.2;
    const n = { id: def.id, x, y: def.castle ? 6.2 : def.id === PEAK ? 5.6 : 5.6 + Math.sin(i * 1.9 + 0.6) * 1.1, def };
    if (def.castle) castle = n;
    i++; x += def.castle ? 4.2 : 3.8;
    return n;
  });
}

function openMap() {
  const s = S!;
  clearScreen(s);
  setMusic('dragon');
  const prog = s.prog;
  const nodes = mapNodes();
  if (!nodes.some((n) => n.id === prog.at) || !isOpen(prog, prog.at)) prog.at = ORDER[0];
  let at = nodes.findIndex((n) => n.id === prog.at);
  let pos = { x: nodes[at].x, y: nodes[at].y };
  let walking: { to: number; t: number } | null = null;
  let camX = pos.x - 6;
  let prevX = 0, prevY = 0;
  let enterAfterWalk = false;
  const t0 = performance.now();

  // HUD
  const top = h('div', { class: 'topbar ds-top' });
  const home = button({ icon: 'pause', aria: 'Pause', colour: 'white', round: true, onClick: () => s.ctx.menu() });
  s.ctx.setMenuExtras(null);
  const title = h('div', { class: 'pill ds-title' });
  const tt = totals(prog);
  const gemsP = h('div', { class: 'pill', 'aria-label': 'Gems' }, iconSpan(GEM_ICON, 28), String(prog.gems));
  const scalesP = h('div', { class: 'pill', 'aria-label': `Dragon Scales: ${tt.scales} of ${MAX_SCALES}` }, iconSpan(SCALE_ICON(), 28), `${tt.scales}/${MAX_SCALES}`);
  const shardsP = h('div', { class: 'pill', 'aria-label': `Star Shards: ${tt.shards} of 6` }, iconSpan(SHARD_ICON(tt.shards > 0), 28), `${tt.shards}/6`);
  const coinsP = h('div', { class: 'pill ds-coins', 'aria-label': `Dragon Coins: ${tt.coins} of 6` }, ...WORLDS.map((w) => iconSpan(COIN_ICON(hasCoin(prog, w.n)), 26)));
  top.append(home, title, h('div', { class: 'spacer' }), gemsP, scalesP, shardsP);
  gemsP.classList.add('ds-gems');
  const coinsDock = h('div', { class: 'ds-coin-dock' }, coinsP);
  const play = button({ icon: 'play', label: 'Play', colour: 'green', big: true, onClick: () => enter() });
  play.classList.add('ds-play');
  const bottom = h('div', { class: 'ds-bottom above-touch' });
  if (prog.endings.length) {
    const ember = h('button', { class: `btn ${prog.asDragon ? 'orange' : 'white'} ds-toggle`, type: 'button', 'aria-pressed': String(prog.asDragon), 'aria-label': 'Play as Ember the dragon' }, iconSpan(prog.asDragon ? EMBER_ICON : WREN_ICON, 40), prog.asDragon ? 'Ember' : 'Wren');
    ember.addEventListener('click', () => { sfx('tap'); prog.asDragon = !prog.asDragon; commit(); openMap(); });
    const book = button({ icon: 'book', aria: 'Story book', colour: 'white', round: true, onClick: () => replayEndings() });
    bottom.append(book, ember);
  }
  bottom.append(play);
  s.root.append(top, coinsDock, bottom);
  s.screen.push(() => { top.remove(); coinsDock.remove(); bottom.remove(); });

  const describe = () => {
    const n = nodes[at];
    const w = worldOf(n.def);
    title.replaceChildren(h('b', { class: 'ds-num' }, n.def.id === PEAK ? '7' : n.def.id), n.def.name);
    title.setAttribute('aria-label', `${worldName(w)}: ${n.def.name}`);
    play.setAttribute('aria-label', `Play ${n.def.name}`);
  };
  describe();

  const walkTo = (i: number) => {
    if (i < 0 || i >= nodes.length || i === at || walking) return false;
    if (!isOpen(prog, nodes[i].id)) { sfx('oops'); toast(s.root, lockedText(nodes[i].def), 'star'); speak(lockedText(nodes[i].def)); return false; }
    // Walk one step at a time toward the target
    const step = stepTowards(at, i);
    walking = { to: step, t: 0 };
    sfx('tap');
    if (step !== i) pendingTarget = i; else pendingTarget = -1;
    return true;
  };
  let pendingTarget = -1;

  const enter = () => {
    if (walking) { enterAfterWalk = true; return; }
    const n = nodes[at];
    if (!isOpen(prog, n.id)) return;
    sfx('go');
    openLevel(n.id);
  };

  const onDown = (e: PointerEvent) => {
    const scale = s.H / 10;
    const mx = e.offsetX * (s.canvas.width / s.canvas.clientWidth) / scale + camX;
    const my = (e.offsetY * (s.canvas.height / s.canvas.clientHeight) - mapOffY(s, scale)) / scale;
    let best = -1, bd = 1.6;
    nodes.forEach((n, i) => { const d = Math.hypot(n.x - mx, n.y - 0.6 - my); if (d < bd) { bd = d; best = i; } });
    if (best < 0) return;
    if (best === at) { enter(); return; }
    if (walkTo(best) && nodes[best].def.bonus) speak(`Bonus level! ${nodes[best].def.name}.`);
  };
  s.canvas.addEventListener('pointerdown', onDown);
  s.screen.push(() => s.canvas.removeEventListener('pointerdown', onDown));


  let last = performance.now();
  const frame = (now: number) => {
    // No more than 60 frames a second (some iPads refresh at 120)
    if (now - last < 1000 / 60 - 3) { s.raf = requestAnimationFrame(frame); return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = (now - t0) / 1000;
    fit(s);
    input.update();
    const mx = input.move.x, my = input.move.y;
    if (!walking) {
      // Left and right along the path; up and down for a bonus level
      const on = nodes[at].def, along = (by: number) => { let i = at; do i += by; while (nodes[i]?.def.bonus); return i; };
      if (mx > 0.5 && prevX <= 0.5) walkTo(along(1));
      if (mx < -0.5 && prevX >= -0.5) walkTo(on.bonus ? castleOf(on) : along(-1));
      if (my > 0.5 && prevY <= 0.5 && on.castle) walkTo(nodes.findIndex((n) => n.def.bonus && n.def.world === on.world));
      if (my < -0.5 && prevY >= -0.5 && on.bonus) walkTo(castleOf(on));
      if (input.pressed('a')) enter();
      if (input.pressed('pause')) { s.ctx.menu(); return; }
    }
    prevX = mx; prevY = my;
    if (walking) {
      walking.t += dt * 2.4;
      const a = nodes[at], b = nodes[walking.to];
      const k = Math.min(1, walking.t);
      pos = { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k - Math.sin(k * Math.PI) * 0.4 };
      if (k >= 1) {
        at = walking.to; walking = null; prog.at = nodes[at].id; commit(); describe();
        if (pendingTarget >= 0 && pendingTarget !== at) walkTo(pendingTarget);
        else if (enterAfterWalk) { enterAfterWalk = false; enter(); return; }
      }
    }
    const scale = s.H / 10;
    const viewW = s.W / scale;
    const target = Math.max(0, Math.min(nodes[nodes.length - 1].x + 4 - viewW, pos.x - viewW * 0.45));
    camX += (target - camX) * Math.min(1, dt * 5);
    drawMap(s.c, s.W, s.H, scale, mapOffY(s, scale), camX, nodes, at, pos, walking ? 1 : 0, prog, t);
    s.raf = requestAnimationFrame(frame);
  };
  if (location.search.includes('test')) (window as any).__dragon = { openLevel, openMap, prog, go: (id: string) => walkTo(nodes.findIndex((n) => n.id === id)) };
  s.raf = requestAnimationFrame(frame);
  setTimeout(() => play.focus({ preventScroll: true }), 50);
}

/** Room for the top bar on short screens. */
const mapOffY = (s: Session, scale: number) => Math.max(0, 84 * (s.canvas.width / Math.max(1, s.canvas.clientWidth)) - 1.6 * scale);

/** A little gold ribbon with the word on it. */
function bonusRibbon(c: CanvasRenderingContext2D, x: number, y: number, S: number) {
  const w = S * 0.62, hh = S * 0.2;
  c.fillStyle = CPAL.orange;
  for (const k of [-1, 1]) { c.beginPath(); c.moveTo(x + k * w * 0.8, y - hh * 0.4); c.lineTo(x + k * w * 1.3, y - hh * 0.4); c.lineTo(x + k * w * 1.1, y + hh * 0.6); c.lineTo(x + k * w * 1.3, y + hh * 1.6); c.lineTo(x + k * w * 0.8, y + hh * 1.6); c.fill(); }
  c.fillStyle = CPAL.yellow; c.beginPath(); c.roundRect(x - w, y - hh, w * 2, hh * 2, hh * 0.5); c.fill();
  c.fillStyle = CPAL.ink; c.font = `700 ${Math.round(S * 0.29)}px Fredoka, ui-rounded, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillText('Bonus', x, y + S * 0.02); c.textBaseline = 'alphabetic';
}

function drawMap(c: CanvasRenderingContext2D, W: number, H: number, S: number, offY: number, camX: number, nodes: MapNode[], at: number, pos: { x: number; y: number }, moving: number, prog: DragonProgress, t: number) {
  const sea = c.createLinearGradient(0, 0, 0, H);
  sea.addColorStop(0, '#8FD3FF'); sea.addColorStop(1, '#C9ECFF');
  c.fillStyle = sea; c.fillRect(0, 0, W, H);
  const X = (x: number) => (x - camX) * S, Y = (y: number) => y * S + offY;
  // Land for each world
  for (let w = 1; w <= 7; w++) {
    const ns = nodes.filter((n) => (n.def.id === PEAK ? 7 : n.def.world) === w);
    const x0 = ns[0].x - 2, x1 = ns[ns.length - 1].x + 2;
    const theme = w === 7 ? 'peak' : WORLDS[w - 1].theme;
    const p = PAL[theme];
    c.fillStyle = p.top;
    c.beginPath(); c.roundRect(X(x0), Y(2.4), (x1 - x0) * S, Y(6.4), S * 1.6); c.fill();
    c.fillStyle = p.mid; c.globalAlpha = 0.5;
    for (let k = 0; k < 6; k++) { const xx = x0 + 1 + ((k * 37) % 10) / 10 * (x1 - x0 - 2); const yy = 3.2 + ((k * 13) % 5) / 5 * 4.6; c.beginPath(); c.arc(X(xx), Y(yy), S * 0.45, 0, Math.PI * 2); c.fill(); }
    c.globalAlpha = 1;
    // World name
    c.fillStyle = INK; c.font = `700 ${Math.round(S * 0.42)}px Fredoka, ui-rounded, sans-serif`; c.textAlign = 'center';
    if (w < 7) c.fillText(WORLDS[w - 1].name, X((x0 + x1) / 2), Y(2.0));
  }
  // The mountain
  const peak = nodes[nodes.length - 1];
  c.fillStyle = '#8E7AA6'; c.beginPath(); c.moveTo(X(peak.x - 3), Y(8.4)); c.lineTo(X(peak.x), Y(1.2)); c.lineTo(X(peak.x + 3), Y(8.4)); c.fill();
  c.fillStyle = '#F2EAF6'; c.beginPath(); c.moveTo(X(peak.x - 0.8), Y(3)); c.lineTo(X(peak.x), Y(1.2)); c.lineTo(X(peak.x + 0.8), Y(3)); c.fill();
  // Path
  c.setLineDash([S * 0.18, S * 0.18]); c.lineWidth = S * 0.12; c.lineCap = 'round';
  for (let i = 1; i < nodes.length; i++) {
    const b = nodes[i], a = nodes[stepTowards(i, 0)];
    c.strokeStyle = isOpen(prog, b.id) ? '#FFFFFF' : 'rgba(255,255,255,.45)';
    c.beginPath(); c.moveTo(X(a.x), Y(a.y)); c.quadraticCurveTo(X((a.x + b.x) / 2), Y(Math.min(a.y, b.y) - 0.8), X(b.x), Y(b.y)); c.stroke();
  }
  c.setLineDash([]);
  // Nodes
  nodes.forEach((n) => {
    const open = isOpen(prog, n.id);
    const lp = peekLevel(prog, n.id);
    const x = X(n.x), y = Y(n.y);
    if (n.def.castle) {
      c.fillStyle = open ? '#9A9CB6' : '#CBD5E1';
      c.fillRect(x - S * 0.7, y - S * 1.2, S * 1.4, S * 1.2);
      for (let k = 0; k < 3; k++) c.fillRect(x - S * 0.7 + k * S * 0.55, y - S * 1.45, S * 0.3, S * 0.3);
      c.fillStyle = INK; c.beginPath(); c.arc(x, y - S * 0.3, S * 0.25, Math.PI, 0); c.fillRect(x - S * 0.25, y - S * 0.3, S * 0.5, S * 0.3); c.fill();
      if (hasCoin(prog, n.def.world)) drawDragonCoin(c, x, y - S * 1.9, S * 0.32, t);
    } else if (n.id === PEAK) {
      drawDoor(c, x, y + S * 0.3, S * 0.4, prog.coins.length, prog.endings.length ? 1 : 0, t);
    } else {
      c.beginPath(); c.arc(x, y, S * 0.42, 0, Math.PI * 2);
      c.fillStyle = !open ? '#CBD5E1' : lp.done ? '#7BC74D' : '#FFD84D'; c.fill();
      c.lineWidth = S * 0.08; c.strokeStyle = INK; c.stroke();
      c.fillStyle = INK; c.font = `700 ${Math.round(S * 0.32)}px Fredoka, ui-rounded, sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(n.def.id, x, y + S * 0.02);
      c.textBaseline = 'alphabetic';
      if (n.def.bonus) bonusRibbon(c, x, y + S * 1.12, S);
      // Scales found
      for (let k = 0; k < 3; k++) { if (lp.scales[k]) drawScale(c, x - S * 0.4 + k * S * 0.4, y + S * 0.75, S * 0.15, 0); else { c.beginPath(); c.arc(x - S * 0.4 + k * S * 0.4, y + S * 0.75, S * 0.1, 0, Math.PI * 2); c.fillStyle = 'rgba(47,59,82,.25)'; c.fill(); } }
      if (lp.shard) star(c, x + S * 0.55, y - S * (n.def.bonus ? 0.2 : 0.5), S * 0.18, S * 0.08, '#FFE14D', '#C98A12');
    }
  });
  // The explorer
  const ember = prog.asDragon;
  const hx = X(pos.x), hy = Y(pos.y) - S * 0.35;
  const look = { facing: 1 as const, t, speed: moving ? 8 : 0, air: false, cap: false, glide: false, golden: prog.endings.includes('golden') };
  if (ember) drawEmber(c, hx, hy, S * 0.8, look); else drawWren(c, hx, hy, S * 0.8, look);
  // Bouncing arrow over the current node
  c.fillStyle = '#E5484D';
  const ay = Y(nodes[at].y) - S * (ember ? 1.7 : 1.9) - Math.abs(Math.sin(t * 4)) * S * 0.2;
  c.beginPath(); c.moveTo(X(nodes[at].x) - S * 0.2, ay); c.lineTo(X(nodes[at].x) + S * 0.2, ay); c.lineTo(X(nodes[at].x), ay + S * 0.25); c.fill();
}

// ---------------------------------------------------------------- a level

/** What a Golden Acorn is worth where there are no puffs to count. */
const ACORN_GEMS = 10;

function openLevel(id: string) {
  const s = S!;
  clearScreen(s);
  const def = levelById(id)!;
  const data = buildLevel(def);
  const prog = s.prog;
  const tune = tuneOf(s);
  const world = def.id === PEAK ? null : WORLDS[def.world - 1];
  const lp = peekLevel(prog, id);
  /** Only on Hard and Expert, and only for this go. */
  let puffs = levelPuffs(tune), toldNoFlags = false;
  const dragon = prog.asDragon;
  const golden = prog.endings.includes('golden');
  const sim = new Sim({ data, world, tune, dragon, scalesHad: [...lp.scales], shardHad: lp.shard });
  const board = `${id}-${dragon ? 'ember' : 'time'}`;
  setMusic(def.castle ? 'keeper' : 'dragon');
  const theme = data.theme;
  const scalesRun = [false, false, false];
  let shardRun = false;
  let ended = false;
  let poofHandled = false;
  let wonT = 0, cheered = false;
  let camX = Math.max(0, data.start.x - 4);
  const particles: Particle[] = [];
  const rec = new GhostRecorder();
  const ghost: Ghost | null = dragon || tune.assist ? null : bestGhost(s, id);
  const t0 = performance.now();

  // HUD
  const top = h('div', { class: 'topbar ds-top' });
  const pauseBtn = h('button', { class: 'btn white round', type: 'button', 'aria-label': 'Pause' }); pauseBtn.innerHTML = PAUSE_ICON;
  (pauseBtn.firstElementChild as HTMLElement).style.cssText = 'width:30px;height:30px';
  pauseBtn.querySelector('rect')?.setAttribute('fill', INK); pauseBtn.querySelectorAll('rect').forEach((r) => r.setAttribute('fill', INK));
  pauseBtn.addEventListener('click', () => { sfx('tap'); pause(); });
  const puffsP = h('div', { class: 'pill', 'aria-label': 'Puffs left' });
  const gemsP = h('div', { class: 'pill', 'aria-label': 'Gems' });
  const scalesP = h('div', { class: 'pill ds-scales', 'aria-label': 'Dragon Scales' });
  const shardP = h('div', { class: 'pill', 'aria-label': 'Star Shard' });
  const bossBar = h('div', { class: 'pill ds-boss', style: 'display:none' });
  top.append(pauseBtn, ...(puffs === null ? [] : [puffsP]), gemsP);
  if (!def.castle) top.append(scalesP);
  if (data.shard) top.append(shardP);
  top.append(h('div', { class: 'spacer' }), bossBar);
  s.root.append(top);
  const timer: RunTimer = runTimer(s.root, 'dragon', board, s.player);
  const bubble = h('div', { class: 'ds-bubble', role: 'status' });
  s.root.append(bubble);
  const offTouch = touchControls(s.root, dragon
    ? [{ button: 'b', label: 'Puff', colour: 'orange', small: true, icon: PUFF_BTN }, { button: 'a', label: 'Flap', colour: 'green', icon: FLAP_BTN }]
    : [{ button: 'a', label: 'Jump', colour: 'green' }]);
  s.screen.push(() => { top.remove(); timer.dispose(); bubble.remove(); offTouch(); });

  const drawHud = () => {
    if (puffs !== null) puffsP.replaceChildren(iconSpan(dragon ? EMBER_ICON : WREN_ICON, 30), `× ${puffs}`);
    gemsP.replaceChildren(iconSpan(GEM_ICON, 26), String(sim.gemsRun));
    scalesP.replaceChildren(...[0, 1, 2].map((i) => { const sp = iconSpan(SCALE_ICON(scalesRun[i] || lp.scales[i]), 30); if (!scalesRun[i] && lp.scales[i]) sp.style.opacity = '.45'; return sp; }));
    shardP.replaceChildren(iconSpan(SHARD_ICON(shardRun || lp.shard), 30));
    bossBar.style.display = sim.boss && sim.gateClosed ? '' : 'none';
    if (sim.boss && sim.gateClosed) {
      bossBar.replaceChildren(h('b', {}, WORLDS[def.world - 1].bossName), ...Array.from({ length: sim.boss.maxHp }, (_, i) => iconSpan(HEART(i < sim.boss!.hp), 26)));
    }
  };
  drawHud();

  let bubbleT = 0;
  const say = (text: string, icon = STONE_ICON, ms = 6000) => {
    bubble.replaceChildren(iconSpan(icon, 40), h('span', {}, text));
    bubble.classList.add('on');
    bubbleT = ms / 1000;
    speak(text);
  };
  let live = true;
  s.screen.push(() => { live = false; });
  setTimeout(() => { if (live && !ended) say(`${def.id === PEAK ? '' : `${def.id}: `}${def.name}. ${def.intro}`, dragon ? EMBER_ICON : WREN_ICON, 3500); }, 300);
  if (ghost?.who) setTimeout(() => { if (live && !ended) toast(s.root, `Race ${ghost.who}'s ghost!`, 'star'); }, 4000);

  const burst = (x: number, y: number, n: number, colour: string, kind: Particle['kind'] = 'dot', speed = 4, size = 0.1) => {
    for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = speed * (0.4 + Math.random() * 0.6); particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 2, life: 0.7, max: 0.7, colour, size: size * (0.6 + Math.random() * 0.8), kind }); }
  };

  const SOUND: Partial<Record<SimEvent['t'], Sfx>> = {
    gem: 'coin', scale: 'sparkle', shard: 'sparkle', acorn: 'rescue', cap: 'sparkle', capLost: 'oops', stomp: 'pop', bump: 'bonk', jump: 'jump',
    flap: 'jump2', spring: 'boing', flag: 'checkpoint', secret: 'sparkle', poof: 'whoosh', rescue: 'whoosh', exit: 'cheer', gate: 'pound',
    bossHit: 'pound', bossDown: 'cheer', coin: 'rescue', door: 'cheer', puff: 'whoosh', crumble: 'skid', boing: 'boing', bounceOff: 'bonk', clue: 'tap',
  };

  const handle = (e: SimEvent) => {
    const hx = sim.hero.x + sim.hero.w / 2, hy = sim.hero.y + sim.hero.h / 2;
    const snd = SOUND[e.t];
    if (snd) sfx(snd);
    switch (e.t) {
      case 'gem': {
        burst(hx, hy - 0.4, 4, '#4DD8D0');
        if (!dragon) prog.gems++;
        break;
      }
      case 'scale': scalesRun[e.i] = true; burst(hx, hy, 14, '#FF7A45', 'star', 5, 0.14); toast(s.root, `Dragon Scale ${scalesRun.filter(Boolean).length + lp.scales.filter((v, i) => v && !scalesRun[i]).length} of 3!`, 'star'); break;
      case 'shard': shardRun = true; burst(hx, hy, 20, '#FFE14D', 'star', 6, 0.16); say('A Star Shard! It glows like a tiny piece of the night sky.', SHARD_ICON(), 4500); break;
      case 'acorn':
        burst(hx, hy, 12, '#F5C542', 'star');
        if (puffs !== null) { puffs++; toast(s.root, 'Golden Acorn: an extra puff!', 'star'); }
        else { prog.gems += ACORN_GEMS; sim.gemsRun += ACORN_GEMS; toast(s.root, `Golden Acorn: ${ACORN_GEMS} gems!`, 'star'); }
        break;
      case 'cap': burst(hx, hy, 10, '#FFD84D', 'star'); if (!dragon) say('The Feather Cap! Hold Jump in the air to glide. It saves you from one bump.', WREN_ICON, 4500); break;
      case 'capLost': burst(hx, hy, 8, '#FFD84D'); break;
      case 'stomp': burst(e.x, e.y, 8, '#FFD84D', 'star', 4, 0.12); break;
      case 'flag': burst(hx, hy - 1, 10, '#7BC74D', 'star'); if (!tune.checkpoints && !toldNoFlags) toast(s.root, 'Expert: no flags, you go back to the start!', 'star'); toldNoFlags = true; break;
      case 'clue': say(e.text); break;
      case 'secret': burst(hx, hy, 12, '#FFFFFF', 'star', 5, 0.12); break;
      case 'poof': for (let i = 0; i < 12; i++) burst(hx, hy, 1, '#FFFFFF', 'cloud', 2.5, 0.35); break;
      case 'rescue': toast(s.root, 'A bubble carried you back!', 'helper'); break;
      case 'spring': burst(hx, sim.hero.y + sim.hero.h, 6, '#E5484D'); break;
      case 'gate': say(`${WORLDS[def.world - 1].bossName} wants to test you! Jump on them when they are dizzy.`, STONE_ICON, 4500); break;
      case 'bossHit': burst(hx, hy + 0.5, 14, '#FFD84D', 'star', 6, 0.14); break;
      case 'bossDown': say('Hooray! Grab the Dragon Coin!', COIN_ICON(), 4000); break;
      case 'puff': break;
    }
  };

  // The shared pause card, with this level's own Start again and Map
  s.ctx.setMenuExtras([
    { label: 'Start again', icon: 'again', colour: 'orange', onClick: () => openLevel(id) },
    { label: 'Map', icon: 'back', colour: 'blue', onClick: () => openMap() },
  ]);
  const pause = () => { if (!ended) s.ctx.menu(); };

  const onPoofDone = () => {
    const r = spendPuff(puffs);
    puffs = r.left;
    commit();
    if (!r.out) {
      if (puffs !== null) toast(s.root, puffs === 1 ? 'Last puff! Careful now.' : `${puffs} puffs left`, 'star');
      sim.respawn();
      poofHandled = false;
      drawHud();
      return;
    }
    ended = true;
    hush();
    const panel = h('div', { class: 'panel' });
    panel.append(h('div', { class: 'card', style: 'text-align:center' },
      iconSpan(dragon ? EMBER_ICON : WREN_ICON, 90),
      h('h2', {}, 'Out of puffs!'), h('p', { class: 'ds-pause-sub' }, 'Try this level again?'),
      h('div', { class: 'row' },
        button({ icon: 'back', label: 'Map', colour: 'blue', big: true, onClick: () => { panel.remove(); openMap(); } }),
        button({ icon: 'again', label: 'Again', colour: 'green', big: true, onClick: () => { panel.remove(); openLevel(id); } }))));
    s.root.append(panel);
    s.screen.push(() => panel.remove());
    speak('Out of puffs! Try this level again?');
    (panel.querySelector('.btn.green') as HTMLButtonElement).focus({ preventScroll: true });
  };

  const finish = (how: 'exit' | 'coin' | 'door') => {
    ended = true;
    const t = Math.round(sim.time * 10) / 10;
    timer.stop(t);
    const firstClear = !peekLevel(prog, id).done;
    const lp = levelProg(prog, id);
    const newScales = scalesRun.filter((v, i) => v && !lp.scales[i]).length;
    scalesRun.forEach((v, i) => { if (v) lp.scales[i] = true; });
    if (shardRun && !lp.shard) { lp.shard = true; town.report({ game: 'dragon', event: 'star_shard', data: { level: id } }, s.player); }
    lp.done = true;
    if (dragon) lp.dragonTime = lp.dragonTime == null ? t : Math.min(lp.dragonTime, t);
    else {
      const g = rec.done(t);
      if (g && (!lp.ghost || t < lp.ghost.t) && !tune.assist) lp.ghost = g;
      lp.bestTime = lp.bestTime === null ? t : Math.min(lp.bestTime, t);
    }
    for (let i = 0; i < newScales; i++) town.report({ game: 'dragon', event: 'dragon_scale', data: { level: id } }, s.player);
    town.report({ game: 'dragon', event: 'level_finished', data: { level: id, time: t } }, s.player);
    let cards: Card[] = [];
    if (how === 'coin') {
      if (!hasCoin(prog, def.world)) {
        prog.coins.push(def.world);
        town.report({ game: 'dragon', event: 'dragon_coin', data: { world: def.world } }, s.player);
        cards = [coinCard(WORLDS[def.world - 1].boss, prog.coins.length, theme)];
      }
    }
    // Move the explorer on along the map: after a castle, to the next world
    prog.at = nextMainLevel(prog, id);
    let ending: EndingId | null = null;
    if (how === 'door') {
      ending = endingFor(prog);
      cards = [...ENDING_WAKE];
      if (ending === 'wake') cards.push(ENDING_WAKE_TAIL);
      else { cards.push(...ENDING_SECRET); if (ending === 'golden') cards.push(...ENDING_GOLDEN); else cards.push(ENDING_SECRET_TAIL); }
      const order: EndingId[] = ['wake', 'secret', 'golden'];
      for (const e of order.slice(0, order.indexOf(ending) + 1)) if (!prog.endings.includes(e)) prog.endings.push(e);
      town.report({ game: 'dragon', event: 'ending', data: { ending } }, s.player);
    }
    commit();
    const scalesNow = def.castle ? 3 : lp.scales.filter(Boolean).length;
    const coins = 5 + newScales * 3 + Math.floor(sim.gemsRun / 10) + (how === 'coin' && firstClear ? 15 : 0) + (how === 'door' && firstClear ? 40 : 0);
    const results = () => s.ctx.finish({
      stars: scalesNow,
      coins,
      headline: how === 'coin' ? 'Dragon Coin!' : how === 'door' ? 'Ember is awake!' : scalesNow === 3 ? 'All 3 Dragon Scales!' : 'Level done!',
      score: { board, value: t, lowerIsBetter: true, label: `Time ${fmtClock(t)}${!def.castle && scalesNow < 3 ? ` · ${3 - scalesNow} Dragon Scale${3 - scalesNow === 1 ? '' : 's'} still hidden` : ''}` },
    }, { continueLabel: 'Map', onContinue: () => openMap(), onAgain: () => openLevel(id) });
    if (cards.length) {
      cancelAnimationFrame(s.raf);
      const close = storyCards(s.root, cards, results);
      s.screen.push(close);
    } else results();
  };

  let last = performance.now();
  const frame = (now: number) => {
    // No more than 60 frames a second (some iPads refresh at 120)
    if (now - last < 1000 / 60 - 3) { s.raf = requestAnimationFrame(frame); return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = (now - t0) / 1000;
    fit(s);
    input.update();
    if (input.pressed('pause') && !ended) pause();
    if (!ended && !gamePause.on) {
      sim.update(dt, { x: input.move.x, jumpHeld: input.held('a'), jumpPressed: false, down: input.move.y < -0.6, puff: input.held('b') });
      for (const e of sim.events) handle(e);
      if (sim.events.length) drawHud();
      sim.events.length = 0;
      if (sim.state === 'play') rec.add(sim.time, sim.hero.x, sim.hero.y, 0, sim.hero.facing);
      timer.set(sim.time);
      if (sim.state === 'poof' && sim.poofT <= 0 && !poofHandled) { poofHandled = true; onPoofDone(); }
      if (sim.state === 'won') {
        wonT += dt;
        if (!cheered) { cheered = true; burst(sim.hero.x, sim.hero.y, 24, '#FFD84D', 'star', 7, 0.16); }
        if (wonT > 1.3) { const how = data.door ? 'door' : data.boss ? 'coin' : 'exit'; finish(how); }
      }
    }
    bubbleT -= dt;
    if (bubbleT <= 0) bubble.classList.remove('on');
    for (const p of particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 9 * dt; }
    for (let i = particles.length - 1; i >= 0; i--) if (particles[i].life <= 0) particles.splice(i, 1);

    // Camera
    const viewRows = 12.6;
    const TS = s.H / viewRows;
    const viewW = s.W / TS;
    const hero = sim.hero;
    let target = hero.x + hero.w / 2 - viewW * 0.42 + hero.facing * 1.2;
    let minX = 0;
    if (sim.gateClosed && data.arena) minX = data.arena.gate - 0.5;
    const maxX = Math.max(minX, data.grid.w - viewW);
    target = Math.max(minX, Math.min(maxX, target));
    camX += (target - camX) * Math.min(1, dt * 6);
    if (sim.gateClosed) camX = Math.max(minX, Math.min(maxX, camX));
    const camY = ROWS - viewRows;
    const shake = sim.shake > 0 ? (Math.random() - 0.5) * 0.25 : 0;
    drawLevel(s.c, s.W, s.H, TS, camX + shake, camY, sim, theme, t, particles, ghost, dragon, golden);
    s.raf = requestAnimationFrame(frame);
  };
  s.raf = requestAnimationFrame(frame);

  if (typeof location !== 'undefined' && location.search.includes('test')) {
    (window as any).__dragon = {
      sim, level: id,
      teleport: (x: number, y: number) => { sim.hero.x = x; sim.hero.y = y; sim.hero.vx = 0; sim.hero.vy = 0; },
      win: () => { sim.state = 'won'; },
      poof: () => sim.poof('hit'),
      openLevel, openMap, prog,
    };
  }
}

function bestGhost(s: Session, id: string): Ghost | null {
  let best: Ghost | null = null;
  for (const p of getSave().players) {
    const g = (p.games.dragon as DragonProgress | undefined)?.levels?.[id]?.ghost;
    if (!g || !Array.isArray(g.d) || !g.d.length) continue;
    if (!best || g.t < best.t) best = { ...g, who: p.id === s.player.id ? undefined : p.name };
  }
  return best;
}

function drawLevel(c: CanvasRenderingContext2D, W: number, H: number, S: number, camX: number, camY: number, sim: Sim, theme: Theme, t: number, particles: Particle[], ghost: Ghost | null, dragon: boolean, golden: boolean) {
  const d = sim.d;
  drawBackground(c, theme, camX, W, H, S, t);
  const X = (x: number) => (x - camX) * S, Y = (y: number) => (y - camY) * S;
  const onScreen = (x: number, w = 2) => x + w > camX - 1 && x < camX + W / S + 1;
  if (d.exit && onScreen(d.exit.x, 3)) drawGate(c, X(d.exit.x), Y(d.exit.y), S, t);
  if (d.door) drawDoor(c, X(d.door.x + 0.5), Y(d.door.y + 1), S, sim.state === 'won' ? 6 : 0, 0, t);
  drawTiles(c, sim.grid, theme, camX, camY, S, W, sim.revealed, sim.crumbling, t);
  for (const p of sim.platforms) if (onScreen(p.x, 3)) drawPlatform(c, p, theme, X(p.x), Y(p.y), S);
  for (const sp of sim.springs) if (onScreen(sp.x)) drawSpring(c, X(sp.x), Y(sp.y), S, sp.squash);
  for (const f of sim.flags) if (onScreen(f.x)) drawFlag(c, X(f.x), Y(f.y), S, f.on, t);
  for (const cl of sim.clues) if (onScreen(cl.x)) drawClue(c, X(cl.x), Y(cl.y), S, cl.near, t);
  for (const it of sim.items) if (onScreen(it.x)) drawItem(c, it, X(it.x), Y(it.y), S, t);
  for (const e of sim.enemies) if (!e.alive && e.popT <= 0 && e.bed !== null && sim.popped.has(e.i) && onScreen(e.sx)) drawFlower(c, X(e.sx + 0.5), Y(e.bed), S, t + e.i);
  for (const e of sim.enemies) if (onScreen(e.x)) drawEnemy(c, e, theme, X(e.x), Y(e.y), S, t);
  if (sim.boss) drawBoss(c, sim.boss, X(sim.boss.x), Y(sim.boss.y), S, t);
  // The family ghost
  if (ghost) {
    const g = ghostAt(ghost, sim.time);
    if (g && onScreen(g.x)) {
      drawWren(c, X(g.x + 0.35), Y(g.y + 1.3), S, { facing: g.facing >= 0 ? 1 : -1, t, speed: 6, air: false, cap: false, glide: false, alpha: 0.35 });
      if (ghost.who) { c.fillStyle = 'rgba(47,59,82,.6)'; c.font = `700 ${Math.round(S * 0.32)}px Fredoka, sans-serif`; c.textAlign = 'center'; c.fillText(ghost.who, X(g.x + 0.35), Y(g.y - 0.6)); }
    }
  }
  // The hero
  const hero = sim.hero;
  if (sim.state !== 'poof') {
    const look = { facing: hero.facing, t, speed: hero.vx, air: !hero.onGround, cap: sim.cap, glide: hero.gliding, golden, flash: sim.inv > 0 && Math.floor(sim.inv * 10) % 2 === 0 };
    const fx = X(hero.x + hero.w / 2), fy = Y(hero.y + hero.h);
    if (dragon) drawEmber(c, fx, fy, S, { ...look, puff: sim.puffShow });
    else drawWren(c, fx, fy, S, look);
    if (hero.y + hero.h < camY + 0.3) {
      // Off the top of the screen: a little arrow shows where
      c.fillStyle = '#E5484D'; c.beginPath(); c.moveTo(fx - S * 0.25, S * 0.5); c.lineTo(fx + S * 0.25, S * 0.5); c.lineTo(fx, S * 0.15); c.fill();
    }
  }
  for (const sh of sim.shots) drawShot(c, sh, X(sh.x), Y(sh.y), S, t);
  drawParticles(c, particles, camX, camY, S);
  if (sim.wind) {
    c.strokeStyle = 'rgba(255,255,255,.6)'; c.lineWidth = S * 0.06;
    for (let i = 0; i < 8; i++) { const y = ((i * 0.13 + t * 0.1) % 1) * H; const x = ((t * (sim.wind > 0 ? 1 : -1) * 0.8 + i * 0.37) % 1 + 1) % 1 * W; c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.sign(sim.wind) * S * 1.2, y); c.stroke(); }
  }
}

function replayEndings() {
  const s = S!;
  const e = s.prog.endings;
  const cards: Card[] = [...INTRO.slice(0, 1), ...ENDING_WAKE];
  if (e.includes('secret')) cards.push(...ENDING_SECRET);
  if (e.includes('golden')) cards.push(...ENDING_GOLDEN);
  cancelAnimationFrame(s.raf);
  const close = storyCards(s.root, cards, () => openMap());
  s.screen.push(close);
}

// ---------------------------------------------------------------- module

const game: GameModule = {
  start(container, profile, ctx) {
    const canvas = h('canvas', { class: 'ds-canvas', 'aria-label': "Dragon's Secret" }) as HTMLCanvasElement;
    container.classList.add('dragon-game');
    container.append(canvas);
    const s: Session = { root: container, player: profile, ctx, prog: progress(profile), canvas, c: canvas.getContext('2d')!, raf: 0, offs: [], screen: [], W: 1, H: 1 };
    S = s;
    fit(s);
    const onResize = () => fit(s);
    window.addEventListener('resize', onResize);
    s.offs.push(() => window.removeEventListener('resize', onResize));
    if (!s.prog.seenIntro) {
      const close = storyCards(container, INTRO, () => { s.prog.seenIntro = true; commit(); openMap(); });
      s.screen.push(close);
    } else openMap();
  },
  stop() {
    if (!S) return;
    clearScreen(S);
    S.offs.forEach((f) => f());
    S.canvas.remove();
    S = null;
  },
};

export default game;
