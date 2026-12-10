/**
 * Bible Quest's buttons and drawn icons. Unlike the rest of the app's buttons
 * these make no sound at all: the whole section is quiet.
 */
import { h } from '../ui/dom';

export const el = h;

const svg = (body: string) => `<svg viewBox="0 0 64 64" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const INK = '#23324A';

export const ICONS = {
  back: svg(`<path d="M38 14L20 32l18 18" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`),
  undo: svg(`<path d="M22 20H40a14 14 0 0 1 0 28H24" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M28 8L14 20l14 12z" fill="${INK}"/>`),
  redo: svg(`<path d="M42 20H24a14 14 0 0 0 0 28h16" fill="none" stroke="${INK}" stroke-width="7" stroke-linecap="round"/><path d="M36 8l14 12-14 12z" fill="${INK}"/>`),
  save: svg(`<rect x="10" y="10" width="44" height="44" rx="8" fill="#7BC74D" stroke="${INK}" stroke-width="4"/><path d="M20 33l8 8 16-18" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`),
  print: svg(`<rect x="18" y="8" width="28" height="16" fill="#fff" stroke="${INK}" stroke-width="4"/><rect x="8" y="22" width="48" height="24" rx="6" fill="#8ED0FF" stroke="${INK}" stroke-width="4"/><rect x="18" y="38" width="28" height="18" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M24 45h16M24 51h10" stroke="${INK}" stroke-width="3"/><circle cx="47" cy="30" r="3" fill="${INK}"/>`),
  bucket: svg(`<path d="M14 26l20-14 18 22-20 14z" fill="#FFD84D" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M14 26q-6 14 2 22" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/><path d="M50 40q6 8 2 14t-7-4q1-6 5-10z" fill="#3B6FE0" stroke="${INK}" stroke-width="3"/>`),
  brush: svg(`<path d="M44 8l12 12-22 22-12-12z" fill="#F5A524" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M22 30l12 12-6 6c-4 4-10 4-14 8-4-4-6-10-2-14z" fill="#E5484D" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/>`),
  rubber: svg(`<path d="M10 40L34 16l20 20-24 24H20z" fill="#F2729B" stroke="${INK}" stroke-width="4" stroke-linejoin="round"/><path d="M22 28l20 20" stroke="${INK}" stroke-width="4"/><path d="M10 40l10 20" stroke="${INK}" stroke-width="4"/>`),
  pictures: svg(`<rect x="6" y="12" width="40" height="34" rx="5" fill="#fff" stroke="${INK}" stroke-width="4"/><rect x="18" y="20" width="40" height="34" rx="5" fill="#BFE6FF" stroke="${INK}" stroke-width="4"/><circle cx="30" cy="31" r="5" fill="#FFD84D"/><path d="M22 50l12-10 8 6 6-4 8 8" fill="#7BC74D" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`),
  cross: svg(`<path d="M18 18l28 28M46 18L18 46" stroke="${INK}" stroke-width="8" stroke-linecap="round"/>`),
  next: svg(`<rect x="8" y="10" width="34" height="44" rx="5" fill="#fff" stroke="${INK}" stroke-width="4"/><path d="M14 40q8-10 16-2t8-6" fill="none" stroke="#7BC74D" stroke-width="4" stroke-linecap="round"/><circle cx="48" cy="40" r="12" fill="#3B6FE0" stroke="${INK}" stroke-width="3"/><path d="M48 34v12M42 40h12" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`),
  bin: svg(`<rect x="16" y="20" width="32" height="36" rx="5" fill="#fff" stroke="${INK}" stroke-width="4"/><rect x="10" y="12" width="44" height="8" rx="4" fill="#E5484D" stroke="${INK}" stroke-width="3"/><path d="M26 28v20M38 28v20" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`),
};

export interface BqButton { icon?: string; label: string; onClick: () => void; cls?: string; showLabel?: boolean }

/** A big, quiet button: a picture first, its word underneath. */
export function bqButton(o: BqButton): HTMLButtonElement {
  const b = h('button', { class: `bq-btn ${o.cls ?? ''}`, type: 'button', 'aria-label': o.label },
    o.icon ? h('span', { class: 'bq-ico', html: o.icon }) : null,
    o.showLabel === false ? null : h('span', { class: 'bq-word' }, o.label));
  b.addEventListener('click', o.onClick);
  return b;
}
