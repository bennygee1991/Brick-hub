/**
 * Turbo Town HUD: nitro bars, race position and laps, the chase timer and
 * robbers, a minimap you can tap to pick where to go, speech bubbles from
 * the cast, and big round touch buttons (nitro, rewind, horn).
 */
import { input } from '../../core/input';
import { button, h } from '../../ui/dom';
import { pedals } from '../../ui/pedals';
import { touchControls } from '../../ui/touchControls';
import type { EventSpot, Island } from './island';

const svg = (b: string) => `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
const el = (m: string) => { const t = document.createElement('template'); t.innerHTML = m.trim(); return t.content.firstElementChild as HTMLElement; };

const eyes = (y = 30) => `<circle cx="24" cy="${y}" r="4.5" fill="#FBFBF8"/><circle cx="40" cy="${y}" r="4.5" fill="#FBFBF8"/><circle cx="25" cy="${y + 1}" r="2.6" fill="#1B1B24"/><circle cx="41" cy="${y + 1}" r="2.6" fill="#1B1B24"/>`;
const smile = (y = 44) => `<path d="M26 ${y}q6 5 12 0" stroke="#1B1B24" stroke-width="3" fill="none" stroke-linecap="round"/>`;
export const FACES: Record<string, string> = {
  hattie: svg(`<ellipse cx="11" cy="36" rx="7" ry="13" fill="#7A5230"/><ellipse cx="53" cy="36" rx="7" ry="13" fill="#7A5230"/><circle cx="32" cy="36" r="22" fill="#C48A52"/><path d="M12 18q20-14 40 0v4H12z" fill="#1F3A8A"/><rect x="11" y="20" width="42" height="5" rx="2.5" fill="#141C33"/><circle cx="32" cy="14" r="4" fill="#FFC93C"/>${eyes(34)}<ellipse cx="32" cy="42" rx="4" ry="3" fill="#1B1B24"/>${smile(47)}`),
  zebra: svg(`<ellipse cx="22" cy="12" rx="5" ry="10" fill="#F4F1E8"/><ellipse cx="42" cy="12" rx="5" ry="10" fill="#F4F1E8"/><circle cx="32" cy="36" r="22" fill="#F4F1E8"/>${[22, 28, 36, 42].map((x) => `<path d="M${x} 16q-2 6 0 12" stroke="#1B1B24" stroke-width="3.5" fill="none" stroke-linecap="round"/>`).join('')}${eyes(34)}<ellipse cx="32" cy="43" rx="4" ry="3" fill="#1B1B24"/>${smile(48)}`),
  toad: svg(`<circle cx="32" cy="36" r="22" fill="#7BB661"/><circle cx="20" cy="18" r="8" fill="#7BB661"/><circle cx="44" cy="18" r="8" fill="#7BB661"/>${eyes(18)}<ellipse cx="32" cy="44" rx="13" ry="8" fill="#A6D18A"/><circle cx="28" cy="43" r="1.6" fill="#1B1B24"/><circle cx="36" cy="43" r="1.6" fill="#1B1B24"/>`),
  rhino: svg(`<ellipse cx="13" cy="20" rx="5" ry="8" fill="#9AA3AF"/><ellipse cx="51" cy="20" rx="5" ry="8" fill="#9AA3AF"/><circle cx="32" cy="36" r="22" fill="#9AA3AF"/><ellipse cx="32" cy="46" rx="12" ry="8" fill="#B8C0CA"/><path d="M28 40l4-16 4 16z" fill="#FBFBF8"/>${eyes(30)}`),
  raccoon: svg(`<circle cx="14" cy="16" r="8" fill="#9AA3AF"/><circle cx="50" cy="16" r="8" fill="#9AA3AF"/><circle cx="32" cy="36" r="22" fill="#9AA3AF"/><path d="M12 30q20-10 40 0q-2 9-10 9-6 0-10-4-4 4-10 4-8 0-10-9z" fill="#2B2F45"/>${eyes(31)}<ellipse cx="32" cy="43" rx="4" ry="3" fill="#1B1B24"/>${smile(48)}`),
};
export const DOUGHNUT = svg(`<circle cx="32" cy="32" r="24" fill="#E8B26A"/><circle cx="32" cy="30" r="21" fill="#F2729B"/><circle cx="32" cy="32" r="8" fill="#FFF8EC"/>${[[20, 18], [42, 18], [46, 34], [18, 38], [32, 48], [28, 14]].map(([x, y], i) => `<rect x="${x}" y="${y}" width="6" height="2.5" rx="1.2" fill="${['#FFC93C', '#3A86FF', '#FBFBF8', '#8AC926'][i % 4]}" transform="rotate(${i * 50} ${x} ${y})"/>`).join('')}`);
const NITRO = svg(`<path d="M18 40h14l-4 16 18-26H32l6-16z" fill="#FFC93C" stroke="#C98A12" stroke-width="3" stroke-linejoin="round"/><path d="M8 26h10M6 34h10M10 42h8" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`);
const REWIND = svg(`<path d="M30 16L10 32l20 16zM54 16L34 32l20 16z" fill="#fff"/>`);
const HORN = svg(`<path d="M10 26h8l18-12v36L18 38h-8z" fill="#fff"/><path d="M44 22l8-6M44 32h10M44 42l8 6" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`);
const FLAG = svg(`<rect x="12" y="8" width="4" height="50" rx="2" fill="#2F3B52"/>${[0, 1, 2, 3].map((r) => [0, 1, 2, 3, 4].map((c) => (r + c) % 2 ? '' : `<rect x="${16 + c * 8}" y="${10 + r * 6}" width="8" height="6" fill="#1F2430"/>`).join('')).join('')}<rect x="16" y="10" width="40" height="24" fill="none" stroke="#1F2430" stroke-width="2"/>`);

export const EVENT_ICONS: Record<string, string> = {
  garage: svg(`<path d="M6 30L32 10l26 20v26H6z" fill="#E8443A"/><rect x="14" y="32" width="36" height="24" fill="#CBD5E1"/>${[36, 42, 48].map((y) => `<rect x="14" y="${y}" width="36" height="2.5" fill="#94A3B8"/>`).join('')}`),
  chase: svg(`<rect x="6" y="30" width="52" height="18" rx="7" fill="#FBFBF8" stroke="#1F3A8A" stroke-width="3"/><rect x="18" y="20" width="28" height="14" rx="5" fill="#1F3A8A"/><rect x="22" y="12" width="9" height="8" rx="2" fill="#E8443A"/><rect x="33" y="12" width="9" height="8" rx="2" fill="#3A86FF"/><circle cx="18" cy="50" r="6" fill="#1F2430"/><circle cx="46" cy="50" r="6" fill="#1F2430"/>`),
  sunny: svg(`<circle cx="44" cy="18" r="10" fill="#FFC93C"/>${FLAG.replace(/<\/?svg[^>]*>/g, '')}`),
  forest: svg(`<path d="M20 8L6 40h28z" fill="#3A7D44"/><path d="M44 14L30 46h28z" fill="#4A9A53"/><rect x="18" y="40" width="5" height="12" fill="#A86B3C"/><rect x="42" y="46" width="5" height="10" fill="#A86B3C"/><ellipse cx="32" cy="56" rx="22" ry="5" fill="#B98552"/>`),
  cup: svg(`<path d="M18 8h28v14a14 14 0 0 1-28 0z" fill="#FFC93C" stroke="#C98A12" stroke-width="3"/><path d="M18 12H9a9 9 0 0 0 9 12M46 12h9a9 9 0 0 1-9 12" fill="none" stroke="#C98A12" stroke-width="4"/><rect x="28" y="36" width="8" height="10" fill="#F5A524"/><rect x="16" y="46" width="32" height="10" rx="3" fill="#C98A12"/><text x="32" y="25" font-size="14" font-weight="700" text-anchor="middle" fill="#C98A12" font-family="Fredoka, sans-serif">4</text>`),
  stunt: svg(`<path d="M4 54L40 30v24z" fill="#FFC93C" stroke="#C98A12" stroke-width="3" stroke-linejoin="round"/><path d="M44 14q8-6 14 2" stroke="#E8443A" stroke-width="4" fill="none" stroke-linecap="round"/><rect x="38" y="14" width="14" height="8" rx="3" fill="#E8443A" transform="rotate(-25 45 18)"/>`),
  snow: svg(`<path d="M4 56L24 16l20 40z" fill="#B9C6D6"/><path d="M24 16l7 14-7-4-7 4z" fill="#FBFBF8"/><circle cx="48" cy="44" r="9" fill="#FBFBF8" stroke="#CBD5E1" stroke-width="2"/><circle cx="48" cy="30" r="6" fill="#FBFBF8" stroke="#CBD5E1" stroke-width="2"/>`),
  delivery: svg(`<rect x="8" y="20" width="30" height="26" rx="3" fill="#C98F5E"/><path d="M8 28h30M23 20v26" stroke="#A86B3C" stroke-width="3"/><rect x="38" y="28" width="18" height="18" rx="3" fill="#4CC9F0"/><circle cx="18" cy="50" r="6" fill="#1F2430"/><circle cx="46" cy="50" r="6" fill="#1F2430"/>`),
};

export interface TurboHud {
  root: HTMLElement;
  setNitro(n: number, active: boolean): void;
  race(info: { place: number; of: number; lap: number; laps: number; time: number; faces: string[] } | null): void;
  chase(info: { time: number; caught: boolean[] } | null): void;
  /** "Best · Beat Mia" line under the race clock (core/timing.ts). */
  targets(el: HTMLElement | null): void;
  say(face: string, text: string, ms?: number): void;
  big(text: string, colour?: string): void;
  setMap(on: boolean): void;
  drawMap(px: number, pz: number, ph: number, others: { x: number; z: number; colour: string }[], target: string | null): void;
  dispose(): void;
}

export function createTurboHud(parent: HTMLElement, o: { island: Island; onHome: () => void; onRewind: () => void; onHorn: () => void; onPickTarget: (id: string) => void }): TurboHud {
  const top = h('div', { class: 'topbar' });
  // The nitro meter lives on the Nitro button itself (see below)
  const mkBars = () => h('span', { class: 'nitro-bars', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'));
  const bars = mkBars(), chipBars = mkBars();
  const raceBox = h('div', { class: 'pill turbo-race', style: 'display:none' });
  const home = button({ icon: 'pause', aria: 'Pause', colour: 'blue', round: true, onClick: o.onHome });
  const targets = h('div', { class: 'hud-targets' });
  top.append(h('div', { class: 'race-col' }, raceBox, targets), h('div', { class: 'spacer' }), home);
  parent.append(top);

  // Minimap
  const MAP = 140;
  const map = h('canvas', { class: 'turbo-map', width: MAP * 2, height: MAP * 2, 'aria-label': 'Map: tap a picture to choose where to go' }) as HTMLCanvasElement;
  const mapWrap = h('div', { class: 'turbo-map-wrap above-touch' }, map);
  parent.append(mapWrap);
  const base = document.createElement('canvas'); base.width = base.height = MAP * 2;
  {
    const bx = base.getContext('2d')!;
    const N = o.island.rasterSize, r = o.island.raster;
    const img = bx.createImageData(MAP * 2, MAP * 2);
    const COL = [[138, 201, 38], [70, 78, 98], [185, 133, 82], [107, 74, 43], [235, 243, 250], [76, 201, 240]];
    for (let j = 0; j < MAP * 2; j++) for (let i = 0; i < MAP * 2; i++) {
      const v = r[Math.floor((j / (MAP * 2)) * N) * N + Math.floor((i / (MAP * 2)) * N)];
      const c = COL[v] ?? COL[0];
      const k = (j * MAP * 2 + i) * 4;
      img.data[k] = c[0]; img.data[k + 1] = c[1]; img.data[k + 2] = c[2]; img.data[k + 3] = v === 5 ? 0 : 255;
    }
    bx.putImageData(img, 0, 0);
  }
  const N = o.island.rasterSize;
  const toMap = (x: number, z: number): [number, number] => [((x + (N / 2)) / N) * MAP * 2, ((z + (N / 2)) / N) * MAP * 2];
  const iconImgs = new Map<string, HTMLImageElement>();
  for (const e of o.island.events) {
    const img = new Image();
    img.src = `data:image/svg+xml;utf8,${encodeURIComponent((EVENT_ICONS[e.icon] ?? '').replace('class="icon"', 'width="64" height="64"'))}`;
    iconImgs.set(e.id, img);
  }
  map.addEventListener('pointerup', (ev) => {
    const rect = map.getBoundingClientRect();
    const mx = ((ev.clientX - rect.left) / rect.width) * MAP * 2, my = ((ev.clientY - rect.top) / rect.height) * MAP * 2;
    let best: EventSpot | null = null, bd = 60;
    for (const e of o.island.events) { const [x, y] = toMap(e.x, e.z); const d = Math.hypot(x - mx, y - my); if (d < bd) { bd = d; best = e; } }
    if (best) o.onPickTarget(best.id);
  });

  // Speech bubble
  const bubble = h('div', { class: 'turbo-bubble', role: 'status' });
  const face = h('span', { class: 'face' });
  const text = h('span', {});
  bubble.append(face, text);
  parent.append(bubble);
  let bubbleT = 0;

  const bigText = h('div', { class: 'turbo-big' });
  parent.append(bigText);

  // Touch buttons, drawn as pictures
  const offTouch = touchControls(parent, [
    { button: 'c', label: 'Rewind', colour: 'blue', small: true },
    { button: 'a', label: 'Nitro', colour: 'orange' },
  ]);
  const offPedals = pedals(parent);
  const tb = parent.querySelectorAll<HTMLElement>('.touch .buttons .tbtn');
  let nitroBtn: HTMLElement | null = null;
  tb.forEach((b) => {
    const isNitro = b.getAttribute('aria-label') === 'Nitro';
    b.innerHTML = isNitro ? NITRO : REWIND; (b.firstElementChild as HTMLElement).style.cssText = 'width:60%;height:60%';
    if (isNitro) { nitroBtn = b; b.append(bars); }
  });
  // Playing with keys (touch buttons hidden): a small nitro chip in the corner instead
  const nitroChip = h('div', { class: 'pill turbo-nitro', 'aria-hidden': 'true' }, el(NITRO), chipBars);
  top.prepend(nitroChip);
  const hornBtn = h('button', { class: 'btn round tbtn small pink', type: 'button', 'aria-label': 'Horn' });
  hornBtn.innerHTML = HORN; (hornBtn.firstElementChild as HTMLElement).style.cssText = 'width:60%;height:60%';
  hornBtn.addEventListener('pointerdown', (e) => { e.preventDefault(); o.onHorn(); });
  parent.querySelector('.touch .buttons')?.prepend(h('div', { class: 'tcell small' }, hornBtn, h('span', { class: 'cap', 'aria-hidden': 'true' }, 'Horn')));
  // Keyboard: R rewind, H horn
  const onKey = (e: KeyboardEvent) => { if (e.repeat) return; if (e.code === 'KeyR') o.onRewind(); if (e.code === 'KeyH') o.onHorn(); };
  window.addEventListener('keydown', onKey);
  void input;

  return {
    root: top,
    setNitro(n, active) {
      [...bars.querySelectorAll('i'), ...chipBars.querySelectorAll('i')].forEach((b, j) => { const f = Math.max(0, Math.min(1, n - (j % 3))); (b as HTMLElement).style.setProperty('--f', String(f)); b.classList.toggle('full', f >= 1); });
      nitroChip.classList.toggle('active', active);
      (nitroBtn as HTMLElement | null)?.classList.toggle('nitro-on', active);
    },
    race(info) {
      if (!info) { raceBox.style.display = 'none'; return; }
      raceBox.style.display = '';
      const ord = ['1st', '2nd', '3rd', '4th'][info.place - 1] ?? `${info.place}th`;
      const m = Math.floor(info.time / 60), s = (info.time % 60).toFixed(1).padStart(4, '0');
      raceBox.innerHTML = `<b class="place p${info.place}">${ord}</b><span class="lap">${FLAG}<span>${Math.min(info.lap, info.laps)}/${info.laps}</span></span><span class="time">${m}:${s}</span><span class="faces">${info.faces.map((f) => f).join('')}</span>`;
      raceBox.querySelectorAll<HTMLElement>('.faces > *').forEach((x) => { x.style.width = '30px'; x.style.height = '30px'; });
    },
    targets(x) { targets.replaceChildren(...(x ? [x] : [])); },
    chase(info) {
      if (!info) { raceBox.style.display = 'none'; return; }
      raceBox.style.display = '';
      const s = Math.max(0, Math.ceil(info.time));
      raceBox.innerHTML = `<span class="time ${s <= 10 ? 'hurry' : ''}">${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}</span><span class="faces">${info.caught.map((c) => `<span class="robber ${c ? 'caught' : ''}">${c ? DOUGHNUT : FACES.raccoon}</span>`).join('')}</span>`;
    },
    say(f, t, ms = 3200) {
      face.innerHTML = FACES[f] ?? f;
      text.textContent = t;
      bubble.classList.add('on');
      clearTimeout(bubbleT);
      bubbleT = window.setTimeout(() => bubble.classList.remove('on'), ms);
    },
    big(t, colour = '#fff') {
      bigText.textContent = t;
      bigText.style.color = colour;
      bigText.classList.remove('pop'); void bigText.offsetWidth; bigText.classList.add('pop');
    },
    setMap(on) { mapWrap.style.display = on ? '' : 'none'; },
    drawMap(px, pz, ph, others, target) {
      const c = map.getContext('2d')!;
      c.clearRect(0, 0, MAP * 2, MAP * 2);
      c.drawImage(base, 0, 0);
      for (const e of o.island.events) {
        const [x, y] = toMap(e.x, e.z);
        const img = iconImgs.get(e.id)!;
        const s = e.id === target ? 64 : 46;
        if (e.id === target) { c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.arc(x, y, 36, 0, Math.PI * 2); c.fill(); }
        if (img.complete) c.drawImage(img, x - s / 2, y - s / 2, s, s);
      }
      for (const ot of others) { const [x, y] = toMap(ot.x, ot.z); c.fillStyle = ot.colour; c.beginPath(); c.arc(x, y, 9, 0, Math.PI * 2); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 3; c.stroke(); }
      const [x, y] = toMap(px, pz);
      c.save(); c.translate(x, y); c.rotate(-ph + Math.PI);
      c.fillStyle = '#fff'; c.strokeStyle = '#1F2430'; c.lineWidth = 4;
      c.beginPath(); c.moveTo(0, -18); c.lineTo(13, 14); c.lineTo(0, 7); c.lineTo(-13, 14); c.closePath(); c.fill(); c.stroke();
      c.restore();
    },
    dispose() {
      clearTimeout(bubbleT);
      window.removeEventListener('keydown', onKey);
      offPedals();
      offTouch();
      top.remove(); mapWrap.remove(); bubble.remove(); bigText.remove();
    },
  };
}
