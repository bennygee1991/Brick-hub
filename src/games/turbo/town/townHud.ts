/**
 * Free-roam HUD for Turbo Town, as the brief asks: coins and the pause button
 * along the top, the name of where you are, and a minimap you can make big
 * (the whole world), small (round you) or put away.
 */
import { button, h, iconEl } from '../../../ui/dom';
import { PLACES, ROADS } from '../world/town';
import { TOWN_PAVED, WORLD, WORLD_RADIUS } from '../world/worldMap';
import { THEME3D } from '../art/trackModel';
import '../race/drive.css';
import './town.css';

const svg = (b: string) => `<svg viewBox="0 0 64 64" class="icon" aria-hidden="true">${b}</svg>`;
const MAP_ICON = svg(`<path d="M8 14l16-6 16 6 16-6v42l-16 6-16-6-16 6z" fill="#fff" stroke="#23324A" stroke-width="4" stroke-linejoin="round"/><path d="M24 8v42M40 14v42" stroke="#23324A" stroke-width="4"/><circle cx="32" cy="30" r="5" fill="#E5484D"/>`);

export interface TownHud {
  setCoins(n: number): void;
  setArea(name: string): void;
  /** The next good thing to do, as a picture (null: none yet). */
  setGoal(pic: HTMLElement | null, words?: string): void;
  /** `family`: the other children playing together, as dots in their colours. */
  drawMap(x: number, z: number, h: number, family?: { x: number; z: number; colour: string }[]): void;
  dispose(): void;
}

export function createTownHud(parent: HTMLElement, o: { onPause: () => void; onBook: () => void; onGoal: () => void }): TownHud {
  const top = h('div', { class: 'topbar' });
  const coins = h('div', { class: 'pill tt-coins', role: 'status', 'aria-label': 'Coins' }, iconEl('coin'), h('b', {}, '0'));
  const area = h('div', { class: 'pill tt-area', role: 'status' });
  const pause = button({ icon: 'pause', aria: 'Pause', colour: 'blue', round: true, onClick: o.onPause });
  const book = button({ icon: 'book', aria: 'Turbo Licence book', colour: 'white', round: true, onClick: o.onBook });
  const goal = h('button', { class: 'btn white tt-goal', type: 'button' });
  goal.hidden = true;
  goal.addEventListener('click', () => o.onGoal());
  top.append(coins, book, h('div', { class: 'spacer' }), goal, area, h('div', { class: 'spacer' }), pause);
  parent.append(top);

  // Minimap: small (round you), big (the whole world), or put away
  type Mode = 'small' | 'big' | 'off';
  let mode: Mode = (localStorage.getItem('turbo_map') as Mode) || 'small';
  const cv = h('canvas', { class: 'tt-map', width: 400, height: 400, role: 'button', tabindex: '0', 'aria-label': 'Map: tap to make it bigger or smaller' }) as HTMLCanvasElement;
  const hide = h('button', { class: 'btn round white tt-map-hide', type: 'button', 'aria-label': 'Put the map away', html: svg(`<path d="M18 18l28 28M46 18L18 46" stroke="#23324A" stroke-width="8" stroke-linecap="round"/>`) });
  const show = h('button', { class: 'btn round white tt-map-show', type: 'button', 'aria-label': 'Show the map', html: MAP_ICON });
  const wrap = h('div', { class: 'tt-mapwrap' }, cv, hide);
  parent.append(wrap, show);
  const apply = () => { wrap.dataset.mode = mode; wrap.style.display = mode === 'off' ? 'none' : ''; show.style.display = mode === 'off' ? '' : 'none'; localStorage.setItem('turbo_map', mode); };
  apply();
  const flip = () => { mode = mode === 'small' ? 'big' : 'small'; apply(); };
  cv.addEventListener('click', flip);
  cv.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); flip(); } });
  hide.addEventListener('click', () => { mode = 'off'; apply(); });
  show.addEventListener('click', () => { mode = 'small'; apply(); });

  let lastArea = '';
  let lastDraw = 0;
  return {
    setCoins(n) { (coins.querySelector('b') as HTMLElement).textContent = n.toLocaleString('en-GB'); coins.setAttribute('aria-label', `${n} coins`); },
    setArea(name) { if (name !== lastArea) { lastArea = name; area.textContent = name; area.classList.remove('pop'); void area.offsetWidth; area.classList.add('pop'); } },
    setGoal(pic, words = '') { goal.hidden = !pic; if (pic) { goal.replaceChildren(pic, h('span', {}, words)); goal.setAttribute('aria-label', `Next: ${words}`); } },
    drawMap(px, pz, ph, family = []) {
      if (mode === 'off') return;
      const now = performance.now();
      if (now - lastDraw < 90) return;
      lastDraw = now;
      const c = cv.getContext('2d')!;
      const S = 400;
      const span = mode === 'big' ? (WORLD_RADIUS + 20) * 2 : 340;
      const cx = mode === 'big' ? 0 : px, cz = mode === 'big' ? 0 : pz;
      const k = S / span;
      const X = (x: number) => (x - cx) * k + S / 2, Y = (z: number) => (z - cz) * k + S / 2;
      c.clearRect(0, 0, S, S);
      c.save();
      c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 4, 0, Math.PI * 2); c.clip();
      c.fillStyle = '#86CC63'; c.fillRect(0, 0, S, S);
      for (const cp of WORLD.compounds) {
        const b = cp.box; c.fillStyle = THEME3D[cp.track.theme].ground; c.fillRect(X(b.x0), Y(b.z0), (b.x1 - b.x0) * k, (b.z1 - b.z0) * k);
        c.strokeStyle = '#FFFFFF'; c.lineWidth = 2; c.strokeRect(X(b.x0), Y(b.z0), (b.x1 - b.x0) * k, (b.z1 - b.z0) * k);
      }
      c.fillStyle = '#FFF4DC'; c.beginPath(); c.arc(X(0), Y(0), TOWN_PAVED * k, 0, Math.PI * 2); c.fill();
      c.lineCap = 'round'; c.strokeStyle = '#66768D';
      for (const r of [...ROADS, ...WORLD.compounds.flatMap((cp) => cp.road)]) { c.lineWidth = Math.max(3, r.w * k); c.beginPath(); c.moveTo(X(r.a[0]), Y(r.a[1])); c.lineTo(X(r.b[0]), Y(r.b[1])); c.stroke(); }
      for (const b of WORLD.buildings) { c.fillStyle = b.place.colour; c.fillRect(X(b.box.x0), Y(b.box.z0), (b.box.x1 - b.box.x0) * k, (b.box.z1 - b.box.z0) * k); }
      const lp = PLACES.find((p) => p.id === 'launchpad')!;
      c.fillStyle = '#23324A'; c.beginPath(); c.arc(X(lp.x), Y(lp.z), Math.max(5, 14 * k), 0, Math.PI * 2); c.fill();
      // Gates: yellow dots, the way in
      for (const p of WORLD.pads) { c.fillStyle = p.kind === 'gate' ? '#FFD84D' : '#FFFFFF'; c.strokeStyle = '#23324A'; c.lineWidth = 2; c.beginPath(); c.arc(X(p.x), Y(p.z), mode === 'big' ? 6 : 7, 0, Math.PI * 2); c.fill(); c.stroke(); }
      // The family: dots in their colours, ringed in white
      for (const f of family) { c.fillStyle = f.colour; c.strokeStyle = '#FFFFFF'; c.lineWidth = 4; c.beginPath(); c.arc(X(f.x), Y(f.z), 10, 0, Math.PI * 2); c.fill(); c.stroke(); }
      // You: an arrow
      c.save(); c.translate(X(px), Y(pz)); c.rotate(-ph + Math.PI);
      c.fillStyle = '#E5484D'; c.strokeStyle = '#FFFFFF'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(0, -16); c.lineTo(12, 13); c.lineTo(0, 6); c.lineTo(-12, 13); c.closePath(); c.fill(); c.stroke();
      c.restore();
      c.restore();
      c.lineWidth = 8; c.strokeStyle = '#FFFFFF'; c.beginPath(); c.arc(S / 2, S / 2, S / 2 - 4, 0, Math.PI * 2); c.stroke();
    },
    dispose() { top.remove(); wrap.remove(); show.remove(); },
  };
}
