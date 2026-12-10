/**
 * "Create" designs: a child picks one option for each part, and the drawing
 * is made from those picks. The picks are what we save, so My Museum can draw
 * the child's own tiger or octopus again.
 */
import { octopusBody, tigerBody } from './scenes';

const INK = '#2F3B52';
export interface DesignPart { id: string; name: string; options: { label: string; swatch: string }[] }
export interface Design { parts: DesignPart[]; draw(picks: number[]): string; label(picks: number[]): string }

const wrap = (body: string, label: string) => `<svg class="mu-design-art" viewBox="0 0 200 130" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const sw = (b: string) => `<svg viewBox="0 0 40 40" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;

// ---------------------------------------------------------------- tiger
const COATS = [['Orange', '#F28C28'], ['Deep yellow', '#E8B23A'], ['Golden', '#D99A3A']] as const;
const STRIPES: { label: string; draw: (k: number, sx: number) => string }[] = [
  { label: 'Wavy', draw: (k, sx) => `<path d="M${sx} 50q${k % 2 ? 4 : -4} 10 0 20" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>` },
  { label: 'Thick', draw: (_k, sx) => `<path d="M${sx - 2} 48l4 0-2 22z" fill="${INK}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>` },
  { label: 'Zigzag', draw: (_k, sx) => `<path d="M${sx} 48l-4 6 6 5-5 6 4 6" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>` },
  { label: 'Forked', draw: (_k, sx) => `<path d="M${sx} 70V58l-5-8M${sx} 58l5-8" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"/>` },
];
const FACES = [
  { label: 'Three lines', d: 'M142 42l4 5M152 38v6M162 42l-4 5' },
  { label: 'Arches', d: 'M140 44q6-6 10 0M154 44q6-6 10 0' },
  { label: 'Dots and dash', d: 'M146 42v1M158 42v1M150 37h4' },
];
const RINGS = [3, 4, 5, 6];
export const TIGER_DESIGN: Design = {
  parts: [
    { id: 'coat', name: 'Coat', options: COATS.map(([label, c]) => ({ label, swatch: sw(`<circle cx="20" cy="20" r="16" fill="${c}" stroke="${INK}" stroke-width="3"/>`) })) },
    { id: 'stripes', name: 'Stripes', options: STRIPES.map((s) => ({ label: s.label, swatch: sw(`<rect x="4" y="6" width="32" height="28" rx="6" fill="#F28C28"/><g transform="translate(-54 -40)">${[64, 74].map((x, k) => s.draw(k, x)).join('')}</g>`) })) },
    { id: 'face', name: 'Face', options: FACES.map((f) => ({ label: f.label, swatch: sw(`<g transform="translate(-132 -22)"><circle cx="152" cy="42" r="16" fill="#F28C28" stroke="${INK}" stroke-width="2.5"/><path d="${f.d}" stroke="${INK}" stroke-width="2.5" stroke-linecap="round" fill="none"/></g>`) })) },
    { id: 'tail', name: 'Tail rings', options: RINGS.map((n) => ({ label: `${n} rings`, swatch: sw(`<text x="20" y="27" font-size="20" font-weight="700" text-anchor="middle" fill="${INK}">${n}</text>`) })) },
  ],
  draw: (p) => {
    const s = STRIPES[p[1] ?? 0], face = FACES[p[2] ?? 0];
    return wrap(`<rect width="200" height="130" fill="#EAF6D9"/><rect y="112" width="200" height="18" fill="#B8D98A"/>` + tigerBody({
      coat: COATS[p[0] ?? 0][1], tailRings: RINGS[p[3] ?? 1],
      stripes: [70, 84, 98, 112, 126].map((sx, k) => s.draw(k, sx)).join(''),
      face: `<path d="${face.d}" stroke="${INK}" stroke-width="2.5" stroke-linecap="round" fill="none"/>`,
    }), TIGER_DESIGN.label(p));
  },
  label: (p) => `A tiger with a ${COATS[p[0] ?? 0][0].toLowerCase()} coat, ${STRIPES[p[1] ?? 0].label.toLowerCase()} stripes and ${RINGS[p[3] ?? 1]} tail rings`,
};

// ---------------------------------------------------------------- octopus
const OCTO_COLOURS = [['Pink', '#F2729B'], ['Purple', '#9B6CD9'], ['Sandy', '#E2C48E'], ['Red', '#E5484D'], ['Rocky grey', '#8E95A3']] as const;
const OCTO_PATTERNS: { label: string; draw: string }[] = [
  { label: 'Plain', draw: '' },
  { label: 'Spots', draw: [[86, 30], [106, 26], [96, 42], [118, 40], [80, 46]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4" fill="#fff" opacity=".55"/>`).join('') },
  { label: 'Stripes', draw: [24, 36, 48].map((y) => `<path d="M${76 + (y - 24) / 6} ${y}q24 8 48 0" fill="none" stroke="#fff" stroke-width="4" opacity=".55" stroke-linecap="round"/>`).join('') },
];
export const OCTOPUS_DESIGN: Design = {
  parts: [
    { id: 'colour', name: 'Colour', options: OCTO_COLOURS.map(([label, c]) => ({ label, swatch: sw(`<circle cx="20" cy="20" r="16" fill="${c}" stroke="${INK}" stroke-width="3"/>`) })) },
    { id: 'pattern', name: 'Pattern', options: OCTO_PATTERNS.map((pt) => ({ label: pt.label, swatch: sw(`<g transform="translate(-80 -16) scale(1)"><rect x="80" y="16" width="40" height="40" rx="10" fill="#F2729B"/>${pt.draw.replace(/opacity=".55"/g, 'opacity=".9"')}</g>`) })) },
  ],
  draw: (p) => wrap(`<rect width="200" height="130" fill="#BFE6FF"/><path d="M0 116q50-8 100 0t100 0v14H0z" fill="#F2DDB0"/>` + octopusBody(OCTO_COLOURS[p[0] ?? 0][1], OCTO_PATTERNS[p[1] ?? 0].draw), OCTOPUS_DESIGN.label(p)),
  label: (p) => `A ${OCTO_COLOURS[p[0] ?? 0][0].toLowerCase()} octopus${p[1] ? ` with ${OCTO_PATTERNS[p[1]].label.toLowerCase()}` : ''}`,
};

export const DESIGNS: Record<'tiger' | 'octopus', Design> = { tiger: TIGER_DESIGN, octopus: OCTOPUS_DESIGN };
