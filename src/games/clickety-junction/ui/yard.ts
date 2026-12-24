/**
 * The Train Yard (buy engines, coaches, wagons and station decorations with
 * Coppers) and the Engine Shed (pick the engine to drive, hook cars on, paint
 * it, and fit upgrades). Pictures first: price tags are a coin and a big
 * number, Pull is a row of hooks, and every tap says what it is out loud.
 */
import { sfx } from '../../../core/audio';
import { hush, speak } from '../../../homework/speech';
import { carSpec, trainSpec } from '../data/schema';
import type { CjProgress } from '../core/progress';
import {
  BODY_COLOURS, HORNS, STATION, STRIPE_COLOURS, UPGRADES, YARD_CARS, YARD_TRAINS,
  buyCar, buyStation, buyTrain, buyUpgrade, checkConsist, chooseEngine, drivenSpec, hasUpgrade, hooks, looksOf, setConsist, setLook, weightOf,
  type BuyResult, type StationId,
} from '../core/yard';
import { artReady, loadTrainArt } from '../scenes/trainArt';
import { mountShowroom, type ShowTrain } from '../scenes/showroom';
import { HORN_NAMES, playHorn } from './horns';
import { COIN } from './jobs';

export interface YardOptions {
  progress: CjProgress;
  /** Save the progress after a change. */
  save(): void;
  /** Ebony-Rose's Driver mode shows weights and sums; Ezra's shows hooks. */
  numbers: boolean;
  onBack(): void;
}

const svg = (vb: string, b: string, size = 28) => `<svg viewBox="${vb}" width="${size}" height="${size}" aria-hidden="true">${b}</svg>`;
export const ICON = {
  hook: (s = 26) => svg('0 0 24 24', '<path d="M12 2v9a5 5 0 1 1-5 5" stroke="#23324A" stroke-width="3.2" fill="none" stroke-linecap="round"/><circle cx="12" cy="3" r="2.4" fill="#23324A"/>', s),
  speed: (s = 26) => svg('0 0 24 24', '<path d="M2 8h12a3 3 0 1 0-3-3M2 13h17a3 3 0 1 1-3 3M2 18h8" stroke="#3BA7E8" stroke-width="2.8" fill="none" stroke-linecap="round"/>', s),
  grip: (s = 26) => svg('0 0 24 24', '<path d="M6 3h7v9l7 3v5H4V7z" fill="#A86B3C"/><path d="M4 20h16" stroke="#23324A" stroke-width="3" stroke-dasharray="2 2"/>', s),
  weight: (s = 26) => svg('0 0 24 24', '<path d="M8 8a4 4 0 1 1 8 0" stroke="#66768D" stroke-width="2.6" fill="none"/><path d="M5 9h14l2 12H3z" fill="#66768D"/>', s),
  seat: (s = 26) => svg('0 0 24 24', '<rect x="5" y="3" width="10" height="11" rx="3" fill="#E5484D"/><rect x="5" y="13" width="14" height="5" rx="2" fill="#D9774B"/><path d="M7 18v4M17 18v4" stroke="#66768D" stroke-width="2.4"/>', s),
  crate: (s = 26) => svg('0 0 24 24', '<rect x="3" y="5" width="18" height="15" rx="2" fill="#D9A066"/><path d="M3 5l18 15M21 5L3 20" stroke="#A86B3C" stroke-width="2"/>', s),
  back: `<svg viewBox="0 0 48 48" aria-hidden="true"><path d="M30 10L16 24l14 14" stroke="#fff" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  engine: svg('0 0 48 40', '<rect x="6" y="14" width="24" height="16" rx="4" fill="#E5484D"/><rect x="26" y="6" width="14" height="24" rx="3" fill="#B5523B"/><rect x="29" y="10" width="8" height="7" rx="2" fill="#BFE6FF"/><rect x="9" y="6" width="6" height="9" fill="#2F3B52"/><circle cx="13" cy="32" r="5" fill="#2F3B52"/><circle cx="30" cy="32" r="5" fill="#2F3B52"/>', 40),
  wagons: svg('0 0 48 40', '<rect x="2" y="12" width="20" height="16" rx="3" fill="#E5484D"/><rect x="5" y="15" width="5" height="5" fill="#BFE6FF"/><rect x="13" y="15" width="5" height="5" fill="#BFE6FF"/><rect x="26" y="16" width="20" height="12" rx="2" fill="#A86B3C"/><circle cx="8" cy="31" r="3.5" fill="#2F3B52"/><circle cx="17" cy="31" r="3.5" fill="#2F3B52"/><circle cx="31" cy="31" r="3.5" fill="#2F3B52"/><circle cx="41" cy="31" r="3.5" fill="#2F3B52"/>', 40),
  station: svg('0 0 48 40', '<path d="M4 18L24 6l20 12z" fill="#E5484D"/><rect x="8" y="18" width="32" height="14" fill="#FFF8EC"/><rect x="20" y="22" width="8" height="10" fill="#A86B3C"/><circle cx="24" cy="13" r="3" fill="#fff"/><rect x="2" y="32" width="44" height="4" rx="1" fill="#B9AE9A"/>', 40),
  paint: svg('0 0 48 40', '<path d="M10 30c-4 0-6 4-6 6h10c2 0 4-2 4-4s-4-2-8-2z" fill="#E5484D"/><path d="M16 28L38 6l4 4-22 22z" fill="#A86B3C"/><path d="M34 10l4 4" stroke="#FFD84D" stroke-width="3"/>', 40),
  tools: svg('0 0 48 40', '<path d="M8 32l18-18" stroke="#66768D" stroke-width="6" stroke-linecap="round"/><circle cx="31" cy="10" r="7" fill="none" stroke="#66768D" stroke-width="5"/><path d="M26 4l4 4" stroke="#FFF4DC" stroke-width="4"/><rect x="28" y="22" width="14" height="10" rx="2" fill="#FFD84D"/>', 40),
  whistle: (s = 26) => svg('0 0 24 24', '<rect x="2" y="9" width="13" height="7" rx="3" fill="#FFD84D"/><rect x="13" y="8" width="5" height="9" rx="1.5" fill="#F5A524"/><path d="M19 6c2 1 3 3 3 6M19 18c2-1 3-3 3-6" stroke="#3BA7E8" stroke-width="2" fill="none" stroke-linecap="round"/>', s),
  lamp: (s = 26) => svg('0 0 24 24', '<circle cx="12" cy="12" r="7" fill="#FFD84D"/><path d="M12 1v3M12 20v3M1 12h3M20 12h3M4 4l2 2M18 18l2 2M4 20l2-2M18 6l2-2" stroke="#F5A524" stroke-width="2"/>', s),
  play: svg('0 0 24 24', '<path d="M7 4l13 8-13 8z" fill="#fff"/>', 26),
  minus: svg('0 0 24 24', '<path d="M5 12h14" stroke="#fff" stroke-width="4" stroke-linecap="round"/>', 26),
  plus: svg('0 0 24 24', '<path d="M5 12h14M12 5v14" stroke="#fff" stroke-width="4" stroke-linecap="round"/>', 26),
  none: svg('0 0 24 24', '<circle cx="12" cy="12" r="9" fill="none" stroke="#94A3B8" stroke-width="2.5"/><path d="M6 18L18 6" stroke="#94A3B8" stroke-width="2.5"/>', 26),
};

/** Station decorations drawn as small pictures. */
const STATION_PIC: Record<StationId, string> = {
  flowers: svg('0 0 60 44', '<rect x="6" y="26" width="48" height="12" rx="3" fill="#A86B3C"/><g>' + [12, 22, 32, 42, 50].map((x, i) => `<path d="M${x} 26v-8" stroke="#5DB143" stroke-width="2"/><circle cx="${x}" cy="15" r="5" fill="${['#E5484D', '#FFD84D', '#F2729B', '#FFFFFF', '#8B5CF6'][i]}"/>`).join('') + '</g>', 64),
  benches: svg('0 0 60 44', '<rect x="8" y="14" width="44" height="7" rx="2" fill="#A86B3C"/><rect x="8" y="24" width="44" height="6" rx="2" fill="#A86B3C"/><path d="M12 30v10M48 30v10" stroke="#2F3B52" stroke-width="4"/>', 64),
  clock: svg('0 0 60 44', '<path d="M30 22v22" stroke="#2F3B52" stroke-width="4"/><circle cx="30" cy="14" r="12" fill="#fff" stroke="#2F3B52" stroke-width="3"/><path d="M30 14V7M30 14h6" stroke="#23324A" stroke-width="2.5" stroke-linecap="round"/>', 64),
  canopy: svg('0 0 60 44', '<rect x="4" y="8" width="52" height="7" rx="2" fill="#E5484D"/><path d="M4 15h52" stroke="#FFF8EC" stroke-width="3" stroke-dasharray="4 3"/><path d="M12 15v24M30 15v24M48 15v24" stroke="#2F3B52" stroke-width="3.5"/><rect x="2" y="38" width="56" height="5" fill="#B9AE9A"/>', 64),
  cafe: svg('0 0 60 44', '<rect x="10" y="18" width="30" height="22" rx="2" fill="#FFF8EC"/><path d="M6 18h38l-4-8H10z" fill="#5DB143"/><path d="M10 10h6l-2 8M22 10h6M34 10h6" stroke="#fff" stroke-width="3"/><rect x="16" y="24" width="18" height="8" fill="#BFE6FF"/><rect x="46" y="28" width="10" height="3" fill="#fff"/><path d="M51 31v9" stroke="#A86B3C" stroke-width="2"/>', 64),
};

const CSS = `
.cjy{position:absolute;inset:0;display:grid;grid-template-rows:auto minmax(32vh,1fr) auto;font-family:Fredoka,system-ui,sans-serif;color:#23324A;background:#FFF4DC;user-select:none;-webkit-user-select:none}
.cjy-top{display:flex;align-items:center;gap:14px;padding:10px max(14px,env(safe-area-inset-left));background:#B5523B}
.cjy-top h1{margin:0;flex:1;font-size:clamp(24px,3.6vw,38px);color:#FFF1A8}
.cjy-btn{min-width:64px;min-height:64px;border:0;border-radius:22px;font:inherit;font-weight:700;font-size:22px;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;padding:6px 16px;box-shadow:0 5px 0 #23324A33;color:#23324A;background:#fff}
.cjy-btn:active{transform:translateY(3px);box-shadow:0 2px 0 #23324A33}
.cjy-btn:focus-visible,.cjy-tile:focus-visible,.cjy-tab:focus-visible,.cjy-sw:focus-visible{outline:6px solid #3BA7E8;outline-offset:3px}
.cjy-btn.back{background:#E5484D;width:64px;padding:12px}.cjy-btn.back svg{width:100%;height:100%}
.cjy-btn.green{background:#5DB143;color:#fff;box-shadow:0 5px 0 #4E9A2E}
.cjy-btn.grey{background:#CBD5E1;color:#66768D}
.cjy-btn.blue{background:#3BA7E8;color:#fff;box-shadow:0 5px 0 #2478B0}
.cjy-tin{display:flex;align-items:center;gap:6px;background:#FFF1A8;border-radius:22px;padding:6px 16px;font-size:30px;font-weight:700;min-height:56px}
.cjy-window{position:relative;min-height:0;overflow:hidden}
.cjy-window canvas{position:absolute;inset:0;width:100%!important;height:100%!important}
.cjy-panel{background:#FFF8EC;border-top:6px solid #D9A066;padding:10px 12px 12px;display:flex;flex-direction:column;gap:10px;min-height:0}
.cjy-tabs{display:flex;gap:10px;flex-wrap:wrap}
.cjy-tab{min-height:64px;border:0;border-radius:20px;background:#D9C9A8;font:inherit;font-weight:700;font-size:20px;color:#23324A;display:flex;align-items:center;gap:8px;padding:4px 14px 4px 8px;cursor:pointer}
.cjy-tab.on{background:#FFD84D;box-shadow:inset 0 -5px 0 #F5A524}
.cjy-strip{display:flex;gap:12px;overflow-x:auto;padding:4px 2px 8px;scroll-snap-type:x proximity}
.cjy-tile{flex:0 0 auto;width:150px;min-height:128px;border:0;border-radius:20px;background:#fff;box-shadow:0 4px 0 #23324A22;font:inherit;font-weight:700;font-size:17px;color:#23324A;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;padding:6px;position:relative;scroll-snap-align:start}
.cjy-tile img{width:138px;height:86px;object-fit:cover;border-radius:14px}
.cjy-tile .pic{height:86px;display:flex;align-items:center}
.cjy-tile.on{outline:5px solid #F5A524}
.cjy-tile .tag{display:flex;align-items:center;gap:3px;font-size:20px}
.cjy-tile .rib{position:absolute;top:8px;right:8px;background:#5DB143;color:#fff;border-radius:12px;padding:2px 9px;font-size:15px}
.cjy-tile .rib.drive{background:#3BA7E8}
.cjy-info{display:flex;align-items:center;gap:14px;flex-wrap:wrap;min-height:64px}
.cjy-info .name{font-size:clamp(22px,2.8vw,30px);font-weight:700}
.cjy-stats{display:flex;gap:10px;flex-wrap:wrap}
.cjy-stat{display:flex;align-items:center;gap:2px;background:#fff;border-radius:16px;padding:4px 10px;min-height:44px;font-weight:700;font-size:20px}
.cjy-note{font-size:20px;font-weight:600;color:#B5523B}
.cjy-slots{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.cjy-slot{width:118px;height:92px;border:4px dashed #D9A066;border-radius:18px;background:#fff;display:flex;align-items:center;justify-content:center;cursor:pointer;padding:0;font:inherit}
.cjy-slot img{width:108px;height:70px;object-fit:cover;border-radius:12px}
.cjy-slot.full{border-style:solid;border-color:#5DB143}
.cjy-sws{display:flex;gap:10px;flex-wrap:wrap;align-items:center}
.cjy-sw{width:60px;height:60px;border-radius:50%;border:5px solid #fff;box-shadow:0 3px 0 #23324A33;cursor:pointer;padding:0;display:flex;align-items:center;justify-content:center;background:#fff}
.cjy-sw.on{border-color:#F5A524;transform:scale(1.08)}
.cjy-num{font-size:44px;font-weight:700;min-width:80px;text-align:center;background:#23324A;color:#fff;border-radius:16px;padding:2px 10px;border:4px solid #FFD84D}
.cjy-row{display:flex;align-items:center;gap:12px;flex-wrap:wrap}
.cjy-row .lab{font-weight:700;font-size:20px;min-width:70px}
@media (max-height:560px){
 .cjy{grid-template-rows:auto 1fr;grid-template-columns:42% 58%}
 .cjy-top{grid-column:1/3;padding-top:6px;padding-bottom:6px}
 .cjy-panel{border-top:0;border-left:6px solid #D9A066;overflow-y:auto}
 .cjy-panel{gap:6px;padding:6px 8px 8px}
 .cjy-tabs{flex-wrap:nowrap;overflow-x:auto;gap:6px;flex:0 0 auto}
 .cjy-tab{min-height:56px;font-size:16px;padding:2px 10px 2px 4px;flex:0 0 auto}.cjy-tab svg{width:30px;height:30px}
 .cjy-strip{padding:2px 2px 4px;gap:8px;flex:0 0 auto}
 .cjy-tile{width:112px;min-height:100px;font-size:14px;border-radius:16px}.cjy-tile img{width:100px;height:56px}.cjy-tile .pic{height:56px}.cjy-tile .pic svg{height:50px}.cjy-tile .tag{font-size:17px}
 .cjy-slot{width:96px;height:70px}.cjy-slot img{width:86px;height:54px}
 .cjy-info{gap:8px;min-height:56px}.cjy-info .name{font-size:20px}.cjy-stat{min-height:40px;font-size:17px}.cjy-note{font-size:16px}
 .cjy-sw{width:56px;height:56px}.cjy-num{font-size:34px}.cjy-btn{font-size:18px}
}
`;

interface Screen { root: HTMLElement; panel: HTMLElement; tin: HTMLElement; room: ReturnType<typeof mountShowroom>; close(): void }

function screen(parent: HTMLElement, title: string, o: YardOptions): Screen {
  const style = document.createElement('style'); style.textContent = CSS;
  const root = document.createElement('div'); root.className = 'cjy';
  root.append(style);
  const top = document.createElement('div'); top.className = 'cjy-top';
  const back = document.createElement('button'); back.className = 'cjy-btn back'; back.innerHTML = ICON.back; back.setAttribute('aria-label', 'Back to the Junction');
  const h1 = document.createElement('h1'); h1.textContent = title;
  const tin = document.createElement('div'); tin.className = 'cjy-tin'; tin.setAttribute('role', 'status');
  top.append(back, h1, tin);
  const win = document.createElement('div'); win.className = 'cjy-window';
  const panel = document.createElement('div'); panel.className = 'cjy-panel';
  root.append(top, win, panel);
  parent.append(root);
  const room = mountShowroom(win);
  const s: Screen = { root, panel, tin, room, close: () => { hush(); room.dispose(); root.remove(); } };
  back.onclick = () => { sfx('tap'); s.close(); o.onBack(); };
  return s;
}

/** The Blender trains may arrive just after the screen opens. */
function redrawWithArt(s: Screen, draw: () => void) { if (!artReady()) void loadTrainArt().then(() => { if (s.root.isConnected && artReady()) draw(); }); }

const showTin = (s: Screen, p: CjProgress) => { s.tin.innerHTML = `${COIN(40)}<span>${p.coppers}</span>`; s.tin.setAttribute('aria-label', `${p.coppers} Coppers`); };

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls = '', html = ''): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag); if (cls) e.className = cls; if (html) e.innerHTML = html; return e;
}

function tabs(list: { id: string; icon: string; label: string }[], on: string, pick: (id: string) => void) {
  const row = el('div', 'cjy-tabs');
  for (const t of list) {
    const b = el('button', `cjy-tab${t.id === on ? ' on' : ''}`, `${t.icon}<span>${t.label}</span>`);
    b.setAttribute('aria-pressed', String(t.id === on));
    b.onclick = () => { sfx('tap'); pick(t.id); };
    row.append(b);
  }
  return row;
}

const priceTag = (n: number) => `<span class="tag">${COIN(26)}${n}</span>`;
const stat = (icon: string, n: number | string, label: string) => `<span class="cjy-stat" role="img" aria-label="${label}">${icon}${n}</span>`;
const hookRow = (n: number) => `<span class="cjy-stat" role="img" aria-label="${n} hooks">${Array.from({ length: n }, () => ICON.hook(22)).join('')}</span>`;

/** "You have 25 Coppers. 15 more to go!" */
function saveUpLine(r: BuyResult, have: number) {
  if (r.ok) return '';
  if (r.error === 'coppers') return `You have ${have} Coppers. ${r.need} more to go!`;
  return '';
}

// ===================================================================== Train Yard

export function openYard(parent: HTMLElement, o: YardOptions) {
  const p = o.progress;
  const s = screen(parent, 'Train Yard', o);
  let tab = 'engines';
  let pick: string = YARD_TRAINS.find((t) => !p.owned.includes(t)) ?? 'tank';

  const engineShow = (id: string): ShowTrain => (p.owned.includes(id)
    ? { spec: drivenSpec(p, id), dress: { stripe: looksOf(p, id).stripe, number: looksOf(p, id).number, brightLamps: hasUpgrade(p, id, 'lamps') }, cars: [] }
    : { spec: trainSpec(id), cars: [] });

  const draw = () => {
    showTin(s, p);
    s.panel.replaceChildren();
    s.panel.append(tabs([
      { id: 'engines', icon: ICON.engine, label: 'Engines' },
      { id: 'cars', icon: ICON.wagons, label: 'Coaches and wagons' },
      { id: 'station', icon: ICON.station, label: 'Station' },
    ], tab, (id) => {
      tab = id;
      pick = id === 'engines' ? (YARD_TRAINS.find((t) => !p.owned.includes(t)) ?? 'tank') : id === 'cars' ? 'coach' : (STATION.find((x) => !p.station.includes(x.id))?.id ?? 'flowers');
      draw(); say();
    }));
    const strip = el('div', 'cjy-strip');
    const info = el('div', 'cjy-info');
    if (tab === 'engines') {
      for (const id of YARD_TRAINS) {
        const sp = trainSpec(id);
        const b = el('button', `cjy-tile${id === pick ? ' on' : ''}`, `<img alt="" src="${s.room.thumb(engineShow(id))}"><span>${sp.name}</span>${p.owned.includes(id) ? '<span class="rib">Yours</span>' : priceTag(sp.price)}`);
        b.setAttribute('aria-label', p.owned.includes(id) ? `${sp.name}, yours` : `${sp.name}, ${sp.price} Coppers`);
        b.onclick = () => { sfx('pop'); pick = id; draw(); say(); };
        strip.append(b);
      }
      const sp = trainSpec(pick);
      s.room.show(engineShow(pick));
      info.innerHTML = `<span class="name">${sp.name}</span><span class="cjy-stats">${hookRow(sp.pull)}${stat(ICON.speed(), sp.speed, `Speed ${sp.speed}`)}${stat(ICON.grip(), sp.grip, `Grip ${sp.grip}`)}</span>`;
      if (p.owned.includes(pick)) info.append(el('span', 'cjy-note', 'This one is yours! Find it in the Engine Shed.'));
      else info.append(buyButton(sp.price, () => buyTrain(p, pick), `${sp.name} is yours! It's waiting in the Engine Shed.`));
    } else if (tab === 'cars') {
      for (const id of YARD_CARS) {
        const c = carSpec(id);
        const have = p.fleet[id] ?? 0;
        const b = el('button', `cjy-tile${id === pick ? ' on' : ''}`, `<img alt="" src="${s.room.thumb({ cars: [id] })}"><span>${c.name}</span>${priceTag(c.price)}${have ? `<span class="rib">${have}</span>` : ''}`);
        b.setAttribute('aria-label', `${c.name}, ${c.price} Coppers${have ? `, you have ${have}` : ''}`);
        b.onclick = () => { sfx('pop'); pick = id; draw(); say(); };
        strip.append(b);
      }
      const c = carSpec(pick);
      s.room.show({ cars: [pick] });
      const holds = c.load === 'people' ? stat(ICON.seat(), c.holds, `${c.holds} seats`) : c.holds ? stat(ICON.crate(), c.holds, `${c.holds} loads`) : '';
      info.innerHTML = `<span class="name">${c.name}</span><span class="cjy-stats">${holds}${o.numbers ? stat(ICON.weight(), c.weight, `Weight ${c.weight}`) : ''}${stat(ICON.hook(22), 1, 'Uses one hook')}</span>`;
      if (p.fleet[pick]) info.append(el('span', 'cjy-note', `You have ${p.fleet[pick]}.`));
      info.append(buyButton(c.price, () => buyCar(p, pick), `A new ${c.name}! Hook it on in the Engine Shed.`));
    } else {
      for (const st of STATION) {
        const got = p.station.includes(st.id);
        const b = el('button', `cjy-tile${st.id === pick ? ' on' : ''}`, `<span class="pic">${STATION_PIC[st.id]}</span><span>${st.name}</span>${got ? '<span class="rib">Built</span>' : priceTag(st.price)}`);
        b.setAttribute('aria-label', got ? `${st.name}, built` : `${st.name}, ${st.price} Coppers`);
        b.onclick = () => { sfx('pop'); pick = st.id; draw(); say(); };
        strip.append(b);
      }
      const st = STATION.find((x) => x.id === pick)!;
      s.room.show(engineShow(p.engine));
      info.innerHTML = `<span class="name">${st.name}</span><span class="cjy-note">${st.does}</span>`;
      if (p.station.includes(st.id)) info.append(el('span', 'cjy-note', 'Built at Clickety Junction!'));
      else info.append(buyButton(st.price, () => buyStation(p, st.id), `The ${st.name.toLowerCase()} will be at Clickety Junction next time you drive!`));
    }
    s.panel.append(strip, info);
    strip.querySelector<HTMLElement>('.on')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  };

  const buyButton = (price: number, buy: () => BuyResult, yay: string) => {
    const can = p.coppers >= price;
    const b = el('button', `cjy-btn ${can ? 'green' : 'grey'}`, `${COIN(34)}<span>${can ? `Buy for ${price}` : `${price - p.coppers} more to go`}</span>`);
    b.setAttribute('aria-label', can ? `Buy for ${price} Coppers` : `You need ${price - p.coppers} more Coppers`);
    b.onclick = () => {
      const r = buy();
      if (r.ok) { o.save(); sfx('cheer'); draw(); void speak(yay); }
      else { sfx('oops'); void speak(saveUpLine(r, p.coppers) || 'Not this time.'); }
    };
    return b;
  };

  const say = () => {
    if (tab === 'engines') { const sp = trainSpec(pick); void speak(p.owned.includes(pick) ? `The ${sp.name}. It's yours!` : `The ${sp.name}. ${sp.price} Coppers. It has ${sp.pull} hooks.`); }
    else if (tab === 'cars') { const c = carSpec(pick); void speak(`${c.name}. ${c.price} Coppers.${c.load === 'people' ? ` ${c.holds} seats.` : c.holds ? ` ${c.holds} loads.` : ''}`); }
    else { const st = STATION.find((x) => x.id === pick)!; void speak(p.station.includes(st.id) ? `${st.name}. Built!` : `${st.name}. ${st.price} Coppers.`); }
  };

  draw();
  redrawWithArt(s, draw);
  void speak(`Welcome to the Train Yard! You have ${p.coppers} Coppers.`);
  return s;
}

// ===================================================================== Engine Shed

export function openShed(parent: HTMLElement, o: YardOptions) {
  const p = o.progress;
  const s = screen(parent, 'Engine Shed', o);
  let tab = 'engines';
  let note = '';

  const dressOf = (id: string) => ({ stripe: looksOf(p, id).stripe, number: looksOf(p, id).number, brightLamps: hasUpgrade(p, id, 'lamps') });
  const showMine = () => s.room.show({ spec: drivenSpec(p), dress: dressOf(p.engine), cars: p.consist });

  const draw = () => {
    showTin(s, p);
    s.panel.replaceChildren();
    s.panel.append(tabs([
      { id: 'engines', icon: ICON.engine, label: 'My engines' },
      { id: 'hook', icon: ICON.wagons, label: 'Hook on' },
      { id: 'paint', icon: ICON.paint, label: 'Paint' },
      { id: 'tools', icon: ICON.tools, label: 'Upgrades' },
    ], tab, (id) => { tab = id; note = ''; draw(); sayTab(); }));
    showMine();
    if (tab === 'engines') drawEngines();
    else if (tab === 'hook') drawHook();
    else if (tab === 'paint') drawPaint();
    else drawTools();
  };

  const drawEngines = () => {
    const strip = el('div', 'cjy-strip');
    for (const id of p.owned) {
      const sp = trainSpec(id);
      const b = el('button', `cjy-tile${id === p.engine ? ' on' : ''}`, `<img alt="" src="${s.room.thumb({ spec: drivenSpec(p, id), dress: dressOf(id), cars: [] })}"><span>${sp.name}</span>${id === p.engine ? '<span class="rib drive">Driving</span>' : ''}`);
      b.setAttribute('aria-label', id === p.engine ? `${sp.name}, the one you drive` : `Drive the ${sp.name}`);
      b.onclick = () => {
        if (id === p.engine) { void speak(`You drive the ${sp.name}.`); return; }
        chooseEngine(p, id); o.save(); sfx('pop'); draw();
        void speak(`Now you drive the ${sp.name}! It has ${hooks(p, id)} hooks.`);
      };
      strip.append(b);
    }
    const sp = trainSpec(p.engine);
    const info = el('div', 'cjy-info', `<span class="name">${sp.name}</span><span class="cjy-stats">${hookRow(hooks(p, p.engine))}${stat(ICON.speed(), sp.speed, `Speed ${sp.speed}`)}${stat(ICON.grip(), sp.grip, `Grip ${sp.grip}`)}</span>`);
    if (p.owned.length < 2) info.append(el('span', 'cjy-note', 'Save up Coppers to buy more engines in the Train Yard.'));
    s.panel.append(strip, info);
  };

  const drawHook = () => {
    const n = hooks(p, p.engine);
    const slots = el('div', 'cjy-slots');
    slots.append(el('span', '', ICON.engine));
    for (let i = 0; i < n; i++) {
      const c = p.consist[i];
      const b = el('button', `cjy-slot${c ? ' full' : ''}`, c ? `<img alt="" src="${s.room.thumb({ cars: [c] })}">` : ICON.hook(40));
      b.setAttribute('aria-label', c ? `${carSpec(c).name}: tap to take it off` : 'Empty hook');
      b.onclick = () => {
        if (!c) { void speak('An empty hook. Tap a car below to hook it on.'); return; }
        const next = p.consist.filter((_, k) => k !== i);
        const err = checkConsist(p, p.engine, next);
        if (err === 'no-coach' || err === 'empty') { sfx('oops'); note = 'Every train needs a coach for the passengers.'; void speak(note); draw(); return; }
        setConsist(p, next); o.save(); sfx('pop'); note = ''; draw();
      };
      slots.append(b);
    }
    const used: Record<string, number> = {};
    for (const c of p.consist) used[c] = (used[c] ?? 0) + 1;
    const strip = el('div', 'cjy-strip');
    for (const [id, have] of Object.entries(p.fleet)) {
      if (!have) continue;
      const left = have - (used[id] ?? 0);
      const b = el('button', 'cjy-tile', `<img alt="" src="${s.room.thumb({ cars: [id] })}"><span>${carSpec(id).name}</span><span class="tag">${left} left</span>`);
      b.setAttribute('aria-label', `${carSpec(id).name}, ${left} left`);
      b.onclick = () => {
        if (left <= 0) { sfx('oops'); note = `All your ${carSpec(id).name}s are hooked on.`; void speak(note); draw(); return; }
        if (p.consist.length >= n) { sfx('oops'); note = `That's all ${n} hooks! Take a car off first, or fit a bigger boiler.`; void speak(note); draw(); return; }
        setConsist(p, [...p.consist, id]); o.save(); sfx('pop'); note = ''; draw();
        void speak(`${p.consist.length} of ${n} hooks.`);
      };
      strip.append(b);
    }
    const info = el('div', 'cjy-info');
    if (o.numbers) {
      const ws = p.consist.map((c) => carSpec(c).weight);
      info.append(el('span', 'cjy-stats', `${stat(ICON.hook(22), `${p.consist.length} of ${n}`, `${p.consist.length} of ${n} hooks used`)}${stat(ICON.weight(), `${ws.join(' + ')} = ${weightOf(p.consist)}`, `Weight ${weightOf(p.consist)}`)}`));
    } else info.append(el('span', 'cjy-stats', stat(ICON.hook(22), `${p.consist.length} of ${n}`, `${p.consist.length} of ${n} hooks used`)));
    if (note) info.append(el('span', 'cjy-note', note));
    s.panel.append(slots, strip, info);
  };

  const drawPaint = () => {
    const look = looksOf(p, p.engine);
    const body = el('div', 'cjy-row', '<span class="lab">Paint</span>');
    const sws = el('div', 'cjy-sws');
    for (const c of BODY_COLOURS) {
      const b = el('button', `cjy-sw${look.colour === c ? ' on' : ''}`); b.style.background = c; b.setAttribute('aria-label', 'Paint colour');
      b.onclick = () => { setLook(p, p.engine, { colour: c }); o.save(); sfx('pop'); draw(); };
      sws.append(b);
    }
    body.append(sws);
    const stripe = el('div', 'cjy-row', '<span class="lab">Stripe</span>');
    const ss = el('div', 'cjy-sws');
    for (const c of [null, ...STRIPE_COLOURS]) {
      const b = el('button', `cjy-sw${look.stripe === c ? ' on' : ''}`, c ? '' : ICON.none); if (c) b.style.background = c;
      b.setAttribute('aria-label', c ? 'Stripe colour' : 'No stripe');
      b.onclick = () => { setLook(p, p.engine, { stripe: c }); o.save(); sfx('pop'); draw(); };
      ss.append(b);
    }
    stripe.append(ss);
    const num = el('div', 'cjy-row', '<span class="lab">Number</span>');
    const minus = el('button', 'cjy-btn blue', ICON.minus); minus.setAttribute('aria-label', 'One less');
    const plus = el('button', 'cjy-btn blue', ICON.plus); plus.setAttribute('aria-label', 'One more');
    const shown = el('span', 'cjy-num', String(look.number));
    const step = (d: number) => { const v = Math.min(20, Math.max(1, look.number + d)); setLook(p, p.engine, { number: v }); o.save(); sfx('tap'); draw(); void speak(`Number ${v}`); };
    minus.onclick = () => step(-1); plus.onclick = () => step(1);
    num.append(minus, shown, plus);
    const horn = el('div', 'cjy-row', '<span class="lab">Whistle</span>');
    const choices = hasUpgrade(p, p.engine, 'horn') ? [...HORNS] : [look.horn];
    for (const hk of choices) {
      const b = el('button', `cjy-btn ${hk === look.horn ? 'green' : 'blue'}`, `${ICON.play}<span>${HORN_NAMES[hk]}</span>`);
      b.setAttribute('aria-pressed', String(hk === look.horn));
      b.onclick = () => { if (hk !== look.horn) { setLook(p, p.engine, { horn: hk }); o.save(); draw(); } playHorn(hk); };
      horn.append(b);
    }
    if (choices.length === 1) horn.append(el('span', 'cjy-note', 'More sounds with the New whistle upgrade.'));
    s.panel.append(body, stripe, num, horn);
  };

  const drawTools = () => {
    const strip = el('div', 'cjy-strip');
    for (const u of UPGRADES) {
      const got = hasUpgrade(p, p.engine, u.id);
      const b = el('button', 'cjy-tile', `<span class="pic">${u.id === 'boiler' ? ICON.hook(54) : u.id === 'lamps' ? ICON.lamp(54) : ICON.whistle(54)}</span><span>${u.name}</span>${got ? '<span class="rib">Fitted</span>' : priceTag(u.price)}`);
      b.setAttribute('aria-label', got ? `${u.name}, fitted` : `${u.name}, ${u.price} Coppers`);
      b.onclick = () => {
        if (got) { void speak(`${u.name}. Already fitted!`); return; }
        const r = buyUpgrade(p, p.engine, u.id);
        if (r.ok) { o.save(); sfx('cheer'); note = `${u.name} fitted!`; draw(); void speak(`${u.name} fitted! ${u.does}`); }
        else { sfx('oops'); void speak(r.error === 'coppers' ? `${u.name}. ${u.price} Coppers. You have ${p.coppers}. ${r.need} more to go!` : 'Not this time.'); }
      };
      strip.append(b);
    }
    const info = el('div', 'cjy-info', `<span class="cjy-note">${note || `Upgrades for the ${trainSpec(p.engine).name}. Tap one to fit it.`}</span>`);
    s.panel.append(strip, info);
  };

  const sayTab = () => {
    if (tab === 'engines') void speak('Your engines. Tap one to drive it.');
    else if (tab === 'hook') void speak(`Your engine has ${hooks(p, p.engine)} hooks. Tap a car to hook it on.`);
    else if (tab === 'paint') void speak('Choose a colour, a stripe and a number.');
    else void speak('Upgrades. A bigger boiler gives one more hook.');
  };

  draw();
  redrawWithArt(s, draw);
  void speak(`The Engine Shed. You drive the ${trainSpec(p.engine).name}.`);
  return s;
}
