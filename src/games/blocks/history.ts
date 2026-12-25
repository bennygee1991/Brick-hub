/**
 * Undo: the last 30 things a child did, each with everything that came of it (sand that fell, water that ran in,
 * the other TNT it set off). Kept in memory only. Cells go back exactly as they were, except that a gem already
 * found is plain stone, so undoing can't find it twice.
 */
import { B, W, type World } from './world';

interface Was { i: number; cell: number; placed: number; wet: number; dry: number }
export const KEEP = 30;

export class History {
  private steps: Was[][] = [];
  private copy: Record<'cells' | 'placed' | 'wet' | 'dry', Uint8Array>;
  constructor(private w: World) { this.copy = this.snap(); }
  private snap() { const { cells, placed, wet, dry } = this.w; return { cells: cells.slice(), placed: placed.slice(), wet: wet.slice(), dry: dry.slice() }; }

  get size(): number { return this.steps.length; }

  /** The child does something new: a tap, a whole drag, or a TNT boom. */
  begin(): void {
    this.note();
    this.steps.push([]);
    if (this.steps.length > KEEP) this.steps.shift();
  }

  /** Puts down whatever has changed since the last time, as part of the newest step. */
  note(): void {
    const { cells, placed, wet, dry } = this.w, o = this.copy, step = this.steps.at(-1);
    for (let i = 0; i < cells.length; i++) {
      if (cells[i] === o.cells[i] && placed[i] === o.placed[i] && wet[i] === o.wet[i] && dry[i] === o.dry[i]) continue;
      step?.push({ i, cell: o.cells[i] === B.Gem ? B.Stone : o.cells[i], placed: o.placed[i], wet: o.wet[i], dry: o.dry[i] });
      o.cells[i] = cells[i]; o.placed[i] = placed[i]; o.wet[i] = wet[i]; o.dry[i] = dry[i];
    }
  }

  /** Puts the newest step back. Returns the cells that came back, or null if there was nothing to undo. */
  undo(): { x: number; y: number }[] | null {
    this.note();
    let step = this.steps.pop();
    // A tap that changed nothing isn't worth an undo
    while (step && !step.length) step = this.steps.pop();
    if (!step) return null;
    const w = this.w, seen = new Set<number>();
    for (const c of step.reverse()) { w.cells[c.i] = c.cell; w.placed[c.i] = c.placed; w.wet[c.i] = c.wet; w.dry[c.i] = c.dry; seen.add(c.i); }
    this.copy = this.snap();
    return [...seen].map((i) => ({ x: i % W, y: Math.floor(i / W) }));
  }

  /** Is there anything a tap on Undo would change? */
  get can(): boolean { return this.steps.some((s) => s.length > 0); }
}
