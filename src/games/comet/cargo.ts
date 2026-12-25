/**
 * Cargo for the Cargo Terminal's contracts: a picture for each kind of cargo,
 * the crates that hang under the ship, and the credit and reputation icons.
 */
import * as THREE from 'three';
import { cyl, mat, put, rbox, sphere } from '../../hub/toy';
import { toy } from './art';
import type { CargoKind } from './economy/rules';

const svg = (b: string) => `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
const crate = (fill: string, edge: string, mark: string) => svg(`<rect x="8" y="12" width="48" height="42" rx="6" fill="${fill}" stroke="${edge}" stroke-width="3"/><path d="M8 24h48" stroke="${edge}" stroke-width="3"/>${mark}`);

export const CARGO_COLOURS: Record<CargoKind, [string, string]> = {
  parcel: ['#D9A066', '#A86B3C'],
  fragile: ['#BFE6FF', '#3BA7E8'],
  heavy: ['#94A3B8', '#66768D'],
  medical: ['#FFFFFF', '#E5484D'],
  food: ['#FFC2A1', '#F5A524'],
  rare: ['#CBD5E1', '#8B5CF6'],
  science: ['#9EE6C9', '#2EC4B6'],
};

export const CARGO_ICONS: Record<CargoKind, string> = {
  parcel: crate('#D9A066', '#A86B3C', '<path d="M32 12v12" stroke="#A86B3C" stroke-width="3"/><path d="M22 36h20M22 44h14" stroke="#A86B3C" stroke-width="3" stroke-linecap="round"/>'),
  fragile: crate('#BFE6FF', '#3BA7E8', '<path d="M24 30h16l-2 10c-1 4-4 5-6 5s-5-1-6-5z" fill="#fff" stroke="#3BA7E8" stroke-width="2.5"/><path d="M32 45v4M27 50h10" stroke="#3BA7E8" stroke-width="2.5" stroke-linecap="round"/>'),
  heavy: crate('#94A3B8', '#66768D', '<path d="M24 34h16l4 14H20z" fill="#2F3B52"/><circle cx="32" cy="31" r="4" fill="none" stroke="#2F3B52" stroke-width="3"/>'),
  medical: crate('#FFFFFF', '#E5484D', '<path d="M28 30h8v6h6v8h-6v6h-8v-6h-6v-8h6z" fill="#E5484D"/>'),
  food: crate('#FFC2A1', '#F5A524', '<circle cx="32" cy="40" r="9" fill="#F5A524"/><path d="M32 31q2-5 6-6" stroke="#5DB143" stroke-width="3" fill="none"/><path d="M32 33l1.5 3.5h3.5l-3 2 1 3.5-3-2-3 2 1-3.5-3-2h3.5z" fill="#FFF1A8"/>'),
  rare: crate('#CBD5E1', '#8B5CF6', '<path d="M32 28l9 8-9 14-9-14z" fill="#C9A7FF" stroke="#8B5CF6" stroke-width="2"/><path d="M23 36h18" stroke="#8B5CF6" stroke-width="2"/>'),
  science: crate('#9EE6C9', '#2EC4B6', '<path d="M28 28h8v6l6 12c1 2 0 4-2 4H24c-2 0-3-2-2-4l6-12z" fill="#fff" stroke="#2EC4B6" stroke-width="2.5"/><path d="M24 44h16l2 4c0 1-1 2-2 2H24c-1 0-2-1-2-2z" fill="#2EC4B6"/>'),
};

/** Credits: a teal coin with a little comet on it. */
export let CREDIT_ICON = svg('<circle cx="32" cy="32" r="27" fill="#2EC4B6" stroke="#23324A" stroke-width="3"/><circle cx="32" cy="32" r="20" fill="none" stroke="#9EE6C9" stroke-width="3"/><path d="M36 23L16 41q14 5 27-9z" fill="#FFF1A8"/><circle cx="39" cy="27" r="8" fill="#FFD84D" stroke="#23324A" stroke-width="3"/>');
/** Reputation: a ribbon badge. */
export let REP_ICON = svg('<path d="M8 14h6l4-3 4 3h4l4-3 4 3h4l4-3 4 3h10v36H46l-4 3-4-3h-4l-4 3-4-3h-4l-4 3-4-3H8z" fill="#FFFFFF" stroke="#23324A" stroke-width="3" stroke-linejoin="round"/><path d="M14 21h36v22H14z" fill="#FFC2A1"/><path d="M14 21l18 13 18-13" fill="none" stroke="#23324A" stroke-width="3" stroke-linejoin="round"/><path d="M32 46c-9-6-11-9-11-13 0-6 8-8 11-2 3-6 11-4 11 2 0 4-2 7-11 13z" fill="#E5484D" stroke="#23324A" stroke-width="3" stroke-linejoin="round"/>');
/** The token and the stamp as pictures of the toys (pics.ts). */
export function moneyPictures(token: string | null, stamp: string | null): void { CREDIT_ICON = token ?? CREDIT_ICON; REP_ICON = stamp ?? REP_ICON; }
export const HEAVY_TAG = svg('<path d="M18 28h28l6 26H12z" fill="#2F3B52"/><circle cx="32" cy="22" r="7" fill="none" stroke="#2F3B52" stroke-width="5"/>');

/** A crate to hang under the ship. */
export function crateModel(kind: CargoKind): THREE.Group {
  const made = toy(`crate_${kind}`);
  if (made) return made;
  const g = new THREE.Group();
  const [fill, edge] = CARGO_COLOURS[kind];
  put(g, rbox(1.1, 0.9, 1.1, 0.12), mat(fill, 0.55), 0, 0, 0);
  const band = mat(edge, 0.45);
  put(g, rbox(1.14, 0.14, 1.14, 0.05), band, 0, 0.25, 0, false);
  put(g, rbox(0.14, 0.94, 1.14, 0.05), band, 0, 0, 0, false);
  if (kind === 'medical') { put(g, rbox(0.5, 0.16, 0.02, 0.02), mat('#E5484D', 0.4), 0.3, -0.1, 0.57, false); put(g, rbox(0.16, 0.5, 0.02, 0.02), mat('#E5484D', 0.4), 0.3, -0.1, 0.57, false); }
  if (kind === 'rare') put(g, new THREE.OctahedronGeometry(0.25), mat('#C9A7FF', 0.2, '#8B5CF6'), 0, 0.62, 0, false);
  if (kind === 'food') put(g, sphere(0.22, 10, 8), mat('#F5A524', 0.5), 0.25, 0.6, 0.2, false);
  if (kind === 'science') put(g, cyl(0.12, 0.2, 0.4, 10), mat('#2EC4B6', 0.2, '#2EC4B6'), -0.25, 0.65, 0.2, false);
  if (kind === 'fragile') put(g, cyl(0.16, 0.12, 0.35, 10), new THREE.MeshStandardMaterial({ color: '#BFE6FF', transparent: true, opacity: 0.7, roughness: 0.1 }), 0.2, 0.63, -0.2, false);
  if (kind === 'heavy') put(g, sphere(0.3, 10, 8), mat('#B9AE9A', 0.9), 0, 0.6, 0, false);
  return g;
}
