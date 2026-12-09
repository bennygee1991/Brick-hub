/**
 * Signals and blocks. The line is cut into blocks at the signals. A train
 * may only be in blocks it holds, and only one train can hold a block, so
 * two trains can never meet: no crashes, ever. Points can only be switched
 * when nobody holds their block.
 */
import { exitOf, nextStep, type Track } from './track';
import type { Train } from './train';

export interface Blocks {
  /** Which train holds each block, or -1. */
  holder: number[];
}

export const newBlocks = (t: Track): Blocks => ({ holder: new Array(t.blockCount).fill(-1) });

export function blocksUnder(t: Track, tr: Train): number[] {
  const out: number[] = [];
  for (const s of tr.trail) {
    const b = t.edges[s.edge].block;
    if (!out.includes(b)) out.push(b);
  }
  return out;
}

/** Take every block in the list for this train, or none of them. */
export function reserve(b: Blocks, tr: Train, blocks: number[]): boolean {
  if (blocks.some((k) => b.holder[k] !== -1 && b.holder[k] !== tr.id)) return false;
  for (const k of blocks) {
    if (b.holder[k] === -1) { b.holder[k] = tr.id; tr.held.push(k); }
  }
  return true;
}

/** Give back blocks the train has been through and left. */
export function releaseBehind(t: Track, b: Blocks, tr: Train) {
  const under = blocksUnder(t, tr);
  for (const k of under) if (!tr.entered.includes(k)) tr.entered.push(k);
  const keep: number[] = [];
  for (const k of tr.held) {
    if (tr.entered.includes(k) && !under.includes(k)) b.holder[k] = -1;
    else keep.push(k);
  }
  tr.held = keep;
  tr.entered = tr.entered.filter((k) => keep.includes(k));
}

/** Give back blocks the train holds but hasn't entered (when it gets a new route). */
export function releaseAhead(t: Track, b: Blocks, tr: Train, except: number[] = []) {
  const under = blocksUnder(t, tr);
  tr.held = tr.held.filter((k) => {
    if (under.includes(k) || except.includes(k)) return true;
    b.holder[k] = -1;
    return false;
  });
  tr.entered = tr.entered.filter((k) => tr.held.includes(k));
}

export interface Authority {
  /** How far the front of the train may go. */
  dist: number;
  /** What stops it there: a red signal, a buffer stop, or nothing in sight. */
  until: 'signal' | 'buffer' | 'clear';
  /** The signal node, and the block beyond it. */
  node?: number;
  nextBlock?: number;
}

/** Look along the line ahead (as the points are set) for the first block this train doesn't hold. */
export function authority(t: Track, tr: Train, lookahead: number): Authority {
  let step = tr.trail[tr.trail.length - 1];
  let dist = t.edges[step.edge].len - tr.head;
  for (;;) {
    const n = nextStep(t, step);
    if (!n) return { dist, until: 'buffer' };
    const blk = t.edges[n.edge].block;
    if (!tr.held.includes(blk)) {
      const { node } = exitOf(t, step);
      return { dist, until: 'signal', node: node.id, nextBlock: blk };
    }
    if (dist > lookahead) return { dist, until: 'clear' };
    step = n;
    dist += t.edges[step.edge].len;
  }
}

/** Points can be switched only when no train holds their block. */
export function canSwitch(t: Track, b: Blocks, node: number): boolean {
  const n = t.nodes[node];
  if (!n.points) return false;
  const edges = [n.points.toe.edge, n.points.legs[0].edge, n.points.legs[1].edge];
  return edges.every((e) => b.holder[t.edges[e].block] === -1);
}

/** Is a signal at this node green for a train coming the given way? (For drawing.) */
export function signalAspect(b: Blocks, nextBlock: number, trainId: number): 'green' | 'red' {
  return b.holder[nextBlock] === trainId ? 'green' : 'red';
}
