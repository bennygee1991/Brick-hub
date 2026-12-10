/** Investigate scenes for the science exhibitions (200 x 130, original drawings). */
import type { Scene } from './scenes';
import { bar, cloud, rainbowArcs } from './pics2';

const INK = '#2F3B52';
const st = (w = 2.5) => `stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
const frame = (bg: string, body: string, label: string) => `<svg class="mu-scene-art" viewBox="0 0 200 130" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${bg}${body}</svg>`;

/** A teddy (opaque object), drawn at x, y with scale s. */
export const teddy = (x: number, y: number, s = 1, fill = '#C98A4B') => `<g transform="translate(${x} ${y}) scale(${s})"><circle cx="-9" cy="-22" r="5" fill="${fill}" ${st(2)}/><circle cx="9" cy="-22" r="5" fill="${fill}" ${st(2)}/><circle cx="0" cy="-14" r="10" fill="${fill}" ${st(2)}/><ellipse cx="0" cy="6" rx="11" ry="11" fill="${fill}" ${st(2)}/><ellipse cx="0" cy="-11" rx="4" ry="3" fill="#F3D2B0"/><circle cx="-4" cy="-16" r="1.5" fill="${INK}"/><circle cx="4" cy="-16" r="1.5" fill="${INK}"/></g>`;
export const torchAt = (x: number, y: number) => `<g transform="translate(${x} ${y})"><rect x="-22" y="-7" width="18" height="14" rx="3" fill="#3B5BDB" ${st(2)}/><path d="M-4 -10h6v20h-6z" fill="#9FB4F0" ${st(2)}/><rect x="-16" y="-3" width="5" height="3" rx="1" fill="#FFD84D"/></g>`;

// ---------------------------------------------------------------- light
export const LIGHT_SCENE: Scene = {
  svg: frame(`<rect width="200" height="130" fill="#2B3354"/><rect x="164" y="0" width="36" height="130" fill="#D8CFBF"/><rect y="112" width="164" height="18" fill="#6B5A4A"/>`,
    `<path d="M32 72L164 18V126z" fill="#FFF3B0" opacity=".85"/>` +
    torchAt(30, 72) + teddy(98, 78, 1.3) +
    `<g transform="translate(176 72) scale(1.4 2.3)" opacity=".85">${teddy(0, 0, 1, '#3A3340').replace(/fill="#F3D2B0"/g, 'fill="#3A3340"').replace(/fill="#2F3B52"/g, 'fill="#3A3340"').replace(/stroke="#2F3B52"/g, 'stroke="#3A3340"')}</g>`,
    'A torch shining on a teddy, which makes a big shadow on the wall'),
  spots: [
    { id: 'torch', name: 'the torch', x: 24, y: 72 },
    { id: 'light', name: 'the light beam', x: 62, y: 46 },
    { id: 'object', name: 'the teddy blocking the light', x: 98, y: 72 },
    { id: 'shadow', name: 'the shadow', x: 178, y: 64 },
  ],
};

// ---------------------------------------------------------------- magnets
const clip = (x: number, y: number, r = 0) => `<path transform="translate(${x} ${y}) rotate(${r})" d="M-3 10V-6a3 3 0 0 1 6 0v14a2.5 2.5 0 0 1-5 0V-3" fill="none" stroke="#8C99AD" stroke-width="2.4" stroke-linecap="round"/>`;
export const MAGNET_SCENE: Scene = {
  svg: frame(`<rect width="200" height="130" fill="#EAF4FF"/><rect y="88" width="200" height="42" fill="#D9A066"/><path d="M0 88h200" ${st(2)}/>`,
    `<g transform="translate(50 30) scale(3.4)">${bar(0, 0, false, 30)}</g>` +
    clip(60, 80, -8) + clip(68, 84, 10) + clip(62, 94, -4) + clip(78, 100, 80) +
    `<rect x="98" y="98" width="30" height="18" rx="3" fill="#C98A4B" ${st(2)}/><path d="M102 104c8 2 14-2 22 0" stroke="#A0703C" stroke-width="2" fill="none"/>` +
    `<circle cx="166" cy="104" r="15" fill="#fff" ${st(3)}/><path d="M166 92l4 12h-8z" fill="#E5484D" ${st(1.5)}/><path d="M166 116l-4-12h8z" fill="#DDE3EA" ${st(1.5)}/><circle cx="166" cy="104" r="2" fill="${INK}"/>`,
    'A big bar magnet holding paper clips, a wooden block and a compass'),
  spots: [
    { id: 'north', name: 'the north pole', x: 76, y: 50 },
    { id: 'south', name: 'the south pole', x: 126, y: 50 },
    { id: 'clips', name: 'the paper clips', x: 66, y: 90 },
    { id: 'wood', name: 'the wooden block', x: 113, y: 107 },
    { id: 'compass', name: 'the compass', x: 166, y: 104 },
  ],
};

// ---------------------------------------------------------------- rocks
export const ROCK_SCENE: Scene = {
  svg: frame(`<rect width="200" height="130" fill="#CFEFFF"/>`,
    // volcano
    `<path d="M4 100L34 34h20l30 66z" fill="#8C6A5A" ${st(2)}/><path d="M34 34c2-8 6-10 10-8 4-2 8 0 10 8l-6 4-4-4-4 4z" fill="#F2652B" ${st(2)}/><path d="M38 40l-6 22M50 40l6 16" stroke="#F2652B" stroke-width="5" stroke-linecap="round"/><path d="M40 22c0-8 4-10 4-14M48 20c2-6 2-8 4-12" stroke="#9AA3B2" stroke-width="4" stroke-linecap="round" fill="none"/>` +
    // cliff with layers and a fossil
    `<path d="M120 20h80v90h-80z" fill="#E8C98A"/><path d="M120 38h80M120 58h80M120 78h80M120 96h80" stroke="#C99A5A" stroke-width="3"/><path d="M120 38h80v20h-80z" fill="#D9B07A"/><path d="M120 78h80v18h-80z" fill="#C9A88A"/><path d="M120 20v90" ${st(2)}/>` +
    `<circle cx="164" cy="87" r="9" fill="#F4EBD8" ${st(1.5)}/><path d="M164 87a2 2 0 0 1 2 2 4 4 0 0 1-4 4 6 6 0 0 1-6-6 8 8 0 0 1 8-8 10 10 0 0 1 10 10" fill="none" stroke="#8C6A3C" stroke-width="2"/>` +
    // soil with a plant
    `<path d="M0 100h120v30H0z" fill="#7A5230"/><path d="M0 100h120" ${st(2)}/>${[[12, 112], [30, 120], [52, 110], [78, 122], [96, 112]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2.5" fill="#B5A08A"/>`).join('')}` +
    `<path d="M70 100V84" stroke="#4E9A2C" stroke-width="3"/><path d="M70 88c-6-6-12-2-12-2s4 8 12 4zM70 86c6-6 12-2 12-2s-4 8-12 4z" fill="#7BC74D" ${st(1.5)}/>` +
    `<path d="M120 110h80v20h-80z" fill="#E8C98A"/>`,
    'A volcano, a cliff with rock layers and a fossil, and soil with a plant'),
  spots: [
    { id: 'lava', name: 'the hot lava', x: 44, y: 46 },
    { id: 'layers', name: 'the layers of rock', x: 150, y: 48 },
    { id: 'fossil', name: 'the fossil', x: 164, y: 87 },
    { id: 'soil', name: 'the soil', x: 30, y: 114 },
  ],
};

// ---------------------------------------------------------------- weather
export const WEATHER_SCENE: Scene = {
  svg: frame(`<rect width="200" height="130" fill="#BFE6FF"/><rect y="104" width="200" height="26" fill="#7BC74D"/>`,
    `<circle cx="28" cy="26" r="13" fill="#FFD84D" stroke="#F5A524" stroke-width="3"/>` +
    `<g transform="translate(150 98)">${rainbowArcs(0, 0, 40, 4)}</g>` +
    cloud(100, 30, 1.6, '#C9D3E0') +
    [[86, 54], [98, 62], [110, 54], [92, 72], [106, 74]].map(([x, y]) => `<path d="M${x} ${y}l-3 7" stroke="#3BA7E8" stroke-width="3" stroke-linecap="round"/>`).join('') +
    `<ellipse cx="44" cy="116" rx="22" ry="6" fill="#7CC4F2" ${st(2)}/>` +
    `<path d="M176 14l10 10-10 12-10-12z" fill="#F2729B" ${st(2)}/><path d="M176 36c-4 6 4 10-2 18" fill="none" ${st(1.5)}/>`,
    'A sunny and rainy sky, with a rainbow, a cloud, a puddle and a kite'),
  spots: [
    { id: 'sun', name: 'the Sun', x: 28, y: 26 },
    { id: 'cloud', name: 'the rain cloud', x: 100, y: 26 },
    { id: 'rain', name: 'the rain', x: 98, y: 64 },
    { id: 'rainbow', name: 'the rainbow', x: 150, y: 64 },
    { id: 'puddle', name: 'the puddle', x: 44, y: 114 },
    { id: 'wind', name: 'the kite in the wind', x: 176, y: 24 },
  ],
};

export const SCIENCE_SCENES: Record<string, Scene> = { light: LIGHT_SCENE, magnets: MAGNET_SCENE, rocks: ROCK_SCENE, weather: WEATHER_SCENE };
