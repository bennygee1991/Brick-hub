/** The sand in the Fossil Dig: a small grid that the brush clears. Plain numbers, so it can be tested without a screen. */
export const SAND_W = 256, SAND_H = 160, BRUSH = 19;
/** Enough of a fossil showing for it to pop out. */
export const ENOUGH = 0.8;

export class Sand {
  /** How deep the sand is at each place, 255 to 0. */
  depth = new Uint8Array(SAND_W * SAND_H).fill(255);
  /** A soft round brush: gone in the middle, thinner at the edge. */
  brush(x: number, y: number, r = BRUSH): boolean {
    let moved = false;
    const x0 = Math.max(0, Math.floor(x - r)), x1 = Math.min(SAND_W - 1, Math.ceil(x + r)), y0 = Math.max(0, Math.floor(y - r)), y1 = Math.min(SAND_H - 1, Math.ceil(y + r));
    for (let j = y0; j <= y1; j++) for (let i = x0; i <= x1; i++) {
      const d = Math.hypot(i - x, j - y) / r;
      if (d >= 1) continue;
      const left = d < 0.6 ? 0 : Math.round(((d - 0.6) / 0.4) * 255), k = j * SAND_W + i;
      if (left < this.depth[k]) { this.depth[k] = left; moved = true; }
    }
    return moved;
  }
  /** Along a line, so a quick swipe leaves no gaps. */
  sweep(ax: number, ay: number, bx: number, by: number): boolean {
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / (BRUSH * 0.5)));
    let moved = false;
    for (let k = 0; k <= n; k++) moved = this.brush(ax + ((bx - ax) * k) / n, ay + ((by - ay) * k) / n) || moved;
    return moved;
  }
  /** How much of a round patch is showing, 0 to 1. */
  shown(x: number, y: number, r: number): number {
    let clear = 0, all = 0;
    for (let j = Math.ceil(y - r); j <= y + r; j += 2) for (let i = Math.ceil(x - r); i <= x + r; i += 2) {
      if (Math.hypot(i - x, j - y) > r || i < 0 || j < 0 || i >= SAND_W || j >= SAND_H) continue;
      all++; if (this.depth[j * SAND_W + i] < 100) clear++;
    }
    return all ? clear / all : 0;
  }
}

/** Three places for fossils, spread along the tray. */
export function digSpots(r: () => number, n = 3): { x: number; y: number }[] {
  const w = SAND_W / n;
  return Array.from({ length: n }, (_, k) => ({ x: Math.round(w * (k + 0.5) + (r() - 0.5) * (w - 66)), y: Math.round(SAND_H / 2 + (r() - 0.5) * (SAND_H - 76)) }));
}
/** What is buried today: ones not found before come first, so the shelf always fills up. */
export function digPicks(all: readonly string[], have: readonly string[], r: () => number, n = 3): string[] {
  const mix = (xs: string[]) => { for (let i = xs.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [xs[i], xs[j]] = [xs[j], xs[i]]; } return xs; };
  return [...mix(all.filter((x) => !have.includes(x))), ...mix(all.filter((x) => have.includes(x)))].slice(0, n);
}
