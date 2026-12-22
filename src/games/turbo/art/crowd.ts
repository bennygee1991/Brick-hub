/**
 * The crowd in the grandstands: picture cards of the Brick Town animals waving flags (public/assets/sprites/turbo/crowd).
 * A whole stand of them is one draw. Until the pictures are in, kit.ts makes little round people instead.
 */
import * as THREE from 'three';
import { loadAtlas, type SpriteFrame } from '../../../core/sprites';

/** The pictures are 128 pixels for 2.4 units (art/blender/turbo/sprites/crowd.py). */
const PX = 128 / 2.4;
/** The animals are two units tall; a seat is one metre wide. */
const SIZE = 0.62;

let ready: { mat: THREE.MeshStandardMaterial; frames: SpriteFrame[]; w: number; h: number } | null = null;

export async function loadCrowd(): Promise<void> {
  if (ready || (typeof location !== 'undefined' && /[?&]nomodels\b/.test(location.search))) return;
  const a = await loadAtlas('turbo', 'crowd');
  if (!a || ready) return;
  const image = a.image as ImageBitmap, map = new THREE.Texture(image);
  // (picture files opened this way cannot be turned over by the graphics chip, so the cards are cut the right way up)
  map.flipY = false; map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 4; map.needsUpdate = true;
  ready = { mat: new THREE.MeshStandardMaterial({ map, alphaTest: 0.5, roughness: 1 }), frames: Object.values(a.frames), w: image.width / a.scale, h: image.height / a.scale };
}

/** Cards standing at these places, facing +z. Null until the pictures are in. */
export function crowdCards(seats: readonly (readonly [number, number, number])[], rnd: () => number): THREE.Mesh | null {
  if (!ready || !seats.length) return null;
  const { mat, frames, w, h } = ready, pos: number[] = [], uv: number[] = [], nor: number[] = [], ix: number[] = [];
  seats.forEach(([x, y, z], i) => {
    const f = frames[Math.floor(rnd() * frames.length)], k = SIZE / PX;
    const x0 = x - f.ox * k, y1 = y + f.oy * k, x1 = x0 + f.w * k, y0 = y1 - f.h * k;
    pos.push(x0, y0, z, x1, y0, z, x1, y1, z, x0, y1, z);
    uv.push(f.x / w, (f.y + f.h) / h, (f.x + f.w) / w, (f.y + f.h) / h, (f.x + f.w) / w, f.y / h, f.x / w, f.y / h);
    for (let j = 0; j < 4; j++) nor.push(0, 0.6, 0.8);
    ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3);
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(ix);
  return new THREE.Mesh(g, mat);
}
