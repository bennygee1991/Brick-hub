/**
 * Little fingers on a tablet: painting that a pinch can take back, and a
 * preview that waits for a tick before a room or a building goes in.
 * No screen in here, so it can be tested.
 */
import { building, canPlace, canStamp, paintDig, paintFarm, paintStore, paintTidy, TEMPLATES, wideOf, type BuildingKind, type Crop, type HollowState, type TemplateId } from './sim';
import { H, idx, inside, W } from './world';

export type PaintTool = 'dig' | 'farm' | 'store' | 'tidy';

/** A finger resting this long, or moving this far, is painting and not the start of a pinch. */
export const PAINT_WAIT = 90;
export const PAINT_MOVE = 6;

/** One drag of a brush. The first cell decides whether it paints or rubs out. */
export interface Stroke { tool: PaintTool; crop?: Crop; on: boolean; last: number; undo: (() => void)[] }

export function newStroke(s: HollowState, tool: PaintTool, x: number, y: number, crop?: Crop): Stroke {
  const i = idx(x, y);
  const on = tool === 'dig' ? !s.marks.has(i) : tool === 'farm' ? !s.farms.has(i) : tool === 'store' ? !s.stores.has(i) : true;
  return { tool, crop, on, last: -1, undo: [] };
}

/** Paints one cell. 'same' means the finger hasn't left the last cell; false means nothing could happen there. */
export function strokeCell(s: HollowState, k: Stroke, x: number, y: number): boolean | 'same' {
  if (!inside(x, y)) return false;
  const i = idx(x, y);
  if (k.last === i) return 'same';
  k.last = i;
  const back = keep(s, x, y);
  const ok = k.tool === 'dig' ? paintDig(s, x, y, k.on) : k.tool === 'farm' ? paintFarm(s, x, y, k.on, k.crop) : k.tool === 'store' ? paintStore(s, x, y, k.on) : !!paintTidy(s, x, y);
  if (ok) k.undo.push(back);
  return ok;
}

/** Puts back everything this stroke changed (it turned out to be a pinch). */
export function undoStroke(k: Stroke): void {
  while (k.undo.length) k.undo.pop()!();
  k.last = -1;
}

/** Remembers a cell's plans, so a growing farm or a waiting bed comes back just as it was. */
function keep(s: HollowState, x: number, y: number): () => void {
  const i = idx(x, y);
  const mark = s.marks.has(i), store = s.stores.has(i), tidy = s.tidy.has(i), farm = s.farms.get(i);
  const sites = s.buildings.filter((b) => b.y === y && x >= b.x && x < b.x + wideOf(b.kind) && !b.built);
  const set = (all: Set<number>, on: boolean) => { if (on) all.add(i); else all.delete(i); };
  return () => {
    set(s.marks, mark); set(s.stores, store); set(s.tidy, tidy);
    if (farm) s.farms.set(i, farm); else s.farms.delete(i);
    for (const site of sites) if (!s.buildings.includes(site)) {
      s.buildings.push(site);
      // Its wood was handed back when it was swept away
      if (site.paid) for (const [r, n] of Object.entries(building(site.kind).cost)) s.inv[r as keyof typeof s.inv] -= n;
    }
  };
}

/** A room or building waiting for the tick. x, y is its bottom left cell. */
export interface Pending { x: number; y: number }
export type Placing = { tool: 'build'; id: BuildingKind } | { tool: 'room'; id: TemplateId };

export function sizeOf(p: Placing): { w: number; h: number } {
  if (p.tool === 'build') return { w: wideOf(p.id), h: 1 };
  const t = TEMPLATES.find((q) => q.id === p.id)!;
  return { w: t.w, h: t.h };
}
export const fits = (s: HollowState, p: Placing, at: Pending) => (p.tool === 'room' ? canStamp(s, p.id, at.x, at.y) : canPlace(s, p.id, at.x, at.y));
/** Keeps the whole preview on the hill. */
export function keepIn(p: Placing, x: number, y: number): Pending {
  const { w, h } = sizeOf(p);
  return { x: Math.min(W - w, Math.max(0, x)), y: Math.min(H - 1, Math.max(h - 1, y)) };
}
/** Is this cell on the preview? */
export const onPreview = (p: Placing, at: Pending, x: number, y: number) => { const { w, h } = sizeOf(p); return x >= at.x && x < at.x + w && y <= at.y && y > at.y - h; };
