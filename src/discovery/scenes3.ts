/** Investigate scenes for batch 2: plants, the body, the senses and materials (200 x 130, original drawings). */
import type { Scene } from './scenes';
import { arm, flowerHead, skeleton } from './pics3';

const INK = '#2F3B52';
const SKIN = '#FFD3B5';
const st = (w = 2.5) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const frame = (bg: string, body: string, label: string) => `<svg class="mu-scene-art" viewBox="0 0 200 130" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${bg}${body}</svg>`;
const leaf = (x: number, y: number, dir: 1 | -1, s = 1) => `<path d="M${x} ${y}c${dir * 8 * s} ${-12 * s} ${dir * 20 * s} ${-12 * s} ${dir * 24 * s} ${-6 * s}c${-dir * 6 * s} ${12 * s} ${-dir * 16 * s} ${12 * s} ${-dir * 24 * s} ${6 * s}z" fill="#7BC74D" ${st(2)}/>`;

// ---------------------------------------------------------------- plants: a plant with its roots showing
export const PLANT_SCENE: Scene = {
  svg: frame(`<rect width="200" height="130" fill="#CFEFFF"/><rect y="74" width="200" height="56" fill="#8A5A34"/><path d="M0 74h200" ${st(2)}/>${[[20, 90], [150, 96], [180, 116], [110, 120], [30, 116]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#6E4526"/>`).join('')}`,
    `<circle cx="180" cy="18" r="11" fill="#FFD84D" stroke="#F5A524" stroke-width="3"/>` +
    `<path d="M70 74v20M70 80l-14 12-4 12M70 84l14 10 2 14M70 94l-8 12M70 94l9 10M56 92l-8 4M84 94l8 2" fill="none" stroke="#F4E3C3" stroke-width="3.5" stroke-linecap="round"/>` +
    `<path d="M70 74V30" stroke="#4E9A2C" stroke-width="5"/>${leaf(70, 50, -1, 1.2)}${leaf(70, 62, 1, 1)}${flowerHead(70, 22, 13)}` +
    `<g transform="translate(124 30)"><ellipse cx="-4" cy="-8" rx="6" ry="4" fill="#DFF3FF" ${st(1.5)}/><ellipse cx="6" cy="-8" rx="6" ry="4" fill="#DFF3FF" ${st(1.5)}/><ellipse cx="0" cy="0" rx="10" ry="7" fill="#FFD84D" ${st(2)}/><path d="M-3-6v12M3-6v12" stroke="${INK}" stroke-width="3"/></g><path d="M112 34c-6 2-10 0-14-4" fill="none" stroke="${INK}" stroke-width="1.2" stroke-dasharray="2 3"/>` +
    `<path d="M166 74V54" stroke="#4E9A2C" stroke-width="2.5"/>${Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * Math.PI * 2; return `<path d="M166 48l${(Math.cos(a) * 11).toFixed(1)} ${(Math.sin(a) * 11).toFixed(1)}" stroke="#B9C2CE" stroke-width="1.2"/><circle cx="${(166 + Math.cos(a) * 11).toFixed(1)}" cy="${(48 + Math.sin(a) * 11).toFixed(1)}" r="2" fill="#fff" stroke="#B9C2CE"/>`; }).join('')}<circle cx="166" cy="48" r="3" fill="#C9B27A"/>`,
    'A flowering plant with its roots in the soil, a bee, and a dandelion clock'),
  spots: [
    { id: 'flower', name: 'the flower', x: 70, y: 22 },
    { id: 'leaf', name: 'a leaf', x: 46, y: 44 },
    { id: 'stem', name: 'the stem', x: 74, y: 62 },
    { id: 'roots', name: 'the roots', x: 70, y: 100 },
    { id: 'bee', name: 'the bee carrying pollen', x: 124, y: 28 },
    { id: 'seeds', name: 'the seeds that fly on the wind', x: 166, y: 46 },
  ],
};

// ---------------------------------------------------------------- body: a skeleton poster and an arm's muscles
export const BODY_SCENE: Scene = {
  svg: frame(`<rect width="200" height="130" fill="#F4ECE0"/><rect x="14" y="4" width="92" height="122" rx="10" fill="#2B3A67" ${st(2)}/>`,
    skeleton(60, 8, 1.6) + `<g transform="translate(100 20) scale(2.4)">${arm(true)}</g>`,
    'A skeleton poster, and an arm with its muscles showing'),
  spots: [
    { id: 'skull', name: 'the skull', x: 60, y: 22 },
    { id: 'ribs', name: 'the rib cage', x: 60, y: 56 },
    { id: 'knee', name: 'a knee joint', x: 49, y: 106 },
    { id: 'biceps', name: 'the biceps muscle', x: 143, y: 56 },
    { id: 'elbow', name: 'the elbow joint', x: 172, y: 73 },
  ],
};

// ---------------------------------------------------------------- senses: a face and a hand
export const SENSES_SCENE: Scene = {
  svg: frame(`<rect width="200" height="130" fill="#FFF1E0"/>`,
    `<path d="M28 58c-10 0-12 24 0 26" fill="${SKIN}" ${st(2.5)}/><path d="M31 64c-4 2-4 10 0 12" fill="none" ${st(1.8)}/>` +
    `<ellipse cx="85" cy="72" rx="56" ry="54" fill="${SKIN}" ${st(2.5)}/><path d="M32 54c4-34 28-46 53-46s50 12 54 46c-14-18-30-22-54-22s-40 4-53 22z" fill="#8A5A34" ${st(2)}/>` +
    `<ellipse cx="64" cy="50" rx="9" ry="7" fill="#fff" ${st(2)}/><circle cx="64" cy="50" r="4" fill="#3BA7E8"/><circle cx="64" cy="50" r="1.8" fill="${INK}"/><ellipse cx="106" cy="50" rx="9" ry="7" fill="#fff" ${st(2)}/><circle cx="106" cy="50" r="4" fill="#3BA7E8"/><circle cx="106" cy="50" r="1.8" fill="${INK}"/>` +
    `<path d="M85 60l-7 16h12" fill="none" ${st(2.2)}/>` +
    `<path d="M66 96q19 16 38 0" fill="#C0394B" ${st(2.2)}/><path d="M78 102q7 10 14 0" fill="#F2729B" ${st(1.6)}/>` +
    `<g transform="translate(150 70)"><circle cx="20" cy="22" r="14" fill="#C98A4B" ${st(2)}/><circle cx="11" cy="9" r="5" fill="#C98A4B" ${st(2)}/><circle cx="29" cy="9" r="5" fill="#C98A4B" ${st(2)}/><circle cx="15" cy="20" r="1.6" fill="${INK}"/><circle cx="25" cy="20" r="1.6" fill="${INK}"/></g>` +
    `<path d="M152 86l14-6c4-2 8 0 8 4l-2 6-16 10c-6 4-10-8-4-14z" fill="${SKIN}" ${st(2)}/>`,
    'A face with eyes, ears, nose and tongue, and a hand stroking a soft teddy'),
  spots: [
    { id: 'eye', name: 'an eye', x: 106, y: 48 },
    { id: 'ear', name: 'an ear', x: 26, y: 70 },
    { id: 'nose', name: 'the nose', x: 84, y: 72 },
    { id: 'tongue', name: 'the tongue', x: 85, y: 106 },
    { id: 'hand', name: 'the hand feeling the teddy', x: 164, y: 90 },
  ],
};

// ---------------------------------------------------------------- materials: a kitchen
export const KITCHEN_SCENE: Scene = {
  svg: frame(`<rect width="200" height="130" fill="#FFF6E4"/><rect y="96" width="200" height="34" fill="#E8DCC6"/>`,
    `<rect x="16" y="10" width="50" height="46" rx="3" fill="#BFE6FF" fill-opacity=".8" ${st(2.5)}/><path d="M41 10v46M16 33h50" ${st(2)}/><path d="M22 26l8-8M47 26l8-8" stroke="#fff" stroke-width="3" stroke-linecap="round"/>` +
    `<rect x="124" y="66" width="60" height="30" fill="#DDE3EA" ${st(2)}/><path d="M128 66h52" ${st(2)}/>` +
    `<path d="M130 52h40v6a10 10 0 0 1-10 10h-20a10 10 0 0 1-10-10z" fill="#9AA6B8" ${st(2.5)}/><path d="M170 54h20" ${st(4)}/><path d="M140 46c-2-4 2-6 0-10M152 46c-2-4 2-6 0-10" stroke="#B9C2CE" stroke-width="2" fill="none" stroke-linecap="round"/>` +
    `<rect x="40" y="96" width="120" height="10" rx="2" fill="#C98A4B" ${st(2)}/><path d="M50 106v20M150 106v20" stroke="#C98A4B" stroke-width="7" stroke-linecap="round"/><path d="M46 100h110" stroke="#E2B17A" stroke-width="2"/>` +
    `<path d="M48 74h18l-3 22H51z" fill="#5DCAA5" ${st(2)}/><path d="M50 80h14" stroke="#3EA886" stroke-width="2"/>`,
    'A kitchen with a glass window, a metal pan, a wooden table and a plastic cup'),
  spots: [
    { id: 'window', name: 'the glass window', x: 41, y: 33 },
    { id: 'cup', name: 'the plastic cup', x: 57, y: 85 },
    { id: 'pan', name: 'the metal pan', x: 150, y: 60 },
    { id: 'table', name: 'the wooden table', x: 110, y: 110 },
  ],
};

export const BATCH2_SCENES: Record<string, Scene> = { plants: PLANT_SCENE, skeleton: BODY_SCENE, senses: SENSES_SCENE, materials: KITCHEN_SCENE };
