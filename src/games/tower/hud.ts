/**
 * Tumbledown Tower HUD: flame hearts, the ember pill, the always-on floor
 * map, held charms, a boss bar, speech bubbles from Wick's friends, big
 * picture touch buttons (puff, whoosh, charm power) and the 1-of-3 charm
 * cards. Pictures first, very few words.
 */
import { sfx } from '../../core/audio';
import { button, h } from '../../ui/dom';
import { touchControls } from '../../ui/touchControls';
import { icons } from '../../ui/icons';
import { gamePause } from '../../core/engine';
import { hush, sayAgain, sayAgainButton, speak, type SpeakOpts } from '../../core/speak';
import { PAL } from '../../core/palette';
import { CHARMS, charm, type CharmId, type Floor, type RoomKind } from './rules';

const svg = (b: string, vb = '0 0 64 64') => `<svg viewBox="${vb}" class="icon" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
export const el = (m: string) => { const t = document.createElement('template'); t.innerHTML = m.trim(); return t.content.firstElementChild as HTMLElement; };
const eyes = (y = 30, gap = 8, x = 32) => `<circle cx="${x - gap}" cy="${y}" r="4.2" fill="#FFFFFF"/><circle cx="${x + gap}" cy="${y}" r="4.2" fill="#FFFFFF"/><circle cx="${x + 1 - gap}" cy="${y + 1}" r="2.5" fill="#23324A"/><circle cx="${x + 1 + gap}" cy="${y + 1}" r="2.5" fill="#23324A"/>`;
const smile = (y = 42, x = 32) => `<path d="M${x - 6} ${y}q6 5 12 0" stroke="#23324A" stroke-width="3" fill="none" stroke-linecap="round"/>`;

export const FLAME = svg(`<path d="M32 4c4 10 18 18 18 34a18 18 0 0 1-36 0c0-10 6-14 8-22 3 6 6 8 8 8-2-8 0-14 2-20z" fill="#F5A524"/><path d="M32 30c3 6 9 9 9 16a9 9 0 0 1-18 0c0-6 5-9 9-16z" fill="#FFF1A8"/>`);
export const FLAME_OUT = svg(`<path d="M32 4c4 10 18 18 18 34a18 18 0 0 1-36 0c0-10 6-14 8-22 3 6 6 8 8 8-2-8 0-14 2-20z" fill="#5B3FA8" opacity=".45"/>`);
export const EMBER = svg(`<path d="M32 8l14 14-4 22-10 12-10-12-4-22z" fill="#F5A524"/><path d="M32 14l9 10-3 17-6 9-6-9-3-17z" fill="#FFD84D"/><circle cx="28" cy="24" r="3" fill="#FFFFFF"/>`);
export const LANTERN = svg(`<rect x="22" y="6" width="20" height="6" rx="3" fill="#2F3B52"/><path d="M18 14h28l-4 36H22z" fill="#FFF1A8" stroke="#2F3B52" stroke-width="4" stroke-linejoin="round"/><path d="M32 22c3 6 7 9 7 15a7 7 0 0 1-14 0c0-6 4-9 7-15z" fill="#F5A524"/><rect x="18" y="50" width="28" height="8" rx="3" fill="#2F3B52"/>`);
const starSvg = (fill: string, edge: string) => svg(`<path d="M32 5l8 17 19 2-14 13 4 19-17-10-17 10 4-19L5 24l19-2z" fill="${fill}" stroke="${edge}" stroke-width="4" stroke-linejoin="round"/>`);
export const LANTERN_STAR = starSvg(PAL.yellow, PAL.orange), STAR_OUT = starSvg(PAL.lilac, PAL.purple);
export const STAIRS = svg(`<path d="M8 56V46h12V36h12V26h12V16h12v40z" fill="#D9A066" stroke="#A86B3C" stroke-width="3" stroke-linejoin="round"/>`);
export const CHEST = svg(`<rect x="10" y="26" width="44" height="28" rx="4" fill="#D9A066"/><path d="M10 30q0-16 22-16t22 16z" fill="#D9A066"/><rect x="10" y="28" width="44" height="5" fill="#A86B3C"/><rect x="28" y="30" width="8" height="10" rx="2" fill="#FFF1A8"/>`);
const TEACUP = svg(`<path d="M12 22h34v12a17 17 0 0 1-34 0z" fill="#7DD3FC"/><path d="M46 26q10 0 8 8t-10 6" fill="none" stroke="#7DD3FC" stroke-width="5"/><ellipse cx="29" cy="22" rx="17" ry="4" fill="#7DD3FC"/><path d="M24 14q-3-4 0-8M32 14q-3-4 0-8" stroke="#CBD5E1" stroke-width="3" fill="none" stroke-linecap="round"/><ellipse cx="30" cy="56" rx="22" ry="4" fill="#CBD5E1"/>`);
const BOSS = svg(`<circle cx="32" cy="34" r="20" fill="#7DD3FC"/>${eyes(30, 7)}<path d="M24 44q8-4 16 0" stroke="#23324A" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M14 18l8 8M50 18l-8 8" stroke="#2F3B52" stroke-width="5" stroke-linecap="round"/>`);
export const PUFF = svg(`<circle cx="22" cy="34" r="12" fill="#fff"/><circle cx="36" cy="28" r="14" fill="#fff"/><circle cx="46" cy="38" r="10" fill="#fff"/><path d="M6 30h8M4 40h10" stroke="#FFF1A8" stroke-width="4" stroke-linecap="round"/>`);
export const DASH = svg(`<path d="M30 14l20 18-20 18" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/><path d="M8 24h14M4 32h16M8 40h14" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>`);

export const FACES: Record<string, string> = {
  wick: svg(`<rect x="18" y="26" width="28" height="32" rx="8" fill="#FFF8EC"/><path d="M32 4c3 6 10 10 10 17a10 10 0 0 1-20 0c0-6 5-9 6-14 2 3 3 4 4 4-1-3 0-5 0-7z" fill="#F5A524"/><path d="M32 14c2 4 5 6 5 9a5 5 0 0 1-10 0c0-3 3-5 5-9z" fill="#FFF1A8"/>${eyes(40, 6)}${smile(48)}`),
  shuffle: svg(`<path d="M32 4v6" stroke="#2F3B52" stroke-width="3"/><rect x="22" y="8" width="20" height="5" rx="2" fill="#2F3B52"/><ellipse cx="32" cy="34" rx="20" ry="22" fill="#FFF1A8"/><path d="M14 26h36M12 34h40M14 42h36" stroke="#F5A524" stroke-width="2"/>${eyes(32, 7)}${smile(42)}<rect x="24" y="54" width="16" height="5" rx="2" fill="#2F3B52"/>`),
  teacup: svg(`<path d="M8 26h40v12a20 20 0 0 1-40 0z" fill="#7DD3FC"/><path d="M48 30q10 0 8 8t-10 6" fill="none" stroke="#7DD3FC" stroke-width="5"/><ellipse cx="28" cy="26" rx="20" ry="5" fill="#D9A066"/>${eyes(36, 7, 28)}${smile(44, 28)}<circle cx="18" cy="16" r="5" fill="#F2729B"/><circle cx="26" cy="13" r="5" fill="#fff"/>`),
  bramble: svg(`<circle cx="16" cy="16" r="9" fill="#B9AE9A"/><circle cx="48" cy="16" r="9" fill="#B9AE9A"/><circle cx="16" cy="16" r="5" fill="#F2729B"/><circle cx="48" cy="16" r="5" fill="#F2729B"/><ellipse cx="32" cy="36" rx="20" ry="18" fill="#B9AE9A"/>${eyes(32, 7)}<circle cx="32" cy="42" r="3.5" fill="#F2729B"/><rect x="14" y="48" width="36" height="12" rx="4" fill="#A86B3C"/>`),
  mop: svg(`<rect x="29" y="2" width="6" height="16" rx="3" fill="#D9A066"/><path d="M10 22q22-8 44 0l-4 34H14z" fill="#CBD5E1"/>${eyes(34, 8)}<path d="M24 46q8 4 16 0" stroke="#23324A" stroke-width="3" fill="none" stroke-linecap="round"/>`),
  ticktock: svg(`<path d="M18 6h28l-4 6H22z" fill="#A86B3C"/><rect x="16" y="10" width="32" height="50" rx="6" fill="#A86B3C"/><circle cx="32" cy="26" r="12" fill="#FFF8EC"/>${eyes(24, 5)}<path d="M28 31q4 3 8 0" stroke="#23324A" stroke-width="2.5" fill="none" stroke-linecap="round"/><path d="M32 40v12" stroke="#FFD84D" stroke-width="3"/><circle cx="32" cy="52" r="4" fill="#FFD84D"/>`),
};

/** A little picture for every charm, on its own coloured badge. */
const GLYPH: Record<CharmId, string> = {
  socks: `<path d="M24 12h12v22l10 8a7 7 0 0 1-8 11l-14-11z" fill="#fff"/><rect x="24" y="12" width="12" height="6" fill="#F2729B" opacity=".6"/>`,
  jam: `<rect x="18" y="20" width="28" height="32" rx="6" fill="#fff"/><rect x="16" y="12" width="32" height="10" rx="3" fill="#FFF8EC"/><path d="M22 34h20v12H22z" fill="#E5484D" opacity=".7"/>`,
  firefly: `<ellipse cx="32" cy="30" rx="8" ry="10" fill="#2F3B52"/><circle cx="32" cy="44" r="8" fill="#FFF1A8"/><ellipse cx="22" cy="24" rx="8" ry="5" fill="#fff" opacity=".8"/><ellipse cx="42" cy="24" rx="8" ry="5" fill="#fff" opacity=".8"/>`,
  bigpuff: `<circle cx="28" cy="34" r="16" fill="#fff"/><circle cx="42" cy="28" r="10" fill="#fff"/>`,
  quickpuff: `<circle cx="20" cy="32" r="7" fill="#fff"/><circle cx="34" cy="32" r="7" fill="#fff"/><circle cx="48" cy="32" r="7" fill="#fff"/>`,
  triple: `<circle cx="22" cy="20" r="7" fill="#fff"/><circle cx="44" cy="32" r="8" fill="#fff"/><circle cx="22" cy="44" r="7" fill="#fff"/>`,
  blue: `<path d="M32 8c4 10 16 16 16 30a16 16 0 0 1-32 0c0-10 8-14 10-22 2 4 4 6 6 6-2-6 0-10 0-14z" fill="#BFE6FF"/><path d="M32 30c3 6 8 8 8 14a8 8 0 0 1-16 0c0-6 5-8 8-14z" fill="#3BA7E8"/>`,
  tea: `<path d="M14 24h30v10a15 15 0 0 1-30 0z" fill="#fff"/><path d="M44 28q8 0 6 6t-8 4" fill="none" stroke="#fff" stroke-width="4"/><path d="M28 10l3 6-3 4" stroke="#fff" stroke-width="3" fill="none"/>`,
  toasty: `<ellipse cx="32" cy="40" rx="16" ry="10" fill="#fff"/>${[20, 32, 44].map((x) => `<circle cx="${x}" cy="22" r="4" fill="#FFF1A8"/>`).join('')}`,
  magnet: `<path d="M16 14v18a16 16 0 0 0 32 0V14h-10v18a6 6 0 0 1-12 0V14z" fill="#fff"/><rect x="16" y="14" width="10" height="8" fill="#2F3B52" opacity=".35"/><rect x="38" y="14" width="10" height="8" fill="#2F3B52" opacity=".35"/>`,
  penny: `<circle cx="32" cy="32" r="18" fill="#FFF1A8" stroke="#fff" stroke-width="4"/><path d="M32 22v20M26 26h10a4 4 0 0 1 0 8h-8" stroke="#D9A066" stroke-width="3" fill="none"/>`,
  scarf: `<path d="M12 20q20 10 40 0v10q-20 10-40 0z" fill="#fff"/><path d="M38 28v22l8-2V26" fill="#fff"/>`,
  boots: `<path d="M18 12h14v24l14 4v12H18z" fill="#fff"/><path d="M8 26h8M6 34h10" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`,
  bouncy: `<circle cx="22" cy="40" r="8" fill="#fff"/><path d="M28 34l12-18 12 18" fill="none" stroke="#fff" stroke-width="4" stroke-dasharray="4 4"/><rect x="8" y="50" width="48" height="5" rx="2" fill="#fff"/>`,
  sleepy: `<path d="M38 10a20 20 0 1 0 14 34A16 16 0 0 1 38 10z" fill="#fff"/><path d="M42 18h8l-8 8h8" stroke="#2F3B52" stroke-width="3" fill="none"/>`,
  burst: `<circle cx="32" cy="32" r="10" fill="#fff"/>${[0, 1, 2, 3, 4, 5, 6, 7].map((i) => { const a = (i / 8) * Math.PI * 2; return `<path d="M${32 + Math.cos(a) * 15} ${32 + Math.sin(a) * 15}L${32 + Math.cos(a) * 24} ${32 + Math.sin(a) * 24}" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`; }).join('')}`,
  longpuff: `<circle cx="14" cy="32" r="6" fill="#fff"/><path d="M22 32h30" stroke="#fff" stroke-width="5" stroke-dasharray="6 5" stroke-linecap="round"/><path d="M46 24l8 8-8 8" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`,
  jelly: `<path d="M14 48q0-30 18-30t18 30z" fill="#fff"/><path d="M10 48h44" stroke="#fff" stroke-width="5" stroke-linecap="round"/><circle cx="26" cy="32" r="3" fill="#F2729B"/>`,
  secondwind: `<path d="M32 8c4 10 16 16 16 30a16 16 0 0 1-32 0c0-10 8-14 10-22 2 4 4 6 6 6-2-6 0-10 0-14z" fill="#fff"/><path d="M24 42a8 8 0 1 0 8-8" stroke="#F5A524" stroke-width="4" fill="none"/><path d="M30 28l4 6-6 2" fill="#F5A524"/>`,
  moths: `${[[20, 22], [44, 26], [30, 44]].map(([x, y]) => `<ellipse cx="${x - 5}" cy="${y}" rx="6" ry="4" fill="#fff"/><ellipse cx="${x + 5}" cy="${y}" rx="6" ry="4" fill="#fff"/><rect x="${x - 1}" y="${y - 4}" width="2" height="8" fill="#2F3B52"/>`).join('')}`,
};

export function charmIcon(id: CharmId): string {
  const c = charm(id);
  return svg(`<path d="M32 2l26 15v30L32 62 6 47V17z" fill="${c.colour}" stroke="#2F3B52" stroke-width="3" stroke-linejoin="round"/><g transform="translate(6 6) scale(.81)">${GLYPH[id]}</g>`);
}
export const LOCKED_CHARM = svg(`<path d="M32 2l26 15v30L32 62 6 47V17z" fill="#D9C9A8" stroke="#B9AE9A" stroke-width="3" stroke-linejoin="round"/><text x="32" y="42" text-anchor="middle" font-size="28" font-weight="700" fill="#B9AE9A">?</text>`);

/** Who sounds like what: Shuffle and Bramble small and quick, Mrs Teacup slow, the bosses deep. */
const VOICES: Record<string, Pick<SpeakOpts, 'voice' | 'rate'>> = {
  wick: { voice: 'small' }, shuffle: { voice: 'small', rate: 1 }, bramble: { voice: 'small' }, teacup: { rate: 0.82 }, mop: { voice: 'big' }, ticktock: { voice: 'big', rate: 0.85 },
};
/** Under about a second of talking, a line is a noise, not a sentence, and is only shown. */
export const worthSaying = (text: string) => text.replace(/[^\p{L}\p{N}]/gu, '').length >= 10;
/** How long a bubble stays: at least as long as it takes to say. */
export const bubbleMs = (text: string, ms: number) => Math.max(ms, 900 + text.length * 72);
/** Says a line in that character's voice. A new line cuts off the old one. */
export function sayAs(face: string, text: string): void {
  // Not over the how-to-play cards, which are being read out
  if (worthSaying(text) && !gamePause.on) void speak(text, { priority: 'now', ...VOICES[face] });
}

export interface TowerHud {
  hearts(n: number, max: number, shield?: boolean): void;
  embers(n: number): void;
  /** `lit`: which of this floor's Lantern Stars are lit already. */
  map(f: Floor | null, current: number, visited: Set<number>, cleared: Set<number>, lit?: number[]): void;
  /** The floor's three stars pop up for a moment, the new one last. */
  floorStars(have: boolean[], fresh: number): void;
  /** An ember hops from here (px) up to the ember pill. */
  flyEmber(x: number, y: number): void;
  charms(held: CharmId[]): void;
  power(id: CharmId | null, ready01: number): void;
  boss(face: string | null, hp01: number): void;
  say(face: string, text: string, ms?: number): void;
  big(text: string, colour?: string): void;
  /** Big picture cards: pick 1 of 3 charms. Tap one to hear it, then the tick (or the card again) to take it. `star` marks an easy good one. */
  pick(ids: CharmId[], star: boolean, onPick: (id: CharmId) => void): void;
  fade(on: boolean): void;
  showRunBits(on: boolean): void;
  dispose(): void;
}

const ROOM_ICONS: Partial<Record<RoomKind, string>> = { stairs: STAIRS, boss: BOSS, treasure: CHEST, tea: TEACUP };
const iconImages = new Map<string, HTMLImageElement>();
function iconImage(markup: string): HTMLImageElement {
  let img = iconImages.get(markup);
  if (!img) {
    img = new Image();
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(markup.replace('class="icon" ', ''))}`;
    iconImages.set(markup, img);
  }
  return img;
}

/** The one to follow if you can't read them all: the simplest useful charm on offer. */
export const shufflesPick = (ids: CharmId[]): CharmId => (['tea', 'jam', 'firefly', 'bigpuff'] as CharmId[]).find((id) => ids.includes(id)) ?? ids[0];

export function createTowerHud(parent: HTMLElement, o: { onHome: () => void; onTap?: (e: PointerEvent) => void }): TowerHud {
  const top = h('div', { class: 'topbar tower-top' });
  const heartsBox = h('div', { class: 'pill tower-hearts', 'aria-label': 'hearts' });
  const emberPill = h('div', { class: 'pill tower-embers', 'aria-label': 'embers' }, el(EMBER), h('b', {}, '0'));
  const charmRow = h('div', { class: 'tower-charms', 'aria-label': 'charms' });
  const home = button({ icon: 'pause', aria: 'Pause', colour: 'blue', round: true, onClick: o.onHome });
  top.append(heartsBox, emberPill, charmRow, h('div', { class: 'spacer' }), home);
  parent.append(top);

  const MW = 220, MH = 220;
  const map = h('canvas', { class: 'tower-map', width: MW, height: MH, 'aria-hidden': 'true' }) as HTMLCanvasElement;
  const mapWrap = h('div', { class: 'tower-map-wrap' }, map);
  parent.append(mapWrap);

  const bossBar = h('div', { class: 'tower-boss', style: 'display:none' });
  const bossFace = h('span', { class: 'face' });
  const pips = Array.from({ length: 5 }, () => h('i', { class: 'pip' }, h('b', {}, 'Zz')));
  bossBar.append(bossFace, ...pips);
  parent.append(bossBar);

  const bubble = h('div', { class: 'turbo-bubble tower-bubble', role: 'status' });
  const face = h('span', { class: 'face' });
  const text = h('span', {});
  // The ear stays for a while after the bubble has gone, in the same place
  const ear = h('div', { class: 'tower-ear' }, sayAgainButton(() => { bubble.classList.add('on'); hideLater(bubbleMs(text.textContent ?? '', 2600)); void sayAgain(); }));
  bubble.append(face, text);
  parent.append(bubble, ear);
  const spareEmbers: HTMLElement[] = [];
  let bubbleT = 0, earT = 0;
  const hideLater = (ms: number) => {
    clearTimeout(bubbleT); clearTimeout(earT);
    ear.classList.add('on');
    bubbleT = window.setTimeout(() => bubble.classList.remove('on'), ms);
    earT = window.setTimeout(() => ear.classList.remove('on'), ms + 8000);
  };
  const bigText = h('div', { class: 'turbo-big tower-big' });
  parent.append(bigText);
  const fader = h('div', { class: 'tower-fade' });
  parent.append(fader);

  const offTouch = touchControls(parent, [
    { button: 'c', label: 'Charm', colour: 'purple', small: true, size: 72 },
    { button: 'b', label: 'Whoosh', colour: 'blue', small: true, size: 72 },
    { button: 'a', label: 'Puff', colour: 'orange', size: 96 },
  ], { onTap: o.onTap });
  const btn = (label: string) => parent.querySelector<HTMLElement>(`.touch .tbtn[aria-label="${label}"]`)!;
  const puffBtn = btn('Puff'), dashBtn = btn('Whoosh'), charmBtn = btn('Charm');
  puffBtn.innerHTML = PUFF; dashBtn.innerHTML = DASH;
  for (const b of [puffBtn, dashBtn]) (b.firstElementChild as HTMLElement).style.cssText = 'width:64%;height:64%';
  // Hide the whole cell, so its word goes too
  const charmCell = charmBtn.parentElement as HTMLElement;
  charmCell.style.display = 'none';
  let powerId: CharmId | null = null;

  let lastHearts = '';
  return {
    hearts(n, max, shield) {
      const key = `${n}/${max}/${shield}`;
      if (key === lastHearts) return;
      lastHearts = key;
      heartsBox.replaceChildren(...Array.from({ length: max }, (_, i) => el(i < n ? FLAME : FLAME_OUT)));
      if (shield) heartsBox.append(el(charmIcon('jam')));
      heartsBox.classList.toggle('low', n <= 1);
    },
    embers(n) { (emberPill.querySelector('b') as HTMLElement).textContent = String(n); },
    map(f, current, visited, cleared, lit = []) {
      const c = map.getContext('2d')!;
      c.clearRect(0, 0, MW, MH);
      mapWrap.style.visibility = f ? '' : 'hidden';
      if (!f) return;
      const xs = f.rooms.map((r) => r.gx), ys = f.rooms.map((r) => r.gy);
      const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
      const cols = maxX - minX + 1, rows = maxY - minY + 1;
      const cell = Math.min(54, (MW - 16) / cols, (MH - 16) / rows);
      const ox = (MW - cols * cell) / 2, oy = (MH - rows * cell) / 2;
      const at = (gx: number, gy: number): [number, number] => [ox + (gx - minX) * cell + cell / 2, oy + (gy - minY) * cell + cell / 2];
      // Corridors first
      c.strokeStyle = '#FFF8EC'; c.lineWidth = 6; c.lineCap = 'round';
      for (const r of f.rooms) for (const to of Object.values(r.doors)) {
        if (to === undefined || to < r.id) continue;
        const [x1, y1] = at(r.gx, r.gy), [x2, y2] = at(f.rooms[to].gx, f.rooms[to].gy);
        c.globalAlpha = visited.has(r.id) || visited.has(to) ? 1 : 0.35;
        c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke();
      }
      c.globalAlpha = 1;
      for (const r of f.rooms) {
        const [x, y] = at(r.gx, r.gy);
        const s = cell * 0.72;
        const seen = visited.has(r.id);
        c.fillStyle = r.id === current ? '#FFD84D' : seen ? (cleared.has(r.id) ? '#3BA7E8' : '#5B3FA8') : 'rgba(253,243,225,.18)';
        c.strokeStyle = '#FFF8EC'; c.lineWidth = 3;
        c.beginPath(); c.roundRect(x - s / 2, y - s / 2, s, s, 8); c.fill(); c.stroke();
        const icon = ROOM_ICONS[r.kind];
        if (icon) { const img = iconImage(icon); if (img.complete) c.drawImage(img, x - s * 0.36, y - s * 0.36, s * 0.72, s * 0.72); }
        if (seen && r.star !== undefined) { const img = iconImage(lit.includes(r.star) ? LANTERN_STAR : STAR_OUT), w = s * 0.55; if (img.complete) c.drawImage(img, x + s * 0.12, y - s * 0.72, w, w); }
        if (r.id === current) { const img = iconImage(FLAME); if (img.complete) c.drawImage(img, x - s * 0.3, y - s * 0.34, s * 0.6, s * 0.6); }
      }
    },
    charms(held) {
      charmRow.replaceChildren(...held.map((id) => el(charmIcon(id))));
    },
    power(id, ready) {
      if (id !== powerId) {
        powerId = id;
        charmCell.style.display = id ? '' : 'none';
        if (id) { charmBtn.innerHTML = charmIcon(id); (charmBtn.firstElementChild as HTMLElement).style.cssText = 'width:74%;height:74%'; }
      }
      charmBtn.style.opacity = ready >= 1 ? '1' : '0.45';
      charmBtn.classList.toggle('ready', ready >= 1);
    },
    boss(f, hp) {
      bossBar.style.display = f ? '' : 'none';
      if (f) { if (bossFace.dataset.f !== f) { bossFace.innerHTML = FACES[f] ?? ''; bossFace.dataset.f = f; }
        // Each pip falls asleep in turn, from the right
        const left = Math.max(0, hp) * 5;
        pips.forEach((p, i) => { p.style.setProperty('--k', String(1 - Math.max(0, Math.min(1, left - i)))); p.classList.toggle('zz', left - i <= 0.001); });
        bossBar.setAttribute('aria-label', `${pips.filter((p) => p.classList.contains('zz')).length} of 5 calm`); }
      parent.classList.toggle('tower-bossing', !!f);
    },
    say(f, t, ms = 3600) {
      face.innerHTML = FACES[f] ?? f;
      text.textContent = t;
      bubble.classList.add('on');
      if (worthSaying(t)) hideLater(bubbleMs(t, ms)); else { clearTimeout(bubbleT); bubbleT = window.setTimeout(() => bubble.classList.remove('on'), ms); }
      sayAs(f, t);
    },
    floorStars(have, fresh) {
      parent.querySelector('.tower-stars')?.remove();
      const box = h('div', { class: 'tower-stars', role: 'status', 'aria-label': `${have.filter(Boolean).length} of 3 floor stars` },
        ...have.map((on, i) => h('span', { class: i === fresh ? 'fresh' : '', html: on ? LANTERN_STAR : STAR_OUT })));
      parent.append(box);
      setTimeout(() => box.remove(), 2600);
    },
    flyEmber(x, y) {
      const to = emberPill.getBoundingClientRect(), base = parent.getBoundingClientRect();
      const land = () => { sfx('coin'); emberPill.classList.remove('bump'); void emberPill.offsetWidth; emberPill.classList.add('bump'); };
      const e = spareEmbers.pop() ?? h('span', { class: 'tower-fly', html: EMBER });
      if (!e.animate || document.documentElement.classList.contains('calm')) { land(); return; }
      parent.append(e);
      const ex = to.left - base.left + 8, ey = to.top - base.top + 6;
      e.animate([
        { transform: `translate(${x - 16}px, ${y - 16}px) scale(1)` },
        { transform: `translate(${(x + ex) / 2}px, ${Math.min(y, ey) + Math.abs(y - ey) * 0.15}px) scale(1.25)`, offset: 0.55 },
        { transform: `translate(${ex}px, ${ey}px) scale(.8)` },
      ], { duration: 480, easing: 'ease-in' }).onfinish = () => { e.remove(); if (spareEmbers.length < 12) spareEmbers.push(e); land(); };
    },
    big(t, colour = '#FFF8EC') {
      bigText.textContent = t;
      bigText.style.color = colour;
      bigText.classList.remove('pop'); void bigText.offsetWidth; bigText.classList.add('pop');
    },
    pick(ids, star, onPick) {
      const wrap = h('div', { class: 'panel tower-pick' });
      const card = h('div', { class: 'card tower-pick-card', role: 'dialog', 'aria-label': 'Pick a charm' });
      card.append(h('div', { class: 'tower-pick-head', html: FACES.shuffle }, h('h2', {}, 'Pick a charm!')));
      const row = h('div', { class: 'tower-pick-row' });
      let chosen = false, sel = -1;
      const best = star ? shufflesPick(ids) : null;
      const cards: HTMLElement[] = [], ticks: HTMLElement[] = [];
      const take = (i: number) => {
        if (chosen) return;
        chosen = true;
        sfx('sparkle');
        cards[i].classList.add('chosen');
        setTimeout(() => { wrap.remove(); onPick(ids[i]); }, 380);
      };
      const mark = (i: number, aloud: boolean) => {
        sel = i;
        cards.forEach((b, k) => b.classList.toggle('sel', k === i));
        ticks.forEach((b, k) => { b.classList.toggle('on', k === i); b.tabIndex = k === i ? 0 : -1; });
        if (aloud) { sfx('tap'); sayAs('wick', `${charm(ids[i]).name}. ${charm(ids[i]).says}.`); }
      };
      ids.forEach((id, i) => {
        const c = charm(id);
        const b = h('button', { class: 'tower-charm-card', type: 'button', 'aria-label': `${c.name}: ${c.says}${id === best ? ". Shuffle's pick" : ''}`, style: `--c:${c.colour};animation-delay:${i * 0.08}s` },
          h('span', { class: 'pic', html: charmIcon(id) }), h('b', {}, c.name), h('span', { class: 'says' }, c.says),
          id === best ? h('span', { class: 'tower-best', html: icons.star }) : null);
        const tick = h('button', { class: 'btn round green tower-tick', type: 'button', 'aria-label': `Take ${c.name}`, tabindex: '-1', html: icons.tick });
        // One tap to hear it, another to take it
        b.addEventListener('click', () => { if (sel === i) take(i); else mark(i, true); });
        tick.addEventListener('click', () => { if (sel === i) take(i); });
        cards.push(b); ticks.push(tick);
        row.append(h('div', { class: 'tower-pick-slot' }, b, tick));
      });
      card.append(row);
      wrap.append(card);
      parent.append(wrap);
      sayAs('shuffle', best ? 'Pick a charm! Tap one to hear about it. I like the one with the star.' : 'Pick a charm!');
      // Keyboard and gamepad: 1, 2, 3 or arrows then A
      const key = (e: KeyboardEvent) => {
        if (!wrap.isConnected) { window.removeEventListener('keydown', key); return; }
        if (e.key === 'ArrowLeft') mark(sel < 0 ? 0 : Math.max(0, sel - 1), true);
        else if (e.key === 'ArrowRight') mark(sel < 0 ? Math.min(1, ids.length - 1) : Math.min(ids.length - 1, sel + 1), true);
        else if (['1', '2', '3'].includes(e.key) && ids[Number(e.key) - 1]) { mark(Number(e.key) - 1, false); take(sel); }
        else if (e.key === 'Enter' || e.key === ' ' || e.key === 'j') { e.preventDefault(); if (sel < 0) mark(Math.min(1, ids.length - 1), true); else take(sel); }
      };
      window.addEventListener('keydown', key);
    },
    fade(on) { fader.classList.toggle('on', on); },
    showRunBits(on) {
      mapWrap.style.display = on ? '' : 'none';
      heartsBox.style.display = on ? '' : 'none';
      charmRow.style.display = on ? '' : 'none';
    },
    dispose() {
      clearTimeout(bubbleT); clearTimeout(earT);
      hush();
      offTouch();
      top.remove(); mapWrap.remove(); bossBar.remove(); bubble.remove(); ear.remove(); bigText.remove(); fader.remove();
      parent.querySelectorAll('.tower-pick').forEach((x) => x.remove());
    },
  };
}

export const ALL_CHARMS = CHARMS.map((c) => c.id);
