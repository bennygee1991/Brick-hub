/**
 * Dragon's Secret: drawing with the 2D canvas. The painted toys come from look.ts.
 * Everything can also be drawn from shapes (no picture files), which is what shows
 * while the pictures are on their way, or if they never come.
 */
import { PAL as CPAL } from '../../core/palette';
import { backdrop, blobMask, bug, groundFrame, hero, keeper, paint, sheet } from './look';
import { drawSprite } from '../../core/sprites';
import type { EnemyKind, Theme } from './levels';
import { T, type Grid } from './physics';
import type { Boss, Enemy, Item, Platform, Shot } from './sim';

export const INK = CPAL.ink;
/** Outlines are softer than the eyes. */
const LINE = 'rgba(35,50,74,.6)';

export interface Pal { sky: [string, string]; far: string; mid: string; top: string; body: string; dark: string; ledge: string; water: string }

/** Each world's colours, from the design pack's colour scheme. No sky is darker than navy. */
export const PAL: Record<Theme, Pal> = {
  meadow: { sky: [CPAL.sky, CPAL.cream], far: CPAL.mint, mid: CPAL.leaf, top: CPAL.grass, body: CPAL.oak, dark: CPAL.wood, ledge: CPAL.wood, water: CPAL.blue },
  sands: { sky: [CPAL.peach, CPAL.butter], far: CPAL.sand, mid: CPAL.oak, top: CPAL.sand, body: CPAL.oak, dark: CPAL.wood, ledge: CPAL.terracotta, water: CPAL.teal },
  frost: { sky: [CPAL.sky, CPAL.white], far: CPAL.glass, mid: CPAL.sky, top: CPAL.white, body: CPAL.glass, dark: CPAL.steel, ledge: CPAL.steel, water: CPAL.blue },
  jungle: { sky: [CPAL.mint, CPAL.cream], far: CPAL.leaf, mid: CPAL.green, top: CPAL.grass, body: CPAL.wood, dark: CPAL.brick_dark, ledge: CPAL.wood, water: CPAL.teal },
  caves: { sky: [CPAL.plum, CPAL.navy], far: CPAL.purple, mid: CPAL.plum, top: CPAL.lilac, body: CPAL.purple, dark: CPAL.plum, ledge: CPAL.lilac, water: CPAL.teal },
  sky: { sky: [CPAL.lilac, CPAL.paper], far: CPAL.white, mid: CPAL.pink, top: CPAL.white, body: CPAL.cream, dark: CPAL.lilac, ledge: CPAL.pink, water: CPAL.sky },
  castle: { sky: [CPAL.plum, CPAL.lilac], far: CPAL.plum, mid: CPAL.purple, top: CPAL.cream, body: CPAL.stone, dark: CPAL.slate, ledge: CPAL.wood, water: CPAL.lilac },
  peak: { sky: [CPAL.peach, CPAL.lilac], far: CPAL.purple, mid: CPAL.plum, top: CPAL.cream, body: CPAL.lilac, dark: CPAL.plum, ledge: CPAL.oak, water: CPAL.blue },
};

const TAU = Math.PI * 2;

function rr(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath();
  c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}
function circle(c: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string, stroke?: string, lw = 0) {
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fillStyle = fill; c.fill();
  if (stroke) { c.lineWidth = lw; c.strokeStyle = stroke; c.stroke(); }
}
function ellipse(c: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, fill: string, rot = 0) {
  c.beginPath(); c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), rot, 0, TAU); c.fillStyle = fill; c.fill();
}
/** Small deterministic noise for decoration. */
const hash = (n: number) => { const s = Math.sin(n * 127.1) * 43758.5453; return s - Math.floor(s); };

// ---------------------------------------------------------------- backgrounds

/** The sky is one thin strip, made once for each height and stretched across. */
let skyMade: { key: string; cv: HTMLCanvasElement } | null = null;
function skyOf(theme: Theme, p: Pal, H: number): HTMLCanvasElement {
  const key = `${theme}:${H}`;
  if (skyMade?.key === key) return skyMade.cv;
  const cv = document.createElement('canvas');
  cv.width = 4; cv.height = Math.max(1, Math.round(H));
  const c = cv.getContext('2d')!, g = c.createLinearGradient(0, 0, 0, cv.height);
  g.addColorStop(0, p.sky[0]); g.addColorStop(1, p.sky[1]);
  c.fillStyle = g; c.fillRect(0, 0, 4, cv.height);
  skyMade = { key, cv };
  return cv;
}

export const drawSky = (c: CanvasRenderingContext2D, theme: Theme, W: number, H: number): void => { c.drawImage(skyOf(theme, PAL[theme], H), 0, 0, W, H); };

export function drawBackground(c: CanvasRenderingContext2D, theme: Theme, camX: number, W: number, H: number, S: number, t: number) {
  const p = PAL[theme];
  drawSky(c, theme, W, H);
  if (backdrop(c, theme, camX, W, H, S)) return;
  const layer = (factor: number, fn: (x: number, i: number) => void, spacing: number) => {
    const off = camX * S * factor;
    const first = Math.floor(off / spacing) - 1;
    for (let i = first; i < first + W / spacing + 3; i++) fn(i * spacing - off, i);
  };
  if (theme === 'caves' || theme === 'castle') {
    // Back wall: stones or crystals
    layer(0.2, (x, i) => {
      if (theme === 'castle') {
        c.fillStyle = 'rgba(255,255,255,.05)';
        for (let r = 0; r < 7; r++) rr(c, x + (r % 2) * S, r * H / 7 + 4, S * 1.8, H / 7 - 8, 6), c.fill();
        // Windows with light
        if (i % 3 === 0) { c.fillStyle = CPAL.butter; rr(c, x + S * 0.6, H * 0.22, S * 0.7, S * 1.3, S * 0.35); c.fill(); }
        // Banners
        if (i % 4 === 1) { c.fillStyle = CPAL.red; c.beginPath(); c.moveTo(x, H * 0.12); c.lineTo(x + S * 0.9, H * 0.12); c.lineTo(x + S * 0.9, H * 0.42); c.lineTo(x + S * 0.45, H * 0.36); c.lineTo(x, H * 0.42); c.fill(); }
      } else {
        const h = (0.25 + hash(i) * 0.35) * H;
        c.fillStyle = p.far;
        c.beginPath(); c.moveTo(x - S, 0); c.lineTo(x + S * 0.6, h); c.lineTo(x + S * 2.2, 0); c.fill();
        // Glowing mushrooms
        if (i % 2 === 0) {
          const mx = x + S, my = H * 0.86;
          c.fillStyle = CPAL.lilac; c.fillRect(mx - S * 0.08, my - S * 0.7, S * 0.16, S * 0.7);
          ellipse(c, mx, my - S * 0.7, S * 0.45, S * 0.25, i % 4 === 0 ? CPAL.teal : CPAL.pink);
          c.globalAlpha = 0.25 + 0.15 * Math.sin(t * 2 + i); circle(c, mx, my - S * 0.7, S * 0.9, i % 4 === 0 ? CPAL.teal : CPAL.pink); c.globalAlpha = 1;
        }
      }
    }, S * 2.4);
    return;
  }
  // Sun or moon-ish glow
  circle(c, W * 0.8 - camX * S * 0.02, H * 0.18, S * 1.1, theme === 'peak' ? CPAL.butter : 'rgba(255,255,255,.7)');
  // Clouds
  layer(0.08, (x, i) => {
    const y = H * (0.1 + hash(i + 3) * 0.2);
    c.fillStyle = 'rgba(255,255,255,.85)';
    ellipse(c, x, y, S * 1.3, S * 0.45, 'rgba(255,255,255,.85)');
    ellipse(c, x + S * 0.7, y - S * 0.25, S * 0.8, S * 0.5, 'rgba(255,255,255,.85)');
  }, S * 7);
  // Far layer
  layer(0.15, (x, i) => {
    c.fillStyle = p.far;
    if (theme === 'frost' || theme === 'peak') {
      const h = H * (0.35 + hash(i) * 0.2);
      c.beginPath(); c.moveTo(x - S * 3, H); c.lineTo(x, H - h); c.lineTo(x + S * 3, H); c.fill();
      c.fillStyle = CPAL.white; c.beginPath(); c.moveTo(x - S * 0.75, H - h + S); c.lineTo(x, H - h); c.lineTo(x + S * 0.75, H - h + S); c.fill();
    } else if (theme === 'sky') {
      ellipse(c, x, H * 0.75, S * 3, S * 1.2, CPAL.white);
      ellipse(c, x + S * 2, H * 0.7, S * 2, S * 1.2, CPAL.white);
      if (i % 3 === 0) { c.fillStyle = CPAL.pink; c.fillRect(x - S * 0.5, H * 0.5, S, H * 0.2); c.beginPath(); c.moveTo(x - S * 0.7, H * 0.5); c.lineTo(x, H * 0.38); c.lineTo(x + S * 0.7, H * 0.5); c.fill(); }
    } else {
      ellipse(c, x, H * 0.82, S * 3.2, S * (1.6 + hash(i) * 1.2), p.far);
    }
  }, S * 5);
  // Middle layer: trees, cacti, pines, vines
  layer(0.4, (x, i) => {
    const base = H * 0.9;
    if (hash(i + 11) < 0.35) return;
    if (theme === 'meadow') {
      c.fillStyle = CPAL.wood; c.fillRect(x - S * 0.1, base - S * 1.4, S * 0.2, S * 1.4);
      circle(c, x, base - S * 1.7, S * 0.7, p.mid);
      circle(c, x - S * 0.4, base - S * 1.4, S * 0.5, p.mid);
    } else if (theme === 'sands') {
      c.fillStyle = CPAL.green; rr(c, x - S * 0.22, base - S * 1.8, S * 0.44, S * 1.8, S * 0.22); c.fill();
      rr(c, x - S * 0.7, base - S * 1.3, S * 0.3, S * 0.7, S * 0.15); c.fill();
      rr(c, x + S * 0.4, base - S * 1.5, S * 0.3, S * 0.6, S * 0.15); c.fill();
    } else if (theme === 'frost' || theme === 'peak') {
      c.fillStyle = theme === 'peak' ? CPAL.purple : CPAL.blue;
      for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x - S * (0.8 - k * 0.2), base - S * k * 0.6); c.lineTo(x, base - S * (1.1 + k * 0.6)); c.lineTo(x + S * (0.8 - k * 0.2), base - S * k * 0.6); c.fill(); }
    } else if (theme === 'jungle') {
      c.strokeStyle = CPAL.leaf; c.lineWidth = S * 0.12; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + S * 0.6 * Math.sin(t + i), H * 0.3, x, H * 0.55); c.stroke();
      ellipse(c, x, H * 0.55, S * 0.35, S * 0.18, CPAL.green);
      ellipse(c, x + S * 1.4, base - S * 0.4, S * 1.2, S * 0.8, p.mid);
    } else if (theme === 'sky') {
      ellipse(c, x, H * 0.4 + Math.sin(t * 0.5 + i) * S * 0.2, S * 1.1, S * 0.4, 'rgba(255,255,255,.9)');
    }
  }, S * 3.2);
}

// ---------------------------------------------------------------- tiles

const tileCache = new Map<string, HTMLCanvasElement>();

function makeTile(theme: Theme, kind: string, S: number): HTMLCanvasElement {
  const k = `${theme}:${kind}:${S}`;
  const hit = tileCache.get(k);
  if (hit) return hit;
  const cv = document.createElement('canvas');
  cv.width = cv.height = Math.ceil(S);
  const c = cv.getContext('2d')!;
  const p = PAL[theme];
  const s = cv.width;
  switch (kind) {
    case 'ground': case 'groundTop': {
      if (theme === 'castle') {
        c.fillStyle = p.body; c.fillRect(0, 0, s, s);
        c.strokeStyle = p.dark; c.lineWidth = Math.max(1, s * 0.05);
        c.strokeRect(1, 1, s - 2, s / 2 - 1); c.strokeRect(-s / 2, s / 2, s, s / 2 - 1); c.strokeRect(s / 2, s / 2, s, s / 2 - 1);
        if (kind === 'groundTop') { c.fillStyle = p.top; c.fillRect(0, 0, s, s * 0.14); }
        break;
      }
      c.fillStyle = p.body; c.fillRect(0, 0, s, s);
      c.fillStyle = p.dark;
      for (let i = 0; i < 3; i++) { const x = hash(i * 3 + s) * s, y = hash(i * 7 + 1) * s; ellipse(c, x, y, s * 0.09, s * 0.06, p.dark); }
      if (kind === 'groundTop') {
        c.fillStyle = p.top;
        c.fillRect(0, 0, s, s * 0.3);
        for (let i = 0; i < 4; i++) { c.beginPath(); c.arc((i + 0.5) * s / 4, s * 0.3, s / 8, 0, Math.PI); c.fill(); }
        c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(0, s * 0.04, s, s * 0.06);
      }
      break;
    }
    case 'brick': {
      c.fillStyle = theme === 'castle' ? p.dark : CPAL.wood; c.fillRect(0, 0, s, s);
      c.fillStyle = theme === 'castle' ? p.body : CPAL.oak;
      const m = s * 0.06;
      rr(c, m, m, s / 2 - m * 1.5, s / 2 - m * 1.5, s * 0.06); c.fill();
      rr(c, s / 2 + m / 2, m, s / 2 - m * 1.5, s / 2 - m * 1.5, s * 0.06); c.fill();
      rr(c, m, s / 2 + m / 2, s - m * 2, s / 2 - m * 1.5, s * 0.06); c.fill();
      break;
    }
    case 'oneway': {
      if (theme === 'sky' || theme === 'peak') {
        ellipse(c, s * 0.5, s * 0.25, s * 0.55, s * 0.22, CPAL.white);
        ellipse(c, s * 0.25, s * 0.18, s * 0.25, s * 0.16, CPAL.white);
        ellipse(c, s * 0.75, s * 0.18, s * 0.25, s * 0.16, CPAL.white);
      } else if (theme === 'jungle') {
        ellipse(c, s * 0.5, s * 0.2, s * 0.56, s * 0.18, CPAL.green);
        c.strokeStyle = CPAL.leaf; c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(s * 0.5, s * 0.2); c.lineTo(s * 0.9, s * 0.1); c.stroke();
      } else {
        c.fillStyle = p.ledge; rr(c, 0, 0, s, s * 0.32, s * 0.1); c.fill();
        c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(s * 0.1, s * 0.05, s * 0.8, s * 0.06);
        c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(s * 0.48, 0, s * 0.04, s * 0.32);
      }
      break;
    }
    case 'prize': case 'prizeCap': case 'used': {
      const used = kind === 'used';
      c.fillStyle = used ? CPAL.sand : CPAL.orange; rr(c, s * 0.03, s * 0.03, s * 0.94, s * 0.94, s * 0.18); c.fill();
      c.lineWidth = s * 0.06; c.strokeStyle = used ? CPAL.wood : CPAL.orange; c.stroke();
      if (!used) {
        // A gem on the front (or a feather)
        c.fillStyle = kind === 'prizeCap' ? CPAL.white : CPAL.teal;
        c.beginPath(); c.moveTo(s * 0.5, s * 0.22); c.lineTo(s * 0.74, s * 0.46); c.lineTo(s * 0.5, s * 0.78); c.lineTo(s * 0.26, s * 0.46); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(s * 0.14, s * 0.12, s * 0.2, s * 0.08);
      } else {
        c.fillStyle = CPAL.wood; for (const [x, y] of [[0.22, 0.22], [0.78, 0.22], [0.22, 0.78], [0.78, 0.78]]) circle(c, x * s, y * s, s * 0.05, CPAL.wood);
      }
      break;
    }
    case 'thorn': {
      const col = theme === 'frost' ? CPAL.sky : theme === 'caves' ? CPAL.purple : theme === 'sands' ? CPAL.leaf : CPAL.leaf;
      ellipse(c, s * 0.5, s * 0.7, s * 0.5, s * 0.32, col);
      c.fillStyle = CPAL.white;
      for (let i = 0; i < 4; i++) { const x = s * (0.15 + i * 0.23); c.beginPath(); c.moveTo(x - s * 0.07, s * 0.55); c.lineTo(x, s * 0.25); c.lineTo(x + s * 0.07, s * 0.55); c.fill(); }
      circle(c, s * 0.3, s * 0.72, s * 0.06, CPAL.red); circle(c, s * 0.68, s * 0.8, s * 0.06, CPAL.red);
      break;
    }
    case 'crumble': {
      c.fillStyle = CPAL.sand; rr(c, s * 0.04, s * 0.04, s * 0.92, s * 0.92, s * 0.12); c.fill();
      c.strokeStyle = CPAL.wood; c.lineWidth = s * 0.06;
      c.beginPath(); c.moveTo(s * 0.2, s * 0.1); c.lineTo(s * 0.45, s * 0.45); c.lineTo(s * 0.3, s * 0.9); c.moveTo(s * 0.45, s * 0.45); c.lineTo(s * 0.85, s * 0.55); c.stroke();
      break;
    }
  }
  tileCache.set(k, cv);
  return cv;
}

/** A tile from the painted set, at the size it is shown, so joins stay sharp. Null if the set is not here. */
function artTile(theme: Theme, name: string, S: number): HTMLCanvasElement | null {
  const a = sheet(`tiles-${theme}`), f = a?.frames[name];
  if (!a || !f) return null;
  const k = `${theme}:art:${name}:${S}`;
  let cv = tileCache.get(k);
  if (!cv) {
    cv = document.createElement('canvas');
    const s = cv.width = cv.height = Math.ceil(S);
    const c = cv.getContext('2d')!;
    c.imageSmoothingQuality = 'high';
    drawSprite(c, a, name, 0, s / 2, s / 2, s);
    tileCache.set(k, cv);
  }
  return cv;
}

export function clearTileCache() { tileCache.clear(); }

const solidish = (tt: number) => tt === T.Ground || tt === T.Fake || tt === T.Brick;
/** Which of its neighbours each piece of ground touches. Ground never changes shape, so once is enough. */
const masks = new WeakMap<Grid, Uint8Array>();
function maskOf(g: Grid): Uint8Array {
  let m = masks.get(g);
  if (!m) {
    m = new Uint8Array(g.w * g.h);
    const on = (x: number, y: number) => x < 0 || x >= g.w || y >= g.h || (y >= 0 && solidish(g.t[y * g.w + x]));
    for (let y = 0; y < g.h; y++) for (let x = 0; x < g.w; x++) if (solidish(g.t[y * g.w + x])) m[y * g.w + x] = blobMask((dx, dy) => on(x + dx, y + dy));
    masks.set(g, m);
  }
  return m;
}
const CRATE: Partial<Record<number, string>> = { [T.Prize]: 'crate_gem_still', [T.PrizeCap]: 'crate_cap_still', [T.Used]: 'crate_used_still' };
/** What a tile is called in the painted set. */
function artName(g: Grid, m: Uint8Array, tt: number, x: number, y: number, t: number, crumbling: number | undefined): string {
  const beside = (dx: number) => g.t[y * g.w + x + dx] === T.OneWay && x + dx >= 0 && x + dx < g.w;
  switch (tt) {
    case T.Ground: case T.Fake: return groundFrame(m[y * g.w + x], x, y);
    case T.Brick: return 'brick_still';
    case T.OneWay: return `ledge_${beside(-1) ? (beside(1) ? 'mid' : 'right') : beside(1) ? 'left' : 'one'}`;
    case T.Thorn: return `thorn_sway_0${Math.floor(t * 3 + x) % 4}`;
    case T.Crumble: return `crumble_${crumbling === undefined ? 0 : crumbling > 0.22 ? 1 : 2}`;
    case T.Water: return y > 0 && g.t[(y - 1) * g.w + x] === T.Water ? 'water_body' : `water_top_0${Math.floor(t * 3) % 4}`;
    default: return '';
  }
}

export function drawTiles(c: CanvasRenderingContext2D, g: Grid, theme: Theme, camX: number, camY: number, S: number, W: number, revealed: Set<number>, crumbling: Map<number, number>, t: number) {
  const x0 = Math.max(0, Math.floor(camX) - 1), x1 = Math.min(g.w - 1, Math.ceil(camX + W / S) + 1);
  const p = PAL[theme];
  const crates = !!sheet('props'), m = maskOf(g);
  for (let y = 0; y < g.h; y++) for (let x = x0; x <= x1; x++) {
    const tt = g.t[y * g.w + x];
    if (tt === T.Empty || tt === T.Hidden) continue;
    const sx = Math.round((x - camX) * S), sy = Math.round((y - camY) * S);
    const tw = Math.round((x + 1 - camX) * S) - sx, th = Math.round((y + 1 - camY) * S) - sy;
    const spot = y * 10000 + x;
    if (crates && CRATE[tt]) { paint(c, 'props', CRATE[tt]!, 0, sx + tw / 2, sy + th, S); continue; }
    const art = artTile(theme, artName(g, m, tt, x, y, t, crumbling.get(spot)), S);
    if (art) {
      if (tt === T.Fake && revealed.has(spot)) c.globalAlpha = 0.32;
      if (tt === T.Water) c.globalAlpha = 0.9;
      c.drawImage(art, sx + (tt === T.Crumble && crumbling.has(spot) ? Math.sin(t * 60) * S * 0.04 : 0), sy, tw, th);
      c.globalAlpha = 1;
      continue;
    }
    if (tt === T.Water) {
      const top = y === 0 || g.t[(y - 1) * g.w + x] !== T.Water;
      c.fillStyle = p.water; c.globalAlpha = 0.88;
      c.fillRect(sx, sy + (top ? S * 0.3 : 0), S + 1, top ? S * 0.7 : S + 1);
      if (top) {
        c.fillStyle = 'rgba(255,255,255,.6)';
        const wv = Math.sin(t * 3 + x) * S * 0.06;
        c.fillRect(sx, sy + S * 0.3 + wv, S + 1, S * 0.08);
      }
      c.globalAlpha = 1;
      continue;
    }
    let kind = 'ground';
    switch (tt) {
      case T.Ground: case T.Fake: { const above = y > 0 ? g.t[(y - 1) * g.w + x] : 0; kind = solidish(above) ? 'ground' : 'groundTop'; break; }
      case T.Brick: kind = 'brick'; break;
      case T.OneWay: kind = 'oneway'; break;
      case T.Prize: kind = 'prize'; break;
      case T.PrizeCap: kind = 'prizeCap'; break;
      case T.Used: kind = 'used'; break;
      case T.Thorn: kind = 'thorn'; break;
      case T.Crumble: kind = 'crumble'; break;
    }
    const k = spot;
    if (tt === T.Fake && revealed.has(k)) c.globalAlpha = 0.32;
    let dx = 0;
    if (tt === T.Crumble && crumbling.has(k)) dx = Math.sin(t * 60) * S * 0.05;
    c.drawImage(makeTile(theme, kind, S), sx + dx, sy, tw, th);
    c.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------- the explorer and the dragon

export interface HeroLook { facing: 1 | -1; t: number; speed: number; air: boolean; cap: boolean; glide: boolean; golden?: boolean; alpha?: number; flash?: boolean; vy?: number; /** Seconds since leaving the ground. */ airT?: number; /** Something special to do instead: 'cheer', 'poof'. */ act?: string; actT?: number }

/** Wren the explorer. (x, y) is the middle of the feet in pixels; s is one tile. */
export function drawWren(c: CanvasRenderingContext2D, x: number, y: number, s: number, o: HeroLook) {
  if (hero(c, 'wren', x, y, s, o)) return;
  c.save();
  c.globalAlpha = o.alpha ?? 1;
  if (o.flash) c.globalAlpha *= 0.45;
  c.translate(x, y);
  c.scale(o.facing, 1);
  const k = s / 64; // drawn on a 64-per-tile grid
  c.scale(k, k);
  c.lineJoin = 'round'; c.lineCap = 'round';
  const run = Math.min(1, Math.abs(o.speed) / 8);
  const ph = o.t * 14;
  const bob = o.air ? 0 : Math.abs(Math.sin(ph)) * 3 * run;
  const legA = o.air ? -0.5 : Math.sin(ph) * 0.8 * run;
  const legB = o.air ? 0.4 : -Math.sin(ph) * 0.8 * run;
  const coat = o.golden ? CPAL.yellow : CPAL.teal;
  const scarf = o.golden ? CPAL.butter : CPAL.red;
  // Legs
  const leg = (a: number, dx: number) => {
    c.save(); c.translate(dx, -30); c.rotate(a);
    c.fillStyle = CPAL.navy; rr(c, -6, 0, 12, 22, 5); c.fill();
    c.fillStyle = CPAL.wood; rr(c, -7, 18, 17, 10, 5); c.fill();
    c.restore();
  };
  leg(legB, 5); leg(legA, -5);
  c.translate(0, -bob);
  // Backpack
  c.fillStyle = CPAL.wood; rr(c, -24, -66, 16, 30, 6); c.fill();
  c.fillStyle = CPAL.ivory; rr(c, -27, -74, 12, 10, 4); c.fill();
  // Body (coat)
  c.fillStyle = coat; rr(c, -15, -66, 30, 38, 12); c.fill();
  c.strokeStyle = LINE; c.lineWidth = 3; c.stroke();
  c.fillStyle = CPAL.yellow; circle(c, 0, -50, 2.6, CPAL.yellow); circle(c, 0, -40, 2.6, CPAL.yellow);
  // Arm
  const arm = o.glide ? -2.2 : o.air ? -1.6 : Math.sin(ph + Math.PI) * 0.7 * run;
  c.save(); c.translate(4, -60); c.rotate(arm);
  c.fillStyle = coat; rr(c, -5, 0, 10, 22, 5); c.fill();
  circle(c, 0, 24, 5.5, CPAL.peach);
  c.restore();
  // Scarf
  const flap = Math.sin(o.t * 9) * 3;
  c.fillStyle = scarf; rr(c, -14, -70, 28, 8, 4); c.fill();
  c.beginPath(); c.moveTo(-12, -68); c.lineTo(-28, -64 + flap); c.lineTo(-26, -56 + flap); c.lineTo(-10, -62); c.fill();
  // Head
  circle(c, 2, -86, 17, CPAL.peach, LINE, 3);
  // Hair
  c.fillStyle = CPAL.wood;
  c.beginPath(); c.arc(-4, -90, 15, Math.PI * 0.6, Math.PI * 1.5); c.fill();
  ellipse(c, -15, -80, 6, 9, CPAL.wood);
  // Face
  circle(c, 9, -88, 2.6, INK); circle(c, 16, -88, 2.2, INK);
  ellipse(c, 10, -80, 4, 2.4, CPAL.pink);
  c.strokeStyle = LINE; c.lineWidth = 2.4; c.beginPath(); c.arc(12, -82, 4, 0.2, Math.PI - 0.6); c.stroke();
  // Explorer hat
  c.fillStyle = o.golden ? CPAL.butter : CPAL.oak;
  ellipse(c, 2, -100, 24, 6, c.fillStyle as string);
  c.beginPath(); c.moveTo(-14, -100); c.quadraticCurveTo(2, -124, 18, -100); c.fill();
  c.strokeStyle = LINE; c.lineWidth = 3; c.stroke();
  c.fillStyle = CPAL.wood; c.fillRect(-13, -104, 30, 4);
  if (o.cap) {
    // The Feather Cap: a big golden feather
    c.save(); c.translate(-8, -110); c.rotate(-0.7 + Math.sin(o.t * 6) * 0.08);
    ellipse(c, 0, -14, 6, 16, CPAL.yellow);
    c.strokeStyle = CPAL.orange; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 2); c.lineTo(0, -28); c.stroke();
    c.restore();
  }
  if (o.glide) {
    // Feather wings out
    c.globalAlpha *= 0.85;
    ellipse(c, -18, -56, 22, 7, CPAL.butter, -0.3);
    ellipse(c, 22, -58, 22, 7, CPAL.butter, 0.3);
  }
  c.restore();
}

/** Ember the dragon. */
export function drawEmber(c: CanvasRenderingContext2D, x: number, y: number, s: number, o: HeroLook & { puff?: number; sleepy?: boolean; big?: number }) {
  if (hero(c, 'ember', x, y, s, o)) return;
  c.save();
  c.globalAlpha = o.alpha ?? 1;
  if (o.flash) c.globalAlpha *= 0.45;
  c.translate(x, y);
  c.scale(o.facing, 1);
  const k = (s / 64) * (o.big ?? 1);
  c.scale(k, k);
  c.lineJoin = 'round';
  const run = Math.min(1, Math.abs(o.speed) / 8);
  const ph = o.t * 13;
  const wing = o.air ? Math.sin(o.t * 18) * 0.6 : 0.2 + Math.sin(o.t * 2) * 0.05;
  const body = o.golden ? CPAL.yellow : CPAL.orange;
  // Tail
  c.fillStyle = body;
  c.beginPath(); c.moveTo(-18, -22); c.quadraticCurveTo(-46, -20 + Math.sin(o.t * 4) * 4, -50, -40); c.lineTo(-40, -36); c.quadraticCurveTo(-36, -26, -14, -32); c.fill();
  c.fillStyle = CPAL.red; c.beginPath(); c.moveTo(-50, -40); c.lineTo(-58, -48); c.lineTo(-44, -46); c.fill();
  // Back wing
  c.save(); c.translate(-6, -44); c.rotate(-0.6 - wing);
  c.fillStyle = CPAL.red; c.beginPath(); c.moveTo(0, 0); c.lineTo(-10, -34); c.lineTo(14, -18); c.closePath(); c.fill();
  c.restore();
  // Legs
  const lg = o.air ? 0 : Math.sin(ph) * 5 * run;
  c.fillStyle = body; rr(c, -14 + lg, -16, 11, 16, 5); c.fill(); rr(c, 6 - lg, -16, 11, 16, 5); c.fill();
  // Body
  ellipse(c, 0, -30, 24, 20, body);
  c.strokeStyle = LINE; c.lineWidth = 3; c.beginPath(); c.ellipse(0, -30, 24, 20, 0, 0, TAU); c.stroke();
  ellipse(c, 8, -26, 13, 14, CPAL.butter);
  // Head
  ellipse(c, 18, -58, 18, 16, body);
  c.beginPath(); c.ellipse(18, -58, 18, 16, 0, 0, TAU); c.stroke();
  ellipse(c, 30, -52, 10, 8, body);
  circle(c, 36, -55, 1.8, INK);
  // Horns
  c.fillStyle = CPAL.butter;
  c.beginPath(); c.moveTo(6, -70); c.lineTo(2, -84); c.lineTo(12, -72); c.fill();
  c.beginPath(); c.moveTo(16, -73); c.lineTo(16, -88); c.lineTo(23, -73); c.fill();
  // Eye
  if (o.sleepy) { c.strokeStyle = LINE; c.lineWidth = 3; c.beginPath(); c.arc(22, -62, 5, 0.2, Math.PI - 0.2); c.stroke(); }
  else { circle(c, 22, -62, 6, CPAL.white); circle(c, 24, -62, 3.6, INK); circle(c, 25, -63.5, 1.2, CPAL.white); }
  ellipse(c, 26, -50, 4, 2.5, CPAL.pink);
  // Front wing
  c.save(); c.translate(-2, -42); c.rotate(-0.4 - wing * 1.2);
  c.fillStyle = CPAL.red; c.beginPath(); c.moveTo(0, 0); c.lineTo(-6, -40); c.lineTo(10, -30); c.lineTo(20, -12); c.closePath(); c.fill();
  c.strokeStyle = LINE; c.lineWidth = 2.5; c.stroke();
  c.restore();
  // Spines
  c.fillStyle = CPAL.red;
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-14 + i * 9, -48 + i * 0); c.lineTo(-10 + i * 9, -56); c.lineTo(-6 + i * 9, -48); c.fill(); }
  // Puff
  if (o.puff && o.puff > 0) {
    c.globalAlpha *= Math.min(1, o.puff * 4);
    for (let i = 0; i < 4; i++) circle(c, 50 + i * 26 * (1 - o.puff * 2), -52 + Math.sin(i * 2) * 6, 12 + i * 3, i % 2 ? CPAL.white : CPAL.cream);
  }
  c.restore();
}

// ---------------------------------------------------------------- bugs

const BUG_COLOURS: Record<Theme, string> = { meadow: CPAL.red, sands: CPAL.orange, frost: CPAL.navy, jungle: CPAL.teal, caves: CPAL.lilac, sky: CPAL.yellow, castle: CPAL.pink, peak: CPAL.red };

export function drawEnemy(c: CanvasRenderingContext2D, e: Enemy, theme: Theme, sx: number, sy: number, S: number, t: number) {
  const cx = sx + (e.w * S) / 2, by = sy + e.h * S;
  if (!e.alive) {
    if (e.popT <= 0) return;
    if (paint(c, 'fx', 'fx_poof_burst', 0.6 - e.popT, cx, by - S * 0.45, S * 0.8)) return;
    // A flower pops up where the bug was
    const k = 1 - e.popT / 0.6;
    c.globalAlpha = Math.min(1, e.popT * 3);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + k * 2; circle(c, cx + Math.cos(a) * S * 0.25 * (0.6 + k), by - S * 0.5 - k * S * 0.6 + Math.sin(a) * S * 0.25 * (0.6 + k), S * 0.14, CPAL.yellow); }
    circle(c, cx, by - S * 0.5 - k * S * 0.6, S * 0.12, CPAL.white);
    c.globalAlpha = 1;
    return;
  }
  if (bug(c, e, theme, cx, by, S, t)) return;
  const col = BUG_COLOURS[theme];
  c.save();
  c.translate(cx, by);
  c.scale(e.dir, 1);
  const k = S / 64;
  c.scale(k, k);
  c.lineWidth = 3; c.strokeStyle = LINE;
  const step = Math.sin(t * 10 + e.sx);
  switch (e.kind as EnemyKind) {
    case 'walker': case 'hopper': case 'prickly': {
      const squash = e.kind === 'hopper' ? (e.onGround ? 1 : 1.15) : 1;
      // Feet
      ellipse(c, -12 + step * 4, -4, 9, 6, INK); ellipse(c, 12 - step * 4, -4, 9, 6, INK);
      if (e.kind === 'prickly') {
        c.fillStyle = CPAL.white;
        for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI; c.beginPath(); c.moveTo(Math.cos(a - 0.2) * 24, -26 + Math.sin(a - 0.2) * 24); c.lineTo(Math.cos(a) * 38, -26 + Math.sin(a) * 38); c.lineTo(Math.cos(a + 0.2) * 24, -26 + Math.sin(a + 0.2) * 24); c.fill(); c.stroke(); }
      }
      c.beginPath(); c.ellipse(0, -26 * squash, 27, 24 * squash, 0, 0, TAU); c.fillStyle = e.kind === 'prickly' ? CPAL.lilac : col; c.fill(); c.stroke();
      if (e.kind === 'hopper') { c.fillStyle = CPAL.white; ellipse(c, -8, -50, 6, 12, CPAL.white, -0.3); ellipse(c, 6, -52, 6, 12, CPAL.white, 0.3); }
      circle(c, 10, -32, 7, CPAL.white); circle(c, 12, -32, 3.6, INK);
      ellipse(c, 16, -20, 4, 2.4, CPAL.pink);
      break;
    }
    case 'flyer': {
      const flap = Math.sin(t * 22) * 0.6;
      c.fillStyle = 'rgba(255,255,255,.9)';
      ellipse(c, -10, -36, 16, 8, 'rgba(255,255,255,.9)', -0.5 - flap);
      ellipse(c, 6, -38, 16, 8, 'rgba(255,255,255,.9)', 0.5 + flap);
      c.beginPath(); c.ellipse(0, -24, 22, 18, 0, 0, TAU); c.fillStyle = col; c.fill(); c.stroke();
      c.fillStyle = INK; c.fillRect(-6, -40, 3, 30);
      circle(c, 10, -28, 6, CPAL.white); circle(c, 12, -28, 3, INK);
      c.fillStyle = CPAL.orange; c.beginPath(); c.moveTo(20, -24); c.lineTo(30, -21); c.lineTo(20, -18); c.fill();
      break;
    }
    case 'bubbler': {
      c.fillStyle = CPAL.green; rr(c, -18, -62, 36, 62, 16); c.fill(); c.stroke();
      c.fillStyle = CPAL.leaf;
      for (let i = 0; i < 3; i++) c.fillRect(-10 + i * 9, -56, 3, 50);
      ellipse(c, 0, -64, 16, 8, CPAL.pink);
      circle(c, 8, -40, 6, CPAL.white); circle(c, 10, -40, 3, INK);
      circle(c, 14, -26, 5, INK);
      break;
    }
  }
  c.restore();
}

/** The flower a popped bug has turned into. (x, y) is where it grows. */
export function drawFlower(c: CanvasRenderingContext2D, x: number, y: number, S: number, t: number, theme: Theme = 'meadow', age = 9) {
  if (paint(c, 'fx', `flower_${theme}_${age < 0.33 ? 'pop' : 'wave'}`, age < 0.33 ? age : t, x, y, S)) return;
  if (age < 0.6) return;
  const sway = Math.sin(t * 1.6) * S * 0.04, top = y - S * 0.42;
  c.strokeStyle = CPAL.leaf; c.lineWidth = S * 0.07; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - S * 0.2, x + sway, top); c.stroke();
  ellipse(c, x + S * 0.1, y - S * 0.12, S * 0.1, S * 0.05, CPAL.leaf, -0.5);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - Math.PI / 2; circle(c, x + sway + Math.cos(a) * S * 0.13, top + Math.sin(a) * S * 0.13, S * 0.1, CPAL.yellow); }
  circle(c, x + sway, top, S * 0.09, CPAL.white);
}

// ---------------------------------------------------------------- things

const ITEM_ART: Record<Item['kind'], [string, number]> = { gem: ['gem_spin', 1], scale: ['dragon_scale_shine', 1.25], shard: ['star_shard_twinkle', 1.15], acorn: ['golden_acorn_wobble', 1.25], cap: ['feather_cap_float', 1.05], coin: ['dragon_coin_spin', 1.75] };

export function drawItem(c: CanvasRenderingContext2D, it: Item, sx: number, sy: number, S: number, t: number) {
  if (it.taken && it.kind !== 'coin') return;
  const cx = sx + S / 2, cy = sy + S / 2 + Math.sin(t * 3 + it.x) * S * 0.06 + (it.rise ?? 0) * S;
  c.save();
  if (it.had) c.globalAlpha = 0.4;
  if (sheet('things') && !(it.kind === 'coin' && it.taken)) {
    if (it.kind === 'shard' || it.kind === 'coin') { const a = c.globalAlpha; c.globalAlpha *= 0.3 + 0.1 * Math.sin(t * 4); circle(c, cx, cy, S * (it.kind === 'coin' ? 1.1 : 0.7), CPAL.butter); c.globalAlpha = a; }
    const [name, k] = ITEM_ART[it.kind];
    paint(c, 'things', name, t + it.x * 0.37, cx, it.kind === 'cap' ? cy + S * 0.36 : cy, S * k);
    c.restore();
    return;
  }
  switch (it.kind) {
    case 'gem': {
      const w = S * 0.26 * (0.75 + 0.25 * Math.abs(Math.cos(t * 3 + it.x)));
      c.fillStyle = CPAL.teal;
      c.beginPath(); c.moveTo(cx, cy - S * 0.3); c.lineTo(cx + w, cy); c.lineTo(cx, cy + S * 0.3); c.lineTo(cx - w, cy); c.closePath(); c.fill();
      c.strokeStyle = CPAL.blue; c.lineWidth = S * 0.05; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.moveTo(cx, cy - S * 0.22); c.lineTo(cx + w * 0.45, cy - S * 0.02); c.lineTo(cx, cy); c.fill();
      break;
    }
    case 'scale': drawScale(c, cx, cy, S * 0.48, t); break;
    case 'shard': {
      c.globalAlpha *= 0.35 + 0.2 * Math.sin(t * 4); circle(c, cx, cy, S * 0.8, CPAL.butter); c.globalAlpha = it.had ? 0.4 : 1;
      star(c, cx, cy, S * 0.42, S * 0.18, CPAL.yellow, CPAL.orange, t);
      break;
    }
    case 'acorn': {
      ellipse(c, cx, cy + S * 0.08, S * 0.26, S * 0.3, CPAL.yellow);
      c.fillStyle = CPAL.wood; c.beginPath(); c.ellipse(cx, cy - S * 0.12, S * 0.32, S * 0.17, 0, Math.PI, 0); c.fill();
      c.fillRect(cx - S * 0.03, cy - S * 0.34, S * 0.06, S * 0.1);
      c.fillStyle = 'rgba(255,255,255,.6)'; ellipse(c, cx - S * 0.1, cy + S * 0.02, S * 0.05, S * 0.1, 'rgba(255,255,255,.6)');
      break;
    }
    case 'cap': {
      c.translate(cx, cy); c.rotate(-0.5 + Math.sin(t * 4) * 0.1);
      ellipse(c, 0, 0, S * 0.14, S * 0.38, CPAL.yellow);
      c.strokeStyle = CPAL.orange; c.lineWidth = S * 0.04; c.beginPath(); c.moveTo(0, S * 0.42); c.lineTo(0, -S * 0.34); c.stroke();
      break;
    }
    case 'coin': {
      if (it.taken) break;
      drawDragonCoin(c, cx, cy, S * 0.75, t);
      break;
    }
  }
  c.restore();
}

export function drawScale(c: CanvasRenderingContext2D, x: number, y: number, r: number, t: number) {
  if (paint(c, 'things', t ? 'dragon_scale_shine' : 'dragon_scale_still', t, x, y, r * 2.8)) return;
  c.save();
  c.translate(x, y);
  c.scale(Math.cos(t * 2.4) * 0.25 + 0.75, 1);
  c.beginPath();
  c.moveTo(0, -r); c.quadraticCurveTo(r, -r * 0.6, r * 0.8, r * 0.2); c.quadraticCurveTo(r * 0.5, r, 0, r * 1.05); c.quadraticCurveTo(-r * 0.5, r, -r * 0.8, r * 0.2); c.quadraticCurveTo(-r, -r * 0.6, 0, -r);
  c.fillStyle = CPAL.orange; c.fill();
  c.lineWidth = r * 0.12; c.strokeStyle = CPAL.red; c.stroke();
  c.beginPath(); c.moveTo(-r * 0.5, -r * 0.1); c.quadraticCurveTo(0, r * 0.4, r * 0.5, -r * 0.1); c.strokeStyle = CPAL.butter; c.lineWidth = r * 0.12; c.stroke();
  ellipse(c, -r * 0.3, -r * 0.45, r * 0.15, r * 0.25, 'rgba(255,255,255,.65)', 0.5);
  c.restore();
}

export function drawDragonCoin(c: CanvasRenderingContext2D, x: number, y: number, r: number, t: number) {
  if (paint(c, 'things', 'dragon_coin_spin', t, x, y, r * 2.45)) return;
  c.save();
  c.translate(x, y);
  c.globalAlpha *= 0.3; circle(c, 0, 0, r * 1.5, CPAL.butter); c.globalAlpha = 1;
  c.scale(Math.cos(t * 2) * 0.2 + 0.8, 1);
  circle(c, 0, 0, r, CPAL.yellow, CPAL.orange, r * 0.12);
  circle(c, 0, 0, r * 0.72, CPAL.oak);
  // A little dragon head
  c.fillStyle = CPAL.orange;
  c.beginPath(); c.ellipse(-r * 0.05, r * 0.05, r * 0.38, r * 0.3, 0, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(r * 0.3, r * 0.15, r * 0.2, r * 0.15, 0, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-r * 0.3, -r * 0.15); c.lineTo(-r * 0.4, -r * 0.5); c.lineTo(-r * 0.1, -r * 0.22); c.fill();
  c.beginPath(); c.moveTo(0, -r * 0.2); c.lineTo(r * 0.05, -r * 0.55); c.lineTo(r * 0.18, -r * 0.2); c.fill();
  circle(c, r * 0.05, -r * 0.02, r * 0.07, CPAL.butter);
  c.restore();
}

export function star(c: CanvasRenderingContext2D, x: number, y: number, R: number, r: number, fill: string, stroke: string, t = 0) {
  c.save(); c.translate(x, y); c.rotate(Math.sin(t * 1.5) * 0.2);
  c.beginPath();
  for (let i = 0; i < 10; i++) { const a = (i / 10) * TAU - Math.PI / 2; const rad = i % 2 ? r : R; c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad); }
  c.closePath(); c.fillStyle = fill; c.fill(); c.lineWidth = R * 0.12; c.strokeStyle = stroke; c.stroke();
  c.restore();
}

export function drawSpring(c: CanvasRenderingContext2D, sx: number, sy: number, S: number, squash: number) {
  if (paint(c, 'props', squash > 0 ? 'spring_squash' : 'spring_still', (1 - squash) * 0.25, sx + S / 2, sy + S, S)) return;
  const h = S * (0.5 - squash * 0.2);
  c.strokeStyle = CPAL.steel; c.lineWidth = S * 0.08;
  c.beginPath();
  for (let i = 0; i <= 4; i++) { const y = sy + S - (i / 4) * h; c.lineTo(sx + S * (i % 2 ? 0.25 : 0.75), y); }
  c.stroke();
  c.fillStyle = CPAL.red; rr(c, sx + S * 0.08, sy + S - h - S * 0.16, S * 0.84, S * 0.2, S * 0.08); c.fill();
  c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(sx + S * 0.2, sy + S - h - S * 0.13, S * 0.4, S * 0.05);
}

export function drawFlag(c: CanvasRenderingContext2D, sx: number, sy: number, S: number, on: boolean, t: number, since = 9) {
  if (paint(c, 'props', !on ? 'flag_down' : since < 0.5 ? 'flag_unfurl' : 'flag_wave', since < 0.5 ? since : t, sx + S / 2, sy + S, S * 1.1)) return;
  c.fillStyle = CPAL.wood; c.fillRect(sx + S * 0.45, sy - S * 1.2, S * 0.1, S * 2.2);
  circle(c, sx + S * 0.5, sy - S * 1.25, S * 0.1, CPAL.yellow);
  const wv = Math.sin(t * 5) * S * 0.06;
  c.fillStyle = on ? CPAL.green : CPAL.silver;
  c.beginPath(); c.moveTo(sx + S * 0.55, sy - S * 1.15); c.lineTo(sx + S * 1.35, sy - S * 0.9 + wv); c.lineTo(sx + S * 0.55, sy - S * 0.6); c.fill();
  if (on) star(c, sx + S * 0.85, sy - S * 0.88 + wv / 2, S * 0.13, S * 0.06, CPAL.white, CPAL.white);
}

export function drawClue(c: CanvasRenderingContext2D, sx: number, sy: number, S: number, near: boolean, t: number) {
  if (paint(c, 'props', near ? 'clue_stone_glow' : 'clue_stone_idle', t, sx + S / 2, sy + S * 1.03, S * 0.95)) return;
  if (near) { c.globalAlpha = 0.35 + 0.15 * Math.sin(t * 4); circle(c, sx + S * 0.5, sy + S * 0.4, S * 0.9, CPAL.glass); c.globalAlpha = 1; }
  c.fillStyle = CPAL.steel; rr(c, sx + S * 0.08, sy - S * 0.05, S * 0.84, S * 1.05, S * 0.35); c.fill();
  c.strokeStyle = LINE; c.lineWidth = S * 0.05; c.stroke();
  // An eye carved in the stone: "look closely"
  c.strokeStyle = near ? CPAL.teal : CPAL.slate; c.lineWidth = S * 0.07;
  c.beginPath(); c.moveTo(sx + S * 0.25, sy + S * 0.45); c.quadraticCurveTo(sx + S * 0.5, sy + S * 0.15, sx + S * 0.75, sy + S * 0.45); c.quadraticCurveTo(sx + S * 0.5, sy + S * 0.75, sx + S * 0.25, sy + S * 0.45); c.stroke();
  circle(c, sx + S * 0.5, sy + S * 0.45, S * 0.09, near ? CPAL.teal : CPAL.slate);
}

/** The first level's signpost: an arrow on a post. */
export function drawSign(c: CanvasRenderingContext2D, sx: number, sy: number, S: number) {
  if (paint(c, 'props', 'signpost_still', 0, sx + S / 2, sy + S, S * 1.15)) return;
  c.fillStyle = CPAL.wood; c.fillRect(sx + S * 0.43, sy + S * 0.3, S * 0.14, S * 0.7);
  c.fillStyle = CPAL.oak; c.strokeStyle = LINE; c.lineWidth = S * 0.05; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(sx + S * 0.02, sy - S * 0.15); c.lineTo(sx + S * 0.75, sy - S * 0.15); c.lineTo(sx + S * 1.05, sy + S * 0.12); c.lineTo(sx + S * 0.75, sy + S * 0.4); c.lineTo(sx + S * 0.02, sy + S * 0.4); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = CPAL.white; c.lineWidth = S * 0.09; c.lineCap = 'round';
  c.beginPath(); c.moveTo(sx + S * 0.2, sy + S * 0.12); c.lineTo(sx + S * 0.7, sy + S * 0.12); c.moveTo(sx + S * 0.52, sy - S * 0.03); c.lineTo(sx + S * 0.7, sy + S * 0.12); c.lineTo(sx + S * 0.52, sy + S * 0.27); c.stroke();
}

/** Flicker the firefly: a warm glow, two quick wings and a smile. (x, y) is the middle. */
export function drawFlicker(c: CanvasRenderingContext2D, x: number, y: number, S: number, t: number, doing: 'fly' | 'point' | 'knock' | 'happy' = 'fly', flip = false) {
  const r = S * 0.17, bob = Math.sin(t * 3) * S * 0.05, beat = 0.55 + 0.45 * Math.abs(Math.sin(t * 14));
  y += bob;
  c.globalAlpha = 0.28 + 0.08 * Math.sin(t * 2); circle(c, x, y, r * 3, CPAL.butter); c.globalAlpha = 0.5; circle(c, x, y, r * 1.9, CPAL.butter);
  c.globalAlpha = 1;
  if (paint(c, 'things', `flicker_${doing}`, t, x, y, S, flip)) return;
  c.globalAlpha = 0.85; for (const k of [-1, 1]) ellipse(c, x + k * r * 0.9 * beat, y - r * 1.05, r * 0.75 * beat, r * 0.55, CPAL.white, k * -0.5);
  c.globalAlpha = 1; circle(c, x, y, r, CPAL.yellow);
  c.strokeStyle = LINE; c.lineWidth = Math.max(1, S * 0.03); c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke();
  for (const k of [-1, 1]) circle(c, x + k * r * 0.4, y - r * 0.1, r * 0.16, INK);
  c.beginPath(); c.arc(x, y + r * 0.1, r * 0.4, 0.3, Math.PI - 0.3); c.stroke();
}

/** Words cut into lines that fit. */
export function wrapWords(text: string, fits: (line: string) => boolean): string[] {
  const out: string[] = [];
  for (const w of text.split(' ')) { const last = out[out.length - 1]; if (last !== undefined && fits(`${last} ${w}`)) out[out.length - 1] = `${last} ${w}`; else out.push(w); }
  return out;
}

export interface Box { x: number; y: number; w: number; h: number }
/** A speech bubble pointing down at (x, y), kept on the screen and below `top`. `px` is the size of a screen dot. */
export function drawSpeech(c: CanvasRenderingContext2D, text: string, x: number, y: number, W: number, px: number, top: number): Box {
  const size = 21 * px, pad = 14 * px, lh = size * 1.25;
  c.font = `600 ${size}px Fredoka, ui-rounded, sans-serif`;
  const most = Math.min(400 * px, W * 0.7), lines = wrapWords(text, (l) => c.measureText(l).width <= most);
  const w = Math.max(...lines.map((l) => c.measureText(l).width)) + pad * 2, hh = lines.length * lh + pad * 1.4;
  const bx = Math.max(10 * px, Math.min(W - w - 10 * px, x - w / 2)), by = Math.max(top, y - hh - 16 * px);
  const tip = Math.max(bx + 24 * px, Math.min(bx + w - 24 * px, x));
  c.fillStyle = CPAL.silver; rr(c, bx, by + 4 * px, w, hh, 18 * px); c.fill();
  c.fillStyle = CPAL.white; rr(c, bx, by, w, hh, 18 * px); c.fill();
  if (y > by + hh) { c.beginPath(); c.moveTo(tip - 11 * px, by + hh - 1); c.lineTo(tip + 11 * px, by + hh - 1); c.lineTo(tip, by + hh + 13 * px); c.fill(); }
  c.fillStyle = INK; c.textAlign = 'center'; c.textBaseline = 'middle';
  lines.forEach((l, i) => c.fillText(l, bx + w / 2, by + pad * 0.7 + lh * (i + 0.5)));
  c.textBaseline = 'alphabetic';
  return { x: bx, y: by, w, h: hh };
}

export function drawGate(c: CanvasRenderingContext2D, sx: number, sy: number, S: number, t: number, ring = false) {
  if (paint(c, 'props', ring ? 'exit_gate_ring' : 'exit_gate_idle', t, sx + S, sy + S, S * 1.15)) return;
  // A wooden arch with a waving banner
  c.fillStyle = CPAL.wood;
  c.fillRect(sx, sy - S * 2, S * 0.35, S * 3); c.fillRect(sx + S * 1.65, sy - S * 2, S * 0.35, S * 3);
  c.beginPath(); c.arc(sx + S, sy - S * 2, S, Math.PI, 0); c.lineWidth = S * 0.35; c.strokeStyle = CPAL.wood; c.stroke();
  c.globalAlpha = 0.25 + 0.1 * Math.sin(t * 3); c.fillStyle = CPAL.butter; c.fillRect(sx + S * 0.35, sy - S * 2, S * 1.3, S * 3); c.globalAlpha = 1;
  const wv = Math.sin(t * 4) * S * 0.08;
  c.fillStyle = CPAL.red;
  c.beginPath(); c.moveTo(sx + S * 0.5, sy - S * 2.4); c.lineTo(sx + S * 1.5, sy - S * 2.4); c.lineTo(sx + S * 1.5, sy - S * 1.6 + wv); c.lineTo(sx + S, sy - S * 1.85 + wv); c.lineTo(sx + S * 0.5, sy - S * 1.6 + wv); c.fill();
  star(c, sx + S, sy - S * 2.1, S * 0.18, S * 0.08, CPAL.yellow, CPAL.yellow);
}

/** The great round door into Ember Mountain, with six coin slots. */
export function drawDoor(c: CanvasRenderingContext2D, x: number, y: number, S: number, filled: number, open: number, t: number) {
  const art = sheet('door');
  if (art) {
    // The sprite is five and a bit units wide in 480 pixels
    drawSprite(c, art, open > 0 ? 'dragon_door_open' : `dragon_door_sockets_${Math.min(6, filled)}`, open * 0.8, x, y + S * 0.1, S * 1.4);
    return;
  }
  const r = S * 2.2;
  c.save();
  c.fillStyle = CPAL.plum; c.beginPath(); c.arc(x, y - r, r + S * 0.4, 0, TAU); c.fill();
  c.fillStyle = CPAL.navy; c.beginPath(); c.arc(x, y - r, r, 0, TAU); c.fill();
  c.translate(x - open * r * 2, y - r);
  c.rotate(-open * 2);
  circle(c, 0, 0, r, CPAL.lilac, LINE, S * 0.08);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU - Math.PI / 2;
    const px = Math.cos(a) * r * 0.62, py = Math.sin(a) * r * 0.62;
    if (i < filled) drawDragonCoin(c, px, py, S * 0.32, t + i);
    else circle(c, px, py, S * 0.3, CPAL.purple, LINE, S * 0.04);
  }
  star(c, 0, 0, S * 0.5, S * 0.22, CPAL.yellow, CPAL.orange, t);
  c.restore();
}

export function drawPlatform(c: CanvasRenderingContext2D, p: Platform, theme: Theme, sx: number, sy: number, S: number) {
  if (paint(c, 'props', `ledge_${theme}_still`, 0, sx + (S * p.w) / 2, sy, (S * p.w) / 3)) return;
  if (theme === 'sky' || theme === 'peak') {
    for (let i = 0; i < 3; i++) ellipse(c, sx + S * (0.5 + i), sy + S * 0.22, S * 0.62, S * 0.26, CPAL.white);
    return;
  }
  c.fillStyle = theme === 'castle' ? CPAL.wood : theme === 'jungle' ? CPAL.leaf : CPAL.wood;
  rr(c, sx, sy, S * p.w, S * 0.4, S * 0.14); c.fill();
  c.strokeStyle = LINE; c.lineWidth = S * 0.05; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(sx + S * 0.2, sy + S * 0.06, S * (p.w - 0.4), S * 0.06);
}

export function drawShot(c: CanvasRenderingContext2D, s: Shot, sx: number, sy: number, S: number, t: number) {
  const r = s.r * S;
  if (sheet('shots')) {
    if (s.warn !== undefined && s.warn > 0) {
      paint(c, 'shots', 'shot_icicle_shadow', 0, sx, sy + (12 - s.y) * S - S * 0.05, S * (0.85 + 0.1 * Math.sin(t * 9)), false, 0.3);
      paint(c, 'shots', 'shot_icicle_fall', t, sx + Math.sin(t * 40) * S * 0.03, sy + r, S);
    } else if (s.kind === 'bubble') paint(c, 'fx', 'fx_bubble_wobble', t, sx, sy, r * 2.35);
    else if (s.kind === 'icicle') paint(c, 'shots', 'shot_icicle_fall', t, sx, sy - r * 0.2, S);
    else paint(c, 'shots', s.kind === 'spore' ? 'shot_spore_drift' : 'shot_puff_drift', t + s.x, sx, sy, r * (s.kind === 'spore' ? 3.3 : 2.6));
    return;
  }
  if (s.warn !== undefined && s.warn > 0) {
    // Shadow on the floor: an icicle is coming
    c.globalAlpha = 0.5; ellipse(c, sx, (12 - 0.05) * S - (sy - s.y * S) * 0 + (sy - s.y * S), r * 1.4, r * 0.4, 'rgba(35,50,74,.5)'); c.globalAlpha = 1;
    // A wobbling icicle at the top
    c.fillStyle = CPAL.glass; c.beginPath(); c.moveTo(sx - r, sy); c.lineTo(sx + r, sy); c.lineTo(sx + Math.sin(t * 40) * 2, sy + r * 2.4); c.fill();
    return;
  }
  switch (s.kind) {
    case 'bubble':
      c.globalAlpha = 0.85; circle(c, sx, sy, r, 'rgba(190,240,255,.55)', CPAL.sky, S * 0.05);
      circle(c, sx - r * 0.35, sy - r * 0.35, r * 0.22, CPAL.white); c.globalAlpha = 1; break;
    case 'icicle':
      c.fillStyle = CPAL.glass; c.strokeStyle = CPAL.sky; c.lineWidth = S * 0.05;
      c.beginPath(); c.moveTo(sx - r, sy - r * 1.4); c.lineTo(sx + r, sy - r * 1.4); c.lineTo(sx, sy + r * 1.2); c.closePath(); c.fill(); c.stroke(); break;
    case 'spore':
      c.globalAlpha = 0.9; circle(c, sx, sy, r, CPAL.mint, CPAL.leaf, S * 0.05);
      for (let i = 0; i < 3; i++) circle(c, sx + Math.cos(t * 3 + i * 2) * r * 0.45, sy + Math.sin(t * 3 + i * 2) * r * 0.45, r * 0.18, CPAL.leaf);
      c.globalAlpha = 1; break;
    case 'puff':
      circle(c, sx, sy, r, CPAL.white, CPAL.silver, S * 0.04); circle(c, sx + r * 0.6, sy - r * 0.3, r * 0.6, CPAL.white); break;
  }
}

// ---------------------------------------------------------------- the castle keepers

export function drawBoss(c: CanvasRenderingContext2D, b: Boss, sx: number, sy: number, S: number, t: number) {
  const k = S / 64;
  const cx = sx + (b.w * S) / 2, by = sy + b.h * S;
  if (keeper(c, b, cx, by, S, t)) return;
  c.save();
  if (b.hurtT > 0 && Math.floor(b.hurtT * 12) % 2 === 0) c.globalAlpha = 0.5;
  if (b.id === 'spore' && b.state === 'a') c.globalAlpha = b.extra;
  if (b.id === 'spore' && b.state === 'appear') c.globalAlpha = b.extra;
  c.translate(cx, by);
  c.scale(b.dir, 1);
  c.scale(k, k);
  c.lineWidth = 4; c.strokeStyle = LINE; c.lineJoin = 'round';
  const eyes = (x: number, y: number, r: number) => {
    if (b.state === 'giveup' || b.vulnerable) {
      // Dizzy or sleepy eyes
      c.lineWidth = 4; c.beginPath(); c.arc(x, y, r * 0.6, 0.2, Math.PI - 0.2); c.stroke(); c.beginPath(); c.arc(x + r * 2.2, y, r * 0.6, 0.2, Math.PI - 0.2); c.stroke();
    } else { circle(c, x, y, r, CPAL.white, LINE, 3); circle(c, x + r * 0.3, y, r * 0.5, INK); circle(c, x + r * 2.2, y, r, CPAL.white, LINE, 3); circle(c, x + r * 2.5, y, r * 0.5, INK); }
  };
  switch (b.id) {
    case 'bristle': {
      const rolling = b.state === 'roll' || b.state === 'curl';
      if (rolling) {
        c.rotate(b.state === 'roll' ? t * 20 * b.dir : Math.sin(t * 40) * 0.1);
        c.translate(0, -56);
        c.fillStyle = CPAL.wood;
        for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; c.beginPath(); c.moveTo(Math.cos(a - 0.2) * 48, Math.sin(a - 0.2) * 48); c.lineTo(Math.cos(a) * 68, Math.sin(a) * 68); c.lineTo(Math.cos(a + 0.2) * 48, Math.sin(a + 0.2) * 48); c.fill(); }
        circle(c, 0, 0, 52, CPAL.oak, LINE, 4);
        break;
      }
      // Spines on the back
      c.fillStyle = CPAL.wood;
      for (let i = 0; i < 9; i++) { const a = Math.PI + 0.2 + (i / 8) * (Math.PI * 0.9); c.beginPath(); c.moveTo(-10 + Math.cos(a - 0.2) * 52, -58 + Math.sin(a - 0.2) * 48); c.lineTo(-10 + Math.cos(a) * 74, -58 + Math.sin(a) * 70); c.lineTo(-10 + Math.cos(a + 0.2) * 52, -58 + Math.sin(a + 0.2) * 48); c.fill(); }
      c.beginPath(); c.ellipse(0, -56, 66, 54, 0, 0, TAU); c.fillStyle = CPAL.oak; c.fill(); c.stroke();
      ellipse(c, 34, -44, 34, 30, CPAL.peach);
      circle(c, 66, -48, 8, INK);
      eyes(26, -66, 9);
      // A little knight's helmet
      c.fillStyle = CPAL.silver; c.beginPath(); c.ellipse(10, -104, 34, 18, 0, Math.PI, 0); c.fill(); c.stroke();
      c.fillStyle = CPAL.red; c.beginPath(); c.moveTo(0, -120); c.quadraticCurveTo(-20, -150, -40, -130); c.lineTo(-10, -118); c.fill();
      break;
    }
    case 'pinchy': {
      const up = b.extra > 0;
      for (const side of [-1, 1]) {
        c.save(); c.translate(side * 60, -50); c.rotate(up ? -side * 0.9 : side * 0.3);
        c.fillStyle = CPAL.red; rr(c, -8, -50, 16, 50, 8); c.fill(); c.stroke();
        c.beginPath(); c.ellipse(0, -62, 22, 16, 0, 0, TAU); c.fill(); c.stroke();
        c.fillStyle = CPAL.white; c.beginPath(); c.moveTo(-4, -62); c.lineTo(6, -78); c.lineTo(12, -60); c.fill();
        c.restore();
      }
      for (let i = 0; i < 3; i++) { c.strokeStyle = CPAL.brick_dark; c.lineWidth = 6; c.beginPath(); c.moveTo(-50 + i * 10, -20); c.lineTo(-70 + i * 10, Math.sin(t * 16 + i) * 4); c.stroke(); c.beginPath(); c.moveTo(50 - i * 10, -20); c.lineTo(70 - i * 10, Math.sin(t * 16 + i + 1) * 4); c.stroke(); }
      c.strokeStyle = LINE; c.lineWidth = 4;
      c.beginPath(); c.ellipse(0, -42, 74, 40, 0, 0, TAU); c.fillStyle = CPAL.red; c.fill(); c.stroke();
      c.strokeStyle = LINE; c.beginPath(); c.moveTo(-12, -78); c.lineTo(-16, -100); c.moveTo(12, -78); c.lineTo(16, -100); c.stroke();
      eyes(-24, -104, 10);
      // A tiny crown
      c.fillStyle = CPAL.yellow; c.beginPath(); c.moveTo(-20, -78); c.lineTo(-20, -92); c.lineTo(-10, -84); c.lineTo(0, -96); c.lineTo(10, -84); c.lineTo(20, -92); c.lineTo(20, -78); c.fill(); c.stroke();
      break;
    }
    case 'brrr': {
      c.beginPath(); c.ellipse(0, -84, 72, 84, 0, 0, TAU); c.fillStyle = CPAL.white; c.fill(); c.stroke();
      for (let i = 0; i < 8; i++) circle(c, -50 + (i % 4) * 32, -40 - Math.floor(i / 4) * 60, 16, CPAL.glass);
      ellipse(c, 24, -112, 34, 28, CPAL.glass);
      eyes(10, -122, 8);
      c.fillStyle = INK; c.beginPath(); c.ellipse(32, -96, 12, b.vulnerable ? 10 : 5, 0, 0, TAU); c.fill();
      // Arms
      c.fillStyle = CPAL.white; rr(c, 50, -110, 26, 70, 13); c.fill(); c.stroke();
      // Scarf
      c.fillStyle = CPAL.green; rr(c, -40, -150, 90, 16, 8); c.fill();
      if (b.vulnerable) for (let i = 0; i < 3; i++) circle(c, 60 + i * 14, -96 - i * 12 - (t * 30 % 12), 6, 'rgba(255,255,255,.8)');
      break;
    }
    case 'croak': {
      if (b.extra > 0) {
        // The tongue
        c.fillStyle = CPAL.pink; rr(c, 60, -64, b.extra * 64, 28, 14); c.fill(); c.stroke();
        circle(c, 60 + b.extra * 64, -50, 18, CPAL.pink, LINE, 4);
      }
      c.beginPath(); c.ellipse(0, -50, 76, 50, 0, 0, TAU); c.fillStyle = CPAL.green; c.fill(); c.stroke();
      ellipse(c, 16, -34, 50, 26, CPAL.butter);
      for (const ex of [-20, 30]) { c.beginPath(); c.arc(ex, -100, 22, 0, TAU); c.fillStyle = CPAL.green; c.fill(); c.stroke(); }
      if (b.vulnerable || b.state === 'giveup') { c.lineWidth = 4; for (const ex of [-20, 30]) { c.beginPath(); c.arc(ex, -100, 10, 0.2, Math.PI - 0.2); c.stroke(); } }
      else for (const ex of [-20, 30]) { circle(c, ex, -100, 13, CPAL.white); circle(c, ex + 4, -100, 7, INK); }
      // Captain's hat
      c.fillStyle = CPAL.ink; c.beginPath(); c.moveTo(-50, -118); c.quadraticCurveTo(0, -160, 50, -118); c.closePath(); c.fill();
      c.fillStyle = CPAL.yellow; circle(c, 0, -130, 7, CPAL.yellow);
      break;
    }
    case 'spore': {
      c.fillStyle = CPAL.ivory; rr(c, -30, -100, 60, 100, 26); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(0, -110, 66, 46, 0, Math.PI, 0); c.closePath(); c.fillStyle = CPAL.purple; c.fill(); c.stroke();
      for (let i = 0; i < 5; i++) circle(c, -44 + i * 22, -124 + (i % 2) * 14, 8, CPAL.white);
      eyes(-10, -70, 8);
      // Spectacles and a beard
      c.strokeStyle = LINE; c.lineWidth = 3; c.beginPath(); c.arc(-10, -70, 12, 0, TAU); c.moveTo(20, -70); c.arc(8, -70, 12, 0, TAU); c.stroke();
      c.fillStyle = CPAL.white; c.beginPath(); c.moveTo(-20, -52); c.quadraticCurveTo(0, -10, 24, -52); c.fill();
      if (b.state === 'sleepy' && b.vulnerable) { c.fillStyle = INK; c.font = 'bold 28px Fredoka, sans-serif'; c.fillText('z', 40, -130 - (t * 20) % 20); c.fillText('z', 58, -150 - (t * 20) % 20); }
      break;
    }
    case 'bluster': {
      for (const [x, y, r] of [[-60, -50, 50], [0, -76, 64], [60, -52, 50], [0, -34, 56]] as const) circle(c, x, y, r, b.vulnerable ? CPAL.silver : CPAL.white);
      c.beginPath(); c.ellipse(0, -60, 110, 62, 0, 0, TAU); c.strokeStyle = 'rgba(35,50,74,.3)'; c.stroke();
      eyes(0, -78, 11);
      // Puffed cheeks
      ellipse(c, 46, -56, b.extra ? 22 : 14, b.extra ? 18 : 10, CPAL.pink);
      c.fillStyle = INK; c.beginPath(); c.ellipse(64, -52, b.extra ? 6 : 10, b.extra ? 6 : 4, 0, 0, TAU); c.fill();
      // A top hat
      c.fillStyle = CPAL.ink; rr(c, -30, -176, 60, 56, 6); c.fill(); c.fillRect(-46, -126, 92, 10);
      c.fillStyle = CPAL.pink; c.fillRect(-30, -138, 60, 10);
      if (b.extra) for (let i = 0; i < 5; i++) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 5; c.beginPath(); const yy = -80 + i * 20; c.moveTo(90, yy); c.lineTo(160 + (t * 300 + i * 40) % 120, yy); c.stroke(); }
      break;
    }
  }
  // Dizzy stars when it can be bopped
  if (b.vulnerable) for (let i = 0; i < 3; i++) { const a = t * 4 + (i * TAU) / 3; star(c, Math.cos(a) * 40, -b.h * 64 - 14 + Math.sin(a) * 10, 12, 5, CPAL.yellow, CPAL.orange); }
  c.restore();
}

// ---------------------------------------------------------------- little effects

export interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; colour: string; size: number; kind: 'dot' | 'star' | 'cloud' }

export function drawParticles(c: CanvasRenderingContext2D, ps: Particle[], camX: number, camY: number, S: number) {
  for (const p of ps) {
    const a = Math.max(0, p.life / p.max);
    c.globalAlpha = a;
    const x = (p.x - camX) * S, y = (p.y - camY) * S;
    if (p.kind === 'star') star(c, x, y, p.size * S, p.size * S * 0.45, p.colour, p.colour);
    else if (p.kind === 'cloud') circle(c, x, y, p.size * S * (1.4 - a * 0.4), p.colour);
    else circle(c, x, y, p.size * S, p.colour);
  }
  c.globalAlpha = 1;
}
