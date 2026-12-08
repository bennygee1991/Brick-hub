/**
 * Can this level be finished? Starting from the start flag, try every kind
 * of jump with the real hero physics and see where the hero can stand and
 * what they can touch. Used by the tests (enemies are ignored; moving
 * ledges count as ledges all along their path).
 */
import { buildLevel, type LevelData, type LevelDef } from './levels';
import { isSolid, newHero, ROWS, SPRING_SPEED, stepHero, T, tileAt, touchingHazard, WREN_FEEL, type Feel, type Grid } from './physics';

export interface ReachResult {
  data: LevelData;
  stand: Set<number>;
  touched: Set<number>;
  reaches(x: number, y: number): boolean;
}

const key = (x: number, y: number) => y * 10000 + x;

export function checkerGrid(d: LevelData): Grid {
  const g: Grid = { w: d.grid.w, h: d.grid.h, t: d.grid.t.slice() };
  for (let i = 0; i < g.t.length; i++) if (g.t[i] === T.Hidden) g.t[i] = T.Empty;
  for (const p of d.platforms) {
    if (p.axis === 'h') for (let x = p.x; x < p.x + p.range + 3; x++) { if (tileAt(g, x, p.y) === T.Empty) g.t[p.y * g.w + x] = T.OneWay; }
    else for (let y = p.y - p.range; y <= p.y; y++) for (let x = p.x; x < p.x + 3; x++) if (tileAt(g, x, y) === T.Empty) g.t[y * g.w + x] = T.OneWay;
  }
  return g;
}

export function reach(def: LevelDef, feel: Feel = WREN_FEEL): ReachResult {
  const data = buildLevel(def);
  const g = checkerGrid(data);
  const ice = false;
  const stand = new Set<number>();
  const touched = new Set<number>();
  const springs = new Set(data.springs.map((s) => key(s.x, s.y)));
  const canStand = (x: number, y: number) => {
    const below = tileAt(g, x, y + 1);
    return y >= 1 && y < ROWS - 1 && !isSolid(tileAt(g, x, y)) && !isSolid(tileAt(g, x, y - 1)) && (isSolid(below) || below === T.OneWay)
      && tileAt(g, x, y) !== T.Thorn && tileAt(g, x, y) !== T.Water;
  };
  const queue: [number, number][] = [];
  const visit = (x: number, y: number) => {
    const k = key(x, y);
    if (stand.has(k) || !canStand(x, y)) return;
    stand.add(k);
    queue.push([x, y]);
  };
  visit(data.start.x, data.start.y);
  const DT = 1 / 60;
  const patterns: { dir: number; jump: number; run: boolean; release: number; delay: number }[] = [];
  for (const dir of [-1, 0, 1]) for (const jump of [0, 0.1, 0.22, 9]) for (const run of dir ? [false, true] : [false]) for (const release of dir ? [9, 0.3, 0.55] : [9]) for (const delay of dir && !run ? [0, 0.2, 0.4] : [0]) {
    if (!dir && !jump) continue;
    if (delay && release < 9) continue;
    patterns.push({ dir, jump, run, release, delay });
  }
  while (queue.length) {
    const [sx, sy] = queue.shift()!;
    touched.add(key(sx, sy)); touched.add(key(sx, sy - 1));
    // Walking along the ground
    for (const dx of [-1, 1]) if (!isSolid(tileAt(g, sx + dx, sy)) && !isSolid(tileAt(g, sx + dx, sy - 1))) visit(sx + dx, sy);
    const onSpring = springs.has(key(sx, sy));
    for (const p of patterns) {
      if (!p.jump && !onSpring && p.dir === 0) continue;
      if (!onSpring && p.delay > 0 && p.jump < 0.2) continue;
      const h = newHero(sx, sy);
      h.onGround = true;
      if (p.run) h.vx = p.dir * feel.maxRun;
      if (onSpring) { h.vy = -SPRING_SPEED; h.onGround = false; }
      let t = 0, left = false;
      for (let i = 0; i < 200; i++) {
        const jumpHeld = t < p.jump;
        stepHero(h, { x: t < p.release && t >= p.delay ? p.dir : 0, jumpHeld, jumpPressed: i === 0 && p.jump > 0 && !onSpring }, g, DT, { feel, canGlide: false, ice });
        t += DT;
        if (h.y > ROWS + 1) break;
        if (touchingHazard(h, g)) break;
        const cx = Math.floor(h.x + h.w / 2);
        for (let yy = Math.floor(h.y); yy <= Math.floor(h.y + h.h - 0.01); yy++) for (const xx of [Math.floor(h.x), Math.floor(h.x + h.w - 0.01)]) touched.add(key(xx, yy));
        if (!h.onGround) left = true;
        if (h.onGround && (left || i > 2)) {
          visit(cx, Math.round(h.y + h.h) - 1);
          if (!left) break;
          break;
        }
      }
    }
  }
  return { data, stand, touched, reaches: (x, y) => touched.has(key(x, y)) };
}
