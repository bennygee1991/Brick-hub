/** The six pictures of Puzzle Lane, drawn from simple toy shapes. Their Blender ones take their place when they have loaded. */
import { layered } from '../spell/sprites';
import { PICS } from '../spell/pics';
import { INK } from './art';
import { HOODS, type Hood } from './stories';

const S = `stroke="${INK}" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"`;
const p = (d: string, fill = 'none', more = S) => `<path d="${d}" fill="${fill}" ${more}/>`;
const c = (x: number, y: number, r: number, fill: string, more = S) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" ${more}/>`;
const b = (x: number, y: number, w: number, h: number, fill: string, r = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" ${S}/>`;
const inside = (svg: string) => svg.replace(/^<svg[^>]*>|<\/svg>$/g, '');
const flower = (x: number, y: number, col: string) => p(`M${x} ${y}v14`, 'none', 'stroke="#5DB143" stroke-width="3"') + c(x, y, 6, col) + c(x, y, 2.4, '#FFF8EC', '');
const wheel = (x: number, y: number, r = 9) => c(x, y, r, '#66768D') + c(x, y, r * 0.45, '#CBD5E1', '');

/** Things in the pictures, each in a box 64 across. */
const T: Record<string, string> = {
  oven: b(6, 8, 52, 52, '#CBD5E1', 6) + b(13, 26, 38, 24, '#FFD84D') + p('M13 20h38', 'none') + c(18, 14, 2.5, '#E5484D') + c(28, 14, 2.5, '#E5484D') + c(46, 14, 2.5, '#5DB143') + p('M20 44q12-14 24 0z', '#D9A066'),
  jars: b(6, 22, 16, 30, '#F2729B', 5) + b(24, 16, 16, 36, '#7BC74D', 5) + b(42, 22, 16, 30, '#8B5CF6', 5) + b(5, 17, 18, 7, '#FFF8EC') + b(23, 11, 18, 7, '#FFF8EC') + b(41, 17, 18, 7, '#FFF8EC'),
  cake: b(10, 34, 44, 20, '#FFC2A1', 5) + b(17, 18, 30, 18, '#FFF8EC', 5) + p('M10 40q6 8 11 0t11 0 11 0 11 0', 'none', 'stroke="#F2729B" stroke-width="5"') + c(32, 13, 5, '#E5484D') + p('M4 56h56', 'none', `stroke="${INK}" stroke-width="5" stroke-linecap="round"`),
  bread: p('M6 48q-4-26 26-26t26 26q0 6-6 6H12q-6 0-6-6z', '#D9A066') + p('M20 28l4 9M32 25l3 10M44 28l3 9', 'none', 'stroke="#A86B3C" stroke-width="4" stroke-linecap="round"'),
  teapot: p('M14 32q0-14 18-14t18 14-8 24H22q-8-10-8-24z', '#2EC4B6') + p('M14 34Q2 34 4 22M50 28q12-2 10 10t-12 8', 'none', `stroke="${INK}" stroke-width="5" stroke-linecap="round"`) + c(32, 14, 4, '#FFD84D'),
  buns: [[14, 44], [32, 44], [50, 44], [23, 28], [41, 28]].map(([x, y]) => p(`M${x - 10} ${y + 6}q0-14 10-14t10 14z`, '#D9A066') + c(x, y - 2, 2, '#FFF8EC', '')).join('') + p('M2 54h60', 'none', `stroke="#CBD5E1" stroke-width="6" stroke-linecap="round"`),
  tarts: [[14, 42], [32, 42], [50, 42]].map(([x, y]) => p(`M${x - 10} ${y}h20l-3 10h-14z`, '#D9A066') + p(`M${x - 9} ${y}q9-9 18 0z`, '#E5484D')).join('') + p('M2 55h60', 'none', `stroke="#CBD5E1" stroke-width="6" stroke-linecap="round"`),
  'flour sack': p('M12 58Q6 30 18 18h28q12 12 6 40z', '#FFF8EC') + p('M18 18q-4-8 2-10h24q6 2 2 10', '#D9C9A8') + p('M24 40h16M28 34h8', 'none', 'stroke="#D9A066" stroke-width="4" stroke-linecap="round"'),
  bicycle: c(14, 44, 12, 'none') + c(50, 44, 12, 'none') + p('M14 44L24 24h18l8 20M24 24l8 20h-18M42 24L32 44M42 24l-2-8h8M20 20h9', 'none', 'stroke="#E5484D" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"'),
  basket: p('M8 28h48l-6 28H14z', '#D9A066') + p('M12 28Q32-4 52 28', 'none', `stroke="#A86B3C" stroke-width="5"`) + p('M10 38h44M12 47h40M22 28l2 28M42 28l-2 28', 'none', 'stroke="#A86B3C" stroke-width="2.5"') + c(24, 25, 7, '#E5484D') + c(38, 24, 8, '#7BC74D'),
  tree: b(27, 36, 10, 24, '#A86B3C') + c(32, 22, 20, '#5DB143') + c(18, 32, 11, '#86CC63') + c(47, 31, 12, '#86CC63'),
  kite: p('M32 4L50 24 32 48 14 24z', '#E5484D') + p('M32 4v44M14 24h36', 'none') + p('M32 48q-10 6 0 12', 'none') + p('M32 48l-7 3 7 3 7-3z', '#FFD84D'),
  'duck house': b(12, 30, 40, 26, '#FFF8EC') + p('M6 32L32 10l26 22z', '#E5484D') + p('M24 56V42q8-9 16 0v14z', INK) + p('M4 58h56', 'none', 'stroke="#A86B3C" stroke-width="6" stroke-linecap="round"'),
  bench: b(6, 22, 52, 8, '#D9A066') + b(6, 33, 52, 7, '#D9A066') + p('M12 24v32M52 24v32', 'none', `stroke="#66768D" stroke-width="6" stroke-linecap="round"`),
  bridge: p('M2 54Q32 14 62 54h-9Q32 30 11 54z', '#D9A066') + p('M6 34Q32 0 58 34M16 24v14M32 17v13M48 24v14', 'none', `stroke="#A86B3C" stroke-width="4" stroke-linecap="round"`),
  'lily pad': p('M32 40L58 32A28 15 0 1 1 48 27z', '#5DB143') + p('M22 34q-2-12 4-16 6 4 4 16zM14 32q-4-8 0-12 6 2 10 12zM36 32q4-8 0-12-6 2-10 12z', '#F2729B'),
  'toy boat': inside(PICS.boat), log: b(6, 26, 46, 22, '#A86B3C', 11) + p('M52 26a7 11 0 1 1 0 22 7 11 0 1 1 0-22z', '#D9A066') + p('M52 32a3 5 0 1 1 0 10 3 5 0 1 1 0-10', 'none') + p('M18 26v-8q8-6 8 0t-4 8', '#7BC74D'),
  flowers: flower(14, 30, '#E5484D') + flower(28, 22, '#FFD84D') + flower(42, 30, '#F2729B') + flower(52, 20, '#8B5CF6') + p('M4 52q28-14 56 0v6H4z', '#5DB143'),
  'picnic rug': p('M4 50l12-24h34l12 24z', '#E5484D') + p('M10 38h46M27 26l-5 24M40 26l4 24', 'none', 'stroke="#FFF8EC" stroke-width="5"') + c(28, 26, 7, '#7BC74D') + b(36, 14, 9, 17, '#3BA7E8'),
  shed: b(10, 26, 44, 34, '#D9A066') + p('M4 28L32 6l28 22z', '#2EC4B6') + b(24, 36, 16, 24, '#A86B3C') + p('M16 32v24M48 32v24', 'none', 'stroke="#A86B3C" stroke-width="2.5"'),
  'bean poles': p('M10 60L32 4 54 60M24 60L32 4l8 56', 'none', `stroke="#A86B3C" stroke-width="4" stroke-linecap="round"`) + [[20, 38], [28, 26], [40, 32], [46, 46], [32, 46], [16, 52]].map(([x, y]) => p(`M${x} ${y}q8-8 10 2-6 6-10-2z`, '#5DB143')).join(''),
  'washing line': p('M4 14Q32 22 60 14M4 8v52M60 8v52', 'none', `stroke="#A86B3C" stroke-width="4" stroke-linecap="round"`) + p('M12 17h16v20H12z', '#F2729B') + p('M36 18h14l4 6-4 2v14H36V26l-4-2z', '#7DD3FC'),
  pumpkin: p('M32 18q26-8 26 18T32 58 6 36t26-18z', '#F5A524') + p('M32 18q-16 18 0 40M32 18q16 18 0 40', 'none', 'stroke="#C2410C" stroke-width="2.5"') + p('M32 18q-2-8 6-12', 'none', 'stroke="#5DB143" stroke-width="6" stroke-linecap="round"'),
  beehive: p('M12 56q-2-10 2-14-2-8 5-13 0-9 13-15 13 6 13 15 7 5 5 13 4 4 2 14z', '#FFD84D') + p('M14 42h36M19 29h26', 'none') + p('M26 56q0-9 6-9t6 9z', INK),
  carrots: [[18, 34], [32, 30], [46, 34]].map(([x, y]) => p(`M${x} ${y + 26}L${x - 7} ${y}h14z`, '#F5A524') + p(`M${x} ${y}l-6-14M${x} ${y}V${y - 18}M${x} ${y}l6-14`, 'none', 'stroke="#5DB143" stroke-width="4" stroke-linecap="round"')).join(''),
  'watering can': b(18, 24, 28, 30, '#2EC4B6', 5) + p('M18 46L4 26M0 28l9-6M22 24Q32 4 44 24M46 30q14 2 0 18', 'none', `stroke="${INK}" stroke-width="4" stroke-linecap="round"`),
  'flower pots': p('M6 38h22l-4 20H10zM36 38h22l-4 20H40z', '#C2410C') + flower(17, 22, '#F2729B') + flower(47, 20, '#FFD84D'),
  wheelbarrow: p('M8 22h40l-8 24H20z', '#E5484D') + p('M46 26l14-6M38 46l4 12', 'none', `stroke="${INK}" stroke-width="4" stroke-linecap="round"`) + wheel(18, 50) + p('M12 22q8-14 18-6 12-6 16 6z', '#A86B3C'),
  boots: [6, 34].map((x) => p(`M${x} 14h15v26q9 2 9 12v4H${x}z`, '#5DB143') + p(`M${x} 20h15`, 'none', 'stroke="#FFD84D" stroke-width="5"')).join(''),
  drum: inside(PICS.drum), teddy: c(18, 14, 7, '#A86B3C') + c(46, 14, 7, '#A86B3C') + c(32, 46, 16, '#A86B3C') + c(32, 22, 15, '#A86B3C') + c(32, 27, 6, '#D9A066') + c(26, 19, 2, INK, '') + c(38, 19, 2, INK, '') + c(32, 25, 2, INK, '') + c(32, 47, 9, '#D9A066', ''),
  'shop window': b(4, 16, 56, 42, '#FFF4DC') + b(10, 24, 44, 28, '#BFE6FF') + p('M2 8h60v10H2z', '#E5484D') + c(20, 44, 6, '#FFD84D') + b(30, 38, 9, 12, '#8B5CF6') + c(47, 43, 7, '#5DB143'),
  'doll house': b(10, 26, 44, 34, '#F2729B') + p('M4 28L32 6l28 22z', '#8B5CF6') + b(16, 32, 11, 9, '#BFE6FF') + b(37, 32, 11, 9, '#BFE6FF') + b(27, 45, 10, 15, '#FFD84D'),
  'rocking horse': p('M10 34q10-6 26-4l8-16 12 4-2 8-6 2-4 20H16q-8-4-6-14z', '#FFF8EC') + p('M44 14l-8 4 0 12', 'none', 'stroke="#F5A524" stroke-width="5" stroke-linecap="round"') + p('M18 46v8M42 46v8', 'none', `stroke="${INK}" stroke-width="5"`) + p('M6 50q26 14 52 0', 'none', 'stroke="#E5484D" stroke-width="6" stroke-linecap="round"') + c(50, 20, 1.6, INK, ''),
  'ball pit': [[14, 34, '#E5484D'], [26, 28, '#FFD84D'], [38, 30, '#3BA7E8'], [50, 34, '#7BC74D'], [20, 24, '#8B5CF6'], [44, 24, '#F2729B']].map(([x, y, k]) => c(x as number, y as number, 8, k as string)).join('') + p('M4 34h56l-6 24H10z', '#2EC4B6'),
  fountain: p('M8 46h48l-6 14H14z', '#CBD5E1') + b(28, 26, 8, 20, '#94A3B8') + p('M18 26h28l-4 6H22z', '#CBD5E1') + p('M32 24V10M32 12Q20 6 16 22M32 12q12-6 16 10', 'none', 'stroke="#3BA7E8" stroke-width="4" stroke-linecap="round"'),
  blocks: b(6, 36, 22, 22, '#E5484D') + b(32, 36, 22, 22, '#3BA7E8') + b(19, 13, 22, 22, '#FFD84D') + c(17, 47, 5, '#FFF8EC', '') + p('M43 41l6 11H37z', '#FFF8EC', '') + b(26, 20, 8, 8, '#FFF8EC', 1),
  'toy train': b(4, 24, 18, 24, '#E5484D') + b(20, 32, 32, 16, '#3BA7E8') + b(40, 18, 8, 14, '#FFD84D') + b(8, 29, 10, 9, '#BFE6FF') + wheel(14, 52, 7) + wheel(32, 52, 7) + wheel(48, 52, 7),
  'spinning top': p('M8 28h48L32 60z', '#8B5CF6') + p('M8 28q24-16 48 0-24 10-48 0z', '#FFD84D') + p('M32 22V6', 'none', `stroke="${INK}" stroke-width="5" stroke-linecap="round"`) + c(32, 6, 4, '#E5484D'),
  lighthouse: p('M22 22h20l6 38H16z', '#FFF8EC') + p('M20.5 32h23l2 10H19z', '#E5484D') + p('M17 52h30l1 8H16z', '#E5484D') + b(24, 10, 16, 12, '#FFD84D') + p('M20 11L32 2l12 9z', '#E5484D'),
  sail: p('M30 4v54', 'none', `stroke="#A86B3C" stroke-width="5"`) + p('M33 6q24 18 24 40H33z', '#FFD84D') + p('M27 12v34H8q2-20 19-34z', '#FFF8EC') + p('M33 28h20', 'none', 'stroke="#E5484D" stroke-width="5"'),
  'little boat': p('M4 34h56l-8 20H12z', '#E5484D') + p('M4 34h56', 'none', 'stroke="#FFF8EC" stroke-width="5"') + b(22, 16, 20, 18, '#FFF8EC') + b(27, 21, 10, 8, '#BFE6FF'),
  'café': b(6, 26, 52, 32, '#FFF8EC') + p('M4 14h56l4 12H0z', '#2EC4B6') + p('M16 14l-3 12M32 14v12M48 14l3 12', 'none', 'stroke="#FFF8EC" stroke-width="5"') + b(12, 34, 20, 14, '#BFE6FF') + b(40, 34, 12, 24, '#F5A524'),
  flags: p('M2 14Q32 34 62 14', 'none') + [[8, 18, '#E5484D'], [20, 23, '#FFD84D'], [32, 24, '#3BA7E8'], [44, 22, '#7BC74D'], [55, 17, '#F2729B']].map(([x, y, k]) => p(`M${(x as number) - 5} ${y}h10l-5 16z`, k as string)).join(''),
  crates: b(6, 32, 26, 26, '#D9A066') + b(34, 32, 26, 26, '#D9A066') + b(20, 6, 26, 26, '#D9A066') + p('M6 32l26 26M34 58l26-26M20 32L46 6', 'none', 'stroke="#A86B3C" stroke-width="4"'),
  'fishing net': p('M14 10h36l-6 40q-12 12-24 0z', '#FFF1A8') + p('M16 20l28 26M20 12l28 24M48 20L20 46M44 12L16 36', 'none', 'stroke="#A86B3C" stroke-width="2"') + p('M10 10h44', 'none', 'stroke="#A86B3C" stroke-width="6" stroke-linecap="round"'),
  rope: [46, 38, 30].map((y) => `<ellipse cx="32" cy="${y}" rx="24" ry="10" fill="#D9A066" ${S}/>`).join('') + `<ellipse cx="32" cy="28" rx="10" ry="4" fill="#A86B3C" ${S}/>`,
  bucket: p('M10 22h44l-6 36H16z', '#3BA7E8') + p('M10 22Q32-6 54 22', 'none', `stroke="${INK}" stroke-width="3.5"`) + p('M12 32h40', 'none', 'stroke="#FFF8EC" stroke-width="5"'),
  shells: inside(PICS.shell),
  'helter-skelter': p('M22 14h20l8 46H14z', '#FFF8EC') + p('M20 26l24 6M18 38l28 6M16 50l32 6', 'none', 'stroke="#E5484D" stroke-width="7"') + p('M18 14L32 0l14 14z', '#FFD84D') + p('M46 20q14 6 4 16t8 22', 'none', 'stroke="#3BA7E8" stroke-width="6" stroke-linecap="round"'),
  'hot-air balloon': p('M32 4q22 0 22 20 0 12-16 22H26Q10 36 10 24 10 4 32 4z', '#E5484D') + p('M32 4q-10 20-6 42h12q4-22-6-42z', '#FFD84D') + b(26, 51, 12, 9, '#D9A066') + p('M27 46v5M37 46v5', 'none'),
  'big wheel': p('M32 30L18 60h28z', 'none', `stroke="#66768D" stroke-width="4"`) + c(32, 28, 23, 'none', `stroke="#F2729B" stroke-width="5"`) + p('M32 5v46M9 28h46M16 12l32 32M48 12L16 44', 'none', 'stroke="#CBD5E1" stroke-width="2.5"') + [[32, 5], [55, 28], [32, 51], [9, 28], [48, 12], [48, 44], [16, 12], [16, 44]].map(([x, y], i) => c(x, y, 5, ['#FFD84D', '#3BA7E8', '#7BC74D', '#8B5CF6'][i % 4])).join(''),
  tent: p('M4 58q14-20 12-34h32q-2 14 12 34z', '#FFF8EC') + p('M22 24q-2 20-8 34h10q4-14 4-34zM42 24q2 20 8 34H40q-4-14-4-34z', '#E5484D') + p('M12 26L32 6l20 20z', '#C9A7FF') + p('M32 6V0', 'none'),
  bunting: '', teacups: p('M8 26h26v10q0 12-13 12T8 36zM34 30q10 0 0 12', '#7DD3FC') + p('M34 14h22v8q0 11-11 11T34 22z', '#F2729B') + `<ellipse cx="32" cy="54" rx="28" ry="6" fill="#FFD84D" ${S}/>`,
  'hook-a-duck': p('M4 40h56l-4 18H8z', '#3BA7E8') + [[18, 36], [44, 36]].map(([x, y]) => p(`M${x - 11} ${y}q2 9 12 9t11-10q-6 3-8 0a7 7 0 1 0-11-2q0 4-4 3z`, '#FFD84D') + p(`M${x + 3} ${y - 6}h7`, 'none', 'stroke="#F5A524" stroke-width="4" stroke-linecap="round"')).join(''),
  popcorn: p('M14 28h36l-6 32H20z', '#FFF8EC') + p('M22 28l3 32M32 28v32M42 28l-3 32', 'none', 'stroke="#E5484D" stroke-width="5"') + [[18, 24], [30, 26], [42, 24], [24, 15], [37, 15], [31, 8]].map(([x, y]) => c(x, y, 7, '#FFF1A8')).join(''),
  balloons: p('M32 60Q30 44 18 30M32 60V30M32 60q2-16 14-30', 'none') + c(16, 20, 12, '#E5484D') + c(48, 20, 12, '#3BA7E8') + c(32, 14, 13, '#FFD84D'),
};
T.bunting = T.flags;

/** What is behind them: a wall or sky, the ground, and a shelf for the back row. */
const BACK: Record<string, string> = {
  'bakery-row': `<rect width="1600" height="900" fill="#FFF8EC"/><path d="M0 0h1600v300H0z" fill="#FFC2A1"/>${Array.from({ length: 16 }, (_, i) => `<path d="M${i * 100} 0h50v300h-50z" fill="#FFF8EC" opacity=".5"/>`).join('')}<path d="M0 560h1600v340H0z" fill="#D9A066"/><path d="M0 560h1600" stroke="#A86B3C" stroke-width="14"/><path d="M0 730h1600" stroke="#A86B3C" stroke-width="8"/>`,
  'pond-park': `<rect width="1600" height="900" fill="#BFE6FF"/><path d="M0 470q400-90 800-20t800-30v480H0z" fill="#86CC63"/><ellipse cx="760" cy="670" rx="640" ry="110" fill="#3BA7E8"/><ellipse cx="760" cy="662" rx="620" ry="96" fill="#7DD3FC"/><circle cx="1380" cy="120" r="70" fill="#FFD84D"/>`,
  'garden-patch': `<rect width="1600" height="900" fill="#BFE6FF"/><path d="M0 430h1600v470H0z" fill="#86CC63"/>${Array.from({ length: 21 }, (_, i) => `<path d="M${i * 80 + 8} 330l32-26 32 26v130h-64z" fill="#FFF8EC" stroke="#D9C9A8" stroke-width="5"/>`).join('')}<path d="M0 590h1600v110H0z" fill="#A86B3C"/><path d="M0 740h1600v90H0z" fill="#D9C9A8"/>`,
  'toy-square': `<rect width="1600" height="900" fill="#FFF4DC"/><path d="M0 0h1600v330H0z" fill="#F2729B"/>${Array.from({ length: 9 }, (_, i) => `<circle cx="${i * 200}" cy="330" r="100" fill="${i % 2 ? '#FFF8EC' : '#F2729B'}"/>`).join('')}<path d="M0 570h1600v330H0z" fill="#C9A7FF"/>${Array.from({ length: 12 }, (_, i) => `<path d="M${i * 270 - 1100} 900L${i * 90 + 280} 570" stroke="#FFF8EC" stroke-width="5" opacity=".6"/>`).join('')}<path d="M0 720h1600" stroke="#FFF8EC" stroke-width="5" opacity=".6"/>`,
  harbour: `<rect width="1600" height="900" fill="#BFE6FF"/><path d="M0 380h1600v210H0z" fill="#3BA7E8"/><path d="M0 420q50-24 100 0t100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0 100 0" fill="none" stroke="#7DD3FC" stroke-width="10"/><path d="M0 580h1600v320H0z" fill="#B9AE9A"/><path d="M0 580h1600M0 740h1600" stroke="#94A3B8" stroke-width="12"/>${Array.from({ length: 8 }, (_, i) => `<path d="M${i * 210 + 60} 586v148M${i * 210 + 160} 746v154" stroke="#94A3B8" stroke-width="7"/>`).join('')}`,
  fair: `<rect width="1600" height="900" fill="#C9A7FF"/><path d="M0 0h1600v420H0z" fill="#7DD3FC"/><path d="M0 500q500-140 900-60t700-20v480H0z" fill="#86CC63"/><path d="M0 640h1600v90H0z" fill="#FFF1A8"/>`,
};

/** The neighbourhoods that have their Blender pictures so far. */
const MADE = ['bakery-row', 'pond-park'];
/** One thing in its box of 64, standing at the bottom of it. */
function one(h: Hood, name: string): string {
  const drawing = T[name] ?? T.cake;
  return MADE.includes(h.id) ? layered(`dt_${h.scene}`, `thing_${name.replace(' ', '_')}`, 32, 60, 0.266, drawing) : drawing;
}
/** The whole picture. Each thing is a group of its own, so it can jump when it is tapped. */
export function sceneSvg(hood: string): string {
  const h = HOODS.find((x) => x.id === hood) ?? HOODS[0];
  const things = h.hotspots.map((s, i) => `<g transform="translate(${s.x * 16 - 100} ${s.y * 9 - 140}) scale(3.1)"><g class="dt-thing" data-i="${i}">${one(h, s.name)}</g></g>`).join('');
  return `<svg viewBox="0 0 1600 900" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${MADE.includes(h.id) ? layered(`dt_${h.scene}`, 'place_back', 800, 900, 1, BACK[h.id]) : BACK[h.id]}${things}</svg>`;
}
export const thing = (name: string): string => `<svg viewBox="-2 -2 68 68" aria-hidden="true" xmlns="http://www.w3.org/2000/svg">${T[name] ?? T.cake}</svg>`;
export const hasThing = (name: string): boolean => !!T[name];
