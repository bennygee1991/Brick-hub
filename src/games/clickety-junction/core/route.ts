/**
 * Route finding: the shortest way along the track from where a train is to
 * a place, with the points it needs and the blocks it passes through. A
 * route may start by reversing (at a platform) but never reverses part way.
 */
import { flip, nextSteps, type Step, type Track } from './track';
import { tailProgress, type Train } from './train';

export interface Route {
  reverse: boolean;
  steps: Step[];
  points: { node: number; set: 0 | 1 }[];
  blocks: number[];
  dist: number;
}

const stateKey = (s: Step) => s.edge * 2 + (s.dir > 0 ? 1 : 0);

function search(t: Track, front: Step, head: number, target: { edge: number; s: number }, avoid?: Set<number>): { steps: Step[]; points: Route['points']; dist: number } | null {
  const starP = (s: Step) => (s.dir > 0 ? target.s : t.edges[s.edge].len - target.s);
  if (front.edge === target.edge && starP(front) >= head - 1e-9) return { steps: [front], points: [], dist: starP(front) - head };
  const startLeft = t.edges[front.edge].len - head;
  // Dijkstra over (edge, direction); the graph is small, so a plain scan is fine and stays deterministic.
  const dist = new Map<number, number>();
  const prev = new Map<number, { from: number; step: Step; points?: { node: number; set: 0 | 1 } }>();
  const open: { key: number; step: Step; d: number }[] = [{ key: stateKey(front), step: front, d: 0 }];
  dist.set(stateKey(front), 0);
  const done = new Set<number>();
  let best: { key: number; d: number } | null = null;
  while (open.length) {
    let bi = 0;
    for (let i = 1; i < open.length; i++) if (open[i].d < open[bi].d) bi = i;
    const cur = open.splice(bi, 1)[0];
    if (done.has(cur.key)) continue;
    done.add(cur.key);
    if (best && cur.d >= best.d) break;
    const travelled = cur.key === stateKey(front) ? startLeft : cur.d + t.edges[cur.step.edge].len;
    for (const nx of nextSteps(t, cur.step)) {
      if (avoid?.has(t.edges[nx.step.edge].block)) continue;
      const k = stateKey(nx.step);
      if (nx.step.edge === target.edge) {
        const d = travelled + starP(nx.step);
        if (!best || d < best.d) { best = { key: k, d }; prev.set(k, { from: cur.key, step: nx.step, points: nx.points }); }
        continue;
      }
      if (!dist.has(k) || travelled < dist.get(k)!) {
        dist.set(k, travelled);
        prev.set(k, { from: cur.key, step: nx.step, points: nx.points });
        open.push({ key: k, step: nx.step, d: travelled });
      }
    }
  }
  if (!best) return null;
  const steps: Step[] = [];
  const points: Route['points'] = [];
  let k = best.key;
  while (k !== stateKey(front)) {
    const p = prev.get(k)!;
    steps.unshift(p.step);
    if (p.points) points.unshift(p.points);
    k = p.from;
  }
  steps.unshift(front);
  return { steps, points, dist: best.d };
}

/**
 * The best route for a train to a place, going ahead or (if allowed)
 * reversing first. `avoid` lists blocks it must not pass through (ones other
 * trains hold), so the signaller can send it round another way.
 */
export function findRoute(t: Track, tr: Train, target: { edge: number; s: number }, allowReverse: boolean, avoid?: Set<number>): Route | null {
  const options: Route[] = [];
  const ahead = search(t, tr.trail[tr.trail.length - 1], tr.head, target, avoid);
  if (ahead) options.push({ reverse: false, ...ahead, blocks: [] });
  if (allowReverse) {
    const front = flip(tr.trail[0]);
    const head = t.edges[front.edge].len - tailProgress(t, tr);
    const back = search(t, front, head, target, avoid);
    if (back) options.push({ reverse: true, ...back, blocks: [] });
  }
  options.sort((a, b) => a.dist - b.dist);
  for (const r of options) {
    // One route can't need the same points both ways.
    const seen = new Map<number, number>();
    if (r.points.some((p) => (seen.has(p.node) && seen.get(p.node) !== p.set) || (seen.set(p.node, p.set), false))) continue;
    const blocks: number[] = [];
    for (const s of [...tr.trail, ...r.steps]) {
      const b = t.edges[s.edge].block;
      if (!blocks.includes(b)) blocks.push(b);
    }
    r.blocks = blocks;
    return r;
  }
  return null;
}
