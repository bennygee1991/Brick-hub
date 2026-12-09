/**
 * Picture signs drawn on a canvas: each stop's shape, colour and big simple
 * picture, and round speed signs with one big number. Pictures, not words,
 * so Ezra can read the line without reading.
 */
import * as THREE from 'three';

function shape(ctx: CanvasRenderingContext2D, kind: string, cx: number, cy: number, r: number) {
  ctx.beginPath();
  const poly = (n: number, rot: number, rr = r) => {
    for (let i = 0; i < n; i++) {
      const a = rot + (i * 2 * Math.PI) / n;
      if (i) ctx.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)); else ctx.moveTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a));
    }
    ctx.closePath();
  };
  switch (kind) {
    case 'square': ctx.roundRect(cx - r * 0.86, cy - r * 0.86, r * 1.72, r * 1.72, r * 0.18); break;
    case 'triangle': poly(3, -Math.PI / 2, r * 1.12); break;
    case 'hexagon': poly(6, 0); break;
    case 'droplet':
      ctx.moveTo(cx, cy - r * 1.05);
      ctx.bezierCurveTo(cx + r * 0.2, cy - r * 0.6, cx + r * 0.9, cy - r * 0.05, cx + r * 0.9, cy + r * 0.3);
      ctx.arc(cx, cy + r * 0.3, r * 0.9, 0, Math.PI);
      ctx.bezierCurveTo(cx - r * 0.9, cy - r * 0.05, cx - r * 0.2, cy - r * 0.6, cx, cy - r * 1.05);
      break;
    case 'star':
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.55 : r * 1.08;
        if (i) ctx.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)); else ctx.moveTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a));
      }
      ctx.closePath();
      break;
    case 'house':
      ctx.moveTo(cx - r * 0.85, cy + r * 0.85); ctx.lineTo(cx - r * 0.85, cy - r * 0.05); ctx.lineTo(cx, cy - r * 0.95);
      ctx.lineTo(cx + r * 0.85, cy - r * 0.05); ctx.lineTo(cx + r * 0.85, cy + r * 0.85); ctx.closePath();
      break;
    default: ctx.arc(cx, cy, r, 0, Math.PI * 2);
  }
}

/** The big simple pictures on the stop signs. */
export function drawPic(ctx: CanvasRenderingContext2D, pic: string, cx: number, cy: number, s: number) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(s / 100, s / 100);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const fill = (c: string) => { ctx.fillStyle = c; ctx.fill(); };
  const stroke = (c: string, w: number) => { ctx.strokeStyle = c; ctx.lineWidth = w; ctx.stroke(); };
  switch (pic) {
    case 'clock':
      ctx.beginPath(); ctx.arc(0, 0, 40, 0, Math.PI * 2); fill('#fff'); stroke('#2B2B33', 7);
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -26); ctx.moveTo(0, 0); ctx.lineTo(18, 8); stroke('#2B2B33', 7);
      break;
    case 'apple':
      ctx.beginPath(); ctx.moveTo(0, -22);
      ctx.bezierCurveTo(30, -42, 52, -6, 30, 26); ctx.bezierCurveTo(18, 44, 6, 36, 0, 32);
      ctx.bezierCurveTo(-6, 36, -18, 44, -30, 26); ctx.bezierCurveTo(-52, -6, -30, -42, 0, -22);
      fill('#E03C31');
      ctx.beginPath(); ctx.moveTo(0, -22); ctx.lineTo(4, -40); stroke('#6B4A2B', 6);
      ctx.beginPath(); ctx.ellipse(16, -38, 12, 6, -0.5, 0, Math.PI * 2); fill('#4FA34A');
      break;
    case 'cottage':
      ctx.beginPath(); ctx.rect(-30, -6, 60, 42); fill('#fff');
      ctx.beginPath(); ctx.moveTo(-40, -4); ctx.lineTo(0, -40); ctx.lineTo(40, -4); ctx.closePath(); fill('#C9443A');
      ctx.beginPath(); ctx.rect(-8, 12, 16, 24); fill('#6B4A2B');
      ctx.beginPath(); ctx.rect(14, 4, 11, 11); fill('#7EC8F0');
      ctx.beginPath(); ctx.rect(-25, 4, 11, 11); fill('#7EC8F0');
      break;
    case 'windmill':
      ctx.beginPath(); ctx.moveTo(-16, 40); ctx.lineTo(-10, -10); ctx.lineTo(10, -10); ctx.lineTo(16, 40); ctx.closePath(); fill('#fff');
      for (let i = 0; i < 4; i++) {
        ctx.save(); ctx.translate(0, -14); ctx.rotate(Math.PI / 4 + (i * Math.PI) / 2);
        ctx.beginPath(); ctx.rect(-5, -44, 10, 40); fill('#6B4A2B'); ctx.restore();
      }
      ctx.beginPath(); ctx.arc(0, -14, 6, 0, Math.PI * 2); fill('#2B2B33');
      break;
    case 'pickaxe':
      ctx.beginPath(); ctx.moveTo(-26, 34); ctx.lineTo(18, -18); stroke('#8B5E3C', 9);
      ctx.beginPath(); ctx.moveTo(-14, -34); ctx.quadraticCurveTo(26, -34, 40, 2); ctx.quadraticCurveTo(22, -20, 0, -20); ctx.closePath(); fill('#E8E8EE'); stroke('#2B2B33', 4);
      break;
    case 'flower':
      for (let i = 0; i < 5; i++) {
        const a = (i * 2 * Math.PI) / 5 - Math.PI / 2;
        ctx.beginPath(); ctx.arc(Math.cos(a) * 18, Math.sin(a) * 18 - 8, 14, 0, Math.PI * 2); fill('#fff');
      }
      ctx.beginPath(); ctx.arc(0, -8, 10, 0, Math.PI * 2); fill('#F2C230');
      ctx.beginPath(); ctx.moveTo(0, 10); ctx.lineTo(0, 42); stroke('#4FA34A', 6);
      break;
    case 'house':
      ctx.beginPath(); ctx.rect(-28, -4, 56, 40); fill('#fff');
      for (let r = 0; r < 4; r++) for (let c = 0; c < 4; c++) { ctx.beginPath(); ctx.rect(-26 + c * 14 + (r % 2) * 7, -2 + r * 9, 12, 7); fill('#E7A08E'); }
      ctx.beginPath(); ctx.moveTo(-36, -2); ctx.lineTo(0, -36); ctx.lineTo(36, -2); ctx.closePath(); fill('#5B3A2E');
      break;
    default:
      ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); fill('#fff');
  }
  ctx.restore();
}

const texCache = new Map<string, THREE.CanvasTexture>();
function texture(key: string, w: number, h: number, draw: (ctx: CanvasRenderingContext2D) => void) {
  let t = texCache.get(key);
  if (t) return t;
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d')!);
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  texCache.set(key, t);
  return t;
}

/** A stop's picture sign: its shape in its colour, its picture, and the platform number. */
export function stopSignTexture(stop: { id: string; shape: string; colour: string; pic: string }, platform: number) {
  return texture(`stop:${stop.id}:${platform}`, 256, 256, (ctx) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath(); ctx.roundRect(4, 4, 248, 248, 36); ctx.fill();
    shape(ctx, stop.shape, 128, 120, 96);
    ctx.fillStyle = stop.colour; ctx.fill();
    ctx.lineWidth = 10; ctx.strokeStyle = '#fff'; ctx.stroke();
    drawPic(ctx, stop.pic, 128, stop.shape === 'triangle' ? 140 : 120, 110);
    // Platform number in a round badge.
    ctx.beginPath(); ctx.arc(210, 210, 36, 0, Math.PI * 2);
    ctx.fillStyle = '#2B2B33'; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 52px Fredoka, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(platform), 210, 213);
  });
}

/** A round speed sign: one big train number. */
export function speedSignTexture(limit: number) {
  return texture(`speed:${limit}`, 128, 128, (ctx) => {
    ctx.beginPath(); ctx.arc(64, 64, 60, 0, Math.PI * 2); ctx.fillStyle = '#E03C31'; ctx.fill();
    ctx.beginPath(); ctx.arc(64, 64, 46, 0, Math.PI * 2); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.fillStyle = '#2B2B33'; ctx.font = '700 72px Fredoka, system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(String(limit), 64, 69);
  });
}

/** The star painted on each platform. */
export function starShape(r: number): THREE.Shape {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = Math.PI / 2 + (i * Math.PI) / 5, rr = i % 2 ? r * 0.45 : r;
    if (i) s.lineTo(rr * Math.cos(a), rr * Math.sin(a)); else s.moveTo(rr * Math.cos(a), rr * Math.sin(a));
  }
  return s;
}
