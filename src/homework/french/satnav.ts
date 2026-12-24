/**
 * The station map, like a satnav: the walker always faces up and the map turns
 * under them, so "à gauche" is always the left-hand road. Only the road already
 * walked and the junction they are standing at are shown.
 */
import { isCalm } from '../../core/calm';
import * as A from './art';
import { ahead, turned, walkOf, type Turn } from './route';

const S = 34;
const inner = (svg: string) => svg.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '');

export interface Satnav { el: HTMLElement; /** Turns, then walks to the next junction. */ go(): Promise<void>; at(): number }

export function satnav(route: Turn[], o: { straight: boolean; step?: () => void }): Satnav {
  const { pts, heading } = walkOf(route);
  const el = document.createElement('div');
  el.className = 'ft-map';
  let k = 0;            // the junction we're standing at (pts[k + 1])
  let along = 1;        // how far along the road to it
  let face = heading[0];
  let raf = 0;

  const road = (a: number[], b: number[], w: number, c: string, extra = '') => `<path d="M${a[0] * S} ${a[1] * S}L${b[0] * S} ${b[1] * S}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" fill="none"${extra}/>`;
  const draw = () => {
    const from = pts[k], to = pts[k + 1];
    const x = from[0] + (to[0] - from[0]) * along, y = from[1] + (to[1] - from[1]) * along;
    const last = k + 1 === pts.length - 1;
    let roads = '', line = '';
    // The road already walked, with the ends of the side roads passed on the way
    for (let j = 0; j <= k; j++) { const e = j === k ? [x, y] : pts[j + 1]; roads += road(pts[j], j === k && last ? to : e, 13, '#D9C9A8'); line += road(pts[j], e, 4, '#3B5BDB', ' stroke-dasharray="6 6"'); }
    // Every junction reached: each way out drawn the same
    for (let j = 0; j <= k; j++) {
      if (j + 1 === pts.length - 1 || (j === k && along < 1)) continue;
      for (const t of (o.straight ? ['gauche', 'droit', 'droite'] : ['gauche', 'droite']) as Turn[]) {
        const [dx, dy] = ahead(turned(heading[j], t)), p = pts[j + 1];
        roads += road(p, [p[0] + dx * 0.52, p[1] + dy * 0.52], 13, '#D9C9A8');
      }
    }
    // Rooftops and trees in the blocks between the roads: the same everywhere, so they give nothing away
    let town = '';
    const cx = Math.round(x), cy = Math.round(y);
    for (let gx = cx - 4; gx <= cx + 3; gx++) for (let gy = cy - 4; gy <= cy + 3; gy++) {
      const px = (gx + 0.5) * S, py = (gy + 0.5) * S, kind = Math.abs(gx * 7 + gy * 5) % 4;
      town += kind === 3 ? `<circle cx="${px}" cy="${py}" r="7" fill="#5DB143"/>`
        : `<rect x="${px - 7}" y="${py - 7}" width="14" height="14" rx="3" fill="${['#FFC2A1', '#C9A7FF', '#FFF1A8'][kind]}" stroke="#66768D" stroke-width="2"/>`;
    }
    const deg = -face * 90;
    const [ex, ey] = pts[pts.length - 1];
    const gare = last ? `<g transform="translate(${ex * S} ${ey * S}) rotate(${-deg}) translate(0 -20) scale(.62) translate(-32 -32)">${inner(A.GARE)}</g>` : '';
    el.innerHTML = `<svg viewBox="-60 -72 120 104" aria-hidden="true" xmlns="http://www.w3.org/2000/svg"><g transform="rotate(${deg}) translate(${-x * S} ${-y * S})">`
      + `${town}${roads}${line}${gare}</g>`
      + `<path d="M0 -10l8 17-8-5-8 5z" fill="#E5484D" stroke="#23324A" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
  };
  const glide = (ms: number, f: (t: number) => void) => new Promise<void>((done) => {
    if (isCalm()) { f(1); draw(); done(); return; }
    const t0 = performance.now();
    const tick = () => {
      const t = Math.min(1, (performance.now() - t0) / ms);
      f(t * t * (3 - 2 * t)); draw();
      if (t < 1 && el.isConnected) raf = requestAnimationFrame(tick); else done();
    };
    raf = requestAnimationFrame(tick);
  });
  draw();
  return {
    el,
    at: () => k,
    async go() {
      if (k + 1 >= pts.length - 1) return;
      cancelAnimationFrame(raf);
      const a = heading[k], b = heading[k + 1];
      if (a !== b) await glide(400, (t) => { face = a + (b - a) * t; });
      k++; along = 0;
      o.step?.();
      let half = false;
      await glide(600, (t) => { along = t; if (t > 0.5 && !half) { half = true; o.step?.(); } });
    },
  };
}
