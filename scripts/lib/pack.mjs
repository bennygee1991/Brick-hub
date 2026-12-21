/** Fit rectangles into as small a square-ish sheet as will hold them (max-rects, best short side). */
export function pack(rects, { max = 2048, pad = 2 } = {}) {
  const items = rects.map((r, i) => ({ i, w: r.w + pad, h: r.h + pad })).sort((a, b) => Math.max(b.w, b.h) - Math.max(a.w, a.h) || b.w * b.h - a.w * a.h || a.i - b.i);
  const area = items.reduce((s, r) => s + r.w * r.h, 0);
  const sizes = [];
  for (let w = 64; w <= max; w += w < 512 ? 32 : 64) for (let h = 64; h <= max; h += h < 512 ? 32 : 64) if (w * h >= area && w <= h * 2 && h <= w * 2) sizes.push([w, h]);
  sizes.sort((a, b) => a[0] * a[1] - b[0] * b[1] || Math.abs(a[0] - a[1]) - Math.abs(b[0] - b[1]));
  for (const [W, H] of sizes) {
    const at = fit(items, W - pad, H - pad);
    if (at) return { w: W, h: H, at: at.map((p) => ({ x: p.x + pad, y: p.y + pad })) };
  }
  throw new Error(`These sprites do not fit in one ${max} x ${max} sheet: split the group in two`);
}

function fit(items, W, H) {
  let free = [{ x: 0, y: 0, w: W, h: H }];
  const out = [];
  for (const r of items) {
    let best = null, score = Infinity;
    for (const f of free) {
      if (r.w > f.w || r.h > f.h) continue;
      const s = Math.min(f.w - r.w, f.h - r.h);
      if (s < score || (s === score && (f.y < best.y || (f.y === best.y && f.x < best.x)))) { score = s; best = f; }
    }
    if (!best) return null;
    const p = { x: best.x, y: best.y, w: r.w, h: r.h };
    out[r.i] = p;
    const next = [];
    for (const f of free) {
      if (p.x >= f.x + f.w || p.x + p.w <= f.x || p.y >= f.y + f.h || p.y + p.h <= f.y) { next.push(f); continue; }
      if (p.x > f.x) next.push({ x: f.x, y: f.y, w: p.x - f.x, h: f.h });
      if (p.x + p.w < f.x + f.w) next.push({ x: p.x + p.w, y: f.y, w: f.x + f.w - p.x - p.w, h: f.h });
      if (p.y > f.y) next.push({ x: f.x, y: f.y, w: f.w, h: p.y - f.y });
      if (p.y + p.h < f.y + f.h) next.push({ x: f.x, y: p.y + p.h, w: f.w, h: f.y + f.h - p.y - p.h });
    }
    const inside = (a, b) => a.x >= b.x && a.y >= b.y && a.x + a.w <= b.x + b.w && a.y + a.h <= b.y + b.h;
    free = next.filter((a, i) => !next.some((b, j) => i !== j && inside(a, b) && (!inside(b, a) || j < i)));
  }
  return out;
}
