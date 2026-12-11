/**
 * Cargo for the Cargo Terminal's contracts: a picture for each kind of cargo,
 * the crates that hang under the ship, and the credit and reputation icons.
 */
import * as THREE from 'three';
import { cyl, mat, put, rbox, sphere } from '../../hub/toy';
import type { CargoKind } from './economy/rules';

const svg = (b: string) => `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
const crate = (fill: string, edge: string, mark: string) => svg(`<rect x="8" y="12" width="48" height="42" rx="6" fill="${fill}" stroke="${edge}" stroke-width="3"/><path d="M8 24h48" stroke="${edge}" stroke-width="3"/>${mark}`);

export const CARGO_COLOURS: Record<CargoKind, [string, string]> = {
  parcel: ['#D9A066', '#8A5A32'],
  fragile: ['#BFEFFF', '#3A86FF'],
  heavy: ['#94A3B8', '#475569'],
  medical: ['#FBFBF8', '#E8443A'],
  food: ['#FFD6A5', '#E07A1F'],
  rare: ['#E9D5FF', '#7C5CFF'],
  science: ['#D1FAE5', '#14957F'],
};

export const CARGO_ICONS: Record<CargoKind, string> = {
  parcel: crate('#D9A066', '#8A5A32', '<path d="M32 12v12" stroke="#8A5A32" stroke-width="3"/><path d="M22 36h20M22 44h14" stroke="#8A5A32" stroke-width="3" stroke-linecap="round"/>'),
  fragile: crate('#BFEFFF', '#3A86FF', '<path d="M24 30h16l-2 10c-1 4-4 5-6 5s-5-1-6-5z" fill="#fff" stroke="#3A86FF" stroke-width="2.5"/><path d="M32 45v4M27 50h10" stroke="#3A86FF" stroke-width="2.5" stroke-linecap="round"/>'),
  heavy: crate('#94A3B8', '#475569', '<path d="M24 34h16l4 14H20z" fill="#2B2F45"/><circle cx="32" cy="31" r="4" fill="none" stroke="#2B2F45" stroke-width="3"/>'),
  medical: crate('#FBFBF8', '#E8443A', '<path d="M28 30h8v6h6v8h-6v6h-8v-6h-6v-8h6z" fill="#E8443A"/>'),
  food: crate('#FFD6A5', '#E07A1F', '<circle cx="32" cy="40" r="9" fill="#FF8C42"/><path d="M32 31q2-5 6-6" stroke="#3F8F4F" stroke-width="3" fill="none"/><path d="M32 33l1.5 3.5h3.5l-3 2 1 3.5-3-2-3 2 1-3.5-3-2h3.5z" fill="#FFE680"/>'),
  rare: crate('#E9D5FF', '#7C5CFF', '<path d="M32 28l9 8-9 14-9-14z" fill="#B48CF2" stroke="#7C5CFF" stroke-width="2"/><path d="M23 36h18" stroke="#7C5CFF" stroke-width="2"/>'),
  science: crate('#D1FAE5', '#14957F', '<path d="M28 28h8v6l6 12c1 2 0 4-2 4H24c-2 0-3-2-2-4l6-12z" fill="#fff" stroke="#14957F" stroke-width="2.5"/><path d="M24 44h16l2 4c0 1-1 2-2 2H24c-1 0-2-1-2-2z" fill="#5EE0C8"/>'),
};

/** Credits: a teal coin with a little comet on it. */
export const CREDIT_ICON = svg('<circle cx="32" cy="32" r="26" fill="#5EE0C8" stroke="#14957F" stroke-width="4"/><circle cx="32" cy="32" r="18" fill="none" stroke="#BFF5EA" stroke-width="3"/><circle cx="37" cy="27" r="6" fill="#FFE680"/><path d="M33 31l-12 12M30 28l-8 8M36 34l-8 8" stroke="#FFE680" stroke-width="3" stroke-linecap="round"/>');
/** Reputation: a ribbon badge. */
export const REP_ICON = svg('<path d="M20 36l-8 22 10-4 6 8 6-18zM44 36l8 22-10-4-6 8-6-18z" fill="#F2729B"/><circle cx="32" cy="26" r="18" fill="#FFC93C" stroke="#C98A12" stroke-width="3"/><path d="M32 15l3 7h7l-6 4 2 7-6-4-6 4 2-7-6-4h7z" fill="#fff"/>');
export const HEAVY_TAG = svg('<path d="M18 28h28l6 26H12z" fill="#2B2F45"/><circle cx="32" cy="22" r="7" fill="none" stroke="#2B2F45" stroke-width="5"/>');

/** A crate to hang under the ship. */
export function crateModel(kind: CargoKind): THREE.Group {
  const g = new THREE.Group();
  const [fill, edge] = CARGO_COLOURS[kind];
  put(g, rbox(1.1, 0.9, 1.1, 0.12), mat(fill, 0.55), 0, 0, 0);
  const band = mat(edge, 0.45);
  put(g, rbox(1.14, 0.14, 1.14, 0.05), band, 0, 0.25, 0, false);
  put(g, rbox(0.14, 0.94, 1.14, 0.05), band, 0, 0, 0, false);
  if (kind === 'medical') { put(g, rbox(0.5, 0.16, 0.02, 0.02), mat('#E8443A', 0.4), 0.3, -0.1, 0.57, false); put(g, rbox(0.16, 0.5, 0.02, 0.02), mat('#E8443A', 0.4), 0.3, -0.1, 0.57, false); }
  if (kind === 'rare') put(g, new THREE.OctahedronGeometry(0.25), mat('#B48CF2', 0.2, '#7C5CFF'), 0, 0.62, 0, false);
  if (kind === 'food') put(g, sphere(0.22, 10, 8), mat('#FF8C42', 0.5), 0.25, 0.6, 0.2, false);
  if (kind === 'science') put(g, cyl(0.12, 0.2, 0.4, 10), mat('#5EE0C8', 0.2, '#14957F'), -0.25, 0.65, 0.2, false);
  if (kind === 'fragile') put(g, cyl(0.16, 0.12, 0.35, 10), new THREE.MeshStandardMaterial({ color: '#BFEFFF', transparent: true, opacity: 0.7, roughness: 0.1 }), 0.2, 0.63, -0.2, false);
  if (kind === 'heavy') put(g, sphere(0.3, 10, 8), mat('#A39882', 0.9), 0, 0.6, 0, false);
  return g;
}
