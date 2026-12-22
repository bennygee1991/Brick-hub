/**
 * Dressing up: one is won at each Jar Party, in this order. Hats go on Pipkin, glasses on Quill, and paint
 * on the machines. Each is a drawing that lies over the characters' own (120 x 120).
 */
import type { WordWorkshopSave } from '../../family/family';
import { PIPKIN, QUILL } from './art';
import { layeredSvg } from './sprites';

const st = (w = 2.5) => `stroke="#23324A" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
export interface Cosmetic { id: string; kind: 'hat' | 'glasses' | 'paint'; name: string; draw: string }
const hat = (id: string, name: string, draw: string): Cosmetic => ({ id: `hat-${id}`, kind: 'hat', name, draw });
const glasses = (id: string, name: string, draw: string): Cosmetic => ({ id: `glasses-${id}`, kind: 'glasses', name, draw });
const paint = (id: string, name: string, colour: string): Cosmetic => ({ id: `paint-${id}`, kind: 'paint', name, draw: colour });
/** The same shape round each of Quill's eyes. */
const both = (d: (x: number) => string) => d(58) + d(78);
const star5 = (x: number, y: number, r: number) => Array.from({ length: 10 }, (_, i) => { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? r * 0.55 : r; return `${i ? 'L' : 'M'}${(x + Math.cos(a) * q).toFixed(1)} ${(y + Math.sin(a) * q).toFixed(1)}`; }).join('') + 'z';

export const COSMETICS: Cosmetic[] = [
  hat('bobble', 'bobble hat', `<circle cx="60" cy="10" r="8" fill="#FFF8EC" ${st()}/><path d="M34 42C34 6 86 6 86 42z" fill="#E5484D" ${st()}/><path d="M46 20l28 0" stroke="#FFF8EC" stroke-width="5"/><rect x="30" y="36" width="60" height="11" rx="5.5" fill="#FFF8EC" ${st()}/>`),
  paint('strawberry', 'strawberry red paint', '#E5484D'),
  glasses('red', 'round red glasses', both((x) => `<circle cx="${x}" cy="68" r="11" fill="none" stroke="#23324A" stroke-width="7"/><circle cx="${x}" cy="68" r="11" fill="none" stroke="#E5484D" stroke-width="4"/>`)),
  hat('builder', "builder's helmet", `<path d="M34 42C34 8 86 8 86 42z" fill="#FFD84D" ${st()}/><path d="M54 16v26M66 16v26" ${st(2)}/><rect x="26" y="38" width="68" height="8" rx="4" fill="#F5A524" ${st()}/>`),
  paint('sky', 'sky blue paint', '#3BA7E8'),
  hat('chef', "chef's hat", `<path d="M38 36c-14-4-8-24 6-20 2-14 30-14 32 0 14-4 20 16 6 20z" fill="#FFFFFF" ${st()}/><rect x="37" y="33" width="46" height="13" rx="3" fill="#FFF8EC" ${st()}/>`),
  glasses('star', 'star glasses', both((x) => `<path d="${star5(x, 68, 16)}" fill="none" stroke="#23324A" stroke-width="7" stroke-linejoin="round"/><path d="${star5(x, 68, 16)}" fill="none" stroke="#FFD84D" stroke-width="4" stroke-linejoin="round"/>`)),
  paint('apple', 'apple green paint', '#7BC74D'),
  hat('straw', 'sun hat', `<ellipse cx="60" cy="42" rx="42" ry="8" fill="#FFD84D" ${st()}/><path d="M40 40C40 14 80 14 80 40z" fill="#FFF1A8" ${st()}/><path d="M39 38c14 5 28 5 42 0v-6c-14 5-28 5-42 0z" fill="#F2729B" ${st(2)}/>`),
  hat('cap', 'baseball cap', `<path d="M36 42C36 12 82 12 82 42z" fill="#3BA7E8" ${st()}/><path d="M76 36c14-2 26 2 28 8-10 3-22 3-32 0z" fill="#E5484D" ${st()}/><circle cx="59" cy="19" r="3.5" fill="#E5484D" ${st(2)}/>`),
  paint('sunshine', 'sunshine yellow paint', '#FFD84D'),
  glasses('square', 'square green glasses', both((x) => `<rect x="${x - 11}" y="58" width="22" height="20" rx="5" fill="none" stroke="#23324A" stroke-width="7"/><rect x="${x - 11}" y="58" width="22" height="20" rx="5" fill="none" stroke="#7BC74D" stroke-width="4"/>`)),
  hat('crown', 'paper crown', `<path d="M34 44V16l13 12 13-18 13 18 13-12v28z" fill="#FFD84D" ${st()}/><circle cx="60" cy="33" r="4" fill="#E5484D"/><circle cx="44" cy="35" r="3" fill="#3BA7E8"/><circle cx="76" cy="35" r="3" fill="#7BC74D"/>`),
  paint('orange', 'orange paint', '#F5A524'),
  hat('explorer', "explorer's hat", `<ellipse cx="60" cy="42" rx="40" ry="7" fill="#A86B3C" ${st()}/><path d="M40 40c0-28 14-26 20-20 6-6 20-8 20 20z" fill="#D9A066" ${st()}/><path d="M40 38c14 4 26 4 40 0v-5c-14 4-26 4-40 0z" fill="#23324A"/>`),
  glasses('heart', 'heart glasses', both((x) => `<path d="M${x} 82C${x - 20} 68 ${x - 12} 52 ${x} 62 ${x + 12} 52 ${x + 20} 68 ${x} 82z" fill="none" stroke="#23324A" stroke-width="7"/><path d="M${x} 82C${x - 20} 68 ${x - 12} 52 ${x} 62 ${x + 12} 52 ${x + 20} 68 ${x} 82z" fill="none" stroke="#F2729B" stroke-width="4"/>`)),
  hat('beret', "painter's beret", `<path d="M56 14l4-10" ${st(3)}/><path d="M30 38c-6-22 22-28 40-24 20 4 28 18 20 26-16 8-44 6-60-2z" fill="#8B5CF6" ${st()}/>`),
  paint('violet', 'violet paint', '#8B5CF6'),
];
export const cosmetic = (id?: string): Cosmetic | undefined => COSMETICS.find((x) => x.id === id);

const over = (svg: string, extra?: string) => (extra ? svg.replace('</svg>', `${extra}</svg>`) : svg);
type Worn = WordWorkshopSave['cosmetics'];
/** Both faces are there at once: the style sheet shows the talking mouth, the blink and the raised arms. */
const FACE = (who: string) => `${who}_body:body ${who}_cheer:cheer ${who}_eyes:eyes ${who}_shut:shut ${who}_smile:smile ${who}_talk:talk`;
const dressed = (drawing: string, who: 'quill' | 'pipkin', extra: string) => layeredSvg(drawing, 'ww_people', `${FACE(who)}${who === 'quill' ? ' quill_oh:oh' : ''} ${who}_${extra}`, 60, 116, who === 'quill' ? 0.385 : 0.365);
export const pipkin = (w: Worn): string => dressed(over(PIPKIN, cosmetic(w.pipkinHat)?.draw), 'pipkin', cosmetic(w.pipkinHat)?.id ?? 'tuft');
export const quill = (w: Worn): string => dressed(over(QUILL, cosmetic(w.quillGlasses)?.draw), 'quill', cosmetic(w.quillGlasses)?.id ?? 'glasses');
/** A picture of one on its own, for a button. */
export const preview = (k: Cosmetic): string => (k.kind === 'hat' ? pipkin({ owned: [], pipkinHat: k.id }) : k.kind === 'glasses' ? quill({ owned: [], quillGlasses: k.id })
  : `<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M26 44h68l-6 60H32z" fill="${k.draw}" ${st(3)}/><ellipse cx="60" cy="44" rx="34" ry="9" fill="${k.draw}" ${st(3)}/><path d="M26 44C26 8 94 8 94 44" fill="none" ${st(3)}/></svg>`);
export const slotOf = (k: Cosmetic): 'pipkinHat' | 'quillGlasses' | 'paint' => (k.kind === 'hat' ? 'pipkinHat' : k.kind === 'glasses' ? 'quillGlasses' : 'paint');

/** Words in the jar for each party. */
export const PARTY_EVERY = 25;
export const partyDue = (w: WordWorkshopSave): boolean => Math.floor(w.jarTotal / PARTY_EVERY) > w.parties;
/** Counts one party, and gives the next thing not owned yet (nothing once all are). */
export function throwParty(w: WordWorkshopSave): Cosmetic | null {
  w.parties++;
  const next = COSMETICS.find((x) => !w.cosmetics.owned.includes(x.id));
  if (next) w.cosmetics.owned.push(next.id);
  return next ?? null;
}
