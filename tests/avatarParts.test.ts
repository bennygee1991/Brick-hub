/** The children's animals made in Blender: they stand in for the code-made ones without changing anything else (S-16). */
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { buildAvatar } from '../src/core/avatar3d';
import { animalParts, loadAnimals, MADE } from '../src/core/avatarParts';
import { addModel, useModels } from '../src/core/models';
import type { AnimalId } from '../src/core/types';
import { EYES, MOODS, MOUTHS, OUTFITS } from '../src/core/look';

const file = (id: string) => join(__dirname, `../public/models/shared/player_${id}.glb`);
const meshes = (o: THREE.Object3D) => { const out: THREE.Mesh[] = []; o.traverse((x) => { if ((x as THREE.Mesh).isMesh) out.push(x as THREE.Mesh); }); return out; };
const shape = (id: AnimalId) => { const a = buildAvatar(id, '#3BA7E8'); a.update(0.016, 0); return { a, n: meshes(a.group).length, box: new THREE.Box3().setFromObject(a.group) }; };

beforeAll(async () => {
  await MeshoptDecoder.ready;
  const l = new GLTFLoader();
  l.setMeshoptDecoder(MeshoptDecoder);
  for (const id of MADE) {
    const b = readFileSync(file(id));
    addModel('shared', `player_${id}`, await l.parseAsync(new Uint8Array(b).buffer, ''));
  }
});
afterEach(() => useModels(true));

describe('animals made in Blender', () => {
  it('each has every part, inside its budget', () => {
    const list = JSON.parse(readFileSync(join(__dirname, '../public/models/shared/models.json'), 'utf8'));
    for (const id of MADE) {
      const parts = animalParts(id)!;
      expect(Object.keys(parts)).toEqual(expect.arrayContaining(['body', 'head', 'arm_l', 'arm_r', 'hand_l', 'hand_r', 'leg_l', 'leg_r', ...(id === 'robot' ? [] : ['belly'])]));
      const tris = Object.values(parts).flat().reduce((n, q) => n + (q.geometry.index?.count ?? q.geometry.getAttribute('position').count) / 3, 0);
      expect(tris, id).toBeLessThanOrEqual(3500 * 1.1);
      expect(list[`player_${id}`]).toBeTruthy();
    }
  });

  it('all twelve are made', () => expect(MADE.size).toBe(12));

  it.each([...MADE])('the %s is the same size, in the same places, and as easy to draw as the code-made one', (id) => {
    const made = shape(id);
    useModels(false);
    const code = shape(id);
    expect(animalParts(id)).toBeNull();
    // A frog's spots and a penguin's beak are one more each; a whole town of them is still fewer
    expect(made.n).toBeLessThanOrEqual(code.n + 1);
    expect(Math.abs(made.box.max.y - code.box.max.y)).toBeLessThan(0.2);
    expect(Math.abs(made.box.max.x - code.box.max.x)).toBeLessThan(0.2);
    expect(Math.abs(made.box.min.y - code.box.min.y)).toBeLessThan(0.06);
    for (const k of ['head', 'hands'] as const) {
      const at = (x: typeof made) => [x.a.parts[k]].flat().map((o) => (o as THREE.Object3D).position.toArray());
      expect(at(made)).toEqual(at(code));
    }
    expect(made.a.parts.suit.length).toBe(code.a.parts.suit.length);
  });

  it('eight different animals in town are no more to draw than before', () => {
    const eight = [...MADE].slice(0, 8), total = () => eight.reduce((n, id) => n + shape(id).n, 0), made = total();
    useModels(false);
    expect(made).toBeLessThanOrEqual(total());
  });

  it('wears the colours the child picked', () => {
    const a = buildAvatar('fox', '#3BA7E8', { accent: '#FFD84D' });
    const used = new Set(meshes(a.group).map((m) => `#${(m.material as THREE.MeshStandardMaterial).color?.getHexString()}`));
    expect(used.has('#3ba7e8')).toBe(true);
    expect(used.has('#ffd84d')).toBe(true);
    // Two children with the same animal are never painted the same by accident
    const b = buildAvatar('fox', '#E5484D');
    expect((a.parts.suit[0].material as THREE.MeshStandardMaterial).color.getHexString()).not.toBe((b.parts.suit[0].material as THREE.MeshStandardMaterial).color.getHexString());
  });

  it.each([...MADE])('every face, every outfit and every special move still works on the %s', (id) => {
    for (const e of EYES) for (const m of MOUTHS) expect(() => buildAvatar(id, '#F07B2E', { eyes: e.id, mouth: m.id, freckles: true }).update(0.016, 1)).not.toThrow();
    for (const o of OUTFITS) {
      const a = buildAvatar(id, '#F07B2E', { [o.slot]: { id: o.id, c: o.colour } });
      a.speed = 1;
      for (let i = 0; i < 5; i++) a.update(0.05, i * 0.05);
      expect(Number.isFinite(a.group.position.y), o.id).toBe(true);
    }
    for (const mood of MOODS) {
      const a = buildAvatar(id, '#F07B2E', { mood: mood.id });
      a.move();
      expect(a.moving).toBe(true);
      for (let i = 0; i < 100; i++) a.update(0.05, i * 0.05);
      expect(a.moving, mood.id).toBe(false);
    }
  });

  it('has nothing to wait for when nobody is here', async () => {
    await expect(loadAnimals([])).resolves.toBeUndefined();
  });
});
