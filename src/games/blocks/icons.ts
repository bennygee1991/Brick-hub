/** Block Builder's pictures: tools, blocks, Digby and the drawings of blueprints. */
import { PAL } from '../../core/palette';
import { type Blueprint } from './blueprints';
import { C } from './colours';
import { B, BLOCKS, H, idx, W, type World } from './world';

const S = (b: string, cls = 'icon') => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" class="${cls}">${b}</svg>`;

export const PICK_ICON = S(`<path d="M10 22C20 8 44 8 54 22" fill="none" stroke="${PAL.steel}" stroke-width="9" stroke-linecap="round"/><path d="M10 22C20 8 44 8 54 22" fill="none" stroke="${PAL.silver}" stroke-width="3" stroke-linecap="round"/><rect x="28" y="14" width="8" height="44" rx="4" fill="${PAL.wood}" transform="rotate(8 32 36)"/>`);
export const GEM_ICON = S(`<path d="M32 6L52 24 32 58 12 24z" fill="${PAL.pink}"/><path d="M32 6L42 24H22z" fill="${PAL.white}"/><path d="M12 24h40L32 58z" fill="${PAL.purple}" opacity=".55"/>`);
export const CAMERA_ICON = S(`<rect x="6" y="18" width="52" height="36" rx="8" fill="${PAL.ink}"/><rect x="20" y="10" width="20" height="12" rx="4" fill="${PAL.ink}"/><circle cx="32" cy="36" r="12" fill="${PAL.glass}" stroke="${PAL.white}" stroke-width="4"/><circle cx="48" cy="26" r="3" fill="${PAL.yellow}"/>`);
export const SUN_ICON = S(`${Array.from({ length: 8 }, (_, i) => { const a = (i / 8) * Math.PI * 2; return `<path d="M${32 + Math.cos(a) * 18} ${32 + Math.sin(a) * 18}L${32 + Math.cos(a) * 27} ${32 + Math.sin(a) * 27}" stroke="${PAL.orange}" stroke-width="5" stroke-linecap="round"/>`; }).join('')}<circle cx="32" cy="32" r="13" fill="${PAL.yellow}"/>`);
export const MOON_ICON = S(`<path d="M40 8a24 24 0 1 0 16 38A20 20 0 0 1 40 8z" fill="${PAL.ivory}"/><circle cx="14" cy="14" r="2" fill="${PAL.butter}"/><circle cx="54" cy="14" r="2.5" fill="${PAL.butter}"/>`);
export const CHALLENGE_ICON = S(`<rect x="10" y="8" width="44" height="52" rx="8" fill="${PAL.cream}" stroke="${PAL.oak}" stroke-width="4"/><rect x="22" y="4" width="20" height="10" rx="4" fill="${PAL.oak}"/><path d="M18 26l5 5 9-10" stroke="${PAL.green}" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><rect x="36" y="24" width="12" height="7" rx="3" fill="${PAL.red}"/><rect x="18" y="40" width="10" height="10" rx="3" fill="${PAL.silver}"/><rect x="36" y="42" width="12" height="7" rx="3" fill="${PAL.blue}"/>`);
export const TICK = S(`<circle cx="32" cy="32" r="28" fill="${PAL.green}"/><path d="M18 33l9 9 19-20" stroke="${PAL.white}" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`);
export const JUMP_ICON = S(`<path d="M32 10L52 34H40v18H24V34H12z" fill="${PAL.white}"/>`);

/** A picture of one kind of block. */
export function blockIcon(k: number): string {
  const c = BLOCKS[k].colour;
  if (k === B.Flower) return S(`<rect x="30" y="30" width="4" height="26" rx="2" fill="${PAL.leaf}"/><ellipse cx="22" cy="44" rx="8" ry="4" fill="${PAL.leaf}"/>${[0, 1, 2, 3, 4].map((i) => { const a = (i / 5) * Math.PI * 2; return `<circle cx="${32 + Math.cos(a) * 9}" cy="${22 + Math.sin(a) * 9}" r="7" fill="${PAL.pink}"/>`; }).join('')}<circle cx="32" cy="22" r="6" fill="${PAL.yellow}"/>`);
  if (k === B.Ladder) return S(`<path d="M18 6v52M46 6v52" stroke="${c}" stroke-width="8" stroke-linecap="round"/><path d="M18 16h28M18 28h28M18 40h28M18 52h28" stroke="${PAL.wood}" stroke-width="6"/>`);
  if (k === B.Stairs || k === B.StairsL) return S(`<g${k === B.StairsL ? ' transform="matrix(-1 0 0 1 64 0)"' : ''}><path d="M8 56V42h16V28h16V14h16v42z" fill="${c}" stroke="${PAL.wood}" stroke-width="4" stroke-linejoin="round"/><path d="M10 44h13M26 30h13M42 16h12" stroke="${PAL.white}" stroke-width="3" opacity=".5"/></g>`);
  const studs = [B.Red, B.Yellow, B.Blue, B.Green].includes(k as never) ? `<rect x="16" y="6" width="12" height="8" rx="3" fill="${c}" stroke="rgba(0,0,0,.18)" stroke-width="2"/><rect x="36" y="6" width="12" height="8" rx="3" fill="${c}" stroke="rgba(0,0,0,.18)" stroke-width="2"/>` : '';
  let extra = '';
  if (k === B.Tnt) extra = `<rect x="8" y="28" width="48" height="12" fill="${PAL.cream}"/><path d="M32 12v-8" stroke="${PAL.ink}" stroke-width="3"/><circle cx="32" cy="4" r="3" fill="${PAL.yellow}"/>`;
  if (k === B.Lamp) extra = `<circle cx="32" cy="36" r="12" fill="${PAL.white}" stroke="${PAL.orange}" stroke-width="4"/>`;
  if (k === B.Glass) extra = `<path d="M18 20l10-6M18 30l18-12" stroke="${PAL.white}" stroke-width="4" stroke-linecap="round"/>`;
  if (k === B.Brick) extra = `<path d="M8 25h48M8 41h48M24 12v13M40 25v16M24 41v13" stroke="${PAL.cream}" stroke-width="3"/>`;
  if (k === B.Plank) extra = `<path d="M8 25h48M8 41h48" stroke="${PAL.wood}" stroke-width="3"/>`;
  return S(`${studs}<rect x="8" y="12" width="48" height="44" rx="9" fill="${c}"${k === B.Glass ? ' opacity=".7"' : ''}/><rect x="12" y="15" width="40" height="8" rx="4" fill="${PAL.white}" opacity=".25"/>${extra}`);
}


export const MORE_ICON = S([[8, 8, B.Red], [34, 8, B.Yellow], [8, 34, B.Blue], [34, 34, B.Green]].map(([x, y, k]) => `<rect x="${x}" y="${y}" width="22" height="22" rx="6" fill="${BLOCKS[k].colour}"/><rect x="${x + 3}" y="${y + 3}" width="16" height="5" rx="2.500" fill="${PAL.white}" opacity=".35"/>`).join(''));
export const UNDO_ICON = S(`<path d="M20 24h18a14 14 0 0 1 0 28H24" fill="none" stroke="${PAL.blue}" stroke-width="8" stroke-linecap="round"/><path d="M24 10L8 24l16 14z" fill="${PAL.blue}" stroke="${PAL.blue}" stroke-width="4" stroke-linejoin="round"/>`);
/** Ghost mode puts the right block in by itself: a sparkle over the four colours. */
export const MAGIC_ICON = S(`<g opacity=".9">${[B.Red, B.Yellow, B.Blue, B.Green].map((k, i) => `<rect x="${8 + (i % 2) * 25}" y="${8 + (i >> 1) * 25}" width="23" height="23" rx="6" fill="${BLOCKS[k].colour}" opacity=".55"/>`).join('')}</g><path d="M32 12l5 15 15 5-15 5-5 15-5-15-15-5 15-5z" fill="${PAL.white}" stroke="${PAL.ink}" stroke-width="3" stroke-linejoin="round"/>`);
export const SHOW_ICON = S(`<path d="M4 32q28-34 56 0-28 34-56 0z" fill="${PAL.white}" stroke="${PAL.ink}" stroke-width="4"/><circle cx="32" cy="32" r="11" fill="${PAL.blue}"/><circle cx="32" cy="32" r="5" fill="${PAL.ink}"/><circle cx="36" cy="28" r="3" fill="${PAL.white}"/>`);
export const PLUS_ICON = S(`<path d="M32 12v40M12 32h40" stroke="${PAL.white}" stroke-width="11" stroke-linecap="round"/>`);
export const BOARD_ICON = S(`<rect x="6" y="10" width="52" height="46" rx="8" fill="${PAL.oak}" stroke="${PAL.wood}" stroke-width="4"/><rect x="14" y="18" width="36" height="30" rx="3" fill="${PAL.paper}"/><path d="M20 42V32h8v10M28 42V26h8v16M36 42V34h8v8z" fill="none" stroke="${PAL.blue}" stroke-width="4" stroke-linejoin="round"/><circle cx="32" cy="17" r="5" fill="${PAL.red}"/>`);
export const LOCK_ICON = S(`<path d="M20 30v-8a12 12 0 0 1 24 0v8" fill="none" stroke="${PAL.slate}" stroke-width="7"/><rect x="12" y="28" width="40" height="30" rx="8" fill="${PAL.steel}"/><circle cx="32" cy="42" r="5" fill="${PAL.white}"/>`);

/** Digby the Mole, the foreman: yellow hard hat with a lamp, round glasses, and an orange waistcoat. */
export const DIGBY = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 110" class="digby" aria-hidden="true">
  <path d="M18 108c-4-40 8-66 32-66s36 26 32 66z" fill="${PAL.wood}"/><path d="M22 108c-1-14 1-24 5-31q23 11 46 0c4 7 6 17 5 31z" fill="${PAL.orange}"/><path d="M50 82v26M32 84v24M68 84v24" stroke="${PAL.white}" stroke-width="5"/>
  <ellipse cx="16" cy="88" rx="11" ry="8" fill="${PAL.peach}" transform="rotate(-24 16 88)"/><ellipse cx="84" cy="88" rx="11" ry="8" fill="${PAL.peach}" transform="rotate(24 84 88)"/>
  <ellipse cx="50" cy="66" rx="17" ry="12" fill="${PAL.peach}"/><ellipse cx="50" cy="60" rx="7" ry="5" fill="${PAL.pink}"/><path d="M42 70q8 7 16 0" fill="none" stroke="${PAL.ink}" stroke-width="2.500" stroke-linecap="round"/><rect x="46.500" y="72" width="7" height="5" rx="1.500" fill="${PAL.white}"/>
  <g fill="${PAL.white}" stroke="${PAL.ink}" stroke-width="3"><circle cx="36" cy="50" r="10"/><circle cx="64" cy="50" r="10"/><path d="M46 50h8" /></g><circle cx="38" cy="51" r="4" fill="${PAL.ink}"/><circle cx="62" cy="51" r="4" fill="${PAL.ink}"/><circle cx="39.500" cy="49.500" r="1.500" fill="${PAL.white}"/><circle cx="63.500" cy="49.500" r="1.500" fill="${PAL.white}"/>
  <path d="M18 40c0-22 14-34 32-34s32 12 32 34z" fill="${PAL.yellow}"/><rect x="10" y="36" width="80" height="8" rx="4" fill="${PAL.yellow}" stroke="${PAL.orange}" stroke-width="2.500"/><path d="M42 8v26M58 8v26" stroke="${PAL.orange}" stroke-width="3" opacity=".6"/><circle cx="50" cy="25" r="8" fill="${PAL.butter}" stroke="${PAL.orange}" stroke-width="3"/></svg>`;

/** One block of a drawing, `s` wide, with its corner at (x, y). */
function mini(k: number, x: number, y: number, s: number): string {
  const c = BLOCKS[k].colour, at = (v: number) => +(v * s).toFixed(2);
  if (k === B.Flower) return `<path d="M${x + s / 2} ${y + s}v${-at(0.5)}" stroke="${PAL.leaf}" stroke-width="${at(0.14)}"/><circle cx="${x + s / 2}" cy="${y + at(0.4)}" r="${at(0.27)}" fill="${c}"/><circle cx="${x + s / 2}" cy="${y + at(0.4)}" r="${at(0.1)}" fill="${PAL.yellow}"/>`;
  if (k === B.Ladder) return `<path d="M${x + at(0.2)} ${y}v${s}M${x + at(0.8)} ${y}v${s}M${x + at(0.2)} ${y + at(0.25)}h${at(0.6)}M${x + at(0.2)} ${y + at(0.75)}h${at(0.6)}" stroke="${PAL.wood}" stroke-width="${at(0.14)}"/>`;
  if (k === B.Stairs || k === B.StairsL) { const d = k === B.Stairs ? [0, 0.5, 1] : [1, 0.5, 0]; return `<path d="M${x + at(d[0])} ${y + s}V${y + at(0.5)}H${x + at(d[1])}V${y}H${x + at(d[2])}V${y + s}z" fill="${c}" stroke="${PAL.wood}" stroke-width="1"/>`; }
  return `<rect x="${x + 0.4}" y="${y + 0.4}" width="${s - 0.8}" height="${s - 0.8}" rx="${at(0.16)}" fill="${c}" stroke="${PAL.ink}" stroke-opacity=".28" stroke-width="1"/><rect x="${x + at(0.14)}" y="${y + at(0.12)}" width="${at(0.72)}" height="${at(0.2)}" rx="${at(0.1)}" fill="${PAL.white}" opacity=".35"/>${k === B.Lamp ? `<circle cx="${x + s / 2}" cy="${y + at(0.55)}" r="${at(0.24)}" fill="${PAL.white}"/>` : ''}`;
}
/** A blueprint drawn in little bricks on blue-lined paper. */
export function blueprintPic(b: Blueprint): string {
  const s = 10, m = 8, w = b.w * s + m * 2, h = b.h * s + m * 2, size = Math.max(w, h), ox = (size - b.w * s) / 2, oy = (size - b.h * s) / 2;
  let lines = '', art = '';
  for (let i = s / 2; i < size; i += s) lines += `M${i} 0V${size}M0 ${i}H${size}`;
  for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const k = b.cells[y * b.w + x]; if (k) art += mini(k, ox + x * s, oy + (b.h - 1 - y) * s, s); }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" class="bp-pic" aria-hidden="true"><rect width="${size}" height="${size}" rx="6" fill="${PAL.paper}"/><path d="${lines}" stroke="${PAL.blue}" stroke-width=".6" opacity=".3"/>${art}</svg>`;
}

/** A whole world, tiny, for its crate on the shelf. */
export function worldPic(w: World): HTMLCanvasElement {
  const c = document.createElement('canvas'), y0 = 8, tall = 22;
  c.width = W; c.height = tall; c.className = 'blocks-thumb';
  const g = c.getContext('2d');
  if (!g) return c;
  g.fillStyle = C.day; g.fillRect(0, 0, W, tall);
  for (let y = 0; y < tall; y++) for (let x = 0; x < W; x++) { const k = w.cells[idx(x, Math.min(H - 1, y + y0))]; if (k) { g.fillStyle = BLOCKS[k].colour; g.fillRect(x, tall - 1 - y, 1, 1); } }
  return c;
}
