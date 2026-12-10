/** The Scripture Garden's drawings: beds, plants at each stage, and trees for key scriptures. */

const INK = '#2F3B52';
const STEM = '#3E9B3A';
const LEAF = '#7BC74D';
const DRY_LEAF = '#A9C46E';

/** One flower colour per scripture, in list order. */
export const FLOWER_COLOURS = ['#E5484D', '#8B5CF6', '#F2729B', '#F5A524', '#3B6FE0', '#FF8A5B', '#C24FD1', '#E8C21C', '#4FB0E8', '#F76E9A'];

const leaf = (x: number, y: number, rx: number, ry: number, ang: number, fill: string) =>
  `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" transform="rotate(${ang} ${x} ${y})" fill="${fill}" stroke="${INK}" stroke-width="3"/>`;

function flowerPlant(stage: number, colour: string, dry: boolean): string {
  const lf = dry ? DRY_LEAF : LEAF;
  if (stage === 1) return `<path d="M62 127Q80 108 98 127Z" fill="#9C6A3A" stroke="${INK}" stroke-width="3"/><ellipse cx="80" cy="116" rx="6" ry="4" fill="#E8C07A" stroke="${INK}" stroke-width="2.5"/>`;
  const top = [0, 0, 98, 76, 56, 58][stage];
  let s = `<path d="M80 126Q78 ${(126 + top) / 2} 80 ${top}" fill="none" stroke="${STEM}" stroke-width="6" stroke-linecap="round"/>`;
  if (stage === 2) return s + leaf(72, 100, 8, 4.5, -30, lf) + leaf(88, 98, 8, 4.5, 30, lf);
  s += leaf(66, 106, 13, 6, -25, lf) + leaf(94, 104, 13, 6, 25, lf);
  if (stage >= 3) s += leaf(68, 86, 11, 5.5, -30, lf) + leaf(92, 84, 11, 5.5, 30, lf);
  if (stage === 4) s += `<ellipse cx="80" cy="46" rx="8" ry="12" fill="${colour}" stroke="${INK}" stroke-width="3"/><path d="M71 52Q80 62 89 52L86 58Q80 62 74 58Z" fill="${LEAF}" stroke="${INK}" stroke-width="2.5"/>`;
  if (stage === 5) {
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      s += `<circle cx="${(80 + Math.cos(a) * 14).toFixed(1)}" cy="${(42 + Math.sin(a) * 14).toFixed(1)}" r="11" fill="${colour}" stroke="${INK}" stroke-width="3"/>`;
    }
    s += `<circle cx="80" cy="42" r="9" fill="#FFD84D" stroke="${INK}" stroke-width="3"/>`;
  }
  return s;
}

function bumps(cx: number, cy: number, r: number, n: number): string {
  let d = '';
  for (let i = 0; i <= n; i++) {
    const a = (Math.PI * 2 * i) / n;
    const x = (cx + Math.cos(a) * r).toFixed(1), y = (cy + Math.sin(a) * r).toFixed(1);
    d += i === 0 ? `M${x} ${y}` : `A${(r * 0.42).toFixed(1)} ${(r * 0.42).toFixed(1)} 0 0 1 ${x} ${y}`;
  }
  return d + 'Z';
}

function treePlant(stage: number, colour: string, dry: boolean): string {
  const lf = dry ? DRY_LEAF : LEAF;
  if (stage <= 2) {
    if (stage === 1) return flowerPlant(1, colour, dry);
    return `<path d="M80 126L80 92" stroke="#8B5A2B" stroke-width="6" stroke-linecap="round"/>` + leaf(72, 94, 9, 5, -30, lf) + leaf(88, 92, 9, 5, 30, lf) + leaf(80, 86, 6, 9, 0, lf);
  }
  const trunk = stage === 3 ? `<path d="M75 126L76 86L84 86L85 126Z" fill="#8B5A2B" stroke="${INK}" stroke-width="3"/>` : `<path d="M71 126L74 76L86 76L89 126Z" fill="#8B5A2B" stroke="${INK}" stroke-width="3"/>`;
  const r = [0, 0, 0, 26, 38, 42][stage], cy = [0, 0, 0, 66, 52, 50][stage];
  let s = trunk + `<path d="${bumps(80, cy, r, 11)}" fill="${lf}" stroke="${INK}" stroke-width="3"/>`;
  const spots = [[-18, -10], [12, -18], [20, 6], [-6, 10], [-24, 8], [4, -4], [26, -10], [-12, -24]];
  if (stage === 4) for (const [dx, dy] of spots.slice(0, 6)) s += `<circle cx="${80 + dx}" cy="${cy + dy}" r="3.5" fill="#fff" stroke="${INK}" stroke-width="2"/>`;
  if (stage === 5) for (const [dx, dy] of spots) s += `<circle cx="${80 + dx}" cy="${cy + dy}" r="7" fill="${colour}" stroke="${INK}" stroke-width="2.5"/><circle cx="${80 + dx}" cy="${cy + dy}" r="2.4" fill="#FFD84D"/>`;
  return s;
}

/** A bed with its plant. viewBox 0 0 160 150; the plant grows up from the soil. */
export function plantSvg(stage: number, colour: string, opts: { tree?: boolean; thirsty?: boolean; cls?: string } = {}): string {
  const soil = `<ellipse cx="80" cy="130" rx="66" ry="15" fill="#8B5A2B" stroke="${INK}" stroke-width="4"/><ellipse cx="80" cy="127" rx="56" ry="9" fill="#6E4422"/>`;
  const hole = stage === 0 ? `<ellipse cx="80" cy="127" rx="12" ry="4" fill="#4E2E14"/>` : '';
  const plant = opts.tree ? treePlant(stage, colour, !!opts.thirsty) : flowerPlant(stage, colour, !!opts.thirsty);
  const lean = opts.thirsty && stage > 1 ? ` transform="rotate(-9 80 126)"` : '';
  const drop = opts.thirsty ? `<g class="thirst"><circle cx="134" cy="34" r="18" fill="#fff" stroke="${INK}" stroke-width="3"/><path d="M134 22Q144 36 140 41A7 7 0 0 1 128 41Q124 36 134 22Z" fill="#4FB0E8" stroke="${INK}" stroke-width="2.5"/></g>` : '';
  return `<svg viewBox="0 0 160 150" class="${opts.cls ?? 'sg-plant'}" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${soil}${hole}<g${lean}>${stage ? plant : ''}</g>${drop}</svg>`;
}

export const STAGE_NAMES = ['Bare soil', 'A seed', 'A shoot', 'Leaves', 'A bud', 'In flower'];
export const TREE_STAGE_NAMES = ['Bare soil', 'A seed', 'A little sapling', 'A young tree', 'A tree in bud', 'A tree in blossom'];

/** The Scripture Garden door: flowers in a bed with a wooden sign. */
export const GARDEN_ART = `<svg viewBox="0 0 200 220" class="door-art" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">
  <rect x="20" y="60" width="160" height="70" rx="10" fill="#7CC95A" stroke="${INK}" stroke-width="5"/>
  <path d="M30 60q20-22 40 0q20-22 40 0q20-22 40 0q20-22 30-6V60z" fill="#3E9B3A" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/>
  <ellipse cx="100" cy="186" rx="86" ry="22" fill="#8B5A2B" stroke="${INK}" stroke-width="5"/>
  ${[[52, '#E5484D', 120], [100, '#8B5CF6', 104], [148, '#F5A524', 122]].map(([x, c, top]) => `<path d="M${x} 184L${x} ${top}" stroke="${STEM}" stroke-width="6" stroke-linecap="round"/>${leaf(+x - 10, 164, 12, 6, -25, LEAF)}${leaf(+x + 10, 160, 12, 6, 25, LEAF)}${[0, 1, 2, 3, 4, 5].map((i) => `<circle cx="${(+x + Math.cos(i * Math.PI / 3) * 12).toFixed(1)}" cy="${(+top + Math.sin(i * Math.PI / 3) * 12).toFixed(1)}" r="10" fill="${c}" stroke="${INK}" stroke-width="3"/>`).join('')}<circle cx="${x}" cy="${top}" r="8" fill="#FFD84D" stroke="${INK}" stroke-width="3"/>`).join('')}
  <rect x="150" y="70" width="8" height="70" fill="#8B5A2B" stroke="${INK}" stroke-width="3"/>
  <rect x="122" y="66" width="62" height="30" rx="5" fill="#E9C48A" stroke="${INK}" stroke-width="4"/>
  <path d="M132 77h40M132 86h28" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>
</svg>`;
