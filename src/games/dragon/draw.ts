/**
 * Dragon's Secret: drawing with the 2D canvas. Everything is drawn from
 * shapes (no picture files): chunky, rounded, with soft dark outlines, in
 * the same family as the rest of Brick Town.
 */
import { PAL as CPAL } from '../../core/palette';
import type { EnemyKind, Theme } from './levels';
import { T, type Grid } from './physics';
import type { Boss, Enemy, Item, Platform, Shot } from './sim';

export const INK = '#2F3B52';

export interface Pal { sky: [string, string]; far: string; mid: string; top: string; body: string; dark: string; ledge: string; water: string }

export const PAL: Record<Theme, Pal> = {
  meadow: { sky: ['#8FD3FF', '#E4F6FF'], far: '#B6E29A', mid: '#86CC5A', top: '#6BBE45', body: '#B98A57', dark: '#94663B', ledge: '#C58B4E', water: '#4FB3E8' },
  sands: { sky: ['#FFCF8A', '#FFF3DC'], far: '#F6D49A', mid: '#EDBA6E', top: '#F7D58E', body: '#DDA661', dark: '#B9813F', ledge: '#C07A3A', water: '#45C2C9' },
  frost: { sky: ['#9FD2F2', '#EEF8FF'], far: '#DCEEFA', mid: '#C2E2F6', top: '#FFFFFF', body: '#A7D3EF', dark: '#76AED6', ledge: '#8FC6EA', water: '#5AA9E0' },
  jungle: { sky: ['#7ED3AE', '#E2F8EC'], far: '#58B88E', mid: '#33A06C', top: '#47C463', body: '#82593A', dark: '#5E4029', ledge: '#6B8E3D', water: '#3B9BC9' },
  caves: { sky: ['#21183C', '#3F2B66'], far: '#33265A', mid: '#45347A', top: '#9C7BFF', body: '#5D4C84', dark: '#3F3263', ledge: '#7A62B8', water: '#36C3B9' },
  sky: { sky: ['#FFB8D6', '#FFF2F8'], far: '#FFFFFF', mid: '#FFE6F1', top: '#FFFFFF', body: '#F9DCEB', dark: '#E8B9D0', ledge: '#FFFFFF', water: '#9CC9FF' },
  castle: { sky: ['#4A4C8E', '#8E80C6'], far: '#5E5A96', mid: '#6E68A4', top: '#B4B6CC', body: '#9A9CB6', dark: '#70728F', ledge: '#8B6A4A', water: '#9C5BD6' },
  peak: { sky: ['#FF9C7A', '#FFE0AE'], far: '#C77E92', mid: '#9C6488', top: '#F2EAF6', body: '#8E7AA6', dark: '#6A5884', ledge: '#B98A57', water: '#5AA9E0' },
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

export function drawBackground(c: CanvasRenderingContext2D, theme: Theme, camX: number, W: number, H: number, S: number, t: number) {
  const p = PAL[theme];
  const g = c.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, p.sky[0]); g.addColorStop(1, p.sky[1]);
  c.fillStyle = g; c.fillRect(0, 0, W, H);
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
        if (i % 3 === 0) { c.fillStyle = '#FFE7A8'; rr(c, x + S * 0.6, H * 0.22, S * 0.7, S * 1.3, S * 0.35); c.fill(); }
        // Banners
        if (i % 4 === 1) { c.fillStyle = '#C94F78'; c.beginPath(); c.moveTo(x, H * 0.12); c.lineTo(x + S * 0.9, H * 0.12); c.lineTo(x + S * 0.9, H * 0.42); c.lineTo(x + S * 0.45, H * 0.36); c.lineTo(x, H * 0.42); c.fill(); }
      } else {
        const h = (0.25 + hash(i) * 0.35) * H;
        c.fillStyle = p.far;
        c.beginPath(); c.moveTo(x - S, 0); c.lineTo(x + S * 0.6, h); c.lineTo(x + S * 2.2, 0); c.fill();
        // Glowing mushrooms
        if (i % 2 === 0) {
          const mx = x + S, my = H * 0.86;
          c.fillStyle = '#C9B8FF'; c.fillRect(mx - S * 0.08, my - S * 0.7, S * 0.16, S * 0.7);
          ellipse(c, mx, my - S * 0.7, S * 0.45, S * 0.25, i % 4 === 0 ? '#5EF2D2' : '#FF8AD8');
          c.globalAlpha = 0.25 + 0.15 * Math.sin(t * 2 + i); circle(c, mx, my - S * 0.7, S * 0.9, i % 4 === 0 ? '#5EF2D2' : '#FF8AD8'); c.globalAlpha = 1;
        }
      }
    }, S * 2.4);
    return;
  }
  // Sun or moon-ish glow
  circle(c, W * 0.8 - camX * S * 0.02, H * 0.18, S * 1.1, theme === 'peak' ? '#FFF1C9' : 'rgba(255,255,255,.7)');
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
      c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(x - S * 0.75, H - h + S); c.lineTo(x, H - h); c.lineTo(x + S * 0.75, H - h + S); c.fill();
    } else if (theme === 'sky') {
      ellipse(c, x, H * 0.75, S * 3, S * 1.2, '#FFFFFF');
      ellipse(c, x + S * 2, H * 0.7, S * 2, S * 1.2, '#FFF6FA');
      if (i % 3 === 0) { c.fillStyle = '#F7C5DD'; c.fillRect(x - S * 0.5, H * 0.5, S, H * 0.2); c.beginPath(); c.moveTo(x - S * 0.7, H * 0.5); c.lineTo(x, H * 0.38); c.lineTo(x + S * 0.7, H * 0.5); c.fill(); }
    } else {
      ellipse(c, x, H * 0.82, S * 3.2, S * (1.6 + hash(i) * 1.2), p.far);
    }
  }, S * 5);
  // Middle layer: trees, cacti, pines, vines
  layer(0.4, (x, i) => {
    const base = H * 0.9;
    if (hash(i + 11) < 0.35) return;
    if (theme === 'meadow') {
      c.fillStyle = '#8E5E34'; c.fillRect(x - S * 0.1, base - S * 1.4, S * 0.2, S * 1.4);
      circle(c, x, base - S * 1.7, S * 0.7, p.mid);
      circle(c, x - S * 0.4, base - S * 1.4, S * 0.5, p.mid);
    } else if (theme === 'sands') {
      c.fillStyle = '#5FB26A'; rr(c, x - S * 0.22, base - S * 1.8, S * 0.44, S * 1.8, S * 0.22); c.fill();
      rr(c, x - S * 0.7, base - S * 1.3, S * 0.3, S * 0.7, S * 0.15); c.fill();
      rr(c, x + S * 0.4, base - S * 1.5, S * 0.3, S * 0.6, S * 0.15); c.fill();
    } else if (theme === 'frost' || theme === 'peak') {
      c.fillStyle = theme === 'peak' ? '#7E5F86' : '#5E9FC9';
      for (let k = 0; k < 3; k++) { c.beginPath(); c.moveTo(x - S * (0.8 - k * 0.2), base - S * k * 0.6); c.lineTo(x, base - S * (1.1 + k * 0.6)); c.lineTo(x + S * (0.8 - k * 0.2), base - S * k * 0.6); c.fill(); }
    } else if (theme === 'jungle') {
      c.strokeStyle = '#2C8A52'; c.lineWidth = S * 0.12; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + S * 0.6 * Math.sin(t + i), H * 0.3, x, H * 0.55); c.stroke();
      ellipse(c, x, H * 0.55, S * 0.35, S * 0.18, '#3DBB5C');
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
      c.fillStyle = theme === 'castle' ? p.dark : '#C98A5A'; c.fillRect(0, 0, s, s);
      c.fillStyle = theme === 'castle' ? p.body : '#E0A774';
      const m = s * 0.06;
      rr(c, m, m, s / 2 - m * 1.5, s / 2 - m * 1.5, s * 0.06); c.fill();
      rr(c, s / 2 + m / 2, m, s / 2 - m * 1.5, s / 2 - m * 1.5, s * 0.06); c.fill();
      rr(c, m, s / 2 + m / 2, s - m * 2, s / 2 - m * 1.5, s * 0.06); c.fill();
      break;
    }
    case 'oneway': {
      if (theme === 'sky' || theme === 'peak') {
        ellipse(c, s * 0.5, s * 0.25, s * 0.55, s * 0.22, '#FFFFFF');
        ellipse(c, s * 0.25, s * 0.18, s * 0.25, s * 0.16, '#FFFFFF');
        ellipse(c, s * 0.75, s * 0.18, s * 0.25, s * 0.16, '#FFFFFF');
      } else if (theme === 'jungle') {
        ellipse(c, s * 0.5, s * 0.2, s * 0.56, s * 0.18, '#4CC46A');
        c.strokeStyle = '#2C8A52'; c.lineWidth = s * 0.05; c.beginPath(); c.moveTo(s * 0.5, s * 0.2); c.lineTo(s * 0.9, s * 0.1); c.stroke();
      } else {
        c.fillStyle = p.ledge; rr(c, 0, 0, s, s * 0.32, s * 0.1); c.fill();
        c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(s * 0.1, s * 0.05, s * 0.8, s * 0.06);
        c.fillStyle = 'rgba(0,0,0,.15)'; c.fillRect(s * 0.48, 0, s * 0.04, s * 0.32);
      }
      break;
    }
    case 'prize': case 'prizeCap': case 'used': {
      const used = kind === 'used';
      c.fillStyle = used ? '#B79B7A' : '#F5A524'; rr(c, s * 0.03, s * 0.03, s * 0.94, s * 0.94, s * 0.18); c.fill();
      c.lineWidth = s * 0.06; c.strokeStyle = used ? '#8A7258' : '#C9790E'; c.stroke();
      if (!used) {
        // A gem on the front (or a feather)
        c.fillStyle = kind === 'prizeCap' ? '#FFFFFF' : '#5EE7E0';
        c.beginPath(); c.moveTo(s * 0.5, s * 0.22); c.lineTo(s * 0.74, s * 0.46); c.lineTo(s * 0.5, s * 0.78); c.lineTo(s * 0.26, s * 0.46); c.closePath(); c.fill();
        c.fillStyle = 'rgba(255,255,255,.6)'; c.fillRect(s * 0.14, s * 0.12, s * 0.2, s * 0.08);
      } else {
        c.fillStyle = '#8A7258'; for (const [x, y] of [[0.22, 0.22], [0.78, 0.22], [0.22, 0.78], [0.78, 0.78]]) circle(c, x * s, y * s, s * 0.05, '#8A7258');
      }
      break;
    }
    case 'thorn': {
      const col = theme === 'frost' ? '#7FB7DE' : theme === 'caves' ? '#B57BFF' : theme === 'sands' ? '#7FAA5A' : '#3F8F48';
      ellipse(c, s * 0.5, s * 0.7, s * 0.5, s * 0.32, col);
      c.fillStyle = '#FFFFFF';
      for (let i = 0; i < 4; i++) { const x = s * (0.15 + i * 0.23); c.beginPath(); c.moveTo(x - s * 0.07, s * 0.55); c.lineTo(x, s * 0.25); c.lineTo(x + s * 0.07, s * 0.55); c.fill(); }
      circle(c, s * 0.3, s * 0.72, s * 0.06, '#E5484D'); circle(c, s * 0.68, s * 0.8, s * 0.06, '#E5484D');
      break;
    }
    case 'crumble': {
      c.fillStyle = '#C9B28F'; rr(c, s * 0.04, s * 0.04, s * 0.92, s * 0.92, s * 0.12); c.fill();
      c.strokeStyle = '#8C7556'; c.lineWidth = s * 0.06;
      c.beginPath(); c.moveTo(s * 0.2, s * 0.1); c.lineTo(s * 0.45, s * 0.45); c.lineTo(s * 0.3, s * 0.9); c.moveTo(s * 0.45, s * 0.45); c.lineTo(s * 0.85, s * 0.55); c.stroke();
      break;
    }
  }
  tileCache.set(k, cv);
  return cv;
}

export function clearTileCache() { tileCache.clear(); }

export function drawTiles(c: CanvasRenderingContext2D, g: Grid, theme: Theme, camX: number, camY: number, S: number, W: number, revealed: Set<number>, crumbling: Map<number, number>, t: number) {
  const x0 = Math.max(0, Math.floor(camX) - 1), x1 = Math.min(g.w - 1, Math.ceil(camX + W / S) + 1);
  const p = PAL[theme];
  const solidish = (tt: number) => tt === T.Ground || tt === T.Fake || tt === T.Brick;
  for (let y = 0; y < g.h; y++) for (let x = x0; x <= x1; x++) {
    const tt = g.t[y * g.w + x];
    if (tt === T.Empty || tt === T.Hidden) continue;
    const sx = Math.round((x - camX) * S), sy = Math.round((y - camY) * S);
    const tw = Math.round((x + 1 - camX) * S) - sx, th = Math.round((y + 1 - camY) * S) - sy;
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
    const k = y * 10000 + x;
    if (tt === T.Fake && revealed.has(k)) c.globalAlpha = 0.32;
    let dx = 0;
    if (tt === T.Crumble && crumbling.has(k)) dx = Math.sin(t * 60) * S * 0.05;
    c.drawImage(makeTile(theme, kind, S), sx + dx, sy, tw, th);
    c.globalAlpha = 1;
  }
}

// ---------------------------------------------------------------- the explorer and the dragon

export interface HeroLook { facing: 1 | -1; t: number; speed: number; air: boolean; cap: boolean; glide: boolean; golden?: boolean; alpha?: number; flash?: boolean; vy?: number }

/** Wren the explorer. (x, y) is the middle of the feet in pixels; s is one tile. */
export function drawWren(c: CanvasRenderingContext2D, x: number, y: number, s: number, o: HeroLook) {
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
  const coat = o.golden ? '#F5C542' : '#2FA3A3';
  const scarf = o.golden ? '#FFF1B8' : '#E5484D';
  // Legs
  const leg = (a: number, dx: number) => {
    c.save(); c.translate(dx, -30); c.rotate(a);
    c.fillStyle = '#3B4A6B'; rr(c, -6, 0, 12, 22, 5); c.fill();
    c.fillStyle = '#7A4A2A'; rr(c, -7, 18, 17, 10, 5); c.fill();
    c.restore();
  };
  leg(legB, 5); leg(legA, -5);
  c.translate(0, -bob);
  // Backpack
  c.fillStyle = '#C07A3A'; rr(c, -24, -66, 16, 30, 6); c.fill();
  c.fillStyle = '#F2E3C6'; rr(c, -27, -74, 12, 10, 4); c.fill();
  // Body (coat)
  c.fillStyle = coat; rr(c, -15, -66, 30, 38, 12); c.fill();
  c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
  c.fillStyle = '#FFD84D'; circle(c, 0, -50, 2.6, '#FFD84D'); circle(c, 0, -40, 2.6, '#FFD84D');
  // Arm
  const arm = o.glide ? -2.2 : o.air ? -1.6 : Math.sin(ph + Math.PI) * 0.7 * run;
  c.save(); c.translate(4, -60); c.rotate(arm);
  c.fillStyle = coat; rr(c, -5, 0, 10, 22, 5); c.fill();
  circle(c, 0, 24, 5.5, '#F5C9A5');
  c.restore();
  // Scarf
  const flap = Math.sin(o.t * 9) * 3;
  c.fillStyle = scarf; rr(c, -14, -70, 28, 8, 4); c.fill();
  c.beginPath(); c.moveTo(-12, -68); c.lineTo(-28, -64 + flap); c.lineTo(-26, -56 + flap); c.lineTo(-10, -62); c.fill();
  // Head
  circle(c, 2, -86, 17, '#F5C9A5', INK, 3);
  // Hair
  c.fillStyle = '#5A3A24';
  c.beginPath(); c.arc(-4, -90, 15, Math.PI * 0.6, Math.PI * 1.5); c.fill();
  ellipse(c, -15, -80, 6, 9, '#5A3A24');
  // Face
  circle(c, 9, -88, 2.6, INK); circle(c, 16, -88, 2.2, INK);
  ellipse(c, 10, -80, 4, 2.4, '#F2A08F');
  c.strokeStyle = INK; c.lineWidth = 2.4; c.beginPath(); c.arc(12, -82, 4, 0.2, Math.PI - 0.6); c.stroke();
  // Explorer hat
  c.fillStyle = o.golden ? '#FFF1B8' : '#E8C37A';
  ellipse(c, 2, -100, 24, 6, c.fillStyle as string);
  c.beginPath(); c.moveTo(-14, -100); c.quadraticCurveTo(2, -124, 18, -100); c.fill();
  c.strokeStyle = INK; c.lineWidth = 3; c.stroke();
  c.fillStyle = '#C07A3A'; c.fillRect(-13, -104, 30, 4);
  if (o.cap) {
    // The Feather Cap: a big golden feather
    c.save(); c.translate(-8, -110); c.rotate(-0.7 + Math.sin(o.t * 6) * 0.08);
    ellipse(c, 0, -14, 6, 16, '#FFD84D');
    c.strokeStyle = '#C98A12'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 2); c.lineTo(0, -28); c.stroke();
    c.restore();
  }
  if (o.glide) {
    // Feather wings out
    c.globalAlpha *= 0.85;
    ellipse(c, -18, -56, 22, 7, '#FFE58A', -0.3);
    ellipse(c, 22, -58, 22, 7, '#FFE58A', 0.3);
  }
  c.restore();
}

/** Ember the dragon. */
export function drawEmber(c: CanvasRenderingContext2D, x: number, y: number, s: number, o: HeroLook & { puff?: number; sleepy?: boolean; big?: number }) {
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
  const body = o.golden ? '#F5C542' : '#F28C28';
  // Tail
  c.fillStyle = body;
  c.beginPath(); c.moveTo(-18, -22); c.quadraticCurveTo(-46, -20 + Math.sin(o.t * 4) * 4, -50, -40); c.lineTo(-40, -36); c.quadraticCurveTo(-36, -26, -14, -32); c.fill();
  c.fillStyle = '#E5484D'; c.beginPath(); c.moveTo(-50, -40); c.lineTo(-58, -48); c.lineTo(-44, -46); c.fill();
  // Back wing
  c.save(); c.translate(-6, -44); c.rotate(-0.6 - wing);
  c.fillStyle = '#E5484D'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-10, -34); c.lineTo(14, -18); c.closePath(); c.fill();
  c.restore();
  // Legs
  const lg = o.air ? 0 : Math.sin(ph) * 5 * run;
  c.fillStyle = body; rr(c, -14 + lg, -16, 11, 16, 5); c.fill(); rr(c, 6 - lg, -16, 11, 16, 5); c.fill();
  // Body
  ellipse(c, 0, -30, 24, 20, body);
  c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.ellipse(0, -30, 24, 20, 0, 0, TAU); c.stroke();
  ellipse(c, 8, -26, 13, 14, '#FFE7B8');
  // Head
  ellipse(c, 18, -58, 18, 16, body);
  c.beginPath(); c.ellipse(18, -58, 18, 16, 0, 0, TAU); c.stroke();
  ellipse(c, 30, -52, 10, 8, body);
  circle(c, 36, -55, 1.8, INK);
  // Horns
  c.fillStyle = '#FFF1C9';
  c.beginPath(); c.moveTo(6, -70); c.lineTo(2, -84); c.lineTo(12, -72); c.fill();
  c.beginPath(); c.moveTo(16, -73); c.lineTo(16, -88); c.lineTo(23, -73); c.fill();
  // Eye
  if (o.sleepy) { c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(22, -62, 5, 0.2, Math.PI - 0.2); c.stroke(); }
  else { circle(c, 22, -62, 6, '#FFFFFF'); circle(c, 24, -62, 3.6, INK); circle(c, 25, -63.5, 1.2, '#FFFFFF'); }
  ellipse(c, 26, -50, 4, 2.5, '#F2729B');
  // Front wing
  c.save(); c.translate(-2, -42); c.rotate(-0.4 - wing * 1.2);
  c.fillStyle = '#FF6B5A'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-6, -40); c.lineTo(10, -30); c.lineTo(20, -12); c.closePath(); c.fill();
  c.strokeStyle = INK; c.lineWidth = 2.5; c.stroke();
  c.restore();
  // Spines
  c.fillStyle = '#E5484D';
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(-14 + i * 9, -48 + i * 0); c.lineTo(-10 + i * 9, -56); c.lineTo(-6 + i * 9, -48); c.fill(); }
  // Puff
  if (o.puff && o.puff > 0) {
    c.globalAlpha *= Math.min(1, o.puff * 4);
    for (let i = 0; i < 4; i++) circle(c, 50 + i * 26 * (1 - o.puff * 2), -52 + Math.sin(i * 2) * 6, 12 + i * 3, i % 2 ? '#FFFFFF' : '#FFE8D6');
  }
  c.restore();
}

// ---------------------------------------------------------------- bugs

const BUG_COLOURS: Record<Theme, string> = { meadow: '#F2729B', sands: '#F5A524', frost: '#7DD3FC', jungle: '#8B5CF6', caves: '#5EE7E0', sky: '#FFB86B', castle: '#C94F78', peak: '#E5484D' };

export function drawEnemy(c: CanvasRenderingContext2D, e: Enemy, theme: Theme, sx: number, sy: number, S: number, t: number) {
  const cx = sx + (e.w * S) / 2, by = sy + e.h * S;
  if (!e.alive) {
    if (e.popT <= 0) return;
    // A flower pops up where the bug was
    const k = 1 - e.popT / 0.6;
    c.globalAlpha = Math.min(1, e.popT * 3);
    for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU + k * 2; circle(c, cx + Math.cos(a) * S * 0.25 * (0.6 + k), by - S * 0.5 - k * S * 0.6 + Math.sin(a) * S * 0.25 * (0.6 + k), S * 0.14, '#FFD84D'); }
    circle(c, cx, by - S * 0.5 - k * S * 0.6, S * 0.12, '#FFFFFF');
    c.globalAlpha = 1;
    return;
  }
  const col = BUG_COLOURS[theme];
  c.save();
  c.translate(cx, by);
  c.scale(e.dir, 1);
  const k = S / 64;
  c.scale(k, k);
  c.lineWidth = 3; c.strokeStyle = INK;
  const step = Math.sin(t * 10 + e.sx);
  switch (e.kind as EnemyKind) {
    case 'walker': case 'hopper': case 'prickly': {
      const squash = e.kind === 'hopper' ? (e.onGround ? 1 : 1.15) : 1;
      // Feet
      ellipse(c, -12 + step * 4, -4, 9, 6, INK); ellipse(c, 12 - step * 4, -4, 9, 6, INK);
      if (e.kind === 'prickly') {
        c.fillStyle = '#FFFFFF';
        for (let i = 0; i < 7; i++) { const a = Math.PI + (i / 6) * Math.PI; c.beginPath(); c.moveTo(Math.cos(a - 0.2) * 24, -26 + Math.sin(a - 0.2) * 24); c.lineTo(Math.cos(a) * 38, -26 + Math.sin(a) * 38); c.lineTo(Math.cos(a + 0.2) * 24, -26 + Math.sin(a + 0.2) * 24); c.fill(); c.stroke(); }
      }
      c.beginPath(); c.ellipse(0, -26 * squash, 27, 24 * squash, 0, 0, TAU); c.fillStyle = e.kind === 'prickly' ? '#7C5CBF' : col; c.fill(); c.stroke();
      if (e.kind === 'hopper') { c.fillStyle = '#FFFFFF'; ellipse(c, -8, -50, 6, 12, '#FFFFFF', -0.3); ellipse(c, 6, -52, 6, 12, '#FFFFFF', 0.3); }
      circle(c, 10, -32, 7, '#FFFFFF'); circle(c, 12, -32, 3.6, INK);
      ellipse(c, 16, -20, 4, 2.4, '#FFB4C8');
      break;
    }
    case 'flyer': {
      const flap = Math.sin(t * 22) * 0.6;
      c.fillStyle = 'rgba(255,255,255,.9)';
      ellipse(c, -10, -36, 16, 8, 'rgba(255,255,255,.9)', -0.5 - flap);
      ellipse(c, 6, -38, 16, 8, 'rgba(255,255,255,.9)', 0.5 + flap);
      c.beginPath(); c.ellipse(0, -24, 22, 18, 0, 0, TAU); c.fillStyle = col; c.fill(); c.stroke();
      c.fillStyle = INK; c.fillRect(-6, -40, 3, 30);
      circle(c, 10, -28, 6, '#FFFFFF'); circle(c, 12, -28, 3, INK);
      c.fillStyle = '#F5A524'; c.beginPath(); c.moveTo(20, -24); c.lineTo(30, -21); c.lineTo(20, -18); c.fill();
      break;
    }
    case 'bubbler': {
      c.fillStyle = '#5FB26A'; rr(c, -18, -62, 36, 62, 16); c.fill(); c.stroke();
      c.fillStyle = '#4A9A56';
      for (let i = 0; i < 3; i++) c.fillRect(-10 + i * 9, -56, 3, 50);
      ellipse(c, 0, -64, 16, 8, '#FF8AD8');
      circle(c, 8, -40, 6, '#FFFFFF'); circle(c, 10, -40, 3, INK);
      circle(c, 14, -26, 5, INK);
      break;
    }
  }
  c.restore();
}

/** The flower a popped bug has turned into. (x, y) is where it grows. */
export function drawFlower(c: CanvasRenderingContext2D, x: number, y: number, S: number, t: number) {
  const sway = Math.sin(t * 1.6) * S * 0.04, top = y - S * 0.42;
  c.strokeStyle = CPAL.leaf; c.lineWidth = S * 0.07; c.lineCap = 'round';
  c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x, y - S * 0.2, x + sway, top); c.stroke();
  ellipse(c, x + S * 0.1, y - S * 0.12, S * 0.1, S * 0.05, CPAL.leaf, -0.5);
  for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - Math.PI / 2; circle(c, x + sway + Math.cos(a) * S * 0.13, top + Math.sin(a) * S * 0.13, S * 0.1, CPAL.yellow); }
  circle(c, x + sway, top, S * 0.09, CPAL.white);
}

// ---------------------------------------------------------------- things

export function drawItem(c: CanvasRenderingContext2D, it: Item, sx: number, sy: number, S: number, t: number) {
  if (it.taken && it.kind !== 'coin') return;
  const cx = sx + S / 2, cy = sy + S / 2 + Math.sin(t * 3 + it.x) * S * 0.06 + (it.rise ?? 0) * S;
  c.save();
  if (it.had) c.globalAlpha = 0.4;
  switch (it.kind) {
    case 'gem': {
      const w = S * 0.26 * (0.75 + 0.25 * Math.abs(Math.cos(t * 3 + it.x)));
      c.fillStyle = '#4DD8D0';
      c.beginPath(); c.moveTo(cx, cy - S * 0.3); c.lineTo(cx + w, cy); c.lineTo(cx, cy + S * 0.3); c.lineTo(cx - w, cy); c.closePath(); c.fill();
      c.strokeStyle = '#1E8F8A'; c.lineWidth = S * 0.05; c.stroke();
      c.fillStyle = 'rgba(255,255,255,.7)'; c.beginPath(); c.moveTo(cx, cy - S * 0.22); c.lineTo(cx + w * 0.45, cy - S * 0.02); c.lineTo(cx, cy); c.fill();
      break;
    }
    case 'scale': drawScale(c, cx, cy, S * 0.48, t); break;
    case 'shard': {
      c.globalAlpha *= 0.35 + 0.2 * Math.sin(t * 4); circle(c, cx, cy, S * 0.8, '#FFF1A8'); c.globalAlpha = it.had ? 0.4 : 1;
      star(c, cx, cy, S * 0.42, S * 0.18, '#FFE14D', '#C98A12', t);
      break;
    }
    case 'acorn': {
      ellipse(c, cx, cy + S * 0.08, S * 0.26, S * 0.3, '#F5C542');
      c.fillStyle = '#8E5E34'; c.beginPath(); c.ellipse(cx, cy - S * 0.12, S * 0.32, S * 0.17, 0, Math.PI, 0); c.fill();
      c.fillRect(cx - S * 0.03, cy - S * 0.34, S * 0.06, S * 0.1);
      c.fillStyle = 'rgba(255,255,255,.6)'; ellipse(c, cx - S * 0.1, cy + S * 0.02, S * 0.05, S * 0.1, 'rgba(255,255,255,.6)');
      break;
    }
    case 'cap': {
      c.translate(cx, cy); c.rotate(-0.5 + Math.sin(t * 4) * 0.1);
      ellipse(c, 0, 0, S * 0.14, S * 0.38, '#FFD84D');
      c.strokeStyle = '#C98A12'; c.lineWidth = S * 0.04; c.beginPath(); c.moveTo(0, S * 0.42); c.lineTo(0, -S * 0.34); c.stroke();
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
  c.save();
  c.translate(x, y);
  c.scale(Math.cos(t * 2.4) * 0.25 + 0.75, 1);
  c.beginPath();
  c.moveTo(0, -r); c.quadraticCurveTo(r, -r * 0.6, r * 0.8, r * 0.2); c.quadraticCurveTo(r * 0.5, r, 0, r * 1.05); c.quadraticCurveTo(-r * 0.5, r, -r * 0.8, r * 0.2); c.quadraticCurveTo(-r, -r * 0.6, 0, -r);
  c.fillStyle = '#FF7A45'; c.fill();
  c.lineWidth = r * 0.12; c.strokeStyle = '#B9461F'; c.stroke();
  c.beginPath(); c.moveTo(-r * 0.5, -r * 0.1); c.quadraticCurveTo(0, r * 0.4, r * 0.5, -r * 0.1); c.strokeStyle = '#FFC48A'; c.lineWidth = r * 0.12; c.stroke();
  ellipse(c, -r * 0.3, -r * 0.45, r * 0.15, r * 0.25, 'rgba(255,255,255,.65)', 0.5);
  c.restore();
}

export function drawDragonCoin(c: CanvasRenderingContext2D, x: number, y: number, r: number, t: number) {
  c.save();
  c.translate(x, y);
  c.globalAlpha *= 0.3; circle(c, 0, 0, r * 1.5, '#FFF1A8'); c.globalAlpha = 1;
  c.scale(Math.cos(t * 2) * 0.2 + 0.8, 1);
  circle(c, 0, 0, r, '#FFD84D', '#C98A12', r * 0.12);
  circle(c, 0, 0, r * 0.72, '#F5B731');
  // A little dragon head
  c.fillStyle = '#C98A12';
  c.beginPath(); c.ellipse(-r * 0.05, r * 0.05, r * 0.38, r * 0.3, 0, 0, TAU); c.fill();
  c.beginPath(); c.ellipse(r * 0.3, r * 0.15, r * 0.2, r * 0.15, 0, 0, TAU); c.fill();
  c.beginPath(); c.moveTo(-r * 0.3, -r * 0.15); c.lineTo(-r * 0.4, -r * 0.5); c.lineTo(-r * 0.1, -r * 0.22); c.fill();
  c.beginPath(); c.moveTo(0, -r * 0.2); c.lineTo(r * 0.05, -r * 0.55); c.lineTo(r * 0.18, -r * 0.2); c.fill();
  circle(c, r * 0.05, -r * 0.02, r * 0.07, '#FFF1A8');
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
  const h = S * (0.5 - squash * 0.2);
  c.strokeStyle = '#94A3B8'; c.lineWidth = S * 0.08;
  c.beginPath();
  for (let i = 0; i <= 4; i++) { const y = sy + S - (i / 4) * h; c.lineTo(sx + S * (i % 2 ? 0.25 : 0.75), y); }
  c.stroke();
  c.fillStyle = '#E5484D'; rr(c, sx + S * 0.08, sy + S - h - S * 0.16, S * 0.84, S * 0.2, S * 0.08); c.fill();
  c.fillStyle = 'rgba(255,255,255,.5)'; c.fillRect(sx + S * 0.2, sy + S - h - S * 0.13, S * 0.4, S * 0.05);
}

export function drawFlag(c: CanvasRenderingContext2D, sx: number, sy: number, S: number, on: boolean, t: number) {
  c.fillStyle = '#8E5E34'; c.fillRect(sx + S * 0.45, sy - S * 1.2, S * 0.1, S * 2.2);
  circle(c, sx + S * 0.5, sy - S * 1.25, S * 0.1, '#FFD84D');
  const wv = Math.sin(t * 5) * S * 0.06;
  c.fillStyle = on ? '#7BC74D' : '#CBD5E1';
  c.beginPath(); c.moveTo(sx + S * 0.55, sy - S * 1.15); c.lineTo(sx + S * 1.35, sy - S * 0.9 + wv); c.lineTo(sx + S * 0.55, sy - S * 0.6); c.fill();
  if (on) star(c, sx + S * 0.85, sy - S * 0.88 + wv / 2, S * 0.13, S * 0.06, '#FFFFFF', '#FFFFFF');
}

export function drawClue(c: CanvasRenderingContext2D, sx: number, sy: number, S: number, near: boolean, t: number) {
  if (near) { c.globalAlpha = 0.35 + 0.15 * Math.sin(t * 4); circle(c, sx + S * 0.5, sy + S * 0.4, S * 0.9, '#B9F3FF'); c.globalAlpha = 1; }
  c.fillStyle = '#A7B0C0'; rr(c, sx + S * 0.08, sy - S * 0.05, S * 0.84, S * 1.05, S * 0.35); c.fill();
  c.strokeStyle = INK; c.lineWidth = S * 0.05; c.stroke();
  // An eye carved in the stone: "look closely"
  c.strokeStyle = near ? '#2BB3C0' : '#6B7486'; c.lineWidth = S * 0.07;
  c.beginPath(); c.moveTo(sx + S * 0.25, sy + S * 0.45); c.quadraticCurveTo(sx + S * 0.5, sy + S * 0.15, sx + S * 0.75, sy + S * 0.45); c.quadraticCurveTo(sx + S * 0.5, sy + S * 0.75, sx + S * 0.25, sy + S * 0.45); c.stroke();
  circle(c, sx + S * 0.5, sy + S * 0.45, S * 0.09, near ? '#2BB3C0' : '#6B7486');
}

export function drawGate(c: CanvasRenderingContext2D, sx: number, sy: number, S: number, t: number) {
  // A wooden arch with a waving banner
  c.fillStyle = '#A8733F';
  c.fillRect(sx, sy - S * 2, S * 0.35, S * 3); c.fillRect(sx + S * 1.65, sy - S * 2, S * 0.35, S * 3);
  c.beginPath(); c.arc(sx + S, sy - S * 2, S, Math.PI, 0); c.lineWidth = S * 0.35; c.strokeStyle = '#A8733F'; c.stroke();
  c.globalAlpha = 0.25 + 0.1 * Math.sin(t * 3); c.fillStyle = '#FFF1A8'; c.fillRect(sx + S * 0.35, sy - S * 2, S * 1.3, S * 3); c.globalAlpha = 1;
  const wv = Math.sin(t * 4) * S * 0.08;
  c.fillStyle = '#E5484D';
  c.beginPath(); c.moveTo(sx + S * 0.5, sy - S * 2.4); c.lineTo(sx + S * 1.5, sy - S * 2.4); c.lineTo(sx + S * 1.5, sy - S * 1.6 + wv); c.lineTo(sx + S, sy - S * 1.85 + wv); c.lineTo(sx + S * 0.5, sy - S * 1.6 + wv); c.fill();
  star(c, sx + S, sy - S * 2.1, S * 0.18, S * 0.08, '#FFD84D', '#FFD84D');
}

/** The great round door into Ember Mountain, with six coin slots. */
export function drawDoor(c: CanvasRenderingContext2D, x: number, y: number, S: number, filled: number, open: number, t: number) {
  const r = S * 2.2;
  c.save();
  c.fillStyle = '#5D4C84'; c.beginPath(); c.arc(x, y - r, r + S * 0.4, 0, TAU); c.fill();
  c.fillStyle = '#2A1F4A'; c.beginPath(); c.arc(x, y - r, r, 0, TAU); c.fill();
  c.translate(x - open * r * 2, y - r);
  c.rotate(-open * 2);
  circle(c, 0, 0, r, '#A79BC4', INK, S * 0.08);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * TAU - Math.PI / 2;
    const px = Math.cos(a) * r * 0.62, py = Math.sin(a) * r * 0.62;
    if (i < filled) drawDragonCoin(c, px, py, S * 0.32, t + i);
    else circle(c, px, py, S * 0.3, '#7D6FA3', INK, S * 0.04);
  }
  star(c, 0, 0, S * 0.5, S * 0.22, '#FFD84D', '#C98A12', t);
  c.restore();
}

export function drawPlatform(c: CanvasRenderingContext2D, p: Platform, theme: Theme, sx: number, sy: number, S: number) {
  if (theme === 'sky' || theme === 'peak') {
    for (let i = 0; i < 3; i++) ellipse(c, sx + S * (0.5 + i), sy + S * 0.22, S * 0.62, S * 0.26, '#FFFFFF');
    return;
  }
  c.fillStyle = theme === 'castle' ? '#8B6A4A' : theme === 'jungle' ? '#5E9C3B' : '#C58B4E';
  rr(c, sx, sy, S * p.w, S * 0.4, S * 0.14); c.fill();
  c.strokeStyle = INK; c.lineWidth = S * 0.05; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.3)'; c.fillRect(sx + S * 0.2, sy + S * 0.06, S * (p.w - 0.4), S * 0.06);
}

export function drawShot(c: CanvasRenderingContext2D, s: Shot, sx: number, sy: number, S: number, t: number) {
  const r = s.r * S;
  if (s.warn !== undefined && s.warn > 0) {
    // Shadow on the floor: an icicle is coming
    c.globalAlpha = 0.5; ellipse(c, sx, (12 - 0.05) * S - (sy - s.y * S) * 0 + (sy - s.y * S), r * 1.4, r * 0.4, 'rgba(47,59,82,.5)'); c.globalAlpha = 1;
    // A wobbling icicle at the top
    c.fillStyle = '#E6F6FF'; c.beginPath(); c.moveTo(sx - r, sy); c.lineTo(sx + r, sy); c.lineTo(sx + Math.sin(t * 40) * 2, sy + r * 2.4); c.fill();
    return;
  }
  switch (s.kind) {
    case 'bubble':
      c.globalAlpha = 0.85; circle(c, sx, sy, r, 'rgba(190,240,255,.55)', '#7DD3FC', S * 0.05);
      circle(c, sx - r * 0.35, sy - r * 0.35, r * 0.22, '#FFFFFF'); c.globalAlpha = 1; break;
    case 'icicle':
      c.fillStyle = '#E6F6FF'; c.strokeStyle = '#7FB7DE'; c.lineWidth = S * 0.05;
      c.beginPath(); c.moveTo(sx - r, sy - r * 1.4); c.lineTo(sx + r, sy - r * 1.4); c.lineTo(sx, sy + r * 1.2); c.closePath(); c.fill(); c.stroke(); break;
    case 'spore':
      c.globalAlpha = 0.9; circle(c, sx, sy, r, '#C9F27A', '#7FAA3A', S * 0.05);
      for (let i = 0; i < 3; i++) circle(c, sx + Math.cos(t * 3 + i * 2) * r * 0.45, sy + Math.sin(t * 3 + i * 2) * r * 0.45, r * 0.18, '#7FAA3A');
      c.globalAlpha = 1; break;
    case 'puff':
      circle(c, sx, sy, r, '#FFFFFF', '#CBD5E1', S * 0.04); circle(c, sx + r * 0.6, sy - r * 0.3, r * 0.6, '#FFFFFF'); break;
  }
}

// ---------------------------------------------------------------- the castle keepers

export function drawBoss(c: CanvasRenderingContext2D, b: Boss, sx: number, sy: number, S: number, t: number) {
  const k = S / 64;
  const cx = sx + (b.w * S) / 2, by = sy + b.h * S;
  c.save();
  if (b.hurtT > 0 && Math.floor(b.hurtT * 12) % 2 === 0) c.globalAlpha = 0.5;
  if (b.id === 'spore' && b.state === 'a') c.globalAlpha = b.extra;
  if (b.id === 'spore' && b.state === 'appear') c.globalAlpha = b.extra;
  c.translate(cx, by);
  c.scale(b.dir, 1);
  c.scale(k, k);
  c.lineWidth = 4; c.strokeStyle = INK; c.lineJoin = 'round';
  const eyes = (x: number, y: number, r: number) => {
    if (b.state === 'giveup' || b.vulnerable) {
      // Dizzy or sleepy eyes
      c.lineWidth = 4; c.beginPath(); c.arc(x, y, r * 0.6, 0.2, Math.PI - 0.2); c.stroke(); c.beginPath(); c.arc(x + r * 2.2, y, r * 0.6, 0.2, Math.PI - 0.2); c.stroke();
    } else { circle(c, x, y, r, '#FFFFFF', INK, 3); circle(c, x + r * 0.3, y, r * 0.5, INK); circle(c, x + r * 2.2, y, r, '#FFFFFF', INK, 3); circle(c, x + r * 2.5, y, r * 0.5, INK); }
  };
  switch (b.id) {
    case 'bristle': {
      const rolling = b.state === 'roll' || b.state === 'curl';
      if (rolling) {
        c.rotate(b.state === 'roll' ? t * 20 * b.dir : Math.sin(t * 40) * 0.1);
        c.translate(0, -56);
        c.fillStyle = '#8E5E34';
        for (let i = 0; i < 14; i++) { const a = (i / 14) * TAU; c.beginPath(); c.moveTo(Math.cos(a - 0.2) * 48, Math.sin(a - 0.2) * 48); c.lineTo(Math.cos(a) * 68, Math.sin(a) * 68); c.lineTo(Math.cos(a + 0.2) * 48, Math.sin(a + 0.2) * 48); c.fill(); }
        circle(c, 0, 0, 52, '#B07A48', INK, 4);
        break;
      }
      // Spines on the back
      c.fillStyle = '#8E5E34';
      for (let i = 0; i < 9; i++) { const a = Math.PI + 0.2 + (i / 8) * (Math.PI * 0.9); c.beginPath(); c.moveTo(-10 + Math.cos(a - 0.2) * 52, -58 + Math.sin(a - 0.2) * 48); c.lineTo(-10 + Math.cos(a) * 74, -58 + Math.sin(a) * 70); c.lineTo(-10 + Math.cos(a + 0.2) * 52, -58 + Math.sin(a + 0.2) * 48); c.fill(); }
      c.beginPath(); c.ellipse(0, -56, 66, 54, 0, 0, TAU); c.fillStyle = '#B07A48'; c.fill(); c.stroke();
      ellipse(c, 34, -44, 34, 30, '#F2D2A9');
      circle(c, 66, -48, 8, INK);
      eyes(26, -66, 9);
      // A little knight's helmet
      c.fillStyle = '#CBD5E1'; c.beginPath(); c.ellipse(10, -104, 34, 18, 0, Math.PI, 0); c.fill(); c.stroke();
      c.fillStyle = '#E5484D'; c.beginPath(); c.moveTo(0, -120); c.quadraticCurveTo(-20, -150, -40, -130); c.lineTo(-10, -118); c.fill();
      break;
    }
    case 'pinchy': {
      const up = b.extra > 0;
      for (const side of [-1, 1]) {
        c.save(); c.translate(side * 60, -50); c.rotate(up ? -side * 0.9 : side * 0.3);
        c.fillStyle = '#E5484D'; rr(c, -8, -50, 16, 50, 8); c.fill(); c.stroke();
        c.beginPath(); c.ellipse(0, -62, 22, 16, 0, 0, TAU); c.fill(); c.stroke();
        c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(-4, -62); c.lineTo(6, -78); c.lineTo(12, -60); c.fill();
        c.restore();
      }
      for (let i = 0; i < 3; i++) { c.strokeStyle = '#B23A3E'; c.lineWidth = 6; c.beginPath(); c.moveTo(-50 + i * 10, -20); c.lineTo(-70 + i * 10, Math.sin(t * 16 + i) * 4); c.stroke(); c.beginPath(); c.moveTo(50 - i * 10, -20); c.lineTo(70 - i * 10, Math.sin(t * 16 + i + 1) * 4); c.stroke(); }
      c.strokeStyle = INK; c.lineWidth = 4;
      c.beginPath(); c.ellipse(0, -42, 74, 40, 0, 0, TAU); c.fillStyle = '#FF6B5A'; c.fill(); c.stroke();
      c.strokeStyle = INK; c.beginPath(); c.moveTo(-12, -78); c.lineTo(-16, -100); c.moveTo(12, -78); c.lineTo(16, -100); c.stroke();
      eyes(-24, -104, 10);
      // A tiny crown
      c.fillStyle = '#FFD84D'; c.beginPath(); c.moveTo(-20, -78); c.lineTo(-20, -92); c.lineTo(-10, -84); c.lineTo(0, -96); c.lineTo(10, -84); c.lineTo(20, -92); c.lineTo(20, -78); c.fill(); c.stroke();
      break;
    }
    case 'brrr': {
      c.beginPath(); c.ellipse(0, -84, 72, 84, 0, 0, TAU); c.fillStyle = '#FFFFFF'; c.fill(); c.stroke();
      for (let i = 0; i < 8; i++) circle(c, -50 + (i % 4) * 32, -40 - Math.floor(i / 4) * 60, 16, '#EEF6FF');
      ellipse(c, 24, -112, 34, 28, '#9FD2F2');
      eyes(10, -122, 8);
      c.fillStyle = INK; c.beginPath(); c.ellipse(32, -96, 12, b.vulnerable ? 10 : 5, 0, 0, TAU); c.fill();
      // Arms
      c.fillStyle = '#FFFFFF'; rr(c, 50, -110, 26, 70, 13); c.fill(); c.stroke();
      // Scarf
      c.fillStyle = '#7BC74D'; rr(c, -40, -150, 90, 16, 8); c.fill();
      if (b.vulnerable) for (let i = 0; i < 3; i++) circle(c, 60 + i * 14, -96 - i * 12 - (t * 30 % 12), 6, 'rgba(255,255,255,.8)');
      break;
    }
    case 'croak': {
      if (b.extra > 0) {
        // The tongue
        c.fillStyle = '#F2729B'; rr(c, 60, -64, b.extra * 64, 28, 14); c.fill(); c.stroke();
        circle(c, 60 + b.extra * 64, -50, 18, '#F2729B', INK, 4);
      }
      c.beginPath(); c.ellipse(0, -50, 76, 50, 0, 0, TAU); c.fillStyle = '#4CC46A'; c.fill(); c.stroke();
      ellipse(c, 16, -34, 50, 26, '#C9F2A8');
      for (const ex of [-20, 30]) { c.beginPath(); c.arc(ex, -100, 22, 0, TAU); c.fillStyle = '#4CC46A'; c.fill(); c.stroke(); }
      if (b.vulnerable || b.state === 'giveup') { c.lineWidth = 4; for (const ex of [-20, 30]) { c.beginPath(); c.arc(ex, -100, 10, 0.2, Math.PI - 0.2); c.stroke(); } }
      else for (const ex of [-20, 30]) { circle(c, ex, -100, 13, '#FFFFFF'); circle(c, ex + 4, -100, 7, INK); }
      // Captain's hat
      c.fillStyle = '#2F3B52'; c.beginPath(); c.moveTo(-50, -118); c.quadraticCurveTo(0, -160, 50, -118); c.closePath(); c.fill();
      c.fillStyle = '#FFD84D'; circle(c, 0, -130, 7, '#FFD84D');
      break;
    }
    case 'spore': {
      c.fillStyle = '#F2E3C6'; rr(c, -30, -100, 60, 100, 26); c.fill(); c.stroke();
      c.beginPath(); c.ellipse(0, -110, 66, 46, 0, Math.PI, 0); c.closePath(); c.fillStyle = '#8B5CF6'; c.fill(); c.stroke();
      for (let i = 0; i < 5; i++) circle(c, -44 + i * 22, -124 + (i % 2) * 14, 8, '#FFFFFF');
      eyes(-10, -70, 8);
      // Spectacles and a beard
      c.strokeStyle = INK; c.lineWidth = 3; c.beginPath(); c.arc(-10, -70, 12, 0, TAU); c.moveTo(20, -70); c.arc(8, -70, 12, 0, TAU); c.stroke();
      c.fillStyle = '#FFFFFF'; c.beginPath(); c.moveTo(-20, -52); c.quadraticCurveTo(0, -10, 24, -52); c.fill();
      if (b.state === 'sleepy' && b.vulnerable) { c.fillStyle = INK; c.font = 'bold 28px Fredoka, sans-serif'; c.fillText('z', 40, -130 - (t * 20) % 20); c.fillText('z', 58, -150 - (t * 20) % 20); }
      break;
    }
    case 'bluster': {
      for (const [x, y, r] of [[-60, -50, 50], [0, -76, 64], [60, -52, 50], [0, -34, 56]] as const) circle(c, x, y, r, b.vulnerable ? '#E2E8F0' : '#FFFFFF');
      c.beginPath(); c.ellipse(0, -60, 110, 62, 0, 0, TAU); c.strokeStyle = 'rgba(47,59,82,.3)'; c.stroke();
      eyes(0, -78, 11);
      // Puffed cheeks
      ellipse(c, 46, -56, b.extra ? 22 : 14, b.extra ? 18 : 10, '#FFB4C8');
      c.fillStyle = INK; c.beginPath(); c.ellipse(64, -52, b.extra ? 6 : 10, b.extra ? 6 : 4, 0, 0, TAU); c.fill();
      // A top hat
      c.fillStyle = '#2F3B52'; rr(c, -30, -176, 60, 56, 6); c.fill(); c.fillRect(-46, -126, 92, 10);
      c.fillStyle = '#F2729B'; c.fillRect(-30, -138, 60, 10);
      if (b.extra) for (let i = 0; i < 5; i++) { c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 5; c.beginPath(); const yy = -80 + i * 20; c.moveTo(90, yy); c.lineTo(160 + (t * 300 + i * 40) % 120, yy); c.stroke(); }
      break;
    }
  }
  // Dizzy stars when it can be bopped
  if (b.vulnerable) for (let i = 0; i < 3; i++) { const a = t * 4 + (i * TAU) / 3; star(c, Math.cos(a) * 40, -b.h * 64 - 14 + Math.sin(a) * 10, 12, 5, '#FFD84D', '#C98A12'); }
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
