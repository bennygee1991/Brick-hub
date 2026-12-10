/**
 * The paint-bucket and undo maths for the colouring canvas, kept free of the
 * page so it can be tested on its own.
 *
 * The black outlines live on their own layer above the colours. A "wall" mask
 * says which pixels are outline; the bucket fills the space a child taps up to
 * the walls, then creeps a little way under the outline so no white edge is
 * left showing between colour and line.
 */

export interface Rect { x: number; y: number; w: number; h: number }

/** 1 where the outline layer is dark enough to stop the paint. */
export function wallMask(lineRgba: Uint8ClampedArray, w: number, h: number, threshold = 96): Uint8Array {
  const m = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if (lineRgba[i * 4 + 3] >= threshold) m[i] = 1;
  return m;
}

/**
 * The enclosed space containing (x, y): a mask of its pixels and the box
 * around them. Null when the point is on an outline or off the picture.
 */
export function regionAt(wall: Uint8Array, w: number, h: number, x: number, y: number): { mask: Uint8Array; box: Rect } | null {
  x = Math.floor(x); y = Math.floor(y);
  if (x < 0 || y < 0 || x >= w || y >= h || wall[y * w + x]) return null;
  const mask = new Uint8Array(w * h);
  let minX = x, maxX = x, minY = y, maxY = y;
  const stack: number[] = [x, y];
  while (stack.length) {
    const sy = stack.pop()!, sx = stack.pop()!;
    let lx = sx;
    const row = sy * w;
    if (mask[row + lx] || wall[row + lx]) continue;
    while (lx > 0 && !wall[row + lx - 1] && !mask[row + lx - 1]) lx--;
    let rx = sx;
    while (rx < w - 1 && !wall[row + rx + 1] && !mask[row + rx + 1]) rx++;
    for (let i = lx; i <= rx; i++) mask[row + i] = 1;
    if (lx < minX) minX = lx; if (rx > maxX) maxX = rx;
    if (sy < minY) minY = sy; if (sy > maxY) maxY = sy;
    for (const ny of [sy - 1, sy + 1]) {
      if (ny < 0 || ny >= h) continue;
      const nrow = ny * w;
      let inRun = false;
      for (let i = lx; i <= rx; i++) {
        const open = !wall[nrow + i] && !mask[nrow + i];
        if (open && !inRun) { stack.push(i, ny); inRun = true; } else if (!open) inRun = false;
      }
    }
  }
  return { mask, box: { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 } };
}

/**
 * Grows a region a few pixels into the outline (never past it into the next
 * space), so the colour tucks under the soft edge of the line.
 */
export function growUnderLines(mask: Uint8Array, wall: Uint8Array, w: number, h: number, box: Rect, steps = 3): Rect {
  let { x: x0, y: y0 } = box;
  let x1 = box.x + box.w - 1, y1 = box.y + box.h - 1;
  for (let s = 0; s < steps; s++) {
    const add: number[] = [];
    const ax = Math.max(0, x0 - 1), bx = Math.min(w - 1, x1 + 1), ay = Math.max(0, y0 - 1), by = Math.min(h - 1, y1 + 1);
    for (let y = ay; y <= by; y++) {
      for (let x = ax; x <= bx; x++) {
        const i = y * w + x;
        if (mask[i] || !wall[i]) continue;
        if ((x > 0 && mask[i - 1] === 1) || (x < w - 1 && mask[i + 1] === 1) || (y > 0 && mask[i - w] === 1) || (y < h - 1 && mask[i + w] === 1)) add.push(i);
      }
    }
    for (const i of add) mask[i] = 1;
    x0 = ax; y0 = ay; x1 = bx; y1 = by;
  }
  return { x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

/** Paints a mask into RGBA pixels. */
export function paintMask(rgba: Uint8ClampedArray, mask: Uint8Array, w: number, box: Rect, rgb: [number, number, number]): void {
  for (let y = box.y; y < box.y + box.h; y++) {
    for (let x = box.x; x < box.x + box.w; x++) {
      const i = y * w + x;
      if (!mask[i]) continue;
      rgba[i * 4] = rgb[0]; rgba[i * 4 + 1] = rgb[1]; rgba[i * 4 + 2] = rgb[2]; rgba[i * 4 + 3] = 255;
    }
  }
}

export function hexToRgb(hex: string): [number, number, number] {
  const n = parseInt(hex.replace('#', ''), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/** Grows a box by `pad` and clips it to the picture. */
export function clipRect(r: Rect, w: number, h: number, pad = 0): Rect {
  const x = Math.max(0, Math.floor(r.x - pad)), y = Math.max(0, Math.floor(r.y - pad));
  const x1 = Math.min(w, Math.ceil(r.x + r.w + pad)), y1 = Math.min(h, Math.ceil(r.y + r.h + pad));
  return { x, y, w: Math.max(0, x1 - x), h: Math.max(0, y1 - y) };
}

/**
 * Undo and redo that keep only the changed patch of each step (a before and
 * an after picture of that box), so many steps fit on a tablet.
 */
export interface Step { box: Rect; before: ImageData; after: ImageData }

export class History {
  private done: Step[] = [];
  private undone: Step[] = [];
  constructor(private limit = 40) {}
  push(s: Step): void {
    this.done.push(s);
    if (this.done.length > this.limit) this.done.shift();
    this.undone = [];
  }
  undo(): Step | null { const s = this.done.pop() ?? null; if (s) this.undone.push(s); return s; }
  redo(): Step | null { const s = this.undone.pop() ?? null; if (s) this.done.push(s); return s; }
  get canUndo() { return this.done.length > 0; }
  get canRedo() { return this.undone.length > 0; }
  clear(): void { this.done = []; this.undone = []; }
}
