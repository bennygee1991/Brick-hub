/** Drawings for the mini games and the third batch of exhibits. Original, and only in the shared palette. */
import { svg } from './pics';

const INK = '#23324A';
export const ROCKET_PIC = svg(`<path d="M32 6c10 8 13 20 11 32H21C19 26 22 14 32 6z" fill="#FFFFFF" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M32 6c5 4 8 9 10 14H22c2-5 5-10 10-14z" fill="#E5484D" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="32" cy="27" r="5" fill="#7DD3FC" stroke="${INK}" stroke-width="2.5"/><path d="M21 30l-9 12 10-2zM43 30l9 12-10-2z" fill="#3BA7E8" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M26 41h12l-6 17z" fill="#F5A524" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`);

/** The Fossil Dig: what is under the sand, and the brush. */
const FOS = '#D9C9A8', FOSD = '#A86B3C', FOSL = '#FFF8EC';
const fossil = (b: string) => svg(`<g stroke="${FOSD}" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">${b}</g>`);
export const FOSSILS: { id: string; name: string; pic: string }[] = [
  { id: 'ammonite', name: 'ammonite', pic: fossil(`<circle cx="32" cy="32" r="26" fill="${FOS}"/><path d="M32 32c0-3 5-3 5 1 0 6-10 7-11-1-1-9 13-13 18-4 5 11-6 21-17 18C13 42 12 22 26 15c10-5 22-1 27 8" fill="none" stroke-width="3.5"/><path d="M8 40l7-3M7 28l8 2M13 16l6 6M25 8l3 7M40 8l-2 7M57 34l-8-1M54 46l-7-5M43 56l-4-8M28 58l2-8M15 51l6-6" fill="none"/>`) },
  { id: 'shell', name: 'shell', pic: fossil(`<path d="M32 56C14 52 4 36 8 22 16 8 48 8 56 22c4 14-6 30-24 34z" fill="${FOSL}"/><path d="M32 56V12M32 56L20 14M32 56L44 14M32 56L10 22M32 56l22-34" fill="none"/><path d="M24 54h16l-3 5H27z" fill="${FOS}"/>`) },
  { id: 'fern', name: 'fern leaf', pic: fossil(`<path d="M32 60C30 40 32 20 36 6" fill="none" stroke-width="3.5"/>${[0, 1, 2, 3, 4, 5].map((k) => { const y = 50 - k * 8, w = 21 - k * 3; return `<path d="M${31.5 + k * 0.6} ${y}q-${w * 0.6}-9-${w}-7 2 10 ${w} 7zM${31.5 + k * 0.6} ${y}q${w * 0.6}-9 ${w}-7-2 10-${w} 7z" fill="${FOS}"/>`; }).join('')}`) },
  { id: 'fish', name: 'fish', pic: fossil(`<path d="M6 32c8-14 28-16 40-3l12-9-3 12 3 12-12-9C34 48 14 46 6 32z" fill="${FOSL}"/><path d="M20 32h28M26 24l3 8-3 8M33 23l3 9-3 9M40 26l2 6-2 6" fill="none"/><circle cx="15" cy="30" r="3" fill="${FOSD}"/>`) },
  { id: 'trilobite', name: 'trilobite', pic: fossil(`<path d="M10 22C12 4 52 4 54 22L50 44C46 62 18 62 14 44z" fill="${FOS}"/><path d="M10 22c14-6 30-6 44 0M13 30h38M14 37h36M16 44h32M19 51h26" fill="none"/><path d="M25 21c-3 14-1 30 4 37M39 21c3 14 1 30-4 37" fill="none"/><circle cx="21" cy="16" r="3" fill="${FOSL}"/><circle cx="43" cy="16" r="3" fill="${FOSL}"/>`) },
];
export const BRUSH_PIC = svg(`<path d="M44 6l14 14-20 18-12-12z" fill="#E5484D" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M26 26l12 12-6 6-12-12z" fill="#CBD5E1" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M20 32l12 12C28 56 14 60 5 58 10 52 8 42 20 32z" fill="#FFF1A8" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M12 54l8-9M19 55l6-8" stroke="#D9A066" stroke-width="2.5" stroke-linecap="round"/>`);
