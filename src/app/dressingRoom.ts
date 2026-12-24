/**
 * The dressing room: build and change your own character any time (animal,
 * colours, face, personality and the clothes you own), and the Outfit Shop,
 * where new clothes are tried on and bought with game coins.
 *
 * One screen for both: the shop shows everything with prices; the wardrobe
 * shows what you own. Pictures first: every choice is a little picture of
 * your own character wearing it.
 */
import * as THREE from 'three';
import { ANIMALS, PAINTS, animal } from '../core/animals';
import { sfx } from '../core/audio';
import { buildAvatar, type Avatar } from '../core/avatar3d';
import { createStage, mesh, toyMaterial } from '../core/engine';
import { EYES, MOODS, MOUTHS, OUTFITS, OUTFIT_PAINTS, buyOutfit, lookOf, outfit, owns, saveLook, wear, type Look, type MoodId, type Slot } from '../core/look';
import { updatePlayer } from '../core/profiles';
import { requirePlayer } from '../core/state';
import type { AnimalId } from '../core/types';
import { avatarIcon } from '../ui/avatarIcon';
import { button, confetti, h, htmlEl, iconEl, toast } from '../ui/dom';
import { icons } from '../ui/icons';
import { thumbMaker, type Framing } from './thumbs';

const S = (b: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" class="icon">${b}</svg>`;

/** Pictures for the tabs and personalities. */
export const LOOK_ICONS = {
  hanger: S('<path d="M32 10a6 6 0 1 1 6 6c-3 0-6 2-6 5v3" fill="none" stroke="#2F3B52" stroke-width="4" stroke-linecap="round"/><path d="M32 24L6 44a3 3 0 0 0 2 5h48a3 3 0 0 0 2-5z" fill="#2EC4B6" stroke="#1F9E92" stroke-width="3" stroke-linejoin="round"/>'),
  face: S('<circle cx="32" cy="32" r="26" fill="#FFD84D"/><circle cx="23" cy="27" r="4.5" fill="#2F3B52"/><circle cx="41" cy="27" r="4.5" fill="#2F3B52"/><path d="M20 38q12 12 24 0" fill="none" stroke="#2F3B52" stroke-width="4.5" stroke-linecap="round"/><circle cx="16" cy="37" r="4" fill="#FF9BB5"/><circle cx="48" cy="37" r="4" fill="#FF9BB5"/>'),
  hat: S('<path d="M10 40q0-26 22-26t22 26z" fill="#E5484D"/><path d="M4 42q28 10 56 0v4q-28 10-56 0z" fill="#B8323A"/><circle cx="32" cy="12" r="4" fill="#E5484D"/>'),
  top: S('<path d="M22 8l-16 10 6 12 7-4v30h26V26l7 4 6-12-16-10q-4 7-10 7t-10-7z" fill="#3BA7E8" stroke="#2A86C2" stroke-width="3" stroke-linejoin="round"/>'),
  shoes: S('<path d="M8 30q2-10 12-10l6 10q12 2 26 8 6 3 4 10H8z" fill="#F2729B"/><rect x="6" y="46" width="52" height="7" rx="3" fill="#fff" stroke="#CBD5E1" stroke-width="2"/><path d="M26 30l4-4M32 32l4-4" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'),
  glasses: S('<circle cx="19" cy="34" r="12" fill="#BFE8FF" stroke="#2F3B52" stroke-width="5"/><circle cx="45" cy="34" r="12" fill="#BFE8FF" stroke="#2F3B52" stroke-width="5"/><path d="M29 32q3-3 6 0" fill="none" stroke="#2F3B52" stroke-width="4"/><path d="M7 30L3 24M57 30l4-6" stroke="#2F3B52" stroke-width="4" stroke-linecap="round"/>'),
  extra: S('<path d="M14 12h36l4 44H10z" fill="#8B5CF6"/><path d="M14 12q18 10 36 0" fill="none" stroke="#FFD84D" stroke-width="5"/><circle cx="32" cy="18" r="4" fill="#FFD84D"/>'),
  mood: S('<path d="M32 6l7 16 17 2-13 11 4 17-15-9-15 9 4-17L8 24l17-2z" fill="#FFD84D" stroke="#F5A524" stroke-width="3" stroke-linejoin="round"/><circle cx="26" cy="28" r="2.6" fill="#2F3B52"/><circle cx="38" cy="28" r="2.6" fill="#2F3B52"/><path d="M26 36q6 5 12 0" fill="none" stroke="#2F3B52" stroke-width="3" stroke-linecap="round"/>'),
  none: S('<circle cx="32" cy="32" r="22" fill="none" stroke="#CBD5E1" stroke-width="6"/><path d="M17 47L47 17" stroke="#CBD5E1" stroke-width="6" stroke-linecap="round"/>'),
  more: S('<path d="M8 26h48l-4 30H12z" fill="#2EC4B6"/><path d="M6 18h52v8H6z" fill="#F2729B"/><path d="M12 18l6-10h28l6 10" fill="#FFD84D"/><circle cx="32" cy="40" r="9" fill="#FFD84D" stroke="#F5A524" stroke-width="3"/>'),
  freckles: S('<circle cx="32" cy="32" r="26" fill="#F5B53C"/><circle cx="23" cy="26" r="4" fill="#2F3B52"/><circle cx="41" cy="26" r="4" fill="#2F3B52"/>' + [[16, 36], [21, 39], [17, 42], [47, 36], [43, 39], [47, 42]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="2" fill="#9A5A2B"/>`).join('') + '<path d="M24 44q8 6 16 0" fill="none" stroke="#2F3B52" stroke-width="3.5" stroke-linecap="round"/>'),
  plain: S('<circle cx="32" cy="32" r="26" fill="#F5B53C"/><circle cx="23" cy="26" r="4" fill="#2F3B52"/><circle cx="41" cy="26" r="4" fill="#2F3B52"/><path d="M24 42q8 6 16 0" fill="none" stroke="#2F3B52" stroke-width="3.5" stroke-linecap="round"/>'),
};
/** Each personality's picture. */
export const MOOD_ICONS: Record<MoodId, string> = {
  bouncy: S('<circle cx="32" cy="18" r="12" fill="#F2729B"/><path d="M20 40l6 4-6 4 6 4-6 4M44 40l-6 4 6 4-6 4 6 4" fill="none" stroke="#3BA7E8" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/><path d="M32 32v28" stroke="#3BA7E8" stroke-width="4" stroke-dasharray="4 4"/>'),
  chilled: S('<circle cx="32" cy="30" r="22" fill="#7DD3FC"/><rect x="14" y="22" width="15" height="9" rx="4" fill="#2F3B52"/><rect x="35" y="22" width="15" height="9" rx="4" fill="#2F3B52"/><path d="M29 25h6" stroke="#2F3B52" stroke-width="3"/><path d="M24 40q8 4 16-2" fill="none" stroke="#2F3B52" stroke-width="3.5" stroke-linecap="round"/><path d="M44 56q6-4 12-2" stroke="#7DD3FC" stroke-width="4" fill="none" stroke-linecap="round"/>'),
  cheeky: S('<circle cx="32" cy="32" r="24" fill="#FFD84D"/><circle cx="23" cy="27" r="4" fill="#2F3B52"/><path d="M37 28q4-5 8 0" fill="none" stroke="#2F3B52" stroke-width="3.5" stroke-linecap="round"/><path d="M22 39q10 9 20 0" fill="#5A1E2B"/><ellipse cx="34" cy="44" rx="5" ry="4" fill="#FF7FA0"/>'),
  dancer: S('<path d="M22 46V14l26-6v32" fill="none" stroke="#8B5CF6" stroke-width="4.5"/><ellipse cx="16" cy="46" rx="8" ry="6" fill="#8B5CF6"/><ellipse cx="42" cy="40" rx="8" ry="6" fill="#8B5CF6"/><path d="M22 20l26-6" stroke="#8B5CF6" stroke-width="5"/><circle cx="54" cy="54" r="3" fill="#F2729B"/><circle cx="8" cy="12" r="3" fill="#FFD84D"/>'),
  brave: S('<path d="M32 6l20 8v16q0 18-20 28Q12 48 12 30V14z" fill="#E5484D" stroke="#B8323A" stroke-width="3"/><path d="M32 18l4.5 9.5 10 1.2-7.4 7 2 10L32 41l-9.1 4.7 2-10-7.4-7 10-1.2z" fill="#FFD84D"/>'),
  sporty: S('<circle cx="32" cy="32" r="24" fill="#fff" stroke="#2F3B52" stroke-width="3"/><path d="M32 20l10 7-4 12H26l-4-12z" fill="#2F3B52"/><path d="M32 8v12M42 27l12-5M38 39l7 11M26 39l-7 11M22 27l-12-5" stroke="#2F3B52" stroke-width="3"/>'),
};

type Tab = 'animal' | 'paint' | 'face' | Slot | 'mood';
const SLOT_FRAME: Record<Slot, Framing> = { hat: 'head', glasses: 'head', top: 'body', shoes: 'feet', extra: 'body' };
const BACK_EXTRAS = new Set(['cape', 'backpack', 'wings', 'jetpack']);
const SLOT_NAMES: Record<Slot, string> = { hat: 'Hats', top: 'Tops', shoes: 'Shoes', glasses: 'Glasses', extra: 'Extras' };

export interface DressingRoomOpts {
  /** The wardrobe (what you own) or the Outfit Shop (everything, with prices). */
  mode: 'wardrobe' | 'shop';
  onDone(): void;
  /** The wardrobe's "more at the shop" tile. */
  onShop?(): void;
}

export function dressingRoom(root: HTMLElement, o: DressingRoomOpts): () => void {
  const p = requirePlayer();
  const shop = o.mode === 'shop';
  let chosen: AnimalId = p.animal;
  let colour = p.colour;
  const look: Look = lookOf(p);
  let tab: Tab = shop ? 'hat' : 'top';
  /** In the shop: the thing being tried on (maybe not owned yet). */
  let trying: { slot: Slot; id: string } | null = null;

  const screen = h('div', { class: `screen dressing${shop ? ' outfit-shop' : ''}` });
  const preview = h('div', { class: 'preview card', style: 'padding:0' });
  const right = h('div', { class: 'card dress-right' });
  screen.append(h('div', { class: 'maker dress-maker' }, h('div', { class: 'dress-left' }, preview), right));

  // ---------------------------------------------------------------- the turning preview
  const stage = createStage(preview, { sky: shop ? '#FFF1E6' : '#E6F5FF', bake: false });
  stage.scene.fog = null;
  stage.camera.position.set(0, 1.6, 5.2);
  stage.camera.lookAt(0, 0.95, 0);
  const plinth = mesh(new THREE.CylinderGeometry(1.25, 1.35, 0.32, 48), toyMaterial('#FFFFFF'));
  plinth.position.y = -0.16;
  stage.scene.add(plinth);
  const rim = mesh(new THREE.TorusGeometry(1.3, 0.06, 12, 64), toyMaterial(shop ? '#2EC4B6' : '#FFD84D'));
  rim.rotation.x = Math.PI / 2;
  stage.scene.add(rim);
  const holder = new THREE.Group();
  stage.scene.add(holder);
  let avatar: Avatar | null = null;
  let pop = 0, spin = 0.3, spinV = 0, dragging = false;
  const disposeAvatar = (a: Avatar) => a.group.traverse((x) => { const m = x as THREE.Mesh; if (m.isMesh) { m.geometry.dispose(); for (const mt of [m.material].flat()) mt.dispose(); } });
  const shown = (): Look => {
    if (!trying) return look;
    const l = { ...look };
    const item = outfit(trying.id)!;
    l[trying.slot] = { id: item.id, c: look[trying.slot]?.id === item.id ? look[trying.slot]!.c : item.colour };
    return l;
  };
  function rebuild(bounce = true) {
    if (avatar) { holder.remove(avatar.group); disposeAvatar(avatar); }
    avatar = buildAvatar(chosen, colour, shown(), p.name);
    holder.add(avatar.group);
    if (bounce) pop = 1;
  }
  rebuild(false);
  stage.onFrame((dt, t) => {
    if (!dragging) { spinV *= Math.pow(0.05, dt); spin += spinV * dt; if (Math.abs(spinV) < 0.05) spin += (Math.sin(t * 0.6) * 0.6 + 0.3 - spin) * dt * 0.8; }
    holder.rotation.y = spin;
    pop = Math.max(0, pop - dt * 4);
    holder.scale.setScalar(1 + Math.sin(pop * Math.PI) * 0.1);
    avatar?.update(dt, t);
  });
  stage.start();
  // Spin it round with a finger
  let lastX = 0, lastT = 0;
  preview.addEventListener('pointerdown', (e) => { dragging = true; lastX = e.clientX; lastT = performance.now(); preview.setPointerCapture(e.pointerId); });
  preview.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    const now = performance.now(), dx = e.clientX - lastX;
    spin += dx * 0.012; spinV = (dx * 0.012) / Math.max(0.016, (now - lastT) / 1000);
    lastX = e.clientX; lastT = now;
  });
  const stopDrag = () => { dragging = false; };
  preview.addEventListener('pointerup', stopDrag);
  preview.addEventListener('pointercancel', stopDrag);

  // The special move button
  const moveBtn = h('button', { class: 'btn white dress-move', type: 'button', 'aria-label': 'Do my move' });
  const paintMove = () => { moveBtn.innerHTML = ''; moveBtn.append(htmlEl(MOOD_ICONS[look.mood]), h('span', {}, 'My move')); };
  paintMove();
  moveBtn.addEventListener('click', () => { sfx('whoosh'); avatar?.move(); });
  preview.append(moveBtn);

  // ---------------------------------------------------------------- the head bar
  const coins = h('span', { class: 'pill' }, iconEl('coin'), String(p.coins));
  const done = button({ icon: 'tick', aria: 'Done', colour: 'green', round: true, onClick: () => finish() });
  right.append(h('div', { class: 'panel-head' },
    h('div', { class: 'panel-title' }, htmlEl(shop ? LOOK_ICONS.more : LOOK_ICONS.hanger), h('h2', {}, shop ? 'Outfit Shop' : 'My look')),
    coins, done));

  const tabs = h('div', { class: 'tabs dress-tabs' });
  const body = h('div', { class: 'dress-body' });
  const buyBar = h('div', { class: 'dress-buy' });
  right.append(tabs, body, buyBar);
  const tabList: { id: Tab; icon: string; name: string }[] = shop
    ? (['hat', 'top', 'shoes', 'glasses', 'extra'] as Slot[]).map((s) => ({ id: s, icon: LOOK_ICONS[s], name: SLOT_NAMES[s] }))
    : [
      { id: 'animal', icon: avatarIcon(chosen, colour), name: 'Animal' },
      { id: 'paint', icon: icons.paint, name: 'Colours' },
      { id: 'face', icon: LOOK_ICONS.face, name: 'Face' },
      ...(['top', 'hat', 'shoes', 'glasses', 'extra'] as Slot[]).map((s) => ({ id: s, icon: LOOK_ICONS[s], name: SLOT_NAMES[s] })),
      { id: 'mood', icon: LOOK_ICONS.mood, name: 'Personality' },
    ];
  function paintTabs() {
    tabs.innerHTML = '';
    for (const t of tabList) {
      const b = h('button', { class: `tab${t.id === tab ? ' on' : ''}`, type: 'button', 'aria-label': t.name, 'aria-pressed': String(t.id === tab) },
        htmlEl(t.id === 'animal' ? avatarIcon(chosen, colour) : t.icon));
      b.addEventListener('click', () => { if (tab === t.id) return; sfx('tap'); tab = t.id; trying = null; rebuild(false); paintTabs(); paintBody(); });
      tabs.append(b);
    }
  }

  // ---------------------------------------------------------------- choices
  const thumbs = thumbMaker();
  /** A picture tile: a little picture of your character, a name, and maybe a price. */
  function tile(label: string, pic: Promise<string> | string, on: boolean, onTap: () => void, extra?: HTMLElement | null, cls = ''): HTMLButtonElement {
    const img = h('img', { alt: '', class: 'dress-pic', draggable: 'false' }) as HTMLImageElement;
    const picBox = h('span', { class: 'pic' });
    if (typeof pic === 'string' && pic.startsWith('<svg')) picBox.innerHTML = pic;
    else { picBox.append(img); void Promise.resolve(pic).then((u) => { if (u) img.src = u; }); }
    const b = h('button', { class: `shop-tile dress-tile${on ? ' on' : ''} ${cls}`, type: 'button', 'aria-label': label, 'aria-pressed': String(on) }, picBox, h('span', { class: 'name' }, label), extra ?? null) as HTMLButtonElement;
    b.addEventListener('click', onTap);
    return b;
  }
  const save = () => {
    saveLook(p, look);
    if (chosen !== p.animal || colour !== p.colour) updatePlayer(p.id, { animal: chosen, colour });
  };
  /** Just what the tile shows: your character wearing only this one thing. */
  const only = (slot: Slot, id: string, c?: string): Partial<Look> => ({ eyes: look.eyes, mouth: look.mouth, freckles: look.freckles, accent: look.accent, [slot]: { id, c: c ?? outfit(id)!.colour } });

  function paintBody() {
    body.innerHTML = '';
    buyBar.innerHTML = '';
    buyBar.style.display = 'none';
    const grid = h('div', { class: 'shop-grid dress-grid' });
    if (tab === 'animal') {
      grid.classList.add('animals');
      for (const a of ANIMALS) {
        grid.append(tile(a.name, avatarIcon(a.id, a.id === chosen ? colour : undefined), a.id === chosen, () => {
          sfx('pop'); chosen = a.id; colour = a.colour; save(); rebuild(); paintTabs(); paintBody();
        }));
      }
      body.append(grid);
      return;
    }
    if (tab === 'paint') {
      const fur = h('div', { class: 'grid paints' });
      for (const c of PAINTS) {
        const b = h('button', { class: `swatch${c === colour ? ' on' : ''}`, type: 'button', 'aria-label': `Colour ${c}` });
        b.style.background = c;
        b.addEventListener('click', () => { sfx('tap'); colour = c; save(); rebuild(); paintTabs(); paintBody(); });
        fur.append(b);
      }
      const second = h('div', { class: 'grid paints' });
      const own = h('button', { class: `swatch own${look.accent ? '' : ' on'}`, type: 'button', 'aria-label': `${animal(chosen).name}'s own colour` });
      own.style.background = animal(chosen).accent;
      own.addEventListener('click', () => { sfx('tap'); delete look.accent; save(); rebuild(); paintBody(); });
      second.append(own);
      for (const c of OUTFIT_PAINTS) {
        const b = h('button', { class: `swatch${look.accent === c ? ' on' : ''}`, type: 'button', 'aria-label': `Second colour ${c}` });
        b.style.background = c;
        b.addEventListener('click', () => { sfx('tap'); look.accent = c; save(); rebuild(); paintBody(); });
        second.append(b);
      }
      body.append(h('div', { class: 'label' }, iconEl('paint'), 'Fur'), fur, h('div', { class: 'label' }, iconEl('paint'), 'Tummy and ears'), second);
      return;
    }
    if (tab === 'face') {
      const eyes = h('div', { class: 'shop-grid dress-grid small' });
      for (const e of EYES) eyes.append(tile(e.name, thumbs.get(chosen, colour, { ...look, hat: undefined, glasses: undefined, eyes: e.id }, 'head'), look.eyes === e.id, () => { sfx('tap'); look.eyes = e.id; save(); rebuild(); paintBody(); }));
      const mouths = h('div', { class: 'shop-grid dress-grid small' });
      for (const m of MOUTHS) mouths.append(tile(m.name, thumbs.get(chosen, colour, { ...look, hat: undefined, glasses: undefined, mouth: m.id }, 'head'), look.mouth === m.id, () => { sfx('tap'); look.mouth = m.id; save(); rebuild(); paintBody(); }));
      const freck = h('div', { class: 'shop-grid dress-grid small' });
      freck.append(
        tile('No freckles', LOOK_ICONS.plain, !look.freckles, () => { sfx('tap'); look.freckles = false; save(); rebuild(); paintBody(); }),
        tile('Freckles', LOOK_ICONS.freckles, look.freckles, () => { sfx('tap'); look.freckles = true; save(); rebuild(); paintBody(); }),
      );
      body.append(h('div', { class: 'label' }, 'Eyes'), eyes, h('div', { class: 'label' }, 'Mouth'), mouths, h('div', { class: 'label' }, 'Freckles'), freck);
      return;
    }
    if (tab === 'mood') {
      for (const m of MOODS) {
        grid.append(tile(m.name, MOOD_ICONS[m.id], look.mood === m.id, () => {
          sfx('pop'); look.mood = m.id; save(); rebuild(false); paintMove(); paintBody();
          setTimeout(() => avatar?.move(), 150);
        }, h('span', { class: 'dress-note' }, m.move)));
      }
      body.append(grid);
      return;
    }
    // A clothes slot
    const slot = tab;
    const items = OUTFITS.filter((it) => it.slot === slot && ((shop && !it.won) || owns(p, it.id)));
    if (!shop) {
      grid.append(tile('Nothing', LOOK_ICONS.none, !look[slot], () => { sfx('tap'); wear(look, p, slot, null); save(); rebuild(); paintBody(); }));
    }
    for (const it of items) {
      const mine = owns(p, it.id);
      const wornNow = look[slot]?.id === it.id;
      const frame: Framing = slot === 'extra' && BACK_EXTRAS.has(it.id) ? 'back' : SLOT_FRAME[slot];
      const pic = thumbs.get(chosen, colour, only(slot, it.id, wornNow ? look[slot]!.c : undefined), frame, p.name);
      const tag = shop
        ? (mine ? h('span', { class: 'owned' }, iconEl('tick')) : h('span', { class: 'price' }, iconEl('coin'), String(it.price)))
        : null;
      const on = shop ? trying?.id === it.id || (!trying && wornNow) : wornNow;
      const t = tile(it.name, pic, on, () => {
        sfx('pop');
        if (shop) { trying = { slot, id: it.id }; if (mine) { wear(look, p, slot, it.id); save(); } }
        else { wear(look, p, slot, it.id); save(); }
        rebuild(); paintBody();
      }, tag, shop && !mine && p.coins < it.price ? 'cant' : '');
      grid.append(t);
    }
    if (!shop && o.onShop) {
      const left = OUTFITS.filter((it) => it.slot === slot && !it.won && !owns(p, it.id)).length;
      if (left) grid.append(tile('Outfit Shop', LOOK_ICONS.more, false, () => { sfx('pop'); finish(o.onShop); }, h('span', { class: 'dress-note' }, `${left} more`), 'more'));
    }
    body.append(grid);
    // Paint what is worn (or being tried on and owned)
    const worn = look[slot];
    const item = worn ? outfit(worn.id) : undefined;
    const showPaint = item?.paint && (!shop || (trying?.id === worn!.id));
    if (worn && item && showPaint) {
      const row = h('div', { class: 'grid paints dress-paints' });
      for (const c of OUTFIT_PAINTS) {
        const b = h('button', { class: `swatch${worn.c === c ? ' on' : ''}`, type: 'button', 'aria-label': `Paint it ${c}` });
        b.style.background = c;
        b.addEventListener('click', () => { sfx('tap'); wear(look, p, slot, worn.id, c); save(); rebuild(); paintBody(); });
        row.append(b);
      }
      body.append(h('div', { class: 'label' }, iconEl('paint'), `Paint the ${item.name.toLowerCase()}`), row);
    }
    // The shop's buy bar
    if (shop && trying && trying.slot === slot) {
      const it = outfit(trying.id)!;
      buyBar.style.display = '';
      if (owns(p, it.id)) {
        buyBar.append(h('span', { class: 'dress-buy-name' }, iconEl('tick'), `${it.name}: yours!`));
      } else {
        const need = it.price - p.coins;
        const buy = button({ icon: 'coin', label: `Buy ${it.price}`, colour: need > 0 ? 'grey' : 'green', big: true, onClick: () => {
          const r = buyOutfit(p, it.id);
          if (r === 'coins') {
            sfx('oops');
            buy.classList.remove('shake'); void buy.offsetWidth; buy.classList.add('shake');
            toast(screen, `${it.price - p.coins} more coins`, 'coin', 1800);
            return;
          }
          if (r !== 'bought') return;
          sfx('coin'); confetti(screen, 60);
          wear(look, p, slot, it.id); save();
          coins.lastChild!.textContent = String(p.coins);
          coins.classList.remove('bump'); void coins.offsetWidth; coins.classList.add('bump');
          avatar?.move();
          paintBody();
        } });
        buyBar.append(h('span', { class: 'dress-buy-name' }, it.name));
        if (need > 0) buyBar.append(h('span', { class: 'dress-need' }, iconEl('coin'), `${need} more`));
        buyBar.append(buy);
      }
    }
  }
  paintTabs();
  paintBody();

  root.replaceChildren(screen);
  let closed = false;
  function finish(next?: () => void) {
    if (closed) return;
    closed = true;
    save();
    sfx('pop');
    dispose();
    (next ?? o.onDone)();
  }
  function dispose() {
    thumbs.dispose();
    stage.dispose();
  }
  return dispose;
}
