/**
 * Turbo Town blueprints (development only): top-down plans of each circuit and
 * of the whole world, drawn straight from the track and town data.
 * /turbo-blueprint.html?track=<id>   or   ?world=1
 */
import { TRACKS, atFraction, branchPath, curveLength, layoutPoints, lengths, sampleCurve, type Pt, type Sample, type Theme, type TrackDef, type Weather } from '../world/tracks';
import { PLACES, ROADS, TOWN_RADIUS } from '../world/town';

const q = new URLSearchParams(location.search);
const W = 1600, H = 1000, MAP = 1120;
const cv = document.createElement('canvas');
cv.width = W * 2; cv.height = H * 2; cv.style.width = W + 'px'; cv.style.height = H + 'px';
document.getElementById('app')!.appendChild(cv);
const c = cv.getContext('2d')!;
c.scale(2, 2);
const FONT = 'Fredoka, system-ui, sans-serif';
const INK = '#1F2430';

interface Look { ground: string; ground2: string; runoff: string; road: string; kerb: [string, string]; fence: string; prop: string[] }
const LOOK: Record<Theme, Look> = {
  meadow: { ground: '#7DD35F', ground2: '#6CC651', runoff: '#B4E89A', road: '#4B5470', kerb: ['#F0473D', '#FFFFFF'], fence: '#2B3040', prop: ['tree', 'flower'] },
  harbour: { ground: '#86D468', ground2: '#74C658', runoff: '#E9DDBF', road: '#4B5470', kerb: ['#3B8BFF', '#FFFFFF'], fence: '#2B3040', prop: ['crate', 'tree'] },
  forest: { ground: '#5DB548', ground2: '#4CA53B', runoff: '#9C7A55', road: '#56506A', kerb: ['#F0473D', '#FFFFFF'], fence: '#3B2F28', prop: ['pine', 'pine', 'rock'] },
  desert: { ground: '#F0CF8F', ground2: '#E8C17A', runoff: '#F8E6BE', road: '#6A5E66', kerb: ['#FF8A2A', '#FFFFFF'], fence: '#6B4B2E', prop: ['cactus', 'rock'] },
  snow: { ground: '#E8F1F9', ground2: '#DCE8F4', runoff: '#FFFFFF', road: '#5A6380', kerb: ['#3B8BFF', '#FFFFFF'], fence: '#2B3040', prop: ['pine', 'snowrock'] },
  volcano: { ground: '#5E4B4B', ground2: '#524040', runoff: '#7A6464', road: '#3A3F52', kerb: ['#FF8A2A', '#1F2430'], fence: '#1A1D26', prop: ['rock', 'lava'] },
  city: { ground: '#B9C2D3', ground2: '#AEB8CA', runoff: '#D8DEE9', road: '#4B5470', kerb: ['#F0473D', '#FFFFFF'], fence: '#2B3040', prop: ['tower', 'tower', 'tree'] },
  jungle: { ground: '#4FB34A', ground2: '#3FA33C', runoff: '#8FCB6A', road: '#5A5468', kerb: ['#FFD23F', '#1F2430'], fence: '#3B2F28', prop: ['palm', 'palm', 'tree'] },
  farm: { ground: '#8ED766', ground2: '#7FCB57', runoff: '#D9C08A', road: '#5A5E70', kerb: ['#F0473D', '#FFFFFF'], fence: '#7A5230', prop: ['field', 'tree', 'windmill'] },
  space: { ground: '#141A3A', ground2: '#1C2350', runoff: '#232B60', road: '#000000', kerb: ['#FFFFFF', '#FFFFFF'], fence: '#5FE8FF', prop: ['star', 'star', 'planet'] },
};
const RAINBOW = ['#FF5A5A', '#FF9F43', '#FFD23F', '#7BE05A', '#3BC8FF', '#5B7BFF', '#B067FF'];

// ---------------------------------------------------------------- map transform

let S = 1, OX = 0, OY = 0;
function fit(minX: number, minZ: number, maxX: number, maxZ: number, area: [number, number, number, number]) {
  const [ax, ay, aw, ah] = area;
  S = Math.min(aw / (maxX - minX), ah / (maxZ - minZ));
  OX = ax + (aw - (maxX - minX) * S) / 2 - minX * S;
  OY = ay + (ah - (maxZ - minZ) * S) / 2 - minZ * S;
}
const X = (x: number) => OX + x * S, Y = (z: number) => OY + z * S;

function path(sm: Sample[], closed: boolean, from = 0, to = sm.length) {
  c.beginPath();
  for (let i = from; i < to; i++) { const p = sm[i]; if (i === from) c.moveTo(X(p.x), Y(p.z)); else c.lineTo(X(p.x), Y(p.z)); }
  if (closed) c.closePath();
}
function stroke(sm: Sample[], closed: boolean, width: number, colour: string, dash: number[] = [], from = 0, to = sm.length) {
  path(sm, closed, from, to);
  c.setLineDash(dash.map((d) => d * S)); c.lineWidth = width * S; c.strokeStyle = colour; c.lineCap = closed ? 'butt' : 'round'; c.lineJoin = 'round'; c.stroke(); c.setLineDash([]);
}
function offset(p: Sample, d: number): [number, number] { return [p.x - p.tz * d, p.z + p.tx * d]; }

// ---------------------------------------------------------------- little pictures

function rr(x: number, y: number, w: number, h: number, r: number, fill: string, line?: string, lw = 2) {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = fill; c.fill(); if (line) { c.lineWidth = lw; c.strokeStyle = line; c.stroke(); }
}
function text(t: string, x: number, y: number, size: number, colour = INK, weight = 700, align: CanvasTextAlign = 'left') {
  c.font = `${weight} ${size}px ${FONT}`; c.fillStyle = colour; c.textAlign = align; c.textBaseline = 'middle'; c.fillText(t, x, y);
}
function tag(t: string, x: number, y: number, bg: string, fg = '#FFFFFF', size = 13) {
  c.font = `800 ${size}px ${FONT}`; const w = c.measureText(t).width + 16;
  rr(x - w / 2, y - size * 0.9, w, size * 1.8, size * 0.9, bg, '#FFFFFF', 2);
  text(t, x, y + 0.5, size, fg, 800, 'center');
}
function padlock(x: number, y: number, r: number) {
  c.lineWidth = r * 0.28; c.strokeStyle = '#7A5A00'; c.beginPath(); c.arc(x, y - r * 0.35, r * 0.5, Math.PI, 0); c.stroke();
  rr(x - r * 0.75, y - r * 0.35, r * 1.5, r * 1.2, r * 0.25, '#FFD23F', '#7A5A00', 2);
  c.fillStyle = '#7A5A00'; c.beginPath(); c.arc(x, y + 0.15 * r, r * 0.18, 0, Math.PI * 2); c.fill();
}
function chevrons(p: Sample, size: number, colour: string, n = 3) {
  for (let i = 0; i < n; i++) {
    const cx = p.x + p.tx * (i - 1) * size * 0.8, cz = p.z + p.tz * (i - 1) * size * 0.8;
    const nx = -p.tz, nz = p.tx;
    c.beginPath();
    c.moveTo(X(cx - p.tx * size * 0.3 + nx * size * 0.5), Y(cz - p.tz * size * 0.3 + nz * size * 0.5));
    c.lineTo(X(cx + p.tx * size * 0.3), Y(cz + p.tz * size * 0.3));
    c.lineTo(X(cx - p.tx * size * 0.3 - nx * size * 0.5), Y(cz - p.tz * size * 0.3 - nz * size * 0.5));
    c.lineWidth = size * 0.28 * S; c.strokeStyle = colour; c.lineCap = 'round'; c.lineJoin = 'round'; c.stroke();
  }
}
function weatherIcon(w: Weather, x: number, y: number, r: number) {
  const circ = (cx: number, cy: number, rad: number, col: string) => { c.beginPath(); c.arc(cx, cy, rad, 0, Math.PI * 2); c.fillStyle = col; c.fill(); };
  const cloud = (col: string) => { circ(x - r * 0.35, y + r * 0.1, r * 0.4, col); circ(x + r * 0.15, y - r * 0.1, r * 0.5, col); circ(x + r * 0.5, y + r * 0.15, r * 0.35, col); rr(x - r * 0.75, y + r * 0.05, r * 1.6, r * 0.45, r * 0.22, col); };
  if (w === 'sun') { for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; c.lineWidth = 3; c.strokeStyle = '#FFB020'; c.beginPath(); c.moveTo(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6); c.lineTo(x + Math.cos(a) * r * 0.9, y + Math.sin(a) * r * 0.9); c.stroke(); } circ(x, y, r * 0.45, '#FFD23F'); }
  else if (w === 'cloudy') cloud('#B9C6DA');
  else if (w === 'rain' || w === 'heavyrain') { cloud('#8EA0BC'); const n = w === 'rain' ? 3 : 5; for (let i = 0; i < n; i++) { const dx = x - r * 0.5 + (i / (n - 1)) * r; c.strokeStyle = '#3B8BFF'; c.lineWidth = 3; c.beginPath(); c.moveTo(dx, y + r * 0.62); c.lineTo(dx - 3, y + r * 0.95); c.stroke(); } }
  else if (w === 'fog') { for (let i = 0; i < 3; i++) rr(x - r * 0.8 + i * 4, y - r * 0.5 + i * r * 0.45, r * 1.5, r * 0.22, r * 0.11, '#AEB8C8'); }
  else if (w === 'wind') { c.strokeStyle = '#6FB7E8'; c.lineWidth = 3.5; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x - r * 0.8, y - r * 0.4 + i * r * 0.4); c.quadraticCurveTo(x + r * 0.3, y - r * 0.4 + i * r * 0.4, x + r * (0.5 - i * 0.15), y - r * 0.65 + i * r * 0.4); c.stroke(); } }
  else if (w === 'snow') { c.strokeStyle = '#7FB8E8'; c.lineWidth = 3; for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI; c.beginPath(); c.moveTo(x - Math.cos(a) * r * 0.7, y - Math.sin(a) * r * 0.7); c.lineTo(x + Math.cos(a) * r * 0.7, y + Math.sin(a) * r * 0.7); c.stroke(); } }
  else if (w === 'night') { circ(x, y, r * 0.6, '#FFE9A6'); circ(x + r * 0.28, y - r * 0.18, r * 0.5, '#FFFFFF'); }
  else if (w === 'evening') { circ(x, y + r * 0.2, r * 0.55, '#FF8A2A'); c.fillStyle = '#C86FA8'; c.fillRect(x - r, y + r * 0.25, r * 2, r * 0.25); }
  else if (w === 'space') { circ(x, y, r * 0.5, '#B067FF'); c.strokeStyle = '#FFD23F'; c.lineWidth = 3; c.beginPath(); c.ellipse(x, y, r * 0.9, r * 0.28, -0.3, 0, Math.PI * 2); c.stroke(); }
}
const WNAME: Record<Weather, string> = { sun: 'Sunny', cloudy: 'Cloudy', rain: 'Rain', heavyrain: 'Heavy rain', fog: 'Fog', wind: 'Windy', snow: 'Snow', night: 'Night', evening: 'Evening', space: 'Space' };

function prop(kind: string, x: number, z: number, r: number, rnd: () => number) {
  const px = X(x), py = Y(z), s = r * S;
  const circ = (cx: number, cy: number, rad: number, col: string, line?: string) => { c.beginPath(); c.arc(cx, cy, rad, 0, Math.PI * 2); c.fillStyle = col; c.fill(); if (line) { c.strokeStyle = line; c.lineWidth = 1.5; c.stroke(); } };
  switch (kind) {
    case 'tree': circ(px + s * 0.15, py + s * 0.15, s, 'rgba(0,0,0,.15)'); circ(px, py, s, ['#3FA33C', '#4FB848', '#2E9A4A'][Math.floor(rnd() * 3)], '#2A7A30'); circ(px - s * 0.3, py - s * 0.3, s * 0.35, 'rgba(255,255,255,.25)'); break;
    case 'flower': circ(px, py, s * 0.35, ['#FF6FAE', '#FFD23F', '#FFFFFF', '#8E5CF6'][Math.floor(rnd() * 4)]); break;
    case 'pine': { c.fillStyle = 'rgba(0,0,0,.15)'; c.beginPath(); c.arc(px + s * 0.2, py + s * 0.2, s, 0, 7); c.fill(); c.fillStyle = ['#1F7A44', '#2A8C4F', '#17693A'][Math.floor(rnd() * 3)]; c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2, rad = i % 2 ? s * 0.55 : s; c.lineTo(px + Math.cos(a) * rad, py + Math.sin(a) * rad); } c.closePath(); c.fill(); break; }
    case 'rock': circ(px, py, s * 0.7, ['#8A7E7A', '#9C918C', '#6F6562'][Math.floor(rnd() * 3)], '#4A403E'); break;
    case 'snowrock': circ(px, py, s * 0.7, '#C9D6E6', '#9AAAC0'); break;
    case 'cactus': rr(px - s * 0.25, py - s * 0.9, s * 0.5, s * 1.8, s * 0.25, '#3FA35A', '#2A7A40', 1.5); rr(px - s * 0.9, py - s * 0.3, s * 1.8, s * 0.4, s * 0.2, '#3FA35A', '#2A7A40', 1.5); break;
    case 'lava': c.fillStyle = '#FF7A1A'; c.beginPath(); c.ellipse(px, py, s * 1.4, s * 0.8, rnd() * 3, 0, 7); c.fill(); c.fillStyle = '#FFD23F'; c.beginPath(); c.ellipse(px, py, s * 0.6, s * 0.3, 0, 0, 7); c.fill(); break;
    case 'tower': { const col = ['#F0473D', '#3B8BFF', '#FFD23F', '#22C7B8', '#8E5CF6', '#FF8A2A'][Math.floor(rnd() * 6)]; rr(px - s * 1.4 + 3, py - s * 1.4 + 3, s * 2.8, s * 2.8, s * 0.4, 'rgba(0,0,0,.18)'); rr(px - s * 1.4, py - s * 1.4, s * 2.8, s * 2.8, s * 0.4, col, 'rgba(0,0,0,.25)'); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) circ(px - s * 0.6 + i * s * 1.2, py - s * 0.6 + j * s * 1.2, s * 0.35, 'rgba(255,255,255,.35)'); break; }
    case 'palm': for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + rnd(); c.fillStyle = '#2E9A3A'; c.beginPath(); c.ellipse(px + Math.cos(a) * s * 0.6, py + Math.sin(a) * s * 0.6, s * 0.75, s * 0.25, a, 0, 7); c.fill(); } circ(px, py, s * 0.25, '#8A5A2E'); break;
    case 'crate': rr(px - s * 0.7, py - s * 0.7, s * 1.4, s * 1.4, 2, ['#C98A4B', '#3B8BFF', '#F0473D'][Math.floor(rnd() * 3)], 'rgba(0,0,0,.3)', 1.5); break;
    case 'field': { c.save(); c.translate(px, py); c.rotate(rnd() * 0.6 - 0.3); rr(-s * 3, -s * 2, s * 6, s * 4, 4, ['#E6C760', '#9BD36A', '#C6A35A'][Math.floor(rnd() * 3)]); c.strokeStyle = 'rgba(0,0,0,.12)'; c.lineWidth = 2; for (let i = -2; i <= 2; i++) { c.beginPath(); c.moveTo(-s * 2.8, i * s * 0.7); c.lineTo(s * 2.8, i * s * 0.7); c.stroke(); } c.restore(); break; }
    case 'windmill': circ(px, py, s * 0.6, '#FFF6E2', '#8A6A4A'); c.strokeStyle = '#8A6A4A'; c.lineWidth = 3; const a0 = rnd(); for (let i = 0; i < 4; i++) { const a = a0 + (i * Math.PI) / 2; c.beginPath(); c.moveTo(px, py); c.lineTo(px + Math.cos(a) * s * 1.6, py + Math.sin(a) * s * 1.6); c.stroke(); } break;
    case 'star': circ(px, py, Math.max(0.8, s * 0.12 * (0.5 + rnd())), '#FFFFFF'); break;
    case 'planet': { const col = ['#FF8A2A', '#3BC8FF', '#B067FF', '#9BE04A', '#FF6FAE'][Math.floor(rnd() * 5)]; const g = c.createRadialGradient(px - s * 0.6, py - s * 0.6, s * 0.2, px, py, s * 2.2); g.addColorStop(0, '#FFFFFF'); g.addColorStop(0.25, col); g.addColorStop(1, '#141A3A'); c.fillStyle = g; c.beginPath(); c.arc(px, py, s * 2.2, 0, 7); c.fill(); if (rnd() > 0.5) { c.strokeStyle = '#FFD23F'; c.lineWidth = 3; c.beginPath(); c.ellipse(px, py, s * 3.4, s * 1, -0.4, 0, 7); c.stroke(); } break; }
  }
}

function mulberry(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

// ---------------------------------------------------------------- one circuit

const RUN = 9; // run-off between the track edge and the fence

/** Samples of a branch's section within its layout loop (from its leaving point to its rejoin point). */
function branchSection(t: TrackDef, which: 'short' | 'long'): Sample[] {
  const b = t[which];
  const sm = sampleCurve(layoutPoints(t, which), true);
  const last = b.from + b.via.length; // segments from..last are the branch
  return sm.filter((p) => p.seg >= b.from && p.seg <= last);
}

function drawTrackBody(t: TrackDef, sm: Sample[], closed: boolean, width: number, look: Look, pass: 'fence' | 'runoff' | 'kerb' | 'road', from = 0, to = sm.length) {
  const space = t.theme === 'space';
  if (pass === 'fence') stroke(sm, closed, width + RUN * 2 + 3, look.fence, [], from, to);
  if (pass === 'runoff') stroke(sm, closed, width + RUN * 2, look.runoff, [], from, to);
  if (pass === 'kerb') { stroke(sm, closed, width + 3, look.kerb[0], [], from, to); stroke(sm, closed, width + 3, look.kerb[1], [4, 4], from, to); }
  if (pass === 'road') {
    if (space) RAINBOW.forEach((col, i) => stroke(sm, closed, width * (1 - i / RAINBOW.length), col, [], from, to));
    else stroke(sm, closed, width, look.road, [], from, to);
  }
}

function drawTrack(t: TrackDef) {
  const look = LOOK[t.theme];
  const loop = t.loop;
  const std = sampleCurve(loop, true);
  const total = curveLength(std, true);
  const shortS = branchSection(t, 'short'), longS = branchSection(t, 'long');
  const secrets = t.secrets.map((b) => sampleCurve(branchPath(loop, b), false));

  // Pit lane: inside the start straight
  const cx = std.reduce((a, p) => a + p.x, 0) / std.length, cz = std.reduce((a, p) => a + p.z, 0) / std.length;
  const s0 = std[0];
  const inside = Math.sign((cx - s0.x) * -s0.tz + (cz - s0.z) * s0.tx) || 1;
  const inner = inside * (t.pitSide === 'out' ? -1 : 1);
  const ph = t.pitHalf ?? 60;
  const pitOff = inner * (t.width / 2 + 16);
  const pitPts: Sample[] = [];
  for (let d = -ph; d <= ph; d += 4) { const p = atFraction(std, d / total, total); const [x, z] = offset(p, pitOff); pitPts.push({ ...p, x, z }); }

  // Bounds
  const all: { x: number; z: number }[] = [...std, ...shortS, ...longS, ...secrets.flat(), ...pitPts];
  let minX = Math.min(...all.map((p) => p.x)), maxX = Math.max(...all.map((p) => p.x)), minZ = Math.min(...all.map((p) => p.z)), maxZ = Math.max(...all.map((p) => p.z));
  const pad = 46; minX -= pad; maxX += pad; minZ -= pad; maxZ += pad;
  fit(minX, minZ, maxX, maxZ, [24, 24, MAP - 48, H - 48]);

  // Ground
  rr(12, 12, MAP - 24, H - 24, 28, look.ground);
  c.save(); c.beginPath(); c.roundRect(12, 12, MAP - 24, H - 24, 28); c.clip();
  const rnd = mulberry(t.id.length * 977 + t.name.length);
  if (t.theme === 'space') { const g = c.createRadialGradient(MAP / 2, H / 2, 50, MAP / 2, H / 2, 800); g.addColorStop(0, '#2A2F7A'); g.addColorStop(1, '#0B0F26'); c.fillStyle = g; c.fillRect(0, 0, MAP, H); }
  else for (let i = 0; i < 40; i++) { c.fillStyle = look.ground2; c.beginPath(); c.ellipse(rnd() * MAP, rnd() * H, 40 + rnd() * 90, 20 + rnd() * 50, rnd() * 3, 0, 7); c.fill(); }
  if (t.theme === 'harbour') { c.fillStyle = '#4FB6E8'; c.fillRect(0, 0, MAP, Y(-88)); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 2; for (let i = 0; i < 26; i++) { const x = rnd() * MAP, y = rnd() * Y(-92); c.beginPath(); c.arc(x, y, 8, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } rr(0, Y(-90), MAP, 8, 0, '#E9DDBF'); }
  if (t.theme === 'jungle') { c.strokeStyle = '#4FB6E8'; c.lineWidth = 22 * S; c.lineCap = 'round'; c.beginPath(); c.moveTo(X(-160), Y(-35)); c.bezierCurveTo(X(-60), Y(-5), X(20), Y(-40), X(160), Y(-12)); c.stroke(); }
  if (t.theme === 'volcano') { const g = c.createRadialGradient(X(0), Y(10), 4, X(0), Y(10), 32 * S); g.addColorStop(0, '#FFD23F'); g.addColorStop(0.18, '#FF7A1A'); g.addColorStop(0.3, '#6A3A2A'); g.addColorStop(1, '#3E2A2A'); c.fillStyle = g; c.beginPath(); c.arc(X(0), Y(10), 32 * S, 0, 7); c.fill(); text('VOLCANO', X(0), Y(10) + 42 * S, 13, '#FFD8A8', 800, 'center'); }

  // Props off the track
  const near = [...std, ...shortS, ...longS, ...secrets.flat(), ...pitPts].filter((_, i) => i % 3 === 0);
  const clear = (x: number, z: number, r: number) => near.every((p) => (p.x - x) ** 2 + (p.z - z) ** 2 > (t.width / 2 + RUN + 6 + r) ** 2);
  const nProps = t.theme === 'space' ? 260 : t.theme === 'forest' || t.theme === 'jungle' ? 220 : 120;
  for (let i = 0; i < nProps; i++) {
    const kind = look.prop[Math.floor(rnd() * look.prop.length)];
    const r = kind === 'planet' ? 7 + rnd() * 6 : kind === 'tower' ? 7 + rnd() * 3 : kind === 'field' ? 4 : 3 + rnd() * 2.5;
    const x = minX + rnd() * (maxX - minX), z = minZ + rnd() * (maxZ - minZ);
    if (t.theme === 'volcano' && Math.hypot(x, z - 10) < 38) continue;
    if (clear(x, z, kind === 'planet' ? r * 3 : kind === 'field' ? 16 : r)) prop(kind, x, z, r, rnd);
  }

  // Track surfaces, in layers so fences sit under everything
  const half = Math.floor(std.length / 2);
  const bodies: [Sample[], boolean, number][] = [[std, true, t.width], [shortS, false, t.width], [longS, false, t.width], ...secrets.map((s) => [s, false, t.width * 0.55] as [Sample[], boolean, number])];
  // Pit complex inside the fence
  stroke(pitPts, false, 34 + 3, look.fence);
  for (const pass of ['fence', 'runoff'] as const) for (const [sm, cl, w] of bodies) drawTrackBody(t, sm, cl, w, look, pass);
  stroke(pitPts, false, 34, t.theme === 'space' ? '#2A3270' : '#D7DCE6');
  for (const pass of ['kerb', 'road'] as const) for (const [sm, cl, w] of bodies.slice(0, 3)) drawTrackBody(t, sm, cl, w, look, pass);
  // Branch edges: short = blue dashes, long = green dashes
  const edge = (sm: Sample[], col: string) => { for (const sd of [-1, 1]) { const o = sm.map((p) => { const [x, z] = offset(p, sd * (t.width / 2 - 1.2)); return { ...p, x, z }; }); stroke(o, false, 1.6, col, [5, 4]); } };
  edge(shortS, '#7FD3FF'); edge(longS, '#9BE04A');
  // Secret shortcuts: dirt (or stardust) with gold edges
  secrets.forEach((sm) => {
    stroke(sm, false, t.width * 0.55 + 2, '#FFD23F', [6, 4]);
    stroke(sm, false, t.width * 0.55 - 1, t.theme === 'space' ? '#6A3AC0' : t.theme === 'snow' ? '#BFD6EE' : t.theme === 'city' ? '#6A7088' : '#B98A55');
  });
  // Bridge (second pass over the first)
  if (t.bridgeAt) {
    const [bx, bz] = t.bridgeAt;
    let bi = half; let best = 1e9;
    for (let i = half; i < std.length; i++) { const d = (std[i].x - bx) ** 2 + (std[i].z - bz) ** 2; if (d < best) { best = d; bi = i; } }
    const a = Math.max(0, bi - 14), b = Math.min(std.length, bi + 14);
    c.save(); c.shadowColor = 'rgba(0,0,0,.45)'; c.shadowBlur = 14; c.shadowOffsetY = 6;
    stroke(std, false, t.width + 8, '#E6ECF4', [], a, b); c.restore();
    stroke(std, false, t.width + 8, '#8C9AB0', [], a, b);
    stroke(std, false, t.width + 3, look.kerb[0], [], a, b);
    stroke(std, false, t.width, look.road, [], a, b);
    const p = std[bi]; tag('BRIDGE', X(p.x - p.tz * (t.width + 6)), Y(p.z + p.tx * (t.width + 6)), '#5A6380', '#FFFFFF', 11);
  }
  // Centre line and direction arrows
  if (t.theme !== 'space') stroke(std, true, 0.6, 'rgba(255,255,255,.35)', [6, 8]);
  for (let s = 40; s < total - 30; s += 70) chevrons(atFraction(std, s / total, total), 3.4, t.theme === 'space' ? '#FFFFFF' : 'rgba(255,255,255,.75)', 1);

  // Pit lane: lane, garages, entry and exit
  const lane = pitPts.map((p) => { const [x, z] = offset(p, -inner * 6); return { ...p, x, z }; });
  stroke(lane, false, 9, '#5A6380');
  stroke(lane, false, 0.5, '#FFFFFF', [3, 3]);
  const entryA = atFraction(std, -(ph + 30) / total, total), exitB = atFraction(std, (ph + 30) / total, total);
  c.lineWidth = 7 * S; c.strokeStyle = '#5A6380'; c.lineCap = 'round';
  c.beginPath(); c.moveTo(X(entryA.x + (-entryA.tz) * inner * t.width * 0.4), Y(entryA.z + entryA.tx * inner * t.width * 0.4)); c.lineTo(X(lane[0].x), Y(lane[0].z)); c.stroke();
  c.beginPath(); c.moveTo(X(lane[lane.length - 1].x), Y(lane[lane.length - 1].z)); c.lineTo(X(exitB.x + (-exitB.tz) * inner * t.width * 0.4), Y(exitB.z + exitB.tx * inner * t.width * 0.4)); c.stroke();
  const garCols = ['#F0473D', '#3B8BFF', '#FFD23F', '#22C7B8', '#8E5CF6', '#FF8A2A', '#9BE04A', '#FF6FAE'];
  pitPts.forEach((p, i) => {
    if (i % 3 !== 1 || i < 2 || i > pitPts.length - 3) return;
    const [x, z] = offset(p, inner * 6);
    c.save(); c.translate(X(x), Y(z)); c.rotate(Math.atan2(p.tz, p.tx));
    rr(-5.5 * S, -5 * S, 11 * S, 10 * S, 2 * S, garCols[(i / 3) % garCols.length | 0], 'rgba(0,0,0,.3)', 1.5);
    rr(-4 * S, (inner > 0 ? -5 : 3) * S, 8 * S, 2 * S, 1, '#FFFFFF');
    c.restore();
  });
  const pm = pitPts[Math.floor(pitPts.length / 2)]; { const [x, z] = offset(pm, inner * 22); tag('PIT LANE', X(x), Y(z), '#5A6380', '#FFFFFF', 12); }

  // Grandstands
  t.stands.forEach((st) => {
    const sideSign = st.side === 'out' ? -inside : inside;
    const p0 = atFraction(std, st.at, total);
    const d = t.width / 2 + RUN + 9;
    for (let k = -st.len / 2; k <= st.len / 2; k += 2) {
      const p = atFraction(std, st.at + k / total, total);
      const [x, z] = offset(p, sideSign * d);
      for (let row = 0; row < 3; row++) {
        const [xx, zz] = [x - p.tz * sideSign * row * 3.4, z + p.tx * sideSign * row * 3.4];
        c.fillStyle = ['#F0473D', '#FFD23F', '#3B8BFF', '#22C7B8', '#FF6FAE', '#FF8A2A', '#FFFFFF', '#9BE04A'][Math.floor(rnd() * 8)];
        c.beginPath(); c.arc(X(xx), Y(zz), 1.15 * S, 0, 7); c.fill();
      }
    }
    const [lx, lz] = offset(p0, sideSign * (d + 13));
    tag('STANDS', X(lx), Y(lz), '#8E5CF6', '#FFFFFF', 11);
  });

  // Start / finish across the track, grid behind it
  {
    const p = std[0];
    c.save(); c.translate(X(p.x), Y(p.z)); c.rotate(Math.atan2(p.tz, p.tx));
    const cell = t.width / 8;
    for (let i = 0; i < 8; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? INK : '#FFFFFF'; c.fillRect((j - 1) * cell * S, (-t.width / 2 + i * cell) * S, cell * S, cell * S); }
    // Grid: eight slots in two staggered columns, all facing over the line
    const carCols = ['#F0473D', '#3B8BFF', '#9BE04A', '#FF8A2A', '#8E5CF6', '#FFD23F', '#FF6FAE', '#22C7B8'];
    for (let k = 0; k < 8; k++) {
      const col = k % 2 ? 1 : -1, row = Math.floor(k / 2);
      const gx = -(7 + row * 9 + (col > 0 ? 4.5 : 0)), gz = col * t.width / 4;
      c.strokeStyle = '#FFFFFF'; c.lineWidth = 1.2;
      c.beginPath(); c.moveTo((gx + 2.6) * S, (gz - 2.6) * S); c.lineTo((gx + 3.4) * S, (gz - 2.6) * S); c.lineTo((gx + 3.4) * S, (gz + 2.6) * S); c.lineTo((gx + 2.6) * S, (gz + 2.6) * S); c.stroke();
      rr((gx - 2) * S, (gz - 1.2) * S, 4.6 * S, 2.4 * S, 1 * S, carCols[k], 'rgba(0,0,0,.35)', 1);
      rr((gx + 1.6) * S, (gz - 0.9) * S, 0.8 * S, 1.8 * S, 0.3 * S, 'rgba(255,255,255,.8)');
    }
    c.restore();
    const [lx, lz] = offset(p, inner * -(t.width / 2 + RUN + 30));
    tag('START / FINISH', X(lx), Y(lz) - 6, INK, '#FFFFFF', 13);
  }

  // Boosts, jumps, checkpoints
  t.boosts.forEach((f) => chevrons(atFraction(std, f, total), 4.2, '#FFB020'));
  secrets.forEach((sm) => { const L = curveLength(sm, false); chevrons(atFraction(sm, 0.72, L), 3, '#FFD23F'); });
  t.jumps.forEach((f) => {
    const p = atFraction(std, f, total);
    c.save(); c.translate(X(p.x), Y(p.z)); c.rotate(Math.atan2(p.tz, p.tx));
    rr(-3 * S, (-t.width / 2 + 1) * S, 6 * S, (t.width - 2) * S, 1.5 * S, '#C98A4B', '#7A5230', 1.5);
    for (let i = 0; i < 3; i++) rr((-2 + i * 1.6) * S, (-t.width / 2 + 1.5) * S, 0.6 * S, (t.width - 3) * S, 0.3 * S, 'rgba(255,255,255,.35)');
    c.restore();
  });
  for (let k = 1; k <= 5; k++) {
    const p = atFraction(std, k / 6, total);
    const [x, z] = offset(p, -inner * (t.width / 2 + 4));
    c.beginPath(); c.arc(X(x), Y(z), 9, 0, 7); c.fillStyle = '#FFFFFF'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#22C7B8'; c.stroke();
    text(String(k), X(x), Y(z) + 0.5, 12, '#22C7B8', 800, 'center');
  }

  // Labels for layouts and secrets
  const label = (sm: Sample[], t2: string, bg: string, fg = '#FFFFFF', off = 0) => { const p = sm[Math.floor(sm.length / 2)]; tag(t2, X(p.x), Y(p.z) + off, bg, fg, 12); };
  label(shortS, 'SHORT: ' + t.short.name, '#2F86C9');
  label(longS, 'LONG: ' + t.long.name, '#3E9E3A');
  secrets.forEach((sm, i) => { const p = sm[Math.floor(sm.length / 2)]; padlock(X(p.x), Y(p.z), 9); tag(t.secrets[i].name, X(p.x), Y(p.z) + 22, '#B8860B', '#FFFFFF', 11); });
  c.restore();

  panel(t, total);
}

// ---------------------------------------------------------------- the side panel

function panel(t: TrackDef, total: number) {
  const x0 = MAP + 10, w = W - MAP - 22;
  rr(x0, 12, w, H - 24, 28, '#FFFFFF');
  const n = TRACKS.indexOf(t) + 1;
  tag(`TRACK ${n} OF 10`, x0 + 76, 46, '#1F2430', '#FFFFFF', 13);
  text(t.name, x0 + 24, 92, 34, INK, 800);
  c.font = `500 16px ${FONT}`; c.fillStyle = '#5A6175'; c.textAlign = 'left';
  wrap(t.blurb, x0 + 24, 128, w - 48, 21);
  // Difficulty
  text('Difficulty', x0 + 24, 180, 16, INK, 700);
  for (let i = 0; i < 3; i++) star(x0 + 128 + i * 30, 180, 11, i < t.difficulty ? '#FFB020' : '#E3E6EE');
  text(`Laps: ${t.laps}`, x0 + 240, 180, 16, INK, 700);
  // Layout lengths
  const L = lengths(t);
  text('Layouts (one lap)', x0 + 24, 222, 16, INK, 700);
  const rows: [string, number, string][] = [['Short', L.short, '#2F86C9'], ['Standard', L.standard, '#4B5470'], ['Long', L.long, '#3E9E3A']];
  rows.forEach(([nm, m, col], i) => { const y = 254 + i * 34; rr(x0 + 24, y - 13, 12, 26, 6, col); text(nm, x0 + 46, y, 16, INK, 600); text(`${m} m`, x0 + w - 28, y, 16, INK, 700, 'right'); });
  text(`Short uses the ${t.short.name.toLowerCase()}; long adds the ${t.long.name.toLowerCase()}.`, x0 + 24, 366, 13, '#5A6175', 500);
  // Weather
  text('Weather here', x0 + 24, 404, 16, INK, 700);
  t.weather.forEach((wth, i) => { const xx = x0 + 24 + (i % 3) * 140, yy = 444 + Math.floor(i / 3) * 52; rr(xx, yy - 21, 128, 42, 21, '#F3F5FA'); weatherIcon(wth, xx + 24, yy, 15); text(WNAME[wth], xx + 46, yy, 15, INK, 600); });
  // Secrets
  const sy = 444 + Math.ceil(t.weather.length / 3) * 52 + 10;
  text('Secret shortcuts', x0 + 24, sy, 16, INK, 700);
  t.secrets.forEach((s, i) => { const yy = sy + 32 + i * 30; padlock(x0 + 34, yy, 9); text(`${s.name}: find it once, open for good, boost pad`, x0 + 52, yy, 13, '#5A6175', 500); });
  // Legend
  const ly = H - 250;
  text('Key', x0 + 24, ly, 16, INK, 700);
  const look = LOOK[t.theme];
  const items: [string, (x: number, y: number) => void][] = [
    ['Fence (you race inside)', (x, y) => { rr(x, y - 7, 34, 14, 7, look.fence); rr(x + 3, y - 4, 28, 8, 4, look.runoff); }],
    ['Start / finish + grid', (x, y) => { for (let i = 0; i < 6; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? INK : '#DDD'; c.fillRect(x + i * 6, y - 6 + j * 6, 6, 6); } }],
    ['Checkpoints, in order', (x, y) => { c.beginPath(); c.arc(x + 17, y, 9, 0, 7); c.fillStyle = '#FFF'; c.fill(); c.strokeStyle = '#22C7B8'; c.lineWidth = 3; c.stroke(); text('1', x + 17, y + 0.5, 11, '#22C7B8', 800, 'center'); }],
    ['Boost pad', (x, y) => { c.strokeStyle = '#FFB020'; c.lineWidth = 4; c.lineCap = 'round'; for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x + i * 10, y - 7); c.lineTo(x + i * 10 + 7, y); c.lineTo(x + i * 10, y + 7); c.stroke(); } }],
    ['Jump', (x, y) => rr(x + 6, y - 8, 22, 16, 4, '#C98A4B', '#7A5230', 1.5)],
    ['Secret shortcut', (x, y) => { rr(x, y - 5, 34, 10, 5, '#B98A55', '#FFD23F', 2); }],
  ];
  items.forEach(([nm, draw], i) => { const xx = x0 + 24 + (i % 2) * 220, yy = ly + 34 + Math.floor(i / 2) * 34; draw(xx, yy); text(nm, xx + 44, yy, 13, INK, 600); });
  text(`Standard lap ${Math.round(total)} m`, x0 + 24, H - 40, 12, '#8A90A2', 600);
}
function wrap(t: string, x: number, y: number, w: number, lh: number) {
  const words = t.split(' '); let line = '';
  for (const wd of words) { const tr = line ? line + ' ' + wd : wd; if (c.measureText(tr).width > w) { c.fillText(line, x, y); line = wd; y += lh; } else line = tr; }
  c.fillText(line, x, y);
}
function star(x: number, y: number, r: number, col: string) {
  c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, rad = i % 2 ? r * 0.45 : r; c.lineTo(x + Math.cos(a) * rad, y + Math.sin(a) * rad); } c.closePath(); c.fillStyle = col; c.fill();
}

// ---------------------------------------------------------------- the whole world

function drawWorld() {
  const ground = TRACKS.filter((t) => t.world.gate === 'road');
  const ext = 700;
  fit(-ext, -ext * 0.82, ext, ext * 0.82, [20, 20, W - 40, H - 40]);
  rr(10, 10, W - 20, H - 20, 28, '#8BD868');
  c.save(); c.beginPath(); c.roundRect(10, 10, W - 20, H - 20, 28); c.clip();
  const rnd = mulberry(42);
  for (let i = 0; i < 70; i++) { c.fillStyle = '#7ACB58'; c.beginPath(); c.ellipse(rnd() * W, rnd() * H, 60 + rnd() * 120, 30 + rnd() * 60, rnd() * 3, 0, 7); c.fill(); }
  // Roads from town to each circuit's nearest point
  const reach = ground.map((t) => {
    const sm = sampleCurve(t.loop, true).map((p) => ({ ...p, x: p.x + t.world.x, z: p.z + t.world.z }));
    let best = sm[0], bd = 1e12; for (const p of sm) { const d = p.x * p.x + p.z * p.z; if (d < bd) { bd = d; best = p; } }
    return { t, sm, gate: best };
  });
  for (const r of reach) {
    const a = Math.atan2(r.gate.z, r.gate.x);
    c.lineCap = 'round';
    c.lineWidth = 16 * S; c.strokeStyle = '#E9DDBF'; c.beginPath(); c.moveTo(X(Math.cos(a) * TOWN_RADIUS), Y(Math.sin(a) * TOWN_RADIUS)); c.lineTo(X(r.gate.x * 0.93), Y(r.gate.z * 0.93)); c.stroke();
    c.lineWidth = 11 * S; c.strokeStyle = '#5A6380'; c.stroke();
  }
  // Scenery between
  for (let i = 0; i < 260; i++) {
    const x = (rnd() * 2 - 1) * ext, z = (rnd() * 2 - 1) * ext * 0.82;
    if (Math.hypot(x, z) < TOWN_RADIUS + 30) continue;
    if (reach.some((r) => r.sm.some((p, k) => k % 6 === 0 && (p.x - x) ** 2 + (p.z - z) ** 2 < 70 ** 2))) continue;
    prop(rnd() > 0.2 ? 'tree' : 'rock', x, z, 6 + rnd() * 4, rnd);
  }
  // Each circuit: fenced compound with its own ground colour
  for (const r of reach) {
    const look = LOOK[r.t.theme];
    stroke(r.sm, true, r.t.width + 70 + 4, look.fence);
    stroke(r.sm, true, r.t.width + 70, look.ground);
    stroke(r.sm, true, r.t.width + 8, look.kerb[0]);
    stroke(r.sm, true, r.t.width, look.road);
    const p = r.sm[0];
    c.save(); c.translate(X(p.x), Y(p.z)); c.rotate(Math.atan2(p.tz, p.tx)); for (let i = 0; i < 4; i++) { c.fillStyle = i % 2 ? INK : '#FFF'; c.fillRect(-1.5, (-r.t.width / 2 + i * r.t.width / 4) * S, 3, (r.t.width / 4) * S); } c.restore();
    const n = TRACKS.indexOf(r.t) + 1;
    const lx = r.t.world.x, lz = r.t.world.z;
    tag(`${n}. ${r.t.name}`, X(lx), Y(lz), INK, '#FFFFFF', 15);
    rr(X(r.gate.x * 0.93) - 7, Y(r.gate.z * 0.93) - 7, 14, 14, 3, '#FFD23F', INK, 2);
  }
  // Town
  c.beginPath(); c.arc(X(0), Y(0), (TOWN_RADIUS + 18) * S, 0, 7); c.fillStyle = '#F4E7CF'; c.fill(); c.lineWidth = 3; c.strokeStyle = '#D9C9A8'; c.stroke();
  for (const rd of ROADS) { c.lineCap = 'round'; c.lineWidth = rd.w * S; c.strokeStyle = '#5A6380'; c.beginPath(); c.moveTo(X(rd.a[0]), Y(rd.a[1])); c.lineTo(X(rd.b[0]), Y(rd.b[1])); c.stroke(); }
  for (const p of PLACES) {
    if (p.id === 'square') { c.beginPath(); c.arc(X(0), Y(0), 14 * S, 0, 7); c.fillStyle = '#9BE04A'; c.fill(); c.beginPath(); c.arc(X(0), Y(0), 6 * S, 0, 7); c.fillStyle = '#7FD3FF'; c.fill(); continue; }
    rr(X(p.x - p.w / 2) + 3, Y(p.z - p.d / 2) + 3, p.w * S, p.d * S, 6, 'rgba(0,0,0,.2)');
    rr(X(p.x - p.w / 2), Y(p.z - p.d / 2), p.w * S, p.d * S, 6, p.colour, p.roof, 4);
  }
  c.restore();
  // Labels for the town places
  for (const p of PLACES) tag(p.name, X(p.x), Y(p.z) + (p.id === 'square' ? 0 : 0), p.id === 'square' ? '#3E9E3A' : p.id === 'launchpad' ? '#1F2430' : p.colour, '#FFFFFF', 12);
  // Space: an inset "in orbit" panel linked to the launch pad
  const space = TRACKS.find((t) => t.world.gate === 'launchpad')!;
  const ix = W - 360, iy = 30, iw = 330, ih = 250;
  const g = c.createLinearGradient(ix, iy, ix, iy + ih); g.addColorStop(0, '#0B0F26'); g.addColorStop(1, '#2A2F7A');
  rr(ix, iy, iw, ih, 22, '#0B0F26', '#5FE8FF', 3); c.fillStyle = g; c.beginPath(); c.roundRect(ix + 2, iy + 2, iw - 4, ih - 4, 20); c.fill();
  for (let i = 0; i < 80; i++) { c.fillStyle = '#FFF'; c.beginPath(); c.arc(ix + rnd() * iw, iy + rnd() * ih, rnd() * 1.4 + 0.3, 0, 7); c.fill(); }
  const sm = sampleCurve(space.loop, true);
  const sx = (x: number) => ix + iw / 2 + x * 0.85, sy = (z: number) => iy + ih / 2 + 10 + z * 0.62;
  RAINBOW.forEach((col, i) => { c.beginPath(); sm.forEach((p, k) => k ? c.lineTo(sx(p.x), sy(p.z)) : c.moveTo(sx(p.x), sy(p.z))); c.closePath(); c.lineWidth = 9 - i; c.strokeStyle = col; c.stroke(); });
  tag(`10. ${space.name} (in orbit)`, ix + iw / 2, iy + 24, '#5FE8FF', INK, 13);
  c.setLineDash([8, 8]); c.lineWidth = 3; c.strokeStyle = '#5FE8FF'; c.beginPath(); c.moveTo(X(128), Y(-16)); c.quadraticCurveTo(ix - 60, iy + 300, ix + 20, iy + ih - 20); c.stroke(); c.setLineDash([]);
  // Title and key
  rr(30, 30, 420, 112, 22, '#FFFFFF');
  text('Turbo Town: the world', 52, 66, 28, INK, 800);
  text('Drive out of town to any circuit. Gates (yellow) take you in.', 52, 102, 14, '#5A6175', 500);
  text('Each circuit is fenced: once a race starts, you race inside.', 52, 122, 14, '#5A6175', 500);
}

// ---------------------------------------------------------------- the town close up

function drawTown() {
  const ext = 175;
  fit(-ext * 1.6, -ext, ext * 1.6, ext, [20, 20, W - 40, H - 40]);
  rr(10, 10, W - 20, H - 20, 28, '#8BD868');
  c.save(); c.beginPath(); c.roundRect(10, 10, W - 20, H - 20, 28); c.clip();
  const rnd = mulberry(7);
  for (let i = 0; i < 40; i++) { c.fillStyle = '#7ACB58'; c.beginPath(); c.ellipse(rnd() * W, rnd() * H, 60 + rnd() * 120, 30 + rnd() * 60, rnd() * 3, 0, 7); c.fill(); }
  // Roads out to every circuit, labelled at the edge
  for (const t of TRACKS) {
    const a = t.world.gate === 'launchpad' ? 0 : Math.atan2(t.world.z, t.world.x);
    if (t.world.gate === 'launchpad') continue;
    const ex = Math.cos(a) * 600, ez = Math.sin(a) * 600;
    c.lineCap = 'round'; c.lineWidth = 16 * S; c.strokeStyle = '#E9DDBF'; c.beginPath(); c.moveTo(X(Math.cos(a) * TOWN_RADIUS), Y(Math.sin(a) * TOWN_RADIUS)); c.lineTo(X(ex), Y(ez)); c.stroke();
    c.lineWidth = 12 * S; c.strokeStyle = '#5A6380'; c.stroke();
  }
  c.beginPath(); c.arc(X(0), Y(0), (TOWN_RADIUS + 18) * S, 0, 7); c.fillStyle = '#F4E7CF'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#D9C9A8'; c.stroke();
  for (const rd of ROADS) { c.lineCap = 'round'; c.lineWidth = rd.w * S; c.strokeStyle = '#5A6380'; c.beginPath(); c.moveTo(X(rd.a[0]), Y(rd.a[1])); c.lineTo(X(rd.b[0]), Y(rd.b[1])); c.stroke(); c.lineWidth = 0.6 * S; c.setLineDash([3 * S, 3 * S]); c.strokeStyle = '#FFFFFF'; c.stroke(); c.setLineDash([]); }
  // Trees and lamps around the ring
  for (let i = 0; i < 70; i++) { const a = rnd() * Math.PI * 2, r = TOWN_RADIUS + 26 + rnd() * 70; const x = Math.cos(a) * r, z = Math.sin(a) * r; if (Math.abs(x) > 270) continue; prop('tree', x, z, 4 + rnd() * 3, rnd); }
  for (const p of PLACES) {
    if (p.id === 'square') {
      c.beginPath(); c.arc(X(0), Y(0), 15 * S, 0, 7); c.fillStyle = '#9BE04A'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#FFFFFF'; c.stroke();
      c.beginPath(); c.arc(X(0), Y(0), 7 * S, 0, 7); c.fillStyle = '#7FD3FF'; c.fill(); c.strokeStyle = '#FFFFFF'; c.stroke();
      continue;
    }
    rr(X(p.x - p.w / 2) + 6, Y(p.z - p.d / 2) + 6, p.w * S, p.d * S, 14, 'rgba(0,0,0,.18)');
    rr(X(p.x - p.w / 2), Y(p.z - p.d / 2), p.w * S, p.d * S, 14, p.roof, p.colour, 8);
    // Door marker
    const dx = p.door === 'e' ? p.w / 2 : p.door === 'w' ? -p.w / 2 : 0, dz = p.door === 's' ? p.d / 2 : p.door === 'n' ? -p.d / 2 : 0;
    rr(X(p.x + dx) - 14, Y(p.z + dz) - 8, 28, 16, 6, '#FFFFFF', INK, 2);
    if (p.id === 'launchpad') { c.beginPath(); c.arc(X(p.x), Y(p.z), 10 * S, 0, 7); c.fillStyle = '#F0473D'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#FFFFFF'; c.stroke(); }
    if (p.id === 'practice') for (let i = 0; i < 10; i++) { c.fillStyle = '#FF8A2A'; c.beginPath(); c.arc(X(p.x - 18 + (i % 5) * 9), Y(p.z - 8 + Math.floor(i / 5) * 16), 4, 0, 7); c.fill(); }
  }
  c.restore();
  for (const p of PLACES) {
    const y = Y(p.z) + (p.id === 'square' ? 0 : -10);
    tag(p.name, X(p.x), y, p.id === 'square' ? '#3E9E3A' : p.id === 'launchpad' ? '#1F2430' : p.colour, '#FFFFFF', 15);
    if (p.id !== 'square') {
      const words = p.does, half = words.indexOf(' ', words.length / 2);
      const l1 = words.slice(0, half), l2 = words.slice(half + 1);
      c.font = `600 12px ${FONT}`; const bw = Math.max(c.measureText(l1).width, c.measureText(l2).width) + 20;
      rr(X(p.x) - bw / 2, y + 16, bw, 40, 10, 'rgba(255,255,255,.94)', 'rgba(0,0,0,.12)', 1);
      text(l1, X(p.x), y + 28, 12, INK, 600, 'center'); text(l2, X(p.x), y + 44, 12, INK, 600, 'center');
    }
  }
  for (const t of TRACKS) {
    if (t.world.gate === 'launchpad') continue;
    const a = Math.atan2(t.world.z, t.world.x);
    let r = 400; const lx = () => X(Math.cos(a) * r), ly = () => Y(Math.sin(a) * r);
    while ((lx() < 110 || lx() > W - 110 || ly() < 40 || ly() > H - 40) && r > 150) r -= 5;
    tag(`to ${TRACKS.indexOf(t) + 1}. ${t.name}`, lx(), ly(), INK, '#FFFFFF', 13);
  }
  rr(30, 30, 430, 90, 22, '#FFFFFF');
  text('Turbo Town: the town', 52, 62, 28, INK, 800);
  text('Drive anywhere. Every road out leads to a circuit.', 52, 96, 14, '#5A6175', 500);
}

// ---------------------------------------------------------------- go

c.fillStyle = '#FFF7EC'; c.fillRect(0, 0, W, H);
const id = q.get('track');
document.fonts?.ready.then(() => {
  if (q.get('world')) drawWorld();
  else if (q.get('town')) drawTown();
  else drawTrack(TRACKS.find((t) => t.id === id) ?? TRACKS[0]);
  (window as unknown as { __ready: boolean }).__ready = true;
});
export type { Pt };
