/**
 * A little "pen" for writing track layouts piece by piece, the way you'd lay
 * a toy train set: put a piece down, move to its far end, put the next one.
 * Used to author region layouts (and later a build-your-own-track mode);
 * the game itself only reads the finished list of placed pieces.
 */
import { pieceExit, rotate, type Feature, type PieceKind, type Placement } from '../core/track';

export interface Pen { x: number; y: number; turn: number; z: number }

export class Layout {
  pieces: Placement[] = [];
  /** Named piece indices, for stops and signs. */
  marks: Record<string, number> = {};

  /** Put a piece at the pen and move to its main exit. Returns the turnout's exit for points. */
  put(pen: Pen, piece: PieceKind, opts: { feature?: Feature; mark?: string } = {}): Pen | null {
    const turn = (((pen.turn % 360) + 360) % 360) as Placement['turn'];
    const pl: Placement = { piece, at: [pen.x, pen.y], turn };
    if (pen.z) pl.height = pen.z;
    if (opts.feature) pl.feature = opts.feature;
    if (opts.mark) this.marks[opts.mark] = this.pieces.length;
    this.pieces.push(pl);
    const branch = piece.startsWith('points') ? this.exit(pen, piece, 1) : null;
    Object.assign(pen, this.exit(pen, piece, 0));
    return branch;
  }

  /** Several straights in a row; the marks name them in order. */
  straights(pen: Pen, n: number, opts: { feature?: Feature; marks?: (string | undefined)[] } = {}) {
    for (let i = 0; i < n; i++) this.put(pen, 'straight', { feature: opts.feature, mark: opts.marks?.[i] });
  }

  /**
   * Join a second track back in: points laid backwards, so their toe is two
   * cells ahead. `side` is where the other track runs, seen from the pen.
   */
  merge(pen: Pen, side: 'left' | 'right', mark?: string) {
    const fwd = rotate({ x: 2, y: 0 }, pen.turn);
    const at = { x: pen.x + fwd.x, y: pen.y + fwd.y, turn: pen.turn + 180, z: pen.z };
    // From the toe, looking back at the pen, left and right swap over.
    this.put({ ...at }, side === 'right' ? 'points_l' : 'points_r', { mark });
    pen.x = at.x; pen.y = at.y;
  }

  private exit(pen: Pen, piece: PieceKind, path: number): Pen {
    const ex = pieceExit(piece, path);
    const r = rotate(ex.at, pen.turn);
    return { x: pen.x + r.x, y: pen.y + r.y, turn: (pen.turn + ex.turn) % 360, z: pen.z + ex.rise };
  }
}
