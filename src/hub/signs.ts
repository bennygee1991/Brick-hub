/**
 * Big picture signs above each building, so non-readers can find them:
 * a drawn picture with the name underneath, always facing the camera.
 */
import * as THREE from 'three';

const S = (b: string) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">${b}</svg>`;

export const BUILDING_ICONS: Record<string, string> = {
  workshop: S(`<rect x="30" y="2" width="4" height="10" fill="#2F3B52"/><circle cx="32" cy="5" r="5" fill="#FFD84D"/><rect x="8" y="12" width="48" height="40" rx="15" fill="#3BA7E8"/><rect x="14" y="19" width="36" height="25" rx="10" fill="#17324D"/><ellipse cx="24" cy="30" rx="4" ry="5" fill="#7DF9FF"/><ellipse cx="40" cy="30" rx="4" ry="5" fill="#7DF9FF"/><path d="M26 37q6 5 12 0" stroke="#7DF9FF" stroke-width="3" fill="none" stroke-linecap="round"/><rect x="20" y="52" width="24" height="10" rx="4" fill="#3BA7E8"/>`),
  tower: S(`<path d="M22 60h20l-2-14 3-12-3-12 2-8H22l2 8-3 12 3 12z" fill="#A895DE"/><path d="M18 14L33 0l13 14z" fill="#5B3FA8"/><rect x="28" y="22" width="8" height="10" rx="3" fill="#FFB347"/><path d="M32 22q-3-4 0-8 3 4 0 8z" fill="#FFD84D"/>`),
  shop: S(`<path d="M12 22h40l-4 38H16z" fill="#F2729B"/><path d="M22 22v-6a10 10 0 0 1 20 0v6" fill="none" stroke="#C94F78" stroke-width="5"/><circle cx="32" cy="40" r="7" fill="#FFD84D"/><rect x="30" y="34" width="4" height="12" rx="2" fill="#F5A524"/>`),
  boutique: S(`<path d="M32 16v-3a5 5 0 1 1 5-5" fill="none" stroke="#2F3B52" stroke-width="3.5" stroke-linecap="round"/><path d="M32 16L6 30h52z" fill="none" stroke="#F5A524" stroke-width="4" stroke-linejoin="round"/><path d="M16 30l-8 8 6 6 5-4v20h26V40l5 4 6-6-8-8z" fill="#2EC4B6"/><path d="M26 30q6 6 12 0" fill="#FFF8EC"/><circle cx="32" cy="44" r="3" fill="#FFD84D"/><circle cx="32" cy="52" r="3" fill="#FFD84D"/>`),
  garden: S(`<path d="M32 30c-2-10-10-14-18-12 2 8 9 13 18 12zM32 30c2-10 10-14 18-12-2 8-9 13-18 12z" fill="#5DB143"/><path d="M32 40V16" stroke="#3F8A26" stroke-width="4" stroke-linecap="round"/><circle cx="32" cy="12" r="7" fill="#FFC928"/><circle cx="32" cy="12" r="3" fill="#7A4E2D"/><path d="M14 38h36l-4 22H18z" fill="#C2410C"/><rect x="12" y="34" width="40" height="8" rx="3" fill="#D9774B"/>`),
  townhall: S(`<path d="M18 6h28v18a14 14 0 0 1-28 0z" fill="#FFD84D" stroke="#C98A12" stroke-width="3"/><path d="M18 11H9a9 9 0 0 0 9 12M46 11h9a9 9 0 0 1-9 12" fill="none" stroke="#C98A12" stroke-width="4"/><rect x="28" y="38" width="8" height="10" fill="#F5A524"/><rect x="16" y="48" width="32" height="10" rx="3" fill="#C98A12"/>`),
  garage: S(`<path d="M8 40l6-14q2-4 6-4h24q4 0 6 4l6 14v10H8z" fill="#E5484D"/><path d="M18 28h28l4 10H14z" fill="#BFE6FF"/><circle cx="18" cy="50" r="7" fill="#23324A"/><circle cx="46" cy="50" r="7" fill="#23324A"/><circle cx="18" cy="50" r="3" fill="#CBD5E1"/><circle cx="46" cy="50" r="3" fill="#CBD5E1"/>`),
  cottage: S(`<path d="M8 30L32 8l24 22z" fill="#D9A066"/><rect x="14" y="28" width="36" height="30" rx="3" fill="#FFF8EC"/><rect x="27" y="38" width="10" height="20" rx="4" fill="#F2729B"/><path d="M32 22c-4-5-10 0-6 4l6 5 6-5c4-4-2-9-6-4z" fill="#F2729B"/>`),
  burrow: S(`<path d="M4 58a28 28 0 0 1 56 0z" fill="#8AC926"/><circle cx="32" cy="46" r="13" fill="#A86B3C"/><circle cx="32" cy="46" r="10" fill="#7BC74D"/><circle cx="38" cy="47" r="2" fill="#FFD84D"/><circle cx="48" cy="34" r="3" fill="#FFB347"/>`),
  launchpad: S(`<path d="M32 4c10 8 12 20 10 34H22C20 24 22 12 32 4z" fill="#FFFFFF" stroke="#8B5CF6" stroke-width="3"/><circle cx="32" cy="22" r="5" fill="#7DD3FC"/><path d="M22 30l-8 12 9-2zM42 30l8 12-9-2z" fill="#8B5CF6"/><path d="M26 40q6 18 12 0" fill="#FFB347"/>`),
  quarry: S(`<rect x="6" y="38" width="18" height="18" rx="3" fill="#B9AE9A"/><rect x="26" y="38" width="18" height="18" rx="3" fill="#CFC6B4"/><rect x="16" y="20" width="18" height="18" rx="3" fill="#A39882"/><path d="M40 8l16 16" stroke="#A86B3C" stroke-width="5" stroke-linecap="round"/><path d="M44 4q12 2 14 14" fill="none" stroke="#94A3B8" stroke-width="6" stroke-linecap="round"/>`),
  soon_pirate: S(`<path d="M8 42h48l-8 14H16z" fill="#A86B3C"/><rect x="31" y="6" width="3" height="36" fill="#2F3B52"/><path d="M34 8l18 16-18 6z" fill="#FFFFFF"/><path d="M31 12L14 34h17z" fill="#E5484D"/>`),
  soon_music: S(`<path d="M24 46V14l26-6v30" fill="none" stroke="#F2729B" stroke-width="5"/><ellipse cx="18" cy="46" rx="8" ry="6" fill="#F2729B"/><ellipse cx="44" cy="40" rx="8" ry="6" fill="#F2729B"/>`),
  soon_ice: S(`<g stroke="#7DD3FC" stroke-width="5" stroke-linecap="round"><path d="M32 6v52M10 19l44 26M10 45l44-26"/><path d="M26 10l6 6 6-6M26 54l6-6 6 6"/></g>`),
  soon_dino: S(`<path d="M8 50q4-18 20-20 4-14 16-14 10 0 10 8t-8 8l-4 4v14h-6V40H22v10z" fill="#7BC74D"/><circle cx="46" cy="22" r="2" fill="#23324A"/><path d="M26 30l4-6 4 6 4-6" fill="#4E9A2A"/>`),
  mountain: S(`<path d="M2 60L26 14l10 14 8-10 18 42z" fill="#8E7AA6"/><path d="M20 26l6-12 6 9-4 3-3-4z" fill="#F2EAF6"/><ellipse cx="32" cy="50" rx="13" ry="9" fill="#F28C28"/><path d="M40 46q8-6 10 2" fill="#F28C28"/><circle cx="38" cy="46" r="2" fill="#2F3B52"/><path d="M24 44l-3-7 6 4M30 42l1-7 4 6" fill="#FFF1C9"/>`),
  soon_castle: S(`<path d="M10 58V24h8v6h6v-6h16v6h6v-6h8v34z" fill="#C9A7FF"/><path d="M8 24l6-12 6 12zM44 24l6-12 6 12z" fill="#F2729B"/><rect x="26" y="40" width="12" height="18" rx="6" fill="#8B5CF6"/>`),
  dragongate: S(`<circle cx="32" cy="36" r="24" fill="#A89F91"/><circle cx="32" cy="36" r="17" fill="#6E5A4A"/><circle cx="32" cy="36" r="17" fill="none" stroke="#FFD84D" stroke-width="3"/><ellipse cx="32" cy="12" rx="14" ry="6" fill="#B8C0B0"/><circle cx="42" cy="10" r="4" fill="#B8C0B0"/><path d="M40 9h4" stroke="#2F3B52" stroke-width="1.6"/><circle cx="32" cy="40" r="4" fill="#2EC4B6"/>`),
  soon_farm: S(`<path d="M32 60L20 22h24z" fill="#F5A524"/><path d="M32 22c-6-10-2-16 0-18 2 2 6 8 0 18M32 22c6-8 12-8 14-6-2 4-8 8-14 6M32 22c-6-8-12-8-14-6 2 4 8 8 14 6" fill="#7BC74D"/>`),
  station: S(`<rect x="6" y="26" width="32" height="20" rx="4" fill="#E5484D"/><rect x="38" y="16" width="18" height="30" rx="4" fill="#E5484D"/><rect x="42" y="20" width="10" height="10" rx="2" fill="#BFE6FF"/><rect x="12" y="14" width="8" height="12" fill="#2F3B52"/><circle cx="16" cy="50" r="6" fill="#23324A"/><circle cx="46" cy="50" r="6" fill="#23324A"/>`),
  engineshed: S(`<path d="M8 30L32 12l24 18v24H8z" fill="#B5523B"/><path d="M18 54V38a14 12 0 0128 0v16z" fill="#2F3B52"/><rect x="24" y="42" width="16" height="10" rx="2" fill="#E5484D"/><circle cx="28" cy="54" r="3" fill="#FFD84D"/><circle cx="36" cy="54" r="3" fill="#FFD84D"/>`),
  soon_football: S(`<circle cx="32" cy="32" r="26" fill="#FFFFFF" stroke="#23324A" stroke-width="3"/><path d="M32 20l10 7-4 12H26l-4-12z" fill="#23324A"/><path d="M32 20V8M42 27l11-4M38 39l7 10M26 39l-7 10M22 27l-11-4" stroke="#23324A" stroke-width="3"/>`),
};

function roundRect(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
}

function svgImage(svg: string, then: (img: HTMLImageElement) => void) {
  const img = new Image();
  img.onload = () => then(img);
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/** Shrinks the font until the text fits the width. */
function fitText(c: CanvasRenderingContext2D, text: string, max: number, size: number) {
  for (; size > 22; size -= 2) {
    c.font = `700 ${size}px Fredoka, ui-rounded, sans-serif`;
    if (c.measureText(text).width <= max) return;
  }
}

/**
 * A camera-facing sign with a big picture and the name. `badge` is the face
 * of the child whose side of town it is on, in a circle in the corner.
 */
export function signSprite(id: string, name: string, colour: string, soon = false, badge?: { svg: string; colour: string }): THREE.Sprite {
  const W = 384, H = 340;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  let face: HTMLImageElement | undefined;
  const draw = (img?: HTMLImageElement) => {
    c.clearRect(0, 0, W, H);
    c.fillStyle = 'rgba(30,45,70,0.18)'; roundRect(c, 10, 18, W - 20, H - 24, 44); c.fill();
    c.fillStyle = '#FFFFFF'; roundRect(c, 8, 6, W - 16, H - 24, 44); c.fill();
    c.lineWidth = 10; c.strokeStyle = colour; roundRect(c, 13, 11, W - 26, H - 34, 40); c.stroke();
    if (img) c.drawImage(img, W / 2 - 100, 24, 200, 200);
    c.fillStyle = '#23324A';
    fitText(c, name, W - 60, 46);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(name, W / 2, 262);
    if (badge && face) {
      c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(62, 62, 52, 0, Math.PI * 2); c.fill();
      c.lineWidth = 8; c.strokeStyle = badge.colour; c.stroke();
      c.drawImage(face, 20, 18, 84, 84);
    }
    if (soon) {
      c.save(); c.translate(W - 70, 60); c.rotate(0.25);
      c.fillStyle = '#F5A524'; roundRect(c, -78, -24, 156, 48, 24); c.fill();
      c.fillStyle = '#FFFFFF'; c.font = '700 26px Fredoka, ui-rounded, sans-serif'; c.fillText('Soon!', 0, 2);
      c.restore();
    }
    tex.needsUpdate = true;
  };
  draw();
  let pic: HTMLImageElement | undefined;
  const svg = id.startsWith('<svg') ? id : BUILDING_ICONS[id];
  if (svg) {
    svgImage(svg, (img) => { pic = img; draw(pic); });
    // Redraw once fonts are ready so the name uses the rounded font
    document.fonts?.ready.then(() => { if (pic) draw(pic); });
  }
  if (badge) svgImage(badge.svg, (img) => { face = img; draw(pic); });
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sprite.scale.set(4.2, 3.7, 1);
  sprite.renderOrder = 5;
  return sprite;
}

/**
 * A big banner over the high street at the start of a child's side of town:
 * their face, their name and an arrow pointing the way.
 */
export function sideBanner(face: string, name: string, colour: string, pointLeft: boolean): THREE.Sprite {
  const W = 512, H = 200;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  let img: HTMLImageElement | undefined;
  const draw = () => {
    c.clearRect(0, 0, W, H);
    c.fillStyle = 'rgba(30,45,70,0.18)'; roundRect(c, 10, 16, W - 20, H - 22, 50); c.fill();
    c.fillStyle = colour; roundRect(c, 8, 6, W - 16, H - 22, 50); c.fill();
    c.fillStyle = '#FFFFFF'; roundRect(c, 20, 18, W - 40, H - 46, 40); c.fill();
    // Arrow
    const ax = pointLeft ? 64 : W - 64, dir = pointLeft ? -1 : 1;
    c.fillStyle = colour; c.beginPath();
    c.moveTo(ax + dir * 36, 89); c.lineTo(ax - dir * 10, 49); c.lineTo(ax - dir * 10, 73); c.lineTo(ax - dir * 34, 73);
    c.lineTo(ax - dir * 34, 105); c.lineTo(ax - dir * 10, 105); c.lineTo(ax - dir * 10, 129); c.closePath(); c.fill();
    const fx = pointLeft ? W - 104 : 104;
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(fx, 89, 62, 0, Math.PI * 2); c.fill();
    c.lineWidth = 8; c.strokeStyle = colour; c.stroke();
    if (img) c.drawImage(img, fx - 54, 35, 108, 108);
    c.fillStyle = '#23324A'; c.textAlign = 'center'; c.textBaseline = 'middle';
    fitText(c, name, 220, 50);
    c.fillText(name, W / 2 + (pointLeft ? -24 : 24), 92);
    tex.needsUpdate = true;
  };
  draw();
  svgImage(face, (i) => { img = i; draw(); });
  document.fonts?.ready.then(draw);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  sprite.scale.set(5.6, 2.2, 1);
  sprite.renderOrder = 5;
  return sprite;
}

/**
 * A name tag over another child's character when you play together: their
 * face, their name, and a little "real player" mark (two figures), so it is
 * never mixed up with a computer driver or pilot.
 */
export function playerTag(face: string, name: string, colour: string): THREE.Sprite {
  const W = 384, H = 112;
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const c = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  let img: HTMLImageElement | undefined;
  const draw = () => {
    c.clearRect(0, 0, W, H);
    c.fillStyle = 'rgba(30,45,70,0.22)'; roundRect(c, 6, 10, W - 12, H - 14, 48); c.fill();
    c.fillStyle = colour; roundRect(c, 4, 4, W - 8, H - 14, 48); c.fill();
    c.fillStyle = '#FFFFFF'; roundRect(c, 12, 12, W - 24, H - 30, 40); c.fill();
    // Face
    c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(54, 53, 40, 0, Math.PI * 2); c.fill();
    c.lineWidth = 6; c.strokeStyle = colour; c.stroke();
    if (img) c.drawImage(img, 20, 19, 68, 68);
    // Real player mark: two little figures
    const mx = W - 52, my = 53;
    c.fillStyle = '#2EB872';
    c.beginPath(); c.arc(mx - 10, my - 12, 9, 0, Math.PI * 2); c.arc(mx + 12, my - 10, 8, 0, Math.PI * 2); c.fill();
    roundRect(c, mx - 22, my, 24, 22, 10); c.fill();
    roundRect(c, mx + 2, my + 2, 20, 20, 9); c.fill();
    c.fillStyle = '#23324A'; c.textAlign = 'center'; c.textBaseline = 'middle';
    fitText(c, name, 190, 44);
    c.fillText(name, 196, 52);
    tex.needsUpdate = true;
  };
  draw();
  svgImage(face, (i) => { img = i; draw(); });
  document.fonts?.ready.then(draw);
  const sprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false }));
  sprite.scale.set(3.4, 1, 1);
  sprite.renderOrder = 6;
  return sprite;
}
