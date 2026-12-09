/**
 * Checks a region pack before anyone plays it (Night Shift runs this too):
 * every piece joins up, every stop can be reached from the home station,
 * signals split the line into sound blocks, and the numbers make sense.
 * Returns a list of problems in plain words; empty means it's good.
 */
import type { Region } from '../data/schema';
import { buildWorld } from '../core/sim';
import { flip, nextSteps, pointOn, type Step } from '../core/track';

/** How much room each kind of scenery needs from the middle of the track. */
const PROP_CLEARANCE: Record<string, number> = {
  station: 1.3, brick_station: 1.0, signal_box: 0.8, shed: 1.2, turntable: 1.0, barn: 1.0, cows: 1.2, orchard: 1.2,
  milk_stand: 0.6, cottage: 0.8, market: 1.0, windmill: 0.8, mill: 0.9, rocks: 1.0, crane: 0.7, woods: 0, bench: 0.5,
  lamp: 0.4, tractor: 0.5, stall: 0.7, waiting_room: 0.9,
  // The stone bridge goes over the river, not the line.
  stone_bridge: 1.0,
  // A footbridge goes over the line.
  footbridge: 0,
};

/** Scenery must stay off the line (trains must never drive through a barn). */
export function checkScenery(region: Region): string[] {
  const sc = region.scenery;
  if (!sc) return [];
  const t = buildWorld(region).track;
  const pts: { x: number; y: number }[] = [];
  for (const e of t.edges) for (let i = 0; i <= 8; i++) pts.push(pointOn(t, e.id, (e.len * i) / 8));
  const problems: string[] = [];
  sc.props.forEach((p, i) => {
    const need = PROP_CLEARANCE[p.kind] ?? 0.8;
    const d = Math.min(...pts.map((q) => Math.hypot(q.x - p.at[0], q.y - p.at[1])));
    if (d < need) problems.push(`scenery ${i} (${p.kind}) is ${d.toFixed(2)} from the track; it needs ${need}`);
  });
  for (const p of sc.ponds) {
    const d = Math.min(...pts.map((q) => Math.hypot(q.x - p.at[0], q.y - p.at[1])));
    if (d < p.r + 0.6) problems.push(`a pond at (${p.at}) is too close to the track`);
  }
  return problems;
}

export function checkRegion(region: Region): string[] {
  const problems: string[] = [];
  const { layout, stops } = region;
  const world = buildWorld(region);
  const t = world.track;
  problems.push(...t.problems);

  const n = layout.pieces.length;
  layout.limits.forEach((z, i) => z.pieces.forEach((p) => { if (p >= n) problems.push(`speed sign ${i}: no piece ${p}`); }));

  const ids = new Set<string>();
  for (const st of stops.stops) {
    if (ids.has(st.id)) problems.push(`stop "${st.id}" is listed twice`);
    ids.add(st.id);
    const nums = new Set<number>();
    for (const p of st.platforms) {
      if (nums.has(p.number)) problems.push(`${st.name}: two platforms numbered ${p.number}`);
      nums.add(p.number);
      const pl = layout.pieces[p.piece];
      if (!pl) { problems.push(`${st.name} platform ${p.number}: no piece ${p.piece}`); continue; }
      if (pl.piece !== 'straight') problems.push(`${st.name} platform ${p.number}: the star must be on a straight piece`);
    }
  }
  if (!ids.has(stops.home)) problems.push(`home station "${stops.home}" is not a stop`);
  if (problems.length) return problems;

  // Platforms of one station must be in different blocks, so trains can pass there.
  for (const st of stops.stops) {
    const blocks = world.platforms.filter((p) => p.stop === st.id).map((p) => t.edges[p.edge].block);
    if (new Set(blocks).size !== blocks.length) problems.push(`${st.name}: two platforms share one block, so trains can't pass there`);
  }

  // A layout with points must have signals, or only one train could ever run.
  if (t.blockCount < 2) problems.push('the whole line is one block: add signals');

  // Every stop reachable from home. A train may turn round at any platform.
  const platformEdges = new Set(world.platforms.map((p) => p.edge));
  const home = world.platforms.find((p) => p.stop === stops.home)!;
  const key = (s: Step) => `${s.edge}:${s.dir}`;
  const seen = new Set<string>();
  const queue: Step[] = [{ edge: home.edge, dir: 1 }, { edge: home.edge, dir: -1 }];
  while (queue.length) {
    const s = queue.shift()!;
    if (seen.has(key(s))) continue;
    seen.add(key(s));
    for (const nx of nextSteps(t, s)) queue.push(nx.step);
    if (platformEdges.has(s.edge)) queue.push(flip(s));
  }
  for (const p of world.platforms) {
    if (!seen.has(key({ edge: p.edge, dir: 1 })) && !seen.has(key({ edge: p.edge, dir: -1 }))) {
      const st = stops.stops.find((x) => x.id === p.stop)!;
      problems.push(`${st.name} platform ${p.number} can't be reached from ${stops.home}`);
    }
  }
  return problems;
}
