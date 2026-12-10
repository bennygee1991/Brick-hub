/**
 * Colouring Corner's line drawings: all drawn for this app from simple shapes
 * (no traced or copied art). Every shape has a white fill and a thick black
 * outline, drawn back to front, so each part a child might colour is a closed
 * space the paint bucket can fill.
 */
import type { Scripture } from './scriptures';

export const VIEW_W = 400;
export const VIEW_H = 300;
const LINE = 3.2;

type Pt = [number, number];
const n = (v: number) => +v.toFixed(1);

// ---------------------------------------------------------------- shapes

/** A sausage between two points (arms, stems, rays). */
export function capsule(x1: number, y1: number, x2: number, y2: number, r: number): string {
  const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1;
  const nx = (-dy / len) * r, ny = (dx / len) * r;
  return `<path d="M${n(x1 + nx)} ${n(y1 + ny)}L${n(x2 + nx)} ${n(y2 + ny)}A${r} ${r} 0 0 0 ${n(x2 - nx)} ${n(y2 - ny)}L${n(x1 - nx)} ${n(y1 - ny)}A${r} ${r} 0 0 0 ${n(x1 + nx)} ${n(y1 + ny)}Z"/>`;
}

/** A soft bumpy blob: clouds, tree tops, bushes and wool. */
export function bumpy(cx: number, cy: number, rx: number, ry: number, bumps = 10, from = 0, to = 360): string {
  const pts: Pt[] = [];
  const whole = to - from >= 360;
  const count = whole ? bumps : bumps + 1;
  for (let i = 0; i < count; i++) {
    const a = ((from + ((to - from) * i) / bumps) * Math.PI) / 180;
    pts.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]);
  }
  let d = `M${n(pts[0][0])} ${n(pts[0][1])}`;
  const last = whole ? pts.length : pts.length - 1;
  for (let i = 0; i < last; i++) {
    const [x, y] = pts[(i + 1) % pts.length];
    const r = Math.hypot(x - pts[i][0], y - pts[i][1]) * 0.62;
    d += `A${n(r)} ${n(r)} 0 0 1 ${n(x)} ${n(y)}`;
  }
  return `<path d="${d}Z"/>`;
}

export function star(cx: number, cy: number, r: number): string {
  const p: string[] = [];
  for (let i = 0; i < 10; i++) {
    const a = (Math.PI / 5) * i - Math.PI / 2, rr = i % 2 ? r * 0.46 : r;
    p.push(`${n(cx + Math.cos(a) * rr)},${n(cy + Math.sin(a) * rr)}`);
  }
  return `<polygon points="${p.join(' ')}"/>`;
}

export function sun(cx: number, cy: number, r: number): string {
  let s = '';
  for (let i = 0; i < 8; i++) {
    const a = (Math.PI / 4) * i;
    s += capsule(cx + Math.cos(a) * (r + 7), cy + Math.sin(a) * (r + 7), cx + Math.cos(a) * (r + 17), cy + Math.sin(a) * (r + 17), 3.5);
  }
  return s + `<circle cx="${cx}" cy="${cy}" r="${r}"/>`;
}

export const cloud = (cx: number, cy: number, s = 1) => bumpy(cx, cy, 30 * s, 14 * s, 9);

export function tree(x: number, y: number, s = 1): string {
  return `<path d="M${n(x - 7 * s)} ${y}Q${n(x - 5 * s)} ${n(y - 30 * s)} ${n(x - 6 * s)} ${n(y - 56 * s)}L${n(x + 6 * s)} ${n(y - 56 * s)}Q${n(x + 5 * s)} ${n(y - 30 * s)} ${n(x + 7 * s)} ${y}Z"/>`
    + bumpy(x, y - 74 * s, 32 * s, 27 * s, 11);
}

export function pine(x: number, y: number, s = 1): string {
  const t = (top: number, half: number, base: number) => `<path d="M${n(x)} ${n(y - top * s)}L${n(x + half * s)} ${n(y - base * s)}L${n(x - half * s)} ${n(y - base * s)}Z"/>`;
  return `<rect x="${n(x - 5 * s)}" y="${n(y - 16 * s)}" width="${n(10 * s)}" height="${n(16 * s)}"/>` + t(56, 26, 14) + t(76, 20, 40) + t(94, 14, 62);
}

export function flower(x: number, y: number, s = 1): string {
  const cy = y - 26 * s;
  let p = `<path d="M${x} ${y}L${x} ${n(cy)}" fill="none"/>` + `<ellipse cx="${n(x + 7 * s)}" cy="${n(y - 10 * s)}" rx="${n(7 * s)}" ry="${n(3.5 * s)}"/>`;
  for (let i = 0; i < 5; i++) {
    const a = (Math.PI * 2 * i) / 5 - Math.PI / 2;
    p += `<circle cx="${n(x + Math.cos(a) * 7 * s)}" cy="${n(cy + Math.sin(a) * 7 * s)}" r="${n(6 * s)}"/>`;
  }
  return p + `<circle cx="${x}" cy="${n(cy)}" r="${n(5 * s)}"/>`;
}

export function butterfly(x: number, y: number, s = 1): string {
  return `<ellipse cx="${n(x - 8 * s)}" cy="${n(y - 5 * s)}" rx="${n(8 * s)}" ry="${n(7 * s)}"/><ellipse cx="${n(x + 8 * s)}" cy="${n(y - 5 * s)}" rx="${n(8 * s)}" ry="${n(7 * s)}"/>`
    + `<ellipse cx="${n(x - 6 * s)}" cy="${n(y + 6 * s)}" rx="${n(6 * s)}" ry="${n(5 * s)}"/><ellipse cx="${n(x + 6 * s)}" cy="${n(y + 6 * s)}" rx="${n(6 * s)}" ry="${n(5 * s)}"/>`
    + capsule(x, y - 9 * s, x, y + 10 * s, 2.5 * s);
}

export const bird = (x: number, y: number, s = 1) => `<path d="M${n(x - 10 * s)} ${n(y)}Q${n(x - 5 * s)} ${n(y - 7 * s)} ${x} ${y}Q${n(x + 5 * s)} ${n(y - 7 * s)} ${n(x + 10 * s)} ${n(y)}" fill="none"/>`;

export function heart(x: number, y: number, s = 1): string {
  return `<path d="M${x} ${n(y + 14 * s)}C${n(x - 20 * s)} ${n(y)} ${n(x - 14 * s)} ${n(y - 16 * s)} ${x} ${n(y - 6 * s)}C${n(x + 14 * s)} ${n(y - 16 * s)} ${n(x + 20 * s)} ${n(y)} ${x} ${n(y + 14 * s)}Z"/>`;
}

export function moon(cx: number, cy: number, r: number): string {
  return `<path d="M${cx} ${cy - r}A${r} ${r} 0 1 0 ${n(cx + r * 0.7)} ${n(cy + r * 0.72)}A${n(r * 0.8)} ${n(r * 0.8)} 0 1 1 ${cx} ${cy - r}Z"/>`;
}

export function house(x: number, y: number, w: number, h: number): string {
  const roof = h * 0.55;
  return `<rect x="${x}" y="${y - h}" width="${w}" height="${h}"/><path d="M${x - 8} ${y - h + 2}L${n(x + w / 2)} ${n(y - h - roof)}L${x + w + 8} ${y - h + 2}Z"/>`
    + `<rect x="${n(x + w / 2 - 11)}" y="${y - 34}" width="22" height="34" rx="9"/>`
    + `<rect x="${x + 10}" y="${y - h + 14}" width="20" height="18"/><rect x="${x + w - 30}" y="${y - h + 14}" width="20" height="18"/>`;
}

const ground = (d: string) => `<path d="${d}L405 305L-5 305Z"/>`;

// ---------------------------------------------------------------- people

/**
 * Arms are a list of points from the shoulder joint, for the figure's LEFT
 * side as drawn (x negative is outwards). The right arm uses the mirror image
 * unless it is given its own points.
 */
type Arm = Pt[];
const ARMS = {
  down: [[0, 0], [-6, 30]],
  out: [[0, 0], [-15, 24]],
  up: [[0, 0], [-10, -30]],
  hips: [[0, 0], [-14, 16], [-3, 26]],
  hold: [[0, 0], [6, 24]],
  pray: [[0, 0], [12, 15]],
  give: [[0, 0], [-15, 12], [-26, 12]],
} satisfies Record<string, Arm>;
type ArmName = keyof typeof ARMS;

export interface Person {
  x: number; y: number; s?: number;
  /** Mirror the figure (for poses that differ left and right). */
  flip?: boolean;
  adult?: boolean;
  hair?: 'short' | 'long' | 'bunches' | 'curly' | 'bun' | 'back' | 'cloth';
  outfit?: 'shirt' | 'shorts' | 'dress' | 'robe';
  /** A preset, or points for the left arm (x out is negative). */
  left?: ArmName | Arm | 'hidden';
  /** A preset, or points for the right arm (x out is positive). */
  right?: ArmName | Arm | 'hidden';
  kneel?: boolean;
  beard?: boolean;
  glasses?: boolean;
  bow?: boolean;
}

interface Frame { H: number; S: number; W: number; arm: number }
const frame = (p: Person): Frame => (p.adult ? { H: -138, S: -121, W: -68, arm: 1.3 } : { H: -97, S: -80, W: -44, arm: 1 });

function armPoints(p: Person, side: 'l' | 'r'): Arm {
  const f = frame(p);
  const spec = side === 'l' ? p.left : p.right;
  let rel: Arm = Array.isArray(spec) ? spec : ARMS[spec === 'hidden' || !spec ? 'down' : spec];
  if (side === 'r' && !Array.isArray(spec)) rel = rel.map(([x, y]) => [-x, y]);
  const jx = side === 'l' ? -16 : 16, jy = f.S + 7;
  return rel.map(([x, y]) => [n(jx + x * f.arm), n(jy + y * f.arm)]);
}

/** One smooth arm shape that narrows from shoulder to wrist (through the elbow if bent). */
function limb(pts: Arm, w0: number, w1: number): { d: string; widthAt: (t: number) => number } {
  const segs = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
  const total = segs.reduce((a, b) => a + b, 0) || 1;
  let run = 0;
  const widths = pts.map((_, i) => { if (i) run += segs[i - 1]; return w0 + (w1 - w0) * (run / total); });
  const normal = (i: number): Pt => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy) || 1;
    return [-dy / len, dx / len];
  };
  const L = pts.map((q, i) => { const [nx, ny] = normal(i); return [q[0] + nx * widths[i], q[1] + ny * widths[i]]; });
  const R = pts.map((q, i) => { const [nx, ny] = normal(i); return [q[0] - nx * widths[i], q[1] - ny * widths[i]]; });
  const P = (q: number[]) => `${n(q[0])} ${n(q[1])}`;
  const k = pts.length - 1;
  let d = `M${P(L[0])}`;
  for (let i = 1; i <= k; i++) d += `L${P(L[i])}`;
  d += `A${n(widths[k])} ${n(widths[k])} 0 0 0 ${P(R[k])}`;
  for (let i = k - 1; i >= 0; i--) d += `L${P(R[i])}`;
  d += `A${n(widths[0])} ${n(widths[0])} 0 0 0 ${P(L[0])}Z`;
  return { d, widthAt: (t) => w0 + (w1 - w0) * t };
}

function armSvg(p: Person, side: 'l' | 'r'): string {
  const pts = armPoints(p, side);
  const outfit = p.outfit ?? 'shirt';
  const robe = outfit === 'robe';
  const arm = limb(pts, robe ? 7 : 6.2, robe ? 5.4 : 4.3);
  let s = `<path d="${arm.d}"/>`;
  // The sleeve's edge: a line straight across the arm
  const [ax, ay] = pts[0], [bx, by] = pts[1];
  const segLen = Math.hypot(bx - ax, by - ay) || 1;
  const total = pts.slice(1).reduce((t, q, i) => t + Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]), 0) || 1;
  const k = robe ? 0.8 : 0.4;
  const qx = ax + (bx - ax) * k, qy = ay + (by - ay) * k;
  const w = arm.widthAt((segLen * k) / total);
  const nx = (-(by - ay) / segLen) * w, ny = ((bx - ax) / segLen) * w;
  s += `<path d="M${n(qx + nx)} ${n(qy + ny)}L${n(qx - nx)} ${n(qy - ny)}" fill="none"/>`;
  // A mitten hand, turned along the arm
  const [hx, hy] = pts[pts.length - 1], [px, py] = pts[pts.length - 2];
  const ang = n((Math.atan2(hy - py, hx - px) * 180) / Math.PI - 90);
  s += `<ellipse cx="${hx}" cy="${hy}" rx="5" ry="6.2" transform="rotate(${ang} ${hx} ${hy})"/>`;
  return s;
}

const wrap = (p: Person, body: string) => {
  const s = p.s ?? 1;
  return `<g transform="translate(${p.x} ${p.y}) scale(${p.flip ? -s : s} ${s})" stroke-width="${n(LINE / s)}">${body}</g>`;
};


const shoe = (side: -1 | 1) => {
  const m = (x: number) => n(x * side);
  return `<path d="M${m(3)} -10L${m(17)} -10Q${m(21)} -9 ${m(23)} -4Q${m(24)} 1 ${m(19)} 1L${m(6)} 1Q${m(3)} 1 ${m(3)} -1Z"/>`;
};

export function person(p: Person): string {
  const { H, S, W } = frame(p);
  const outfit = p.outfit ?? 'shirt';
  const hair = p.hair ?? 'short';
  let b = '';

  // ---- behind everything: hair that hangs down, headcloth
  if (hair === 'long') b += `<path d="M-17 ${H}Q-19 ${H - 20} 0 ${H - 20}Q19 ${H - 20} 17 ${H}L20 ${H + 25}Q15 ${H + 29} 10 ${H + 23}L10 ${H + 8}L-10 ${H + 8}L-10 ${H + 23}Q-15 ${H + 29} -20 ${H + 25}Z"/>`;
  if (hair === 'bunches') b += `<ellipse cx="-21" cy="${H + 4}" rx="7" ry="10"/><ellipse cx="21" cy="${H + 4}" rx="7" ry="10"/>`;
  if (hair === 'curly') b += bumpy(0, H - 3, 20, 19, 10, 150, 390);
  if (hair === 'bun') b += `<circle cx="0" cy="${H - 20}" r="8"/>`;
  if (hair === 'cloth') b += `<path d="M-19 ${H - 2}Q-20 ${H - 22} 0 ${H - 21}Q20 ${H - 22} 19 ${H - 2}L24 ${S + 8}L-24 ${S + 8}Z"/>`;

  // ---- legs and shoes
  const knee = p.kneel ? W + 18 : -9;
  if (!p.kneel && outfit !== 'robe') b += shoe(-1) + shoe(1);
  if (outfit === 'robe') b += shoe(-1) + shoe(1);
  if (outfit === 'shirt') b += `<path d="M-17 ${W - 4}L-17 ${knee}L-2 ${knee}L0 ${W + 14}L2 ${knee}L17 ${knee}L17 ${W - 4}Z"/>`;
  const hem = n(W * 0.45);
  if (outfit === 'shorts') {
    b += `<rect x="-14" y="${hem - 3}" width="10" height="${n(knee - hem + 3)}"/><rect x="4" y="${hem - 3}" width="10" height="${n(knee - hem + 3)}"/>`;
    b += `<path d="M-17 ${W - 4}L-18 ${hem}L-2 ${hem}L0 ${W + 10}L2 ${hem}L18 ${hem}L17 ${W - 4}Z"/>`;
  }
  if (outfit === 'dress') b += `<rect x="-13" y="${hem - 4}" width="9" height="${n(knee - hem + 4)}"/><rect x="4" y="${hem - 4}" width="9" height="${n(knee - hem + 4)}"/>`;

  // ---- neck and body
  b += `<rect x="-5" y="${H + 12}" width="10" height="${S - H - 9}"/>`;
  const top = `M-7 ${S}Q-17 ${S} -19 ${S + 9}`;
  const back = `L19 ${S + 9}Q17 ${S} 7 ${S}Q0 ${S + 6} -7 ${S}Z`;
  if (outfit === 'shirt' || outfit === 'shorts') b += `<path d="${top}L-17 ${W}L17 ${W}${back}"/>`;
  if (outfit === 'dress') {
    const d = hem + 2;
    b += `<path d="${top}L-17 ${W - 8}L-27 ${d}Q0 ${d + 6} 27 ${d}L17 ${W - 8}${back}"/><path d="M-17 ${W - 8}L17 ${W - 8}" fill="none"/>`;
  }
  if (outfit === 'robe') b += `<path d="${top}L-23 -3Q0 2 23 -3${back}"/><rect x="-22" y="${W - 3}" width="44" height="7" rx="3"/>`;

  // ---- arms
  // An arm can be tucked out of sight (behind a friend standing close)
  if (p.left !== 'hidden') b += armSvg(p, 'l');
  if (p.right !== 'hidden') b += armSvg(p, 'r');
  if (p.left === 'pray' && p.right === 'pray') b += `<ellipse cx="0" cy="${S + 23}" rx="5.5" ry="9"/>`;

  // ---- head
  b += `<ellipse cx="-15" cy="${H + 1}" rx="4" ry="5.5"/><ellipse cx="15" cy="${H + 1}" rx="4" ry="5.5"/>`;
  b += `<ellipse cx="0" cy="${H}" rx="15" ry="16"/>`;
  if (hair === 'back') return wrap(p, b + `<path d="M-16 ${H + 7}Q-18 ${H - 19} 0 ${H - 19}Q18 ${H - 19} 16 ${H + 7}Q0 ${H + 13} -16 ${H + 7}Z"/>`);
  if (hair === 'short') b += `<path d="M-16 ${H + 1}Q-18 ${H - 19} 0 ${H - 19}Q18 ${H - 19} 16 ${H + 1}Q15 ${H - 8} 9 ${H - 10}Q3 ${H - 6} -4 ${H - 11}Q-11 ${H - 9} -16 ${H + 1}Z"/>`;
  if (hair === 'bun') b += `<path d="M-16 ${H}Q-17 ${H - 18} 0 ${H - 18}Q17 ${H - 18} 16 ${H}Q14 ${H - 10} 0 ${H - 11}Q-14 ${H - 10} -16 ${H}Z"/>`;
  if (hair === 'long' || hair === 'bunches') b += `<path d="M-16 ${H - 1}Q-16 ${H - 18} 0 ${H - 18}Q16 ${H - 18} 16 ${H - 1}Q12 ${H - 10} 4 ${H - 9}Q-2 ${H - 12} -8 ${H - 8}Q-13 ${H - 7} -16 ${H - 1}Z"/>`;
  if (hair === 'bunches') b += `<circle cx="-16" cy="${H - 4}" r="3"/><circle cx="16" cy="${H - 4}" r="3"/>`;
  if (hair === 'curly') b += bumpy(0, H - 11, 15, 7, 6, 180, 360);
  if (hair === 'cloth') b += `<rect x="-17" y="${H - 14}" width="34" height="7" rx="3.5"/>`;
  if (p.bow) b += `<path d="M10 ${H - 14}L2 ${H - 20}L3 ${H - 9}Z"/><path d="M10 ${H - 14}L18 ${H - 21}L18 ${H - 8}Z"/><circle cx="10" cy="${H - 14}" r="2.6"/>`;
  if (p.beard) b += `<path d="M-14 ${H + 2}Q-15 ${H + 20} 0 ${H + 22}Q15 ${H + 20} 14 ${H + 2}Q8 ${H + 11} 0 ${H + 10}Q-8 ${H + 11} -14 ${H + 2}Z"/>`;

  // ---- face
  b += `<ellipse cx="-5.5" cy="${H + 1}" rx="1.9" ry="2.5" fill="#111" stroke="none"/><ellipse cx="5.5" cy="${H + 1}" rx="1.9" ry="2.5" fill="#111" stroke="none"/>`;
  if (p.glasses) b += `<circle cx="-6" cy="${H + 1}" r="5" fill="none" stroke-width="1.8"/><circle cx="6" cy="${H + 1}" r="5" fill="none" stroke-width="1.8"/><path d="M-1 ${H}L1 ${H}" fill="none" stroke-width="1.8"/>`;
  if (!p.beard) {
    b += `<path d="M-1.6 ${H + 5}Q0 ${H + 6.6} 1.6 ${H + 5}" fill="none" stroke-width="1.6"/>`;
    b += `<path d="M-5 ${H + 9}Q0 ${H + 15} 5 ${H + 9}Q0 ${H + 11} -5 ${H + 9}Z" stroke-width="1.8"/>`;
  }
  return wrap(p, b);
}

// ---------------------------------------------------------------- animals

export function sheep(x: number, y: number, s = 1, flip = false): string {
  const b = '<rect x="-16" y="-16" width="6" height="16" rx="2"/><rect x="-6" y="-14" width="6" height="14" rx="2"/><rect x="6" y="-14" width="6" height="14" rx="2"/><rect x="14" y="-16" width="6" height="16" rx="2"/>'
    + bumpy(0, -24, 24, 14, 12)
    + '<ellipse cx="26" cy="-30" rx="8" ry="10" transform="rotate(-20 26 -30)"/><ellipse cx="19" cy="-36" rx="6" ry="3" transform="rotate(30 19 -36)"/>'
    + '<circle cx="28" cy="-33" r="1.8" fill="#111" stroke="none"/>';
  return `<g transform="translate(${x} ${y}) scale(${flip ? -s : s} ${s})" stroke-width="${n(LINE / s)}">${b}</g>`;
}

export function elephant(x: number, y: number, s = 1): string {
  const b = '<rect x="-26" y="-24" width="11" height="24" rx="3"/><rect x="-12" y="-22" width="11" height="22" rx="3"/><rect x="6" y="-22" width="11" height="22" rx="3"/><rect x="18" y="-24" width="11" height="24" rx="3"/>'
    + '<path d="M-33 -42Q-42 -36 -40 -26" fill="none"/><ellipse cx="0" cy="-38" rx="34" ry="24"/>'
    + '<circle cx="30" cy="-52" r="17"/><ellipse cx="20" cy="-52" rx="10" ry="15"/>'
    + '<path d="M40 -46Q52 -30 47 -12Q42 -10 40 -13Q44 -30 33 -40Z"/><circle cx="36" cy="-58" r="2" fill="#111" stroke="none"/>';
  return `<g transform="translate(${x} ${y}) scale(${s})" stroke-width="${n(LINE / s)}">${b}</g>`;
}

export function giraffe(x: number, y: number, s = 1): string {
  const b = '<rect x="-22" y="-50" width="7" height="50" rx="2"/><rect x="-12" y="-48" width="7" height="48" rx="2"/><rect x="10" y="-48" width="7" height="48" rx="2"/><rect x="18" y="-50" width="7" height="50" rx="2"/>'
    + '<path d="M-27 -60L-34 -44" fill="none"/><ellipse cx="0" cy="-58" rx="28" ry="15"/>'
    + '<path d="M12 -66L28 -122L40 -118L27 -58Z"/>'
    + '<path d="M34 -131L32 -140M41 -132L41 -141" fill="none"/><circle cx="32" cy="-141" r="2.5"/><circle cx="41" cy="-142" r="2.5"/>'
    + '<ellipse cx="40" cy="-124" rx="13" ry="8"/><ellipse cx="29" cy="-129" rx="5" ry="3"/><circle cx="43" cy="-127" r="1.8" fill="#111" stroke="none"/>'
    + '<circle cx="-12" cy="-60" r="5"/><circle cx="3" cy="-54" r="5.5"/><circle cx="15" cy="-62" r="4"/><circle cx="-1" cy="-66" r="3.5"/><circle cx="24" cy="-94" r="3.5"/><circle cx="31" cy="-109" r="3"/>';
  return `<g transform="translate(${x} ${y}) scale(${s})" stroke-width="${n(LINE / s)}">${b}</g>`;
}

export function teddy(x: number, y: number, s = 1): string {
  const b = '<circle cx="-9" cy="-35" r="5"/><circle cx="9" cy="-35" r="5"/><ellipse cx="-12" cy="-2" rx="6" ry="5"/><ellipse cx="12" cy="-2" rx="6" ry="5"/>'
    + '<ellipse cx="0" cy="-10" rx="13" ry="14"/><ellipse cx="-13" cy="-14" rx="5" ry="7"/><ellipse cx="13" cy="-14" rx="5" ry="7"/>'
    + '<circle cx="0" cy="-30" r="11"/><ellipse cx="0" cy="-26" rx="5" ry="3.5"/>'
    + '<circle cx="-4" cy="-33" r="1.6" fill="#111" stroke="none"/><circle cx="4" cy="-33" r="1.6" fill="#111" stroke="none"/>';
  return `<g transform="translate(${x} ${y}) scale(${s})" stroke-width="${n(LINE / s)}">${b}</g>`;
}

// ---------------------------------------------------------------- the ten pages

const rainbow = (cx: number, cy: number) => [178, 160, 142, 124].slice(0, 3).map((ro) => `<path d="M${cx - ro} ${cy}A${ro} ${ro} 0 0 1 ${cx + ro} ${cy}L${cx + ro - 18} ${cy}A${ro - 18} ${ro - 18} 0 0 0 ${cx - ro + 18} ${cy}Z"/>`).join('');

const PAGES: Record<string, string> = {
  // Jehovah made everything: the ark, animals, birds, flowers, trees and hills
  'rev-4-11': [
    rainbow(200, 196), sun(42, 42, 17), cloud(330, 48), cloud(250, 30, 0.7), bird(110, 74), bird(135, 62, 0.8), bird(290, 92),
    ground('M-5 200Q100 150 210 196Q300 160 405 188'),
    tree(372, 196, 0.75), tree(28, 192, 0.7),
    '<path d="M95 180L305 180Q298 222 262 228L138 228Q102 222 95 180Z"/>',
    [120, 150, 250, 280].map((x) => `<circle cx="${x}" cy="196" r="7"/>`).join(''),
    '<rect x="135" y="140" width="130" height="40"/><path d="M122 143L200 110L278 143Z"/>',
    '<rect x="148" y="150" width="22" height="18"/><rect x="189" y="150" width="22" height="18"/><rect x="230" y="150" width="22" height="18"/>',
    '<rect x="186" y="186" width="28" height="30" rx="4"/>',
    ground('M-5 246Q200 226 405 248'),
    '<path d="M186 216L214 216L240 250L204 254Z"/>',
    elephant(72, 266, 0.9), giraffe(330, 266, 0.82),
    flower(150, 284, 0.8), flower(178, 290, 0.7), flower(262, 286, 0.8), flower(290, 292, 0.7),
  ].join(''),

  // God's name is Jehovah: a child under a starry sky
  'ps-83-18': [
    moon(318, 58, 28),
    star(40, 40, 10), star(96, 78, 7), star(150, 34, 9), star(208, 70, 7), star(250, 28, 8), star(372, 120, 8), star(28, 120, 6), star(240, 112, 6), star(130, 118, 6),
    '<path d="M-5 230L70 140L130 210L200 120L270 205L330 150L405 225L405 305L-5 305Z"/>',
    '<path d="M53.3 160L70 140L87.1 160Q78 154 70 162Q62 154 53.3 160Z"/>',
    '<path d="M178.2 148L200 120L223.1 148Q211 140 200 150Q189 140 178.2 148Z"/>',
    '<path d="M312.5 166L330 150L346 166Q338 160 330 168Q322 160 312.5 166Z"/>',
    ground('M-5 262Q120 240 240 258Q330 268 405 250'),
    pine(40, 262, 1.1), pine(362, 258, 1.2),
    person({ x: 170, y: 276, s: 1.15, hair: 'back', outfit: 'shorts', left: 'down', right: 'up' }),
  ].join(''),

  // Be kind to each other: sharing a teddy
  'eph-4-32': [
    '<path d="M-5 214L405 214" fill="none"/>',
    '<rect x="150" y="34" width="100" height="78"/><path d="M200 34L200 112M150 73L250 73" fill="none"/>',
    '<path d="M138 26Q150 70 132 118L150 118L150 34Z"/><path d="M262 26Q250 70 268 118L250 118L250 34Z"/><rect x="128" y="20" width="144" height="10" rx="5"/>',
    '<ellipse cx="200" cy="262" rx="170" ry="26"/>',
    '<circle cx="62" cy="258" r="18"/><path d="M44 258Q62 244 80 258" fill="none"/>',
    '<rect x="318" y="236" width="28" height="28"/><rect x="346" y="236" width="28" height="28"/><rect x="332" y="208" width="28" height="28"/>',
    person({ x: 130, y: 276, s: 1.15, hair: 'long', bow: true, outfit: 'dress', left: 'down', right: 'give' }),
    person({ x: 270, y: 276, s: 1.15, flip: true, hair: 'short', outfit: 'shorts', left: 'down', right: 'give' }),
    teddy(200, 214, 1.15),
    heart(200, 150, 0.9),
  ].join(''),

  // Always say thank you: picking flowers
  '1th-5-18': [
    sun(334, 48, 18), cloud(92, 46), cloud(210, 34, 0.7), butterfly(262, 120, 1.1), butterfly(316, 168, 0.9),
    ground('M-5 220Q140 196 260 214Q340 226 405 208'),
    tree(56, 236, 1.25),
    flower(120, 250, 0.9), flower(300, 248, 0.9), flower(340, 262, 0.8), flower(370, 246, 0.8), flower(90, 280, 0.8), flower(260, 286, 0.8), flower(320, 292, 0.8),
    person({ x: 180, y: 276, s: 1.2, hair: 'bunches', outfit: 'dress', left: 'hold', right: 'hold' }),
    flower(172, 220, 0.75), flower(186, 216, 0.75), flower(180, 206, 0.75),
    '<path d="M224 250L262 250L256 278L230 278Z"/><path d="M226 250Q243 216 260 250L254 250Q243 228 232 250Z"/>',
    flower(236, 250, 0.55), flower(250, 248, 0.55),
  ].join(''),

  // Jehovah takes care of us: the shepherd and his sheep
  'ps-23-1': [
    sun(52, 46, 18), cloud(250, 46), cloud(340, 70, 0.7),
    ground('M-5 196Q90 160 190 190Q290 166 405 186'),
    ground('M-5 232Q200 214 405 236'),
    tree(368, 214, 1.0),
    sheep(250, 268, 1.15), sheep(320, 254, 0.95, true), sheep(52, 284, 0.95, true), sheep(330, 292, 1.05), sheep(214, 232, 0.8),
    '<path d="M148 272L148 146" fill="none" stroke-width="5"/><path d="M148 148Q147 122 165 124Q179 128 175 146" fill="none" stroke-width="5"/>',
    person({ x: 120, y: 272, s: 1.05, adult: true, hair: 'cloth', outfit: 'robe', beard: true, left: 'down', right: [[0, 0], [8, 10]] }),
    flower(190, 290, 0.7), flower(386, 280, 0.7),
  ].join(''),

  // Listen to your parents: a family working in the garden together
  'eph-6-1': [
    sun(350, 40, 16), cloud(220, 36),
    ground('M-5 196Q200 186 405 198'),
    house(22, 196, 96, 72), tree(380, 200, 0.85),
    '<path d="M240 300Q236 252 230 214L262 214Q264 252 288 300Z"/>',
    person({ x: 150, y: 272, s: 1.05, adult: true, hair: 'short', outfit: 'shirt', left: 'hold', right: 'hold' }),
    '<circle cx="136" cy="174" r="7"/><circle cx="150" cy="170" r="7.5"/><circle cx="164" cy="174" r="7"/>',
    '<rect x="124" y="176" width="52" height="30" rx="3"/>',
    person({ x: 214, y: 280, s: 1.05, hair: 'curly', outfit: 'dress', left: 'down', right: 'down' }),
    '<path d="M238 238Q245 224 252 238" fill="none"/><rect x="234" y="238" width="22" height="18" rx="3"/><path d="M256 245L272 232L275 236L258 251Z"/><circle cx="275" cy="233" r="4"/>',
    person({ x: 310, y: 272, s: 1.05, adult: true, hair: 'long', outfit: 'dress', left: 'down', right: 'out' }),
    person({ x: 362, y: 284, s: 0.95, flip: true, hair: 'short', outfit: 'shorts', left: 'down', right: [[0, 0], [2, -30]] }),
    [40, 76].map((x) => `<ellipse cx="${x}" cy="262" rx="16" ry="7"/>`).join(''),
    flower(40, 255, 0.6), flower(76, 255, 0.6),
  ].join(''),

  // Be brave: a child on the path to the mountains
  'josh-1-9': [
    sun(300, 112, 22),
    '<path d="M-5 190L60 110L120 170L190 86L260 168L320 118L405 196L405 305L-5 305Z"/>',
    '<path d="M171.4 108L190 86L210 109.4Q200 102 190 112Q180 102 171.4 108Z"/>',
    bird(110, 52), bird(136, 42, 0.8), bird(250, 50),
    ground('M-5 196Q200 168 405 200'),
    '<path d="M120 305Q190 262 166 226Q150 198 196 178L208 178Q174 202 190 226Q220 262 282 305Z"/>',
    pine(52, 250, 1.2), pine(350, 256, 1.3), tree(100, 214, 0.65), tree(300, 210, 0.6),
    flower(110, 286, 0.8), flower(300, 290, 0.8), flower(330, 280, 0.7),
    person({ x: 205, y: 270, s: 1.35, hair: 'short', outfit: 'shorts', left: 'hips', right: 'hips' }),
  ].join(''),

  // Forgive one another: friends again with a hug
  'col-3-13': (() => {
    // Friends again, standing side by side (their inner arms out of sight behind them)
    const a = { x: 170, y: 274, s: 1.3, hair: 'curly', outfit: 'shorts', left: 'down', right: 'hidden' } as Person;
    const b = { x: 230, y: 274, s: 1.3, flip: true, hair: 'long', bow: true, outfit: 'dress', left: 'down', right: 'hidden' } as Person;
    return [
      sun(48, 44, 16), cloud(320, 44),
      ground('M-5 214Q200 198 405 216'),
      tree(352, 236, 1.1),
      '<rect x="22" y="196" width="80" height="10" rx="4"/><rect x="22" y="214" width="80" height="10" rx="4"/><rect x="30" y="224" width="8" height="24"/><rect x="86" y="224" width="8" height="24"/>',
      '<circle cx="92" cy="270" r="15"/><path d="M77 270Q92 258 107 270" fill="none"/>',
      person(a), person(b),
      heart(200, 92, 1.1), heart(156, 70, 0.6), heart(246, 70, 0.6),
      flower(300, 288, 0.8), flower(330, 280, 0.7),
    ].join('');
  })(),

  // Giving makes us happy: carrying the shopping for a neighbour
  'acts-20-35': [
    sun(54, 40, 16), cloud(206, 38),
    house(250, 190, 110, 82),
    '<path d="M-5 190L405 190" fill="none"/>',
    ground('M-5 236L405 236'),
    tree(60, 210, 0.9),
    person({ x: 150, y: 278, s: 1.15, hair: 'short', outfit: 'shorts', left: 'down', right: 'down' }),
    capsule(170, 236, 176, 210, 3.5), '<ellipse cx="186" cy="224" rx="6" ry="12"/>',
    '<path d="M164 234L194 234L198 270L160 270Z"/><path d="M168 234Q179 216 190 234" fill="none"/>',
    '<path d="M298 274L295 184" fill="none" stroke-width="4"/>',
    person({ x: 270, y: 272, s: 1.05, adult: true, flip: true, hair: 'bun', outfit: 'dress', glasses: true, left: [[0, 0], [-6, 22]], right: 'down' }),
    flower(30, 286, 0.7), flower(380, 290, 0.7),
  ].join(''),

  // Talk to Jehovah in prayer: a quiet bedroom at night
  'matt-6-9': [
    '<path d="M-5 200L405 200" fill="none"/>',
    '<rect x="40" y="36" width="104" height="90"/>', moon(70, 66, 15), star(116, 58, 8), star(96, 100, 6), star(126, 104, 5),
    '<path d="M30 28Q42 80 22 134L40 134L40 36Z"/><path d="M154 28Q142 80 162 134L144 134L144 36Z"/><rect x="18" y="20" width="148" height="10" rx="5"/>',
    '<rect x="206" y="50" width="56" height="44"/>', heart(234, 70, 0.75),
    '<rect x="346" y="116" width="22" height="114" rx="6"/>',
    '<rect x="182" y="188" width="176" height="26"/><rect x="186" y="214" width="12" height="16"/><rect x="340" y="214" width="12" height="16"/>',
    '<rect x="182" y="168" width="168" height="22" rx="6"/>',
    '<ellipse cx="322" cy="160" rx="22" ry="12"/>',
    '<path d="M222 166L350 166L350 216Q286 224 222 216Z"/>',
    teddy(250, 166, 0.8),
    '<ellipse cx="140" cy="274" rx="92" ry="16"/>',
    person({ x: 140, y: 306, s: 1.25, hair: 'long', outfit: 'shirt', kneel: true, left: 'pray', right: 'pray' }),
  ].join(''),
};

/** The drawing for one scripture, as a whole SVG document. */
export function pictureSvg(id: string): string {
  const body = PAGES[id];
  if (!body) throw new Error(`No picture for ${id}`);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${VIEW_W} ${VIEW_H}" width="${VIEW_W}" height="${VIEW_H}">`
    + `<g fill="#fff" stroke="#111" stroke-width="${LINE}" stroke-linejoin="round" stroke-linecap="round">${body}</g></svg>`;
}

export const hasPicture = (s: Scripture) => s.id in PAGES;
