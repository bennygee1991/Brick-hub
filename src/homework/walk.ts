/**
 * Walking about a room: walls, things in the way, and a way round them to
 * wherever was tapped. No pictures and no three.js, so it is easy to test.
 */
export interface Pt { x: number; z: number }
export interface Block { x0: number; x1: number; z0: number; z1: number }
export interface Ground {
  bounds: Block;
  /** A round room instead of a square one: stay this close to the middle. */
  round?: number;
  blocks: Block[];
  /** How wide the walker is. */
  r?: number;
}

export function walker(g: Ground) {
  const R = g.r ?? 0.42, b = g.bounds;
  const blocked = (x: number, z: number, pad = R) => x < b.x0 || x > b.x1 || z < b.z0 || z > b.z1 || (g.round !== undefined && Math.hypot(x, z) > g.round)
    || g.blocks.some((k) => x > k.x0 - pad && x < k.x1 + pad && z > k.z0 - pad && z < k.z1 + pad);
  /** Pushes a walker back out of anything solid. */
  const collide = (p: Pt) => {
    for (const k of g.blocks) {
      if (p.x > k.x0 - R && p.x < k.x1 + R && p.z > k.z0 - R && p.z < k.z1 + R) {
        const l = p.x - (k.x0 - R), r = k.x1 + R - p.x, n = p.z - (k.z0 - R), s = k.z1 + R - p.z, m = Math.min(l, r, n, s);
        if (m === l) p.x = k.x0 - R; else if (m === r) p.x = k.x1 + R; else if (m === n) p.z = k.z0 - R; else p.z = k.z1 + R;
      }
    }
    p.x = Math.max(b.x0, Math.min(b.x1, p.x)); p.z = Math.max(b.z0, Math.min(b.z1, p.z));
    if (g.round !== undefined) { const d = Math.hypot(p.x, p.z); if (d > g.round) { p.x *= g.round / d; p.z *= g.round / d; } }
  };
  /** The corners to turn at on the way from one place to another. */
  const route = (from: Pt, to: Pt): Pt[] => {
    const C = 0.4, nx = Math.ceil((b.x1 - b.x0) / C) + 1, nz = Math.ceil((b.z1 - b.z0) / C) + 1;
    const cell = (v: Pt) => [Math.max(0, Math.min(nx - 1, Math.round((v.x - b.x0) / C))), Math.max(0, Math.min(nz - 1, Math.round((v.z - b.z0) / C)))];
    const at = (cx: number, cz: number): Pt => ({ x: b.x0 + cx * C, z: b.z0 + cz * C });
    const free = (cx: number, cz: number) => { if (cx < 0 || cz < 0 || cx >= nx || cz >= nz) return false; const p = at(cx, cz); return !blocked(p.x, p.z, R + 0.05); };
    const [sx, sz] = cell(from), [gx, gz] = cell(to);
    const prev = new Int32Array(nx * nz).fill(-2), q = [sx + sz * nx];
    prev[q[0]] = -1;
    let end = -1, near = q[0], nearD = Infinity;
    for (let i = 0; i < q.length; i++) {
      const cc = q[i], cx = cc % nx, cz = (cc / nx) | 0, d = Math.hypot(cx - gx, cz - gz);
      if (d < nearD) { nearD = d; near = cc; }
      if (!d) { end = cc; break; }
      for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const ax = cx + dx, az = cz + dz, n = ax + az * nx;
        if (!free(ax, az) || prev[n] !== -2 || (dx && dz && (!free(ax, cz) || !free(cx, az)))) continue;
        prev[n] = cc; q.push(n);
      }
    }
    // Somewhere that can't be stood on: as near to it as can be
    const reach = end >= 0;
    if (!reach) end = near;
    const cells: Pt[] = [];
    for (let cc = end; cc >= 0; cc = prev[cc]) cells.unshift(at(cc % nx, (cc / nx) | 0));
    if (reach && !blocked(to.x, to.z, R - 0.05)) cells[cells.length - 1] = { x: to.x, z: to.z };
    const clear = (a: Pt, c: Pt) => { const n = Math.ceil(Math.hypot(a.x - c.x, a.z - c.z) / 0.15); for (let k = 1; k < n; k++) if (blocked(a.x + ((c.x - a.x) * k) / n, a.z + ((c.z - a.z) * k) / n, R - 0.02)) return false; return true; };
    const out: Pt[] = [];
    let here = from, k = 0;
    while (k < cells.length) { let far = k; for (let j = cells.length - 1; j > k; j--) if (clear(here, cells[j])) { far = j; break; } out.push(cells[far]); here = cells[far]; k = far + 1; }
    return out;
  };
  return { blocked, collide, route };
}
