/** Draws the classroom whiteboard: the day, Today's Plan as three pictures, and the stars that earn a ticket. */
import { PAL } from '../core/palette';
import { loadAtlas, type Atlas } from '../core/sprites';
import { ACTIVITIES, type ActivityId } from './activities';
import { cardDone, type PlanId, type PlanItem } from './plan';

const FREE = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg"><path d="M32 5l8.4 17.6 19.2 2.6-14 13.4 3.5 19.2L32 48.4 14.9 57.8l3.5-19.2-14-13.4 19.2-2.6z" fill="${PAL.yellow}" stroke="${PAL.orange}" stroke-width="4" stroke-linejoin="round"/></svg>`;
const pics = new Map<PlanId, HTMLImageElement>();
/** The picture for a card; when it isn't loaded yet, `again` is called once it is. */
function picture(id: PlanId, again: () => void): HTMLImageElement | null {
  let img = pics.get(id);
  if (!img) {
    img = new Image();
    pics.set(id, img);
    const svg = id === 'free' ? FREE : ACTIVITIES[id as ActivityId].icon;
    img.src = `data:image/svg+xml;utf8,${encodeURIComponent(svg.replace('<svg ', '<svg width="256" height="256" '))}`;
  }
  if (img.complete && img.naturalWidth) return img;
  img.addEventListener('load', again, { once: true });
  return null;
}

function star(x: CanvasRenderingContext2D, cx: number, cy: number, size: number, on: boolean) {
  if (put(x, on ? 'star' : 'empty', cx, cy, size * 2.1)) return;
  x.beginPath();
  for (let k = 0; k < 10; k++) { const r = k % 2 ? size * 0.44 : size, a = (k / 10) * Math.PI * 2 - Math.PI / 2; x.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
  x.closePath();
  x.fillStyle = on ? PAL.yellow : PAL.ivory; x.fill();
  x.lineWidth = size / 6; x.lineJoin = 'round'; x.strokeStyle = on ? PAL.orange : PAL.silver; x.stroke();
}
/** The pieces made in Blender: the paper, a crayon line, the tick and the stars. The drawing stands in until they come. */
let art: Atlas | null = null, asked = false;
const inked = new Map<string, HTMLCanvasElement>();
function put(x: CanvasRenderingContext2D, name: string, cx: number, cy: number, w: number, colour = ''): boolean {
  const f = art?.frames[`board_${name}`];
  if (!art || !f) return false;
  let src: CanvasImageSource = art.image, sx = f.x * art.scale, sy = f.y * art.scale;
  const sw = f.w * art.scale, sh = f.h * art.scale;
  if (colour) {
    // The line is white in the picture: colour it in, once for each colour
    const key = `${name}${colour}`;
    let c = inked.get(key);
    if (!c) {
      c = document.createElement('canvas'); c.width = Math.ceil(sw); c.height = Math.ceil(sh);
      const g = c.getContext('2d')!;
      g.drawImage(art.image, sx, sy, sw, sh, 0, 0, c.width, c.height);
      g.globalCompositeOperation = 'multiply'; g.fillStyle = colour; g.fillRect(0, 0, c.width, c.height);
      g.globalCompositeOperation = 'destination-in'; g.drawImage(art.image, sx, sy, sw, sh, 0, 0, c.width, c.height);
      inked.set(key, c);
    }
    src = c; sx = sy = 0;
  }
  const hgt = (w * f.h) / f.w;
  x.drawImage(src, sx, sy, sw, sh, cx - w / 2, cy - hgt / 2, w, hgt);
  return true;
}
function box(x: CanvasRenderingContext2D, l: number, t: number, w: number, h: number, r: number) { x.beginPath(); x.roundRect(l, t, w, h, r); }

export function drawPlanBoard(board: HTMLCanvasElement, o: { cards: PlanItem[]; frac: number; count: string; young: boolean; again: () => void }): void {
  const x = board.getContext('2d')!, W = 1024, H = 512;
  x.fillStyle = PAL.white; x.fillRect(0, 0, W, H);
  if (!asked) { asked = true; void loadAtlas('classroom', 'board').then((a) => { if (a) { art = a; o.again(); } else asked = false; }); }
  x.fillStyle = PAL.ink; x.textBaseline = 'middle'; x.textAlign = 'left';
  x.font = '700 58px Fredoka, ui-rounded, sans-serif';
  x.fillText(new Date().toLocaleDateString('en-GB', { weekday: 'long' }), 40, 46);
  if (o.count) { x.textAlign = 'right'; x.font = '700 48px Fredoka, ui-rounded, sans-serif'; x.fillText(o.count, W - 40, 46); }
  const w = 292, gap = 32, left = (W - o.cards.length * w - (o.cards.length - 1) * gap) / 2;
  o.cards.forEach((card, i) => {
    const l = left + i * (w + gap), t = 86, h = 326, done = cardDone(card);
    const colour = card.id === 'free' ? PAL.orange : ACTIVITIES[card.id as ActivityId].colour;
    if (!put(x, 'card', l + w / 2, t + h / 2, w, done ? PAL.mint : '') || !put(x, 'crayon', l + w / 2, t + h / 2, w - 2, colour)) {
      box(x, l, t, w, h, 36); x.fillStyle = done ? PAL.mint : PAL.cream; x.fill();
      x.lineWidth = 10; x.strokeStyle = colour; x.stroke();
    }
    const img = picture(card.id, o.again);
    if (img) x.drawImage(img, l + w / 2 - 105, t + 16, 210, 210);
    // How full it is, with numbers only for a reader
    const bw = w - 52, frac = Math.min(1, card.done / card.target);
    box(x, l + 26, t + 246, bw, 52, 26); x.fillStyle = PAL.white; x.fill(); x.lineWidth = 6; x.strokeStyle = PAL.silver; x.stroke();
    if (frac > 0) { box(x, l + 26, t + 246, Math.max(52, bw * frac), 52, 26); x.fillStyle = done ? PAL.leaf : colour; x.fill(); }
    if (!o.young) { x.textAlign = 'center'; x.fillStyle = PAL.ink; x.font = '700 38px Fredoka, ui-rounded, sans-serif'; if (!done) x.fillText(`${card.done}/${card.target}`, l + w / 2, t + 274); }
    if (done) {
      x.strokeStyle = PAL.white; x.lineWidth = 13; x.lineCap = 'round'; x.beginPath(); x.moveTo(l + w / 2 - 22, t + 272); x.lineTo(l + w / 2 - 5, t + 287); x.lineTo(l + w / 2 + 24, t + 257); x.stroke(); x.lineCap = 'butt';
      star(x, l + w - 34, t + 34, 40, true);
    }
  });
  // The day's goal: a row of stars that fills up to a train ticket
  const n = 10, filled = Math.min(n, Math.floor(o.frac * n + 1e-6));
  for (let i = 0; i < n; i++) star(x, W / 2 + (i - (n - 1) / 2) * 84, 462, 32, i < filled);
}
