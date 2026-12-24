/**
 * The track: toy-set pieces placed on a grid, joined into a track graph.
 *
 * Every piece is drawn heading east from (0,0) and is then turned and moved
 * into place. Each path through a piece is a cubic Bezier (a straight is a
 * flat one), measured by arc length, so trains move along it by distance.
 * One grid cell is one unit of distance.
 *
 * Pure TypeScript: no Three.js, no DOM. The same code runs in the browser
 * and on the home server.
 */

export type PieceKind =
  | 'straight' | 'curve_l' | 'curve_r' | 'bend_l' | 'bend_r'
  | 'points_l' | 'points_r' | 'buffer' | 'slope_up' | 'slope_down';

export type Feature = 'tunnel' | 'viaduct' | 'level_crossing' | 'bridge';

export interface Placement {
  piece: PieceKind;
  at: [number, number];
  turn: 0 | 90 | 180 | 270;
  height?: number;
  feature?: Feature;
}

export interface Vec { x: number; y: number }

/** One path through a piece, in the piece's own frame. */
interface LocalPath { p: [Vec, Vec, Vec, Vec]; rise: number }

const K = 0.5522847498; // a quarter circle as a cubic Bezier
const v = (x: number, y: number): Vec => ({ x, y });
const line = (x: number, y: number, rise = 0): LocalPath => ({ p: [v(0, 0), v(x / 3, y / 3), v((2 * x) / 3, (2 * y) / 3), v(x, y)], rise });
const quarter = (r: number, side: 1 | -1): LocalPath => ({ p: [v(0, 0), v(r * K, 0), v(r, side * (r - r * K)), v(r, side * r)], rise: 0 });
const sBend = (side: 1 | -1): LocalPath => ({ p: [v(0, 0), v(1, 0), v(1, side), v(2, side)], rise: 0 });

/** Paths through each piece. Path 0 is the main (straight-on) way; path 1 is the turnout of points. */
export const PIECES: Record<PieceKind, LocalPath[]> = {
  straight: [line(1, 0)],
  curve_l: [quarter(1, 1)],
  curve_r: [quarter(1, -1)],
  bend_l: [quarter(2, 1)],
  bend_r: [quarter(2, -1)],
  points_l: [line(2, 0), sBend(1)],
  points_r: [line(2, 0), sBend(-1)],
  buffer: [line(0.5, 0)],
  slope_up: [line(2, 0, 1)],
  slope_down: [line(2, 0, -1)],
};

/** Where the main path leaves a piece, in its own frame, and the heading change (degrees). */
export function pieceExit(kind: PieceKind, path = 0): { at: Vec; turn: number; rise: number } {
  const lp = PIECES[kind][path];
  const [, , c, d] = lp.p;
  const turn = Math.round((Math.atan2(d.y - c.y, d.x - c.x) * 180) / Math.PI);
  return { at: d, turn: ((turn % 360) + 360) % 360, rise: lp.rise };
}

export function rotate(p: Vec, turn: number): Vec {
  switch (((turn % 360) + 360) % 360) {
    case 90: return v(-p.y, p.x);
    case 180: return v(-p.x, -p.y);
    case 270: return v(p.y, -p.x);
    default: return v(p.x, p.y);
  }
}

// ---------------------------------------------------------------- the graph

export interface EndRef { edge: number; end: 0 | 1 }

export interface Edge {
  id: number;
  piece: number;
  /** 0: main path, 1: turnout. */
  path: number;
  p: [Vec, Vec, Vec, Vec];
  z0: number;
  z1: number;
  len: number;
  /** Cumulative length at even steps of t, for distance lookups. */
  lut: number[];
  nodes: [number, number];
  block: number;
  /** Speed limit in train numbers, if there is a sign. */
  limit?: number;
  feature?: Feature;
}

export interface PointsInfo { toe: EndRef; legs: [EndRef, EndRef]; set: 0 | 1 }

export interface Node {
  id: number;
  x: number;
  y: number;
  z: number;
  ends: EndRef[];
  points?: PointsInfo;
  signal?: boolean;
}

export interface Track {
  edges: Edge[];
  nodes: Node[];
  /** Edge ids made from each placement. */
  pieceEdges: number[][];
  blockCount: number;
  /** Problems found while joining the pieces (empty for a good layout). */
  problems: string[];
}

const STEPS = 32;

function bez(p: [Vec, Vec, Vec, Vec], t: number): Vec {
  const u = 1 - t;
  const a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
  return v(a * p[0].x + b * p[1].x + c * p[2].x + d * p[3].x, a * p[0].y + b * p[1].y + c * p[2].y + d * p[3].y);
}

function bezTangent(p: [Vec, Vec, Vec, Vec], t: number): Vec {
  const u = 1 - t;
  const x = 3 * u * u * (p[1].x - p[0].x) + 6 * u * t * (p[2].x - p[1].x) + 3 * t * t * (p[3].x - p[2].x);
  const y = 3 * u * u * (p[1].y - p[0].y) + 6 * u * t * (p[2].y - p[1].y) + 3 * t * t * (p[3].y - p[2].y);
  const l = Math.sqrt(x * x + y * y) || 1;
  return v(x / l, y / l);
}

const key = (p: Vec, z: number) => `${Math.round(p.x * 1000)},${Math.round(p.y * 1000)},${Math.round(z * 1000)}`;

/** The heading into an edge from one of its ends. */
export function intoHeading(e: Edge, end: 0 | 1): Vec {
  const t = bezTangent(e.p, end === 0 ? 0 : 1);
  return end === 0 ? t : v(-t.x, -t.y);
}

export function buildTrack(layout: Placement[], signals: [number, number][] = []): Track {
  const edges: Edge[] = [];
  const nodes: Node[] = [];
  const byKey = new Map<string, number>();
  const problems: string[] = [];
  const pieceEdges: number[][] = [];
  const nodeAt = (p: Vec, z: number) => {
    const k = key(p, z);
    let id = byKey.get(k);
    if (id === undefined) {
      id = nodes.length;
      byKey.set(k, id);
      nodes.push({ id, x: Math.round(p.x * 1000) / 1000, y: Math.round(p.y * 1000) / 1000, z, ends: [] });
    }
    return id;
  };

  layout.forEach((pl, i) => {
    const local = PIECES[pl.piece];
    if (!local) { problems.push(`piece ${i}: unknown piece "${pl.piece}"`); pieceEdges.push([]); return; }
    const ids: number[] = [];
    local.forEach((lp, pathIdx) => {
      const p = lp.p.map((q) => { const r = rotate(q, pl.turn); return v(r.x + pl.at[0], r.y + pl.at[1]); }) as [Vec, Vec, Vec, Vec];
      const lut = [0];
      let prev = p[0];
      for (let s = 1; s <= STEPS; s++) {
        const q = bez(p, s / STEPS);
        lut.push(lut[s - 1] + Math.hypot(q.x - prev.x, q.y - prev.y));
        prev = q;
      }
      const z0 = pl.height ?? 0;
      const e: Edge = {
        id: edges.length, piece: i, path: pathIdx, p, z0, z1: z0 + lp.rise, len: lut[STEPS], lut,
        nodes: [0, 0], block: -1, feature: pl.feature,
      };
      e.nodes = [nodeAt(p[0], e.z0), nodeAt(p[3], e.z1)];
      nodes[e.nodes[0]].ends.push({ edge: e.id, end: 0 });
      nodes[e.nodes[1]].ends.push({ edge: e.id, end: 1 });
      edges.push(e);
      ids.push(e.id);
    });
    pieceEdges.push(ids);
  });

  const dot = (a: Vec, b: Vec) => a.x * b.x + a.y * b.y;
  for (const n of nodes) {
    const hs = n.ends.map((r) => intoHeading(edges[r.edge], r.end));
    const where = `node at (${n.x}, ${n.y})`;
    if (n.ends.length === 1) {
      const e = edges[n.ends[0].edge];
      if (layout[e.piece].piece !== 'buffer' || n.ends[0].end !== 1) problems.push(`${where}: track ends without a buffer stop`);
    } else if (n.ends.length === 2) {
      if (dot(hs[0], hs[1]) > -0.99) problems.push(`${where}: pieces meet at an angle`);
    } else if (n.ends.length === 3) {
      let found = false;
      for (let a = 0; a < 3 && !found; a++) {
        const [b, c] = [0, 1, 2].filter((x) => x !== a);
        if (dot(hs[b], hs[c]) > 0.99 && dot(hs[a], hs[b]) < -0.99) {
          const lb = n.ends[b], lc = n.ends[c];
          const legs: [EndRef, EndRef] = edges[lb.edge].path === 0 ? [lb, lc] : [lc, lb];
          if (edges[legs[0].edge].piece !== edges[legs[1].edge].piece) { problems.push(`${where}: three tracks meet outside a points piece`); break; }
          n.points = { toe: n.ends[a], legs, set: 0 };
          found = true;
        }
      }
      if (!found) problems.push(`${where}: three tracks meet but not as points`);
    } else {
      problems.push(`${where}: ${n.ends.length} track ends meet in one place`);
    }
  }

  // Signals sit at plain joins and split the line into blocks.
  for (const [x, y] of signals) {
    const n = nodes.find((m) => Math.abs(m.x - x) < 1e-3 && Math.abs(m.y - y) < 1e-3);
    if (!n) { problems.push(`signal at (${x}, ${y}): no track there`); continue; }
    if (n.ends.length !== 2) { problems.push(`signal at (${x}, ${y}): signals go on plain track, not on points or ends`); continue; }
    n.signal = true;
  }
  const parent = edges.map((e) => e.id);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  for (const n of nodes) {
    if (n.signal) continue;
    for (let i = 1; i < n.ends.length; i++) parent[find(n.ends[i].edge)] = find(n.ends[0].edge);
  }
  const blockOf = new Map<number, number>();
  for (const e of edges) {
    const r = find(e.id);
    if (!blockOf.has(r)) blockOf.set(r, blockOf.size);
    e.block = blockOf.get(r)!;
  }

  return { edges, nodes, pieceEdges, blockCount: blockOf.size, problems };
}

// ---------------------------------------------------------------- moving along it

/** A direction of travel on an edge: +1 from end 0 to end 1, -1 the other way. */
export interface Step { edge: number; dir: 1 | -1 }

/** The node a step runs into, and the end it arrives by. */
export function exitOf(t: Track, s: Step): { node: Node; arrive: EndRef } {
  const end: 0 | 1 = s.dir > 0 ? 1 : 0;
  return { node: t.nodes[t.edges[s.edge].nodes[end]], arrive: { edge: s.edge, end } };
}

const leave = (r: EndRef): Step => ({ edge: r.edge, dir: r.end === 0 ? 1 : -1 });
const same = (a: EndRef, b: EndRef) => a.edge === b.edge && a.end === b.end;

/** Where the train goes next with the points as they are set, or null at a buffer stop. */
export function nextStep(t: Track, s: Step): Step | null {
  const { node, arrive } = exitOf(t, s);
  if (node.points) {
    const pt = node.points;
    if (same(arrive, pt.toe)) return leave(pt.legs[pt.set]);
    return leave(pt.toe);
  }
  const other = node.ends.find((r) => !same(r, arrive));
  return other ? leave(other) : null;
}

/** Every way the train could go next (both ways at facing points), for route finding. */
export function nextSteps(t: Track, s: Step): { step: Step; points?: { node: number; set: 0 | 1 } }[] {
  const { node, arrive } = exitOf(t, s);
  if (node.points) {
    const pt = node.points;
    if (same(arrive, pt.toe)) return [0, 1].map((k) => ({ step: leave(pt.legs[k]), points: { node: node.id, set: k as 0 | 1 } }));
    const k: 0 | 1 = same(arrive, pt.legs[0]) ? 0 : 1;
    return [{ step: leave(pt.toe), points: { node: node.id, set: k } }];
  }
  const other = node.ends.find((r) => !same(r, arrive));
  return other ? [{ step: leave(other) }] : [];
}

export type Turn = 'left' | 'straight' | 'right';

/** Which way each leg of a set of points goes, seen by a driver coming up to them. */
export function legTurn(t: Track, pt: PointsInfo, set: 0 | 1): Turn {
  const side = (leg: EndRef) => {
    const e = t.edges[leg.edge], into = intoHeading(e, leg.end);
    const from = t.nodes[e.nodes[leg.end]], to = t.nodes[e.nodes[leg.end ? 0 : 1]];
    return into.x * (to.y - from.y) - into.y * (to.x - from.x);
  };
  const s = side(pt.legs[set]);
  return Math.abs(s) < 0.2 ? 'straight' : s > 0 ? 'left' : 'right';
}

/** The same edge, travelled the other way. */
export const flip = (s: Step): Step => ({ edge: s.edge, dir: (s.dir > 0 ? -1 : 1) as 1 | -1 });

/** Position and heading at a distance along an edge (from end 0). */
export function pointOn(t: Track, edge: number, s: number): { x: number; y: number; z: number; heading: number } {
  const e = t.edges[edge];
  const d = Math.max(0, Math.min(e.len, s));
  let lo = 0, hi = STEPS;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (e.lut[mid] <= d) lo = mid; else hi = mid; }
  const span = e.lut[hi] - e.lut[lo] || 1;
  const tt = (lo + (d - e.lut[lo]) / span) / STEPS;
  const p = bez(e.p, tt);
  const h = bezTangent(e.p, tt);
  return { x: p.x, y: p.y, z: e.z0 + (e.z1 - e.z0) * (d / e.len), heading: Math.atan2(h.y, h.x) };
}

/** Distance from end 0, for a progress along a step. */
export const sOf = (t: Track, step: Step, progress: number) => (step.dir > 0 ? progress : t.edges[step.edge].len - progress);
