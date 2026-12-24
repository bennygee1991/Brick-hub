/**
 * What each place looks like inside: the picture behind, who looks after it, and
 * how high the counter is, so things for sale stand on it. A new place only adds
 * data here and in words.ts. The drawings here are the fallback: a place works
 * the same if its pictures can't be fetched.
 */
import { pictureUrl, preload, spriteEl } from '../../core/sprites';
import { h } from '../../ui/dom';
import * as A from './art';
import type { KeeperId, Place, PlaceId } from './words';

/** Percent up from the bottom: the top of the counter (or the grass, or the platform). */
export const COUNTER: Record<PlaceId, number> = { ecole: 38, boulangerie: 38, marche: 38, parc: 46, gare: 38, maison: 38 };

/** The addresses of the pictures made in Blender (art/blender/french). Fetched, and ready to show at once. */
const ready = new Map<string, Promise<string | null>>();
function picture(name: string): Promise<string | null> {
  let p = ready.get(name);
  if (!p) {
    p = pictureUrl('french', name).then((url) => url && new Promise<string | null>((done) => {
      const i = new Image();
      i.onload = () => done(url); i.onerror = () => done(null);
      i.src = url;
    }));
    ready.set(name, p);
    void p.then((url) => { if (!url) ready.delete(name); });      // the next ask tries again
  }
  return p;
}
/** Fetches a place's room and whoever looks after it, on the way to its door. */
export function readyScene(p: Place): void { void picture(`interior_${p.id}`); void preload('french', [`keeper_${p.keeper}`]); }

/** The cakes, the fruit and the faces: once they are here, they lie over the drawn ones (`.ft-made` in styles.css). */
export function dressPictures(root: HTMLElement): void {
  void picture('sheet_items').then((url) => { if (url) { root.style.setProperty('--ft-items', `url("${url}")`); root.classList.add('ft-made'); } });
  for (const id of ['lucie', 'miette', 'prune', 'tictac'] as const) void picture(`face_${id}`).then((url) => { if (url) { root.style.setProperty(`--ft-face-${id}`, `url("${url}")`); root.classList.add(`ft-face-${id}`); } });
}
/** The picture behind a place, over a plain wall and counter in its colour. */
export function backdrop(p: Place): HTMLElement {
  const el = h('div', { class: `ft-back ${p.id}`, 'aria-hidden': 'true', style: `--counter:${COUNTER[p.id]}%` });
  void picture(`interior_${p.id}`).then((url) => {
    if (!url) return;
    const img = h('img', { alt: '', src: url, draggable: 'false' });
    el.append(img);
    requestAnimationFrame(() => img.classList.add('in'));
  });
  return el;
}

const INK = '#23324A', st = (w = 3) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const eyes = (y: number, gap = 14, r = 5) => [60 - gap, 60 + gap].map((x) => `<ellipse cx="${x}" cy="${y}" rx="${r * 0.85}" ry="${r}" fill="${INK}"/><circle cx="${x + 1.6}" cy="${y - 1.8}" r="1.6" fill="#fff"/>`).join('');
const cheeks = (y: number, gap = 24) => [60 - gap, 60 + gap].map((x) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="3.2" fill="#F2729B" opacity=".55"/>`).join('');
const fig = (body: string, head: string) => `<svg viewBox="0 0 120 160" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${body}<g class="k-head">${head}</g></svg>`;
export const KEEPER_SVG: Record<KeeperId, string> = {
  lucie: fig(
    `<path d="M24 160c0-34 12-52 36-52s36 18 36 52z" fill="#FFFFFF" ${st()}/>${[120, 130, 140, 150].map((y) => `<path d="M${y < 128 ? 36 : 30} ${y}h${y < 128 ? 48 : 60}" stroke="#2F3B52" stroke-width="4.5"/>`).join('')}<path d="M40 110l42 46" stroke="#FFD84D" stroke-width="6"/><rect x="70" y="138" width="26" height="20" rx="5" fill="#FFD84D" ${st()}/>`,
    `<path d="M26 82c-8-34 6-58 34-58s42 24 34 58c-2 12-8 18-14 18H40c-6 0-12-6-14-18z" fill="#A86B3C" ${st()}/><ellipse cx="60" cy="74" rx="27" ry="29" fill="#FFC2A1" ${st()}/><path d="M33 68c2-18 12-26 27-26s25 8 27 26c-8-8-17-11-27-10-10-1-19 2-27 10z" fill="#A86B3C" ${st(2.4)}/><path d="M28 48c2-18 18-28 38-24 16 2 26 12 26 24-18-6-44-6-64 0z" fill="#E5484D" ${st()}/><path d="M66 24l3-8" ${st(4)}/>${eyes(76, 11)}${cheeks(86, 18)}<path d="M52 90q8 7 16 0" fill="none" ${st(2.6)}/>`),
  miette: fig(
    `<ellipse cx="60" cy="140" rx="46" ry="40" fill="#D9A066" ${st()}/><path d="M34 116h52l6 44H28z" fill="#FFFFFF" ${st()}/><rect x="48" y="136" width="24" height="18" rx="4" fill="#FFF8EC" ${st(2.4)}/><path d="M66 136V120" stroke="#A86B3C" stroke-width="5" stroke-linecap="round"/><ellipse cx="66" cy="118" rx="5" ry="6" fill="#A86B3C"/>`,
    `<circle cx="31" cy="60" r="11" fill="#D9A066" ${st()}/><circle cx="89" cy="60" r="11" fill="#D9A066" ${st()}/><ellipse cx="60" cy="82" rx="37" ry="33" fill="#D9A066" ${st()}/><path d="M36 54V36c-12-2-10-22 6-20 4-14 32-14 36 0 16-2 18 18 6 20v18z" fill="#FFFFFF" ${st()}/><path d="M36 46h48" ${st(2.4)}/><ellipse cx="60" cy="95" rx="18" ry="13" fill="#FFF8EC" ${st(2.2)}/>${eyes(78)}<ellipse cx="60" cy="89" rx="5.5" ry="4" fill="${INK}"/><path d="M52 98q8 6 16 0" fill="none" ${st(2.4)}/>${cheeks(90, 27)}`),
  prune: fig(
    `<path d="M14 160c-4-40 14-60 46-60s50 20 46 60z" fill="#A86B3C" ${st()}/><ellipse cx="60" cy="142" rx="30" ry="32" fill="#FFC2A1" ${st(2.4)}/><path d="M38 128h44l5 32H33z" fill="#FFFFFF" ${st()}/>${[43, 56, 69].map((x) => `<path d="M${x} 129v31" stroke="#5DB143" stroke-width="7"/>`).join('')}`,
    `${[[22, 76], [24, 54], [38, 38], [58, 30], [78, 36], [94, 52], [98, 76]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="13" fill="#A86B3C" ${st()}/>`).join('')}<circle cx="60" cy="72" r="38" fill="#A86B3C"/><ellipse cx="60" cy="82" rx="30" ry="26" fill="#FFC2A1" ${st()}/><circle cx="34" cy="62" r="8" fill="#FFC2A1" ${st(2.4)}/><circle cx="86" cy="62" r="8" fill="#FFC2A1" ${st(2.4)}/>${eyes(80, 12)}<ellipse cx="60" cy="88" rx="5" ry="4" fill="${INK}"/><path d="M52 96q8 6 16 0" fill="none" ${st(2.4)}/>${cheeks(92, 20)}`),
  tictac: fig(
    `<path d="M22 118c0-40 14-60 38-60s38 20 38 60c0 28-14 42-38 42s-38-14-38-42z" fill="#B9AE9A" ${st()}/><path d="M22 104c-12 10-12 32-2 40l10-20zM98 104c12 10 12 32 2 40l-10-20z" fill="#B9AE9A" ${st()}/><ellipse cx="60" cy="130" rx="24" ry="26" fill="#FFF8EC" ${st(2.4)}/><path d="M42 104q18 16 36 0" fill="none" stroke="#E5484D" stroke-width="4"/><rect x="53" y="112" width="15" height="9" rx="4" fill="#CBD5E1" ${st(2)}/>`,
    `<path d="M28 62l-2-22 18 10zM92 62l2-22-18 10z" fill="#B9AE9A" ${st()}/><circle cx="44" cy="78" r="18" fill="#FFF8EC" ${st()}/><circle cx="76" cy="78" r="18" fill="#FFF8EC" ${st()}/>${eyes(78, 15, 8)}<path d="M54 86h12l-6 12z" fill="#F5A524" ${st(2.2)}/><path d="M28 56c0-20 12-30 32-30s32 10 32 30c-20-6-44-6-64 0z" fill="#2F3B52" ${st()}/><path d="M29 50c20-6 42-6 62 0" fill="none" stroke="#FFD84D" stroke-width="5"/><path d="M30 57q30-10 60 0l-4 7q-26-8-52 0z" fill="#23324A"/>`),
};

const ACTS = ['idle', 'talk', 'cheer'];
/** Whoever looks after the place, standing behind the counter. `talk(true)` while they speak. */
export function keeperEl(id: KeeperId, size: number): { el: HTMLElement; talk(on: boolean): void; cheer(): void } {
  const el = h('div', { class: `ft-keeper ${id}`, 'aria-hidden': 'true' });
  const as = (act: string) => { const s = spriteEl('french', `keeper_${id}`, `${id}_${act}`, { size, with: ACTS.map((a) => `${id}_${a}`), fallback: KEEPER_SVG[id] }); s.classList.add(act); return s; };
  el.append(...ACTS.map(as));
  let t: ReturnType<typeof setTimeout> | undefined;
  return {
    el, talk: (on) => el.classList.toggle('talk', on),
    cheer: () => { el.classList.add('cheer'); clearTimeout(t); t = setTimeout(() => el.classList.remove('cheer'), 1700); },
  };
}
/** Their face, for the bubble on a screen too narrow for the whole of them. */
export const keeperFace = (id: KeeperId) => (id === 'lucie' ? A.LUCIE : KEEPER_SVG[id].replace('0 0 120 160"', `10 20 100 100" data-face="${id}"`));
