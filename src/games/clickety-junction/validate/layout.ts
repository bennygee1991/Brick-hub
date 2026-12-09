/**
 * Checks a region pack before anyone plays it (Night Shift runs this too):
 * every piece joins up, every stop can be reached from the home station,
 * signals split the line into sound blocks, and the numbers make sense.
 * Returns a list of problems in plain words; empty means it's good.
 */
import type { Region } from '../data/schema';
import { buildWorld } from '../core/sim';
import { flip, nextSteps, type Step } from '../core/track';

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
