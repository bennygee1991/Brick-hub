/**
 * Pebble Hollow's screen bits: what's in the store, Old Granite's goal card,
 * the big picture tool bar (Look, Dig, Build, Farm, Store, Tidy, Rooms,
 * Ideas), floor buttons, zoom, picture pickers and the inspect card.
 * Pictures first, very few words.
 */
import { sfx } from '../../core/audio';
import { hush, sayAgainButton, speak, type SpeakOpts } from '../../core/speak';
import { button, h, iconEl } from '../../ui/dom';
import { layeredSvg, watch } from '../../homework/spell/sprites';
import { BOOK } from './storybook';
import { FLOORS } from './world';
import { BUILDINGS, chapterOf, CHAPTERS, IDEAS, TEMPLATES, TRADES, type BuildingKind, type Feeling, type IdeaId, type Res, type TemplateId } from './sim';

export const svg = (b: string) => `<svg viewBox="0 0 64 64" class="icon" xmlns="http://www.w3.org/2000/svg">${b}</svg>`;
/** A face from the Blender sheet (hollow_faces.py), with its drawing until that has loaded. */
export const face = (who: string, drawing: string) => layeredSvg(drawing, 'hollow/faces', `face_${who}`, 32, 32, 64 / 256);
const HEART = `<svg class="icon" viewBox="0 0 64 64" aria-hidden="true"><path d="M32 56L8 32a14 14 0 0 1 24-16 14 14 0 0 1 24 16z" fill="#F2729B"/></svg>`;
export const el = (m: string) => { const t = document.createElement('template'); t.innerHTML = m.trim(); return t.content.firstElementChild as HTMLElement; };
const eyes = (y = 32, gap = 8, x = 32) => `<circle cx="${x - gap}" cy="${y}" r="3.6" fill="#2B2320"/><circle cx="${x + gap}" cy="${y}" r="3.6" fill="#2B2320"/>`;

export const PEBBLING = (hat = '#7BAE4E', mood: Feeling = 'happy') => svg(
  `<path d="M8 56a24 26 0 0 1 48 0z" fill="#B9B1A3"/><path d="M10 26q22-10 44 0l-4 6H14z" fill="${hat}"/><path d="M16 26q16-26 30-4z" fill="${hat}"/><circle cx="44" cy="14" r="6" fill="#F28C28"/>`
  + `${mood === 'sleepy' ? '<path d="M20 40h8M36 40h8" stroke="#2B2320" stroke-width="3" stroke-linecap="round"/>' : eyes(40, 8)}`
  + `<ellipse cx="17" cy="47" rx="4" ry="2.6" fill="#F2A0A8"/><ellipse cx="47" cy="47" rx="4" ry="2.6" fill="#F2A0A8"/>`
  + (mood === 'happy' ? '<path d="M26 47q6 5 12 0" stroke="#2B2320" stroke-width="3" fill="none" stroke-linecap="round"/>'
    : mood === 'hungry' ? '<ellipse cx="32" cy="49" rx="4" ry="3.4" fill="#2B2320"/>'
      : '<path d="M27 49h10" stroke="#2B2320" stroke-width="3" stroke-linecap="round"/>'),
);
export const GRANITE = face('granite', svg(`<path d="M4 60a28 30 0 0 1 56 0z" fill="#9C9486"/><path d="M8 26q24-12 48 0l-4 6H12z" fill="#5E7F3C"/><path d="M14 26q18-28 34-4z" fill="#5E7F3C"/><circle cx="46" cy="13" r="6" fill="#F28C28"/>${eyes(38, 9)}<path d="M18 46q14 20 28 0q-14 6-28 0z" fill="#9CC56E"/>`));
export const HAZEL = face('hazel', svg(`<path d="M6 46q2-30 30-30q18 0 22 22l-10 12H12z" fill="#6B4A33"/><path d="M28 36q12-10 26 4l6 6-6 4H28z" fill="#E6CBA8"/><circle cx="60" cy="46" r="3.5" fill="#2B2320"/><circle cx="44" cy="38" r="3" fill="#2B2320"/><rect x="10" y="40" width="20" height="16" rx="4" fill="#E5484D"/><rect x="10" y="40" width="20" height="5" rx="2" fill="#B8323A"/>`));
export const GRUB = face('grub', svg(`<ellipse cx="26" cy="38" rx="20" ry="15" fill="#5DB143"/><path d="M26 23v30" stroke="#2F6B2A" stroke-width="2"/><circle cx="46" cy="36" r="9" fill="#2F6B2A"/><circle cx="49" cy="33" r="3.4" fill="#fff"/><circle cx="50" cy="33" r="1.8" fill="#2B2320"/><circle cx="56" cy="50" r="7" fill="#F28C28"/>`));

export const RES_ICON: Record<Res, string> = {
  food: svg(`<circle cx="24" cy="38" r="12" fill="#E5484D"/><circle cx="40" cy="40" r="11" fill="#8E5BD0"/><circle cx="32" cy="24" r="10" fill="#E5484D"/><path d="M32 14q4-8 12-8" stroke="#4E9A2A" stroke-width="4" fill="none" stroke-linecap="round"/><circle cx="28" cy="20" r="3" fill="#fff" opacity=".6"/>`),
  wood: svg(`<rect x="6" y="22" width="44" height="20" rx="10" fill="#B98552"/><ellipse cx="50" cy="32" rx="8" ry="10" fill="#E8C9A0"/><ellipse cx="50" cy="32" rx="4" ry="5" fill="none" stroke="#B98552" stroke-width="2"/><path d="M14 28h22M18 36h20" stroke="#7A5233" stroke-width="2.5" stroke-linecap="round"/>`),
  stone: svg(`<path d="M10 44l6-18 16-8 16 6 6 18-12 10H20z" fill="#A39A8B"/><path d="M16 26l16-8 16 6-14 6z" fill="#C9C2B6"/>`),
  gem: svg(`<path d="M32 6l18 18-18 34-18-34z" fill="#B48CF2"/><path d="M14 24h36L32 58z" fill="#8E5BD0"/><path d="M24 14l8 10 8-10" fill="#E0CCFF"/>`),
};

export type Tool = 'look' | 'dig' | 'build' | 'farm' | 'store' | 'tidy' | 'room' | 'ideas';
export const TOOL_ICON: Record<Tool, string> = {
  look: svg(`<circle cx="27" cy="27" r="16" fill="#E0F2FE" stroke="#2B2320" stroke-width="6"/><path d="M39 39l15 15" stroke="#2B2320" stroke-width="9" stroke-linecap="round"/><circle cx="22" cy="22" r="5" fill="#fff"/>`),
  dig: svg(`<path d="M44 6l14 14-6 4-12-12z" fill="#7A5233"/><path d="M42 14L20 36" stroke="#B98552" stroke-width="7" stroke-linecap="round"/><path d="M8 40l12-8 12 12-8 12q-14 2-16-16z" fill="#A9B4C0" stroke="#5B6B7A" stroke-width="3"/>`),
  build: svg(`<rect x="28" y="26" width="8" height="32" rx="3" fill="#B98552"/><rect x="10" y="8" width="38" height="20" rx="6" fill="#8E8577"/><rect x="44" y="12" width="12" height="12" rx="3" fill="#6B6458"/>`),
  farm: svg(`<path d="M32 58V28" stroke="#4E9A2A" stroke-width="5" stroke-linecap="round"/><path d="M32 34q-20-2-20-20 20 0 20 20z" fill="#7BAE4E"/><path d="M32 30q18-2 18-18-18 0-18 18z" fill="#9CC56E"/><rect x="10" y="52" width="44" height="8" rx="4" fill="#8C5A3C"/>`),
  store: svg(`<rect x="8" y="22" width="48" height="34" rx="5" fill="#B98552"/><path d="M8 34h48M8 46h48" stroke="#7A5233" stroke-width="3"/><path d="M14 22l6-12h24l6 12z" fill="#E8A33D"/>`),
  tidy: svg(`<path d="M42 6L28 34" stroke="#B98552" stroke-width="6" stroke-linecap="round"/><path d="M18 30l20 8-6 20q-16 0-22-10z" fill="#E8C46A"/><path d="M20 40l-6 12M28 42l-4 14M34 42l0 14" stroke="#C9A040" stroke-width="2.5"/>`),
  room: svg(`<rect x="6" y="10" width="52" height="44" rx="6" fill="#FAF6EC" stroke="#8C5A3C" stroke-width="5"/><path d="M32 10v44M6 32h26" stroke="#8C5A3C" stroke-width="4" stroke-dasharray="5 4"/><rect x="38" y="38" width="14" height="10" rx="3" fill="#6C9BD2"/><circle cx="19" cy="22" r="5" fill="#F2C14E"/>`),
  ideas: svg(`<path d="M32 58V34" stroke="#7A5233" stroke-width="6" stroke-linecap="round"/><circle cx="32" cy="24" r="18" fill="#7BAE4E"/><circle cx="18" cy="32" r="10" fill="#9CC56E"/><circle cx="46" cy="32" r="10" fill="#9CC56E"/><path d="M32 12l5 9-5 9-5-9z" fill="#B48CF2"/><circle cx="22" cy="20" r="4" fill="#F2C14E"/><circle cx="44" cy="18" r="4" fill="#F2C14E"/>`),
};
export const TOOL_NAME: Record<Tool, string> = { look: 'Look', dig: 'Dig', build: 'Build', farm: 'Farm', store: 'Store', tidy: 'Tidy', room: 'Rooms', ideas: 'Ideas' };

export const FEEL_ICON: Record<Feeling | 'sing', string> = {
  happy: PEBBLING('#7BAE4E', 'happy'),
  hungry: RES_ICON.food,
  sleepy: svg(`<path d="M40 8a22 22 0 1 0 16 36A18 18 0 0 1 40 8z" fill="#6C9BD2"/><path d="M14 12h12L14 26h12" stroke="#2B2320" stroke-width="4" fill="none" stroke-linejoin="round" stroke-linecap="round"/>`),
  bored: svg(`<circle cx="32" cy="34" r="22" fill="#F2C14E"/><path d="M32 34m-12 0a12 12 0 1 1 12 12a7 7 0 1 1 -7-7" stroke="#2B2320" stroke-width="4" fill="none" stroke-linecap="round"/>`),
  cold: svg(`${[0, 60, 120].map((a) => `<path d="M32 8v48" stroke="#4CC9F0" stroke-width="6" stroke-linecap="round" transform="rotate(${a} 32 32)"/>`).join('')}<circle cx="32" cy="32" r="7" fill="#E0F7FF"/>`),
  sing: svg(`<path d="M24 46V14l26-6v32" stroke="#8E5BD0" stroke-width="5" fill="none" stroke-linejoin="round"/><ellipse cx="18" cy="46" rx="9" ry="7" fill="#8E5BD0"/><ellipse cx="44" cy="40" rx="9" ry="7" fill="#8E5BD0"/>`),
};

export const BUILD_ICON: Record<BuildingKind, string> = {
  bed: svg(`<rect x="6" y="30" width="52" height="16" rx="4" fill="#B98552"/><rect x="8" y="24" width="48" height="10" rx="4" fill="#FAF6EC"/><rect x="26" y="22" width="30" height="12" rx="4" fill="#6C9BD2"/><rect x="10" y="20" width="14" height="9" rx="4" fill="#fff"/><rect x="4" y="16" width="6" height="36" rx="2" fill="#7A5233"/>`),
  lamp: svg(`<path d="M18 22l14-14 14 14z" fill="#7BAE4E"/><circle cx="32" cy="30" r="10" fill="#FFE4A0"/><rect x="30" y="38" width="4" height="16" fill="#7A5233"/><rect x="22" y="52" width="20" height="6" rx="3" fill="#8E8577"/>`),
  table: svg(`<ellipse cx="32" cy="28" rx="26" ry="8" fill="#B98552"/><rect x="28" y="30" width="8" height="24" fill="#7A5233"/><circle cx="24" cy="22" r="5" fill="#E5484D"/><circle cx="36" cy="22" r="5" fill="#8E5BD0"/>`),
  rug: svg(`<ellipse cx="32" cy="36" rx="28" ry="16" fill="#E6A0C4"/><ellipse cx="32" cy="36" rx="18" ry="10" fill="#F2C14E"/><ellipse cx="32" cy="36" rx="8" ry="5" fill="#7BAE4E"/>`),
  door: svg(`<path d="M14 58V26a18 18 0 0 1 36 0v32z" fill="#B98552"/><path d="M26 14v44M38 14v44" stroke="#7A5233" stroke-width="3"/><circle cx="43" cy="40" r="3.5" fill="#E8A33D"/>`),
  kitchen: svg(`<rect x="8" y="26" width="48" height="30" rx="4" fill="#FAF6EC" stroke="#B98552" stroke-width="3"/><rect x="6" y="22" width="52" height="6" rx="2" fill="#B98552"/><rect x="14" y="10" width="16" height="12" rx="3" fill="#5B6B7A"/><rect x="36" y="14" width="14" height="8" rx="3" fill="#E5484D"/>`),
  stove: svg(`<rect x="10" y="20" width="44" height="38" rx="10" fill="#8C5A3C"/><rect x="20" y="34" width="24" height="16" rx="5" fill="#3A2A22"/><path d="M32 36q6 6 0 12q-6-6 0-12z" fill="#FFB347"/><rect x="40" y="4" width="8" height="18" fill="#5B4A40"/>`),
  toybox: svg(`<rect x="8" y="30" width="48" height="26" rx="4" fill="#F2C14E"/><rect x="6" y="26" width="52" height="7" rx="3" fill="#E5484D"/><circle cx="22" cy="18" r="9" fill="#4CC9F0"/><rect x="36" y="10" width="14" height="14" rx="3" fill="#7BAE4E" transform="rotate(15 43 17)"/>`),
  broom: svg(`<rect x="10" y="6" width="30" height="52" rx="4" fill="#B98552"/><rect x="14" y="10" width="22" height="44" rx="2" fill="#7A5233"/><path d="M50 6L46 40" stroke="#C9A86A" stroke-width="4" stroke-linecap="round"/><path d="M40 40h12l4 16H36z" fill="#E8C46A"/>`),
  bunting: svg(`<path d="M2 16q30 16 60 0" stroke="#FFF8EC" stroke-width="4" fill="none"/>${['#E5484D', '#FFD84D', '#7BC74D', '#3BA7E8'].map((c, i) => `<path d="M${5 + i * 14} ${i % 3 ? 24 : 20}h12l-6 18z" fill="${c}"/>`).join('')}`),
  lanterns: svg(`<path d="M2 10h60" stroke="#FFF8EC" stroke-width="4"/>${[[16, '#F5A524'], [46, '#F2729B']].map(([x, c]) => `<path d="M${x} 10v14" stroke="#A86B3C" stroke-width="3"/><circle cx="${x}" cy="37" r="13" fill="${c}"/><rect x="${Number(x) - 6}" y="22" width="12" height="5" rx="2" fill="#A86B3C"/>`).join('')}`),
  feast: svg(`<rect x="4" y="34" width="56" height="8" rx="3" fill="#A86B3C"/><rect x="10" y="40" width="7" height="20" fill="#A86B3C"/><rect x="47" y="40" width="7" height="20" fill="#A86B3C"/>${[[14, 29], [22, 29], [18, 22]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#E5484D"/>`).join('')}<rect x="38" y="22" width="6" height="12" fill="#FFF8EC"/><path d="M30 24a11 11 0 0 1 22 0z" fill="#F5A524"/>`),
  cap: svg(`<path d="M24 36h16l4 22H20z" fill="#FFF8EC"/><path d="M4 38a28 28 0 0 1 56 0q-28 8-56 0z" fill="#F2729B"/><circle cx="22" cy="24" r="5" fill="#FFF8EC"/><circle cx="40" cy="20" r="6" fill="#FFF8EC"/><circle cx="50" cy="32" r="4" fill="#FFF8EC"/><circle cx="12" cy="34" r="3.5" fill="#FFF8EC"/>`),
  shroomlamp: svg(`<circle cx="32" cy="26" r="25" fill="#FFF1A8" opacity=".55"/><path d="M28 34h8l3 22H25z" fill="#FFF8EC"/><path d="M12 34a20 22 0 0 1 40 0z" fill="#F2729B"/><path d="M14 34h36l-8 6H22z" fill="#F5A524"/><rect x="18" y="54" width="28" height="6" rx="3" fill="#86CC63"/>`),
  pool: svg(`<ellipse cx="32" cy="44" rx="30" ry="15" fill="#B9AE9A"/><ellipse cx="32" cy="42" rx="24" ry="10" fill="#7DD3FC"/><path d="M14 42q5-4 10 0t10 0 10 0 6 0" stroke="#FFF8EC" stroke-width="3" fill="none" stroke-linecap="round"/>${[18, 32, 46].map((x) => `<path d="M${x} 28q-6-6 0-11t0-11" stroke="#FFC2A1" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('')}`),
  pipe: svg(`<path d="M4 46h26a10 10 0 0 0 10-10V4" stroke="#D9774B" stroke-width="16" fill="none"/><path d="M4 41h24a8 8 0 0 0 8-8V4" stroke="#FFC2A1" stroke-width="4" fill="none"/><path d="M16 34v24M28 16h24" stroke="#F5A524" stroke-width="8" stroke-linecap="round"/>`),
  crystallamp: svg(`<circle cx="32" cy="26" r="25" fill="#FFF1A8" opacity=".5"/><path d="M32 4l9 14-5 26h-8l-5-26z" fill="#FFD84D"/><path d="M32 4l3 14-3 26-4-26z" fill="#FFF8EC"/><path d="M16 20l8 8 2 16h-7zM48 20l-8 8-2 16h7z" fill="#C9A7FF"/><path d="M14 44h36l-5 14H19z" fill="#66768D"/><rect x="11" y="41" width="42" height="7" rx="3" fill="#94A3B8"/>`),
  findshelf: svg(`<path d="M8 4v56M56 4v56" stroke="#A86B3C" stroke-width="6"/><path d="M6 32h52M6 57h52M6 7h52" stroke="#D9A066" stroke-width="6"/><circle cx="20" cy="23" r="6" fill="#E5484D"/><path d="M34 14l7 8-7 8-6-8z" fill="#C9A7FF"/><rect x="44" y="19" width="8" height="10" rx="2" fill="#FFD84D"/><circle cx="26" cy="48" r="6" fill="#7DD3FC"/><path d="M42 40l8 14H34z" fill="#7BC74D"/>`),
  bridge: svg(`<rect x="4" y="44" width="56" height="12" rx="3" fill="#4CC9F0" opacity=".7"/>${[6, 20, 34, 48].map((x) => `<rect x="${x}" y="30" width="11" height="14" rx="2" fill="#B98552"/>`).join('')}<path d="M4 26h56" stroke="#E8D7B8" stroke-width="3"/>`),
};


/** What the Farm tool plants. */
export const CROP_ICON = {
  snacks: TOOL_ICON.farm,
  giant: svg(`<path d="M26 34h14l4 20H22z" fill="#FFF8EC"/><path d="M8 36a25 26 0 0 1 50 0q-25 7-50 0z" fill="#F2729B"/><circle cx="25" cy="22" r="5" fill="#FFF8EC"/><circle cx="42" cy="20" r="6" fill="#FFF8EC"/><path d="M8 60q24-14 50 0z" fill="#A86B3C"/><path d="M50 58V42M50 50q-8 0-8-8 8 0 8 8zM50 46q8 0 8-8-8 0-8 8z" stroke="#5DB143" stroke-width="3" fill="#86CC63"/>`),
  tree: svg(`<rect x="27" y="36" width="10" height="24" rx="3" fill="#A86B3C"/><circle cx="32" cy="24" r="19" fill="#5DB143"/><circle cx="20" cy="30" r="10" fill="#86CC63"/><circle cx="43" cy="18" r="9" fill="#86CC63"/><ellipse cx="50" cy="51" rx="6" ry="8" fill="#B5523B"/><path d="M42 47q8-9 16 0z" fill="#A86B3C"/><path d="M50 40v3" stroke="#A86B3C" stroke-width="3" stroke-linecap="round"/>`),
};

/** Lumen's face, for the bubble. */
export const LUMEN = face('lumen', svg(`<path d="M32 2l17 18v38H15V20z" fill="#FFF1A8"/><path d="M32 2v56h17V20z" fill="#FFD84D" opacity=".45"/><path d="M4 58l5-22 9 22zM60 58l-5-22-9 22z" fill="#F5A524"/><circle cx="25" cy="33" r="3.5" fill="#23324A"/><circle cx="40" cy="33" r="3.5" fill="#23324A"/><path d="M27 42q5 5 11 0" stroke="#23324A" stroke-width="3" fill="none" stroke-linecap="round"/>`));
/** A picture for each Pebbling wish (they are its sticker too). */
export const WISH_ICON: Record<string, string> = {
  lamp: BUILD_ICON.lamp, rug: BUILD_ICON.rug, table: BUILD_ICON.table, toybox: BUILD_ICON.toybox, bed: BUILD_ICON.bed, kitchen: BUILD_ICON.kitchen, stove: BUILD_ICON.stove,
  shroomlamp: BUILD_ICON.shroomlamp, pipe: BUILD_ICON.pipe, crystallamp: BUILD_ICON.crystallamp, berries: RES_ICON.food,
  snack: svg(`<ellipse cx="32" cy="46" rx="28" ry="11" fill="#BFE6FF"/><ellipse cx="32" cy="43" rx="21" ry="7" fill="#FFFFFF"/><circle cx="23" cy="36" r="8" fill="#E5484D"/><circle cx="37" cy="33" r="9" fill="#8B5CF6"/><circle cx="46" cy="40" r="6" fill="#E5484D"/><path d="M23 28q2-8 8-10M37 24q-1-6 2-10" stroke="#5DB143" stroke-width="3.5" fill="none" stroke-linecap="round"/>`),
  nap: FEEL_ICON.sleepy, play: svg(`<circle cx="24" cy="38" r="19" fill="#3BA7E8"/><path d="M6 34q18-10 36 0M12 24q12 16 8 32" stroke="#FFF8EC" stroke-width="4" fill="none"/><rect x="38" y="8" width="20" height="20" rx="4" fill="#E5484D" transform="rotate(14 48 18)"/><circle cx="48" cy="18" r="4" fill="#FFD84D"/>`),
  bounce: BUILD_ICON.cap, bath: BUILD_ICON.pool, dig: TOOL_ICON.dig, plant: TOOL_ICON.farm, tidy: TOOL_ICON.tidy,
  friend: svg(`<g transform="translate(-9 6) scale(.72)">${PEBBLING('#F2729B').replace(/<\/?svg[^>]*>/g, '')}</g><g transform="translate(24 6) scale(.72)">${PEBBLING('#3BA7E8').replace(/<\/?svg[^>]*>/g, '')}</g>`),
  tree: CROP_ICON.tree,
  treasure: svg(`<path d="M8 30a24 18 0 0 1 48 0z" fill="#A86B3C"/><rect x="8" y="30" width="48" height="26" rx="4" fill="#D9A066"/><rect x="26" y="26" width="12" height="14" rx="3" fill="#FFD84D"/><circle cx="32" cy="33" r="2.5" fill="#A86B3C"/><path d="M52 4l2 7 7 2-7 2-2 7-2-7-7-2 7-2z" fill="#FFD84D"/>`),
  gem: RES_ICON.gem,
  hello: svg(`<path d="M20 60q-10-12-8-24l3-14q2-5 6-2l2 14 1-22q2-6 7-1l1 21 4-20q4-5 7 0l-2 22 6-15q4-4 7 1-2 20-9 32-9 14-25 8z" fill="#B9AE9A"/><path d="M50 8q6 3 7 9M8 14q1-6 6-9" stroke="#F5A524" stroke-width="4" fill="none" stroke-linecap="round"/>`),
  glow: svg(`<circle cx="32" cy="32" r="29" fill="#BFE6FF" opacity=".7"/><path d="M32 6l16 14-4 30-12 8-12-8-4-30z" fill="#7DD3FC"/><path d="M32 6l5 16-5 36-6-36z" fill="#FFFFFF" opacity=".7"/>`),
  toasty: svg(`<path d="M6 56a26 38 0 0 1 52 0z" fill="#D9774B"/><path d="M18 28l7 6 5-7 8 6M46 34l5 7" stroke="#F5A524" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 42q4 4 8 0M37 42q4 4 8 0" stroke="#23324A" stroke-width="3" fill="none" stroke-linecap="round"/>`),
};

export const ROOM_ICON: Record<TemplateId, string> = {
  bedroom: BUILD_ICON.bed,
  kitchen: BUILD_ICON.kitchen,
  pantry: TOOL_ICON.store,
  farm: svg(`${[12, 32, 52].map((x, i) => `<rect x="${x - 3}" y="36" width="6" height="18" fill="#FAF6EC"/><path d="M${x - 11} 38a11 10 0 0 1 22 0z" fill="${['#E8A33D', '#E6A0C4', '#B48CF2'][i]}"/>`).join('')}<rect x="2" y="52" width="60" height="8" rx="3" fill="#4A3A44"/>`),
  playroom: BUILD_ICON.toybox,
  warm: BUILD_ICON.stove,
};

export const IDEA_ICON: Record<IdeaId, string> = {
  shovels: TOOL_ICON.dig,
  pillows: svg(`<rect x="8" y="18" width="48" height="30" rx="14" fill="#FAF6EC" stroke="#E6A0C4" stroke-width="4"/><path d="M24 33h16" stroke="#E6A0C4" stroke-width="3" stroke-linecap="round"/>`),
  barrows: svg(`<path d="M8 22h36l-6 20H14z" fill="#E8A33D"/><circle cx="42" cy="48" r="8" fill="#5B6B7A"/><path d="M8 22l-4-8M38 42l14-16h8" stroke="#7A5233" stroke-width="4" stroke-linecap="round"/>`),
  glowshrooms: ROOM_ICON.farm,
  socks: svg(`<path d="M20 6h18v28l12 10a8 8 0 0 1-10 12L22 42z" fill="#E5484D"/><path d="M20 12h18M20 20h18" stroke="#fff" stroke-width="4"/>`),
  springs: svg(`<path d="M8 26a24 20 0 0 1 48 0q-24 7-48 0z" fill="#F2729B"/><circle cx="26" cy="16" r="4" fill="#FFF8EC"/><circle cx="41" cy="17" r="4.5" fill="#FFF8EC"/><path d="M20 32h24L20 39h24L20 46h24L20 53h24" stroke="#94A3B8" stroke-width="5" fill="none" stroke-linejoin="round" stroke-linecap="round"/><rect x="14" y="54" width="36" height="6" rx="3" fill="#F5A524"/>`),
  spores: svg(`<path d="M27 40h10l3 18H24z" fill="#FFF8EC"/><path d="M14 42a18 18 0 0 1 36 0z" fill="#F2729B"/>${[[12, 22, 5], [24, 11, 4], [38, 8, 6], [52, 20, 5], [32, 20, 3.5]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#F5A524"/>`).join('')}`),
  towels: svg(`<rect x="8" y="38" width="48" height="16" rx="8" fill="#7DD3FC"/><rect x="12" y="24" width="40" height="15" rx="7.5" fill="#FFC2A1"/><rect x="16" y="11" width="32" height="14" rx="7" fill="#FFF8EC"/><circle cx="20" cy="46" r="4" fill="#3BA7E8"/><circle cx="23" cy="31.5" r="4" fill="#F2729B"/><circle cx="26" cy="18" r="3.5" fill="#D9A066"/>`),
  pipes2: svg(`<path d="M0 44h64" stroke="#D9774B" stroke-width="18"/><path d="M0 38h64" stroke="#FFC2A1" stroke-width="4"/><path d="M12 32v24M52 32v24" stroke="#F5A524" stroke-width="8" stroke-linecap="round"/>${[20, 32, 44].map((x) => `<path d="M${x} 26q-5-5 0-10t0-10" stroke="#E5484D" stroke-width="5" fill="none" stroke-linecap="round"/>`).join('')}`),
  rafts: svg(`<rect x="4" y="44" width="56" height="12" rx="3" fill="#4CC9F0" opacity=".7"/>${[10, 20, 30, 40, 50].map((x) => `<rect x="${x - 4}" y="38" width="8" height="10" rx="4" fill="#B98552"/>`).join('')}<path d="M32 38V8" stroke="#7A5233" stroke-width="3"/><path d="M33 10l18 14H33z" fill="#FAF6EC"/>`),
};

export const SEASON_ICON = [
  svg(`<circle cx="32" cy="32" r="10" fill="#F2C14E"/>${[0, 72, 144, 216, 288].map((a) => `<ellipse cx="32" cy="14" rx="8" ry="11" fill="#F2A0C4" transform="rotate(${a} 32 32)"/>`).join('')}<circle cx="32" cy="32" r="8" fill="#F2C14E"/>`),
  svg(`${[0, 40, 80, 120, 160, 200, 240, 280, 320].map((a) => `<ellipse cx="32" cy="12" rx="6" ry="10" fill="#F2C14E" transform="rotate(${a} 32 32)"/>`).join('')}<circle cx="32" cy="32" r="11" fill="#8C5A3C"/><circle cx="29" cy="29" r="3" fill="#B98552"/>`),
  svg(`<path d="M32 6q20 12 18 30-2 16-18 22-16-6-18-22-2-18 18-30z" fill="#E8A33D"/><path d="M32 12v46M32 28l10-8M32 38l-10-8" stroke="#B4652A" stroke-width="3" stroke-linecap="round"/>`),
  FEEL_ICON.cold,
];
export const SEASON_NAMES = ['Spring', 'Summer', 'Autumn', 'Winter'];
const MOON = svg(`<path d="M40 8a24 24 0 1 0 16 40A20 20 0 0 1 40 8z" fill="#FFE9A8"/>`);
const SUN = svg(`<circle cx="32" cy="32" r="14" fill="#F2C14E"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path d="M32 4v8" stroke="#F2C14E" stroke-width="5" stroke-linecap="round" transform="rotate(${a} 32 32)"/>`).join('')}`);
const ZOOM_IN = svg(`<circle cx="28" cy="28" r="16" fill="none" stroke="#fff" stroke-width="6"/><path d="M40 40l14 14M20 28h16M28 20v16" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`);
const ZOOM_OUT = svg(`<circle cx="28" cy="28" r="16" fill="none" stroke="#fff" stroke-width="6"/><path d="M40 40l14 14M20 28h16" stroke="#fff" stroke-width="6" stroke-linecap="round"/>`);
const FLOOR_ICON = [
  svg(`<path d="M4 34q28-20 56 0v26H4z" fill="#8C5A3C"/><path d="M4 34q28-20 56 0" stroke="#7BAE4E" stroke-width="8" fill="none"/><circle cx="32" cy="12" r="7" fill="#F2C14E"/>`),
  svg(`<path d="M8 58l8-28 8 16 8-34 8 30 8-14 8 30z" fill="#B48CF2"/><path d="M32 12l4 18-4 6-4-6z" fill="#E0CCFF"/>`),
  svg(`<rect x="4" y="38" width="56" height="20" rx="6" fill="#4CC9F0"/><path d="M8 46q6-4 12 0t12 0 12 0 12 0" stroke="#E0F7FF" stroke-width="3" fill="none"/>${[[14, 14], [30, 8], [46, 16], [22, 26], [40, 26]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3.5" fill="#B5F5A8"/>`).join('')}`),
  svg(`<rect x="4" y="50" width="56" height="10" rx="4" fill="#9EE6C9"/>${[[20, 30, 17, '#F2729B'], [46, 40, 11, '#F5A524']].map(([x, y, r, c]) => `<rect x="${Number(x) - 4}" y="${y}" width="8" height="${54 - Number(y)}" fill="#FFF8EC" stroke="#D9A066" stroke-width="1"/><path d="M${Number(x) - Number(r)} ${y}a${r} ${r} 0 0 1 ${Number(r) * 2} 0z" fill="${c}"/><circle cx="${Number(x) - 5}" cy="${Number(y) - 6}" r="3" fill="#FFF8EC"/><circle cx="${Number(x) + 4}" cy="${Number(y) - 9 + Number(r) / 6}" r="2.5" fill="#FFF8EC"/>`).join('')}`),
  svg(`<path d="M6 56a26 34 0 0 1 52 0z" fill="#D9774B"/><path d="M20 30l6 5 4-6 7 5M44 38l5 5 1 6" stroke="#F5A524" stroke-width="3.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/><path d="M19 45q4 4 8 0M35 45q4 4 8 0" stroke="#23324A" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M46 6h11L46 18h11" stroke="#8B5CF6" stroke-width="4" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`),
  svg(`<circle cx="32" cy="34" r="26" fill="#5B3FA8"/><circle cx="32" cy="34" r="17" fill="#FFF1A8"/><circle cx="32" cy="34" r="9" fill="#F5A524"/><path d="M32 2v7M6 14l6 5M58 14l-6 5" stroke="#FFD84D" stroke-width="5" stroke-linecap="round"/>`),
];
export const FLOOR_NAMES = FLOORS.map((f) => f.name);
const COST = (cost: Partial<Record<Res, number>>) => h('span', { class: 'hollow-cost' }, ...Object.entries(cost).map(([k, n]) => h('span', {}, el(RES_ICON[k as Res]), h('b', {}, String(n)))));

export interface InspectInfo { title: string; icon: string; lines: string[]; colour?: string }
export interface PickerItem { id: string; icon: string; name: string; says: string; cost?: Partial<Record<Res, number>>; can: boolean; done?: boolean; costGem?: number }

/** Who is talking. Each one sounds a little different. */
export type Who = 'granite' | 'hazel' | 'grub' | 'pebbling' | 'wisp' | 'toasty' | 'lumen';
const VOICE: Record<Who, SpeakOpts> = {
  granite: { rate: 0.85, voice: 'big' }, hazel: { rate: 1 }, grub: { rate: 0.95 }, pebbling: { rate: 1.1, voice: 'small' },
  wisp: { rate: 0.95, voice: 'small' }, toasty: { rate: 0.9, voice: 'big' }, lumen: { rate: 0.85 },
};
/** Long enough on the screen to hear it all. */
export const sayTime = (text: string, ms: number) => Math.max(ms, 1200 + 70 * text.length);

export interface HollowHud {
  root: HTMLElement;
  inv(inv: Record<Res, number>, room: number, pebblings: number, beds: number): void;
  time(season: number, night: boolean, day: number): void;
  goal(index: number, total: number, text: string, have: number, need: number, tool: Tool | null): void;
  tool(t: Tool, sub?: string): void;
  floors(open: boolean[], current: number): void;
  /** A speech bubble, spoken aloud. A new line stops the old one. */
  say(face: string, text: string, ms?: number, who?: Who): void;
  /** Stops talking and puts the bubble away (when the child does something else). */
  quiet(): void;
  /** The tick and cross beside a preview, at a point on the screen. Null puts them away. */
  confirm(at: { x: number; y: number; ok: boolean } | null): void;
  big(text: string, colour?: string): void;
  inspect(info: InspectInfo | null): void;
  hazel(on: boolean): void;
  /** The big Sing button, right in the middle. */
  sing(on: boolean): void;
  /** A treasure's picture slides in, then goes off to the Storybook. */
  found(pic: string, name: string): void;
  /** A sticker and hearts fly up to the Storybook button. */
  sticker(pic: string, from: { x: number; y: number }): void;
  picker(title: string, icon: string, items: PickerItem[], onPick: (id: string) => void, hint?: string): void;
  /** Little Keeper: four big tools (five once rooms open), and only snacks to count. */
  style(little: boolean, rooms: boolean): void;
  /** Rings a tool, and the picture to pick inside it. */
  point(t: Tool | null): void;
  /** Coins fly from Old Granite's card up to the corner. */
  coins(n: number): void;
  /** A find lands in the store: it flies up to its counter, from a point on the screen. */
  fly(kind: Res, from: { x: number; y: number }): void;
  closePicker(): boolean;
  dispose(): void;
}

export function createHollowHud(parent: HTMLElement, o: {
  onHome: () => void; onTool: (t: Tool) => void; onFloor: (i: number) => void; onZoom: (k: number) => void; onHazel: () => void; onGoal: () => void; onConfirm: (yes: boolean) => void; onBook: () => void; onSing: () => void;
}): HollowHud {
  const undress = watch(parent);
  const top = h('div', { class: 'topbar hollow-top' });
  const pills = (Object.keys(RES_ICON) as Res[]).map((k) => {
    const p = h('div', { class: `pill hollow-res res-${k}`, 'aria-label': k }, el(RES_ICON[k]), h('b', {}, '0'));
    return [k, p] as const;
  });
  // On a phone, just the snacks; a tap shows the rest for a while
  const more = h('button', { class: 'pill hollow-more', type: 'button', 'aria-label': 'Show everything in the store' }, h('b', {}, '+')) as HTMLButtonElement;
  let moreT = 0;
  more.addEventListener('click', () => {
    sfx('tap');
    clearTimeout(moreT);
    if (top.classList.toggle('open')) moreT = window.setTimeout(() => top.classList.remove('open'), 6000);
  });
  const pebPill = h('div', { class: 'pill hollow-res res-peb', 'aria-label': 'Pebblings' }, el(PEBBLING()), h('b', {}, '3'));
  const timePill = h('div', { class: 'pill hollow-time', 'aria-label': 'season' });
  const home = button({ icon: 'pause', aria: 'Pause', colour: 'blue', round: true, onClick: o.onHome });
  const book = h('button', { class: 'hollow-bookbtn', type: 'button', 'aria-label': 'Open the Hollow Storybook', html: BOOK });
  book.addEventListener('click', () => { sfx('tap'); o.onBook(); });
  top.append(...pills.map(([, p]) => p), pebPill, timePill, more, h('div', { class: 'spacer' }), book, home);
  parent.append(top);

  // Old Granite's goal card
  const goalCard = h('button', { class: 'hollow-goal', type: 'button', 'aria-label': 'Goal' });
  const goalText = h('span', { class: 'text' });
  const chapterRow = h('span', { class: 'chapter' });
  const goalBar = h('i', {});
  const goalNum = h('span', { class: 'num' });
  const goalTool = h('span', { class: 'gtool' });
  goalCard.append(h('span', { class: 'face', html: GRANITE }), h('span', { class: 'body' }, chapterRow, h('span', { class: 'line' }, goalNum, goalText), h('span', { class: 'bar' }, goalBar)), goalTool);
  // On a phone it's just Old Granite's face, with a ring for how far along; a tap opens the whole card
  let goalT = 0;
  const openGoal = (ms: number) => { goalCard.classList.add('open'); clearTimeout(goalT); goalT = window.setTimeout(() => goalCard.classList.remove('open'), ms); };
  goalCard.addEventListener('click', () => { sfx('tap'); openGoal(5000); o.onGoal(); });
  parent.append(goalCard);

  // Tool bar
  const tools = h('div', { class: 'hollow-tools', role: 'toolbar', 'aria-label': 'Tools' });
  const toolBtns = new Map<Tool, HTMLButtonElement>();
  (Object.keys(TOOL_ICON) as Tool[]).forEach((t) => {
    const b = h('button', { class: `hollow-tool tool-${t}`, type: 'button', 'aria-label': TOOL_NAME[t] }, h('span', { class: 'pic', html: TOOL_ICON[t] }), h('span', { class: 'lbl' }, TOOL_NAME[t])) as HTMLButtonElement;
    b.addEventListener('click', () => { sfx('tap'); o.onTool(t); });
    tools.append(b);
    toolBtns.set(t, b);
  });
  parent.append(tools);

  // Floors and zoom on the right
  const side = h('div', { class: 'hollow-side' });
  const floorBtns = FLOOR_ICON.map((ic, i) => {
    const b = h('button', { class: 'hollow-floor', type: 'button', 'aria-label': FLOOR_NAMES[i], html: ic }) as HTMLButtonElement;
    b.addEventListener('click', () => { if (b.classList.contains('locked')) { sfx('oops'); return; } sfx('whoosh'); side.classList.remove('open'); o.onFloor(i); });
    return b;
  });
  // On a phone, one button for the floor in view opens the list
  const floorNow = h('button', { class: 'hollow-floor hollow-floor-now', type: 'button', 'aria-label': 'Choose a floor' }) as HTMLButtonElement;
  floorNow.addEventListener('click', () => { sfx('tap'); side.classList.toggle('open'); });
  const zin = h('button', { class: 'hollow-zoom', type: 'button', 'aria-label': 'Zoom in', html: ZOOM_IN });
  const zout = h('button', { class: 'hollow-zoom', type: 'button', 'aria-label': 'Zoom out', html: ZOOM_OUT });
  zin.addEventListener('click', () => o.onZoom(-1));
  zout.addEventListener('click', () => o.onZoom(1));
  side.append(floorNow, ...floorBtns, zin, zout);
  parent.append(side);

  const hazelBtn = h('button', { class: 'hollow-hazel', type: 'button', 'aria-label': 'Trade with Hazel', html: HAZEL });
  hazelBtn.addEventListener('click', () => { sfx('tap'); o.onHazel(); });
  hazelBtn.style.display = 'none';
  parent.append(hazelBtn);

  const singBtn = h('button', { class: 'hollow-sing', type: 'button' }, el(FEEL_ICON.sing), h('span', {}, 'Sing!'));
  singBtn.addEventListener('click', () => o.onSing());
  singBtn.style.display = 'none';
  parent.append(singBtn);

  const bubble = h('div', { class: 'turbo-bubble hollow-bubble', role: 'status' });
  const face = h('span', { class: 'face' });
  const text = h('span', {});
  let lastSaid = { text: '', who: 'granite' as Who };
  const stay = (ms: number) => { clearTimeout(bubbleT); bubbleT = window.setTimeout(() => bubble.classList.remove('on'), ms); };
  const again = sayAgainButton(() => { speak(lastSaid.text, VOICE[lastSaid.who]); stay(sayTime(lastSaid.text, 0)); });
  bubble.append(face, text, again);
  parent.append(bubble);

  const yes = button({ icon: 'tick', aria: 'Put it here', colour: 'green', round: true, onClick: () => o.onConfirm(true) });
  const no = button({ icon: 'cross', aria: 'Not here', colour: 'red', round: true, onClick: () => o.onConfirm(false) });
  const confirm = h('div', { class: 'hollow-confirm' }, yes, no);
  confirm.style.display = 'none';
  parent.append(confirm);
  let bubbleT = 0, inspT = 0;
  const bigText = h('div', { class: 'turbo-big hollow-big' });
  parent.append(bigText);

  const insp = h('div', { class: 'hollow-inspect', role: 'status' });
  parent.append(insp);

  // Short screens (a phone on its side) get the small set of controls
  const fit = () => {
    parent.classList.toggle('hollow-compact', window.innerHeight < 500);
    parent.classList.toggle('hollow-touch', 'ontouchstart' in window || navigator.maxTouchPoints > 0);
  };
  fit();
  window.addEventListener('resize', fit);

  let floorShown = -1;
  let picker: HTMLElement | null = null;
  let lastInv = '';
  let lastTime = '';
  return {
    root: parent,
    inv(inv, room, peb, beds) {
      const key = JSON.stringify([inv, room <= 0, peb, beds]);
      if (key === lastInv) return;
      lastInv = key;
      for (const [k, p] of pills) (p.querySelector('b') as HTMLElement).textContent = String(inv[k]);
      pills.find(([k]) => k === 'gem')![1].style.display = inv.gem > 0 || room < -999 ? '' : 'none';
      (pebPill.querySelector('b') as HTMLElement).textContent = `${peb}`;
      pebPill.classList.toggle('spare', beds > peb);
      top.classList.toggle('full', room <= 0);
    },
    time(season, night, day) {
      const key = `${season}/${night}/${day}`;
      if (key === lastTime) return;
      lastTime = key;
      timePill.replaceChildren(el(SEASON_ICON[season]), el(night ? MOON : SUN));
      timePill.setAttribute('aria-label', `${SEASON_NAMES[season]}, ${night ? 'night' : 'day'}`);
    },
    goal(i, total, t, have, need, tool) {
      goalCard.style.display = i >= total ? 'none' : '';
      if (goalNum.textContent !== `${i + 1}` && i < total) {
        const n = chapterOf(i), c = CHAPTERS[n], many = c.last - c.first + 1;
        chapterRow.replaceChildren(h('span', { class: 'words' }, `Chapter ${n + 1} · Goal ${i - c.first + 1} of ${many}`), h('span', { class: 'dots' }, ...Array.from({ length: many }, (_, k) => h('i', { class: c.first + k < i ? 'on' : c.first + k === i ? 'now' : '' }))));
      }
      goalNum.textContent = `${i + 1}`;
      goalText.textContent = t;
      goalBar.style.width = `${Math.min(1, have / need) * 100}%`;
      goalCard.style.setProperty('--part', `${Math.min(1, have / need) * 360}deg`);
      goalTool.innerHTML = tool ? TOOL_ICON[tool] : '';
    },
    tool(t, sub) {
      for (const [k, b] of toolBtns) b.classList.toggle('on', k === t);
      const b = toolBtns.get(t)!;
      const pic = b.querySelector('.pic') as HTMLElement;
      pic.innerHTML = sub ?? TOOL_ICON[t];
      // If the tray slides sideways, keep the one in use in view
      if (tools.scrollWidth > tools.clientWidth) tools.scrollLeft = b.offsetLeft - (tools.clientWidth - b.offsetWidth) / 2;
    },
    floors(open, cur) {
      floorBtns.forEach((b, i) => { b.classList.toggle('locked', !open[i]); b.classList.toggle('on', i === cur); });
      if (cur !== floorShown) { floorShown = cur; floorNow.innerHTML = FLOOR_ICON[cur]; floorNow.setAttribute('aria-label', `${FLOOR_NAMES[cur]}. Choose a floor`); }
    },
    say(f, t, ms = 4200, who = 'granite') {
      hush();
      lastSaid = { text: t, who };
      speak(t, VOICE[who]);
      face.innerHTML = f;
      text.textContent = t;
      bubble.classList.add('on');
      insp.classList.remove('on');
      stay(sayTime(t, ms));
    },
    quiet() { hush(); clearTimeout(bubbleT); bubble.classList.remove('on'); },
    confirm(at) {
      confirm.style.display = at ? '' : 'none';
      if (!at) return;
      yes.classList.toggle('cant', !at.ok);
      yes.setAttribute('aria-disabled', String(!at.ok));
      // Kept inside the screen, clear of the top row and the tool tray
      const w = parent.clientWidth || window.innerWidth, H = parent.clientHeight || window.innerHeight;
      confirm.style.left = `${Math.min(w - 100, Math.max(100, at.x))}px`;
      confirm.style.top = `${Math.min(H - 100, Math.max(140, at.y))}px`;
    },
    big(t, colour = '#FAF6EC') {
      bigText.textContent = t;
      bigText.style.color = colour;
      bigText.classList.remove('pop'); void bigText.offsetWidth; bigText.classList.add('pop');
    },
    inspect(info) {
      insp.classList.toggle('on', !!info);
      clearTimeout(inspT);
      if (!info) return;
      bubble.classList.remove('on');
      inspT = window.setTimeout(() => insp.classList.remove('on'), 7000);
      insp.replaceChildren(h('span', { class: 'pic', html: info.icon }), h('span', { class: 'body' }, h('b', {}, info.title), ...info.lines.map((l) => h('span', {}, l))));
      insp.style.setProperty('--c', info.colour ?? '#7BAE4E');
    },
    sing(on) { singBtn.style.display = on ? '' : 'none'; },
    found(pic, name) {
      const card = h('div', { class: 'hollow-find', role: 'status' }, h('span', { class: 'pic', html: pic }), h('b', {}, `${name[0].toUpperCase()}${name.slice(1)}!`));
      parent.append(card);
      window.setTimeout(() => card.remove(), 3600);
    },
    sticker(pic, from) {
      const box = parent.getBoundingClientRect(), to = book.getBoundingClientRect();
      const put1 = (html: string, cls: string, dx: number, wait: number) => {
        const e = h('span', { class: `hollow-fly ${cls}`, 'aria-hidden': 'true', html });
        e.style.left = `${from.x + dx}px`; e.style.top = `${from.y}px`; e.style.animationDelay = `${wait}s`;
        e.style.setProperty('--dx', `${to.left - box.left + to.width / 2 - from.x - dx}px`); e.style.setProperty('--dy', `${to.top - box.top + to.height / 2 - from.y}px`);
        parent.append(e);
        window.setTimeout(() => e.remove(), 1500 + wait * 1000);
      };
      put1(pic, 'sticker', 0, 0);
      for (let i = 0; i < 4; i++) put1(HEART, 'heart', (i - 1.5) * 26, 0.1 + i * 0.08);
      window.setTimeout(() => { book.classList.remove('bump'); void book.offsetWidth; book.classList.add('bump'); }, 1300);
    },
    hazel(on) { hazelBtn.style.display = on ? '' : 'none'; },
    picker(title, icon, items, onPick, hint) {
      picker?.remove();
      const wrap = h('div', { class: 'panel hollow-pick' });
      const card = h('div', { class: 'card hollow-pick-card', role: 'dialog', 'aria-label': title });
      const close = button({ icon: 'cross', aria: 'Close', colour: 'grey', round: true, onClick: () => { wrap.remove(); picker = null; } });
      card.append(h('div', { class: 'panel-head' }, h('div', { class: 'panel-title' }, el(icon), h('h2', {}, title)), close));
      const grid = h('div', { class: `hollow-grid${items.length < 4 ? ' few' : ''}` });
      for (const it of items) {
        const b = h('button', { class: `hollow-tile${it.can ? '' : ' cant'}${it.done ? ' done' : ''}${it.id === hint ? ' hint' : ''}`, type: 'button', 'aria-label': `${it.name}: ${it.says}` },
          h('span', { class: 'pic', html: it.icon }), h('b', {}, it.name), h('span', { class: 'says' }, it.says));
        if (it.cost) b.append(COST(it.cost));
        if (it.costGem !== undefined) b.append(it.done ? h('span', { class: 'hollow-cost done' }, 'Got it!') : COST({ gem: it.costGem }));
        b.addEventListener('click', () => {
          if (!it.can) { sfx('oops'); b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); return; }
          sfx('pop');
          wrap.remove(); picker = null;
          onPick(it.id);
        });
        grid.append(b);
      }
      card.append(grid);
      wrap.append(card);
      wrap.addEventListener('click', (e) => { if (e.target === wrap) { wrap.remove(); picker = null; } });
      parent.append(wrap);
      picker = wrap;
    },
    style(little, rooms) {
      parent.classList.toggle('hollow-little', little);
      for (const [t, b] of toolBtns) b.hidden = little && !(['look', 'dig', 'build', 'farm'].includes(t) || (t === 'room' && rooms));
    },
    point(t) { for (const [k, b] of toolBtns) b.classList.toggle('hint', k === t); },
    coins(n) {
      const from = goalCard.getBoundingClientRect(), box = parent.getBoundingClientRect(), to = home.getBoundingClientRect();
      const row = h('div', { class: 'hollow-coins', 'aria-hidden': 'true' });
      row.style.left = `${from.left - box.left + 24}px`;
      row.style.top = `${from.top - box.top + from.height / 2}px`;
      row.style.setProperty('--dx', `${to.left - from.left - 80}px`);
      row.style.setProperty('--dy', `${to.top - from.top}px`);
      for (let i = 0; i < 8; i++) { const c = iconEl('coin'); c.style.animationDelay = `${i * 0.07}s`; row.append(c); }
      const plus = h('div', { class: 'hollow-plus' }, iconEl('coin'), `+${n}`);
      parent.append(row, plus);
      window.setTimeout(() => { row.remove(); plus.remove(); }, 1700);
    },
    fly(kind, from) {
      const pill = pills.find(([k]) => k === kind)![1];
      if (!pill.offsetParent) return;
      const box = parent.getBoundingClientRect(), to = pill.getBoundingClientRect();
      const e = h('span', { class: 'hollow-fly', 'aria-hidden': 'true', html: RES_ICON[kind] });
      e.style.left = `${from.x}px`; e.style.top = `${from.y}px`;
      e.style.setProperty('--dx', `${to.left - box.left + 22 - from.x}px`);
      e.style.setProperty('--dy', `${to.top - box.top + to.height / 2 - from.y}px`);
      parent.append(e);
      window.setTimeout(() => { e.remove(); pill.classList.remove('bump'); void pill.offsetWidth; pill.classList.add('bump'); }, 480);
    },
    closePicker() { if (!picker) return false; picker.remove(); picker = null; return true; },
    dispose() {
      hush();
      undress();
      clearTimeout(bubbleT); clearTimeout(inspT); clearTimeout(moreT); clearTimeout(goalT);
      window.removeEventListener('resize', fit);
      for (const x of [confirm, top, goalCard, tools, side, hazelBtn, singBtn, bubble, bigText, insp]) x.remove();
      picker?.remove();
    },
  };
}

/** The ones asked for, in that order. */
export const buildItems = (can: (k: BuildingKind) => boolean, only: BuildingKind[]): PickerItem[] => only.map((k) => BUILDINGS.find((b) => b.id === k)!).map((b) => ({ id: b.id, icon: BUILD_ICON[b.id], name: b.name, says: b.says, cost: b.cost, can: can(b.id) }));
export const cropItems = (giant = false): PickerItem[] => [
  { id: 'snacks', icon: CROP_ICON.snacks, name: 'Snacks', says: 'Berries outside, mushrooms underground', can: true },
  { id: 'tree', icon: CROP_ICON.tree, name: 'Trees', says: 'Acorns on the grass. They give wood', can: true },
  ...(giant ? [{ id: 'giant', icon: CROP_ICON.giant, name: 'Giant mushrooms', says: 'In the Mushroom Forest. Then you can bounce!', can: true }] : []),
];
export const roomItems = (only?: TemplateId[]): PickerItem[] => TEMPLATES.filter((t) => !only || only.includes(t.id)).map((t) => ({ id: t.id, icon: ROOM_ICON[t.id], name: t.name, says: `${t.w} by ${t.h}`, can: true }));
export const ideaItems = (ideas: typeof IDEAS, gems: number, got: IdeaId[]): PickerItem[] => ideas.map((i) => ({ id: i.id, icon: IDEA_ICON[i.id], name: i.name, says: i.says, costGem: i.cost, can: !got.includes(i.id) && gems >= i.cost, done: got.includes(i.id) }));
export const tradeItems = (can: (i: number) => boolean): PickerItem[] => TRADES.map((t, i) => {
  const [gk, gn] = Object.entries(t.get)[0] as [Res, number];
  return { id: String(i), icon: RES_ICON[gk], name: `${gn} ${gk}`, says: 'Swap for', cost: t.give, can: can(i) };
});
