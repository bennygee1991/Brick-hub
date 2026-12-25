import fs from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { addModel, cloneModel } from '../src/core/models';
import { DISCOVERY_PACKS } from '../src/discovery/packs';
import { exhibitCase, fewShadows, paintTogether } from '../src/homework/museum/rooms3d';
import { exhibitModel, toyName } from '../src/homework/museum/toys3d';

const list = JSON.parse(fs.readFileSync('public/models/museum/models.json', 'utf8')) as Record<string, { tris: { lod0: number }; bytes: number }>;
const mesh = () => new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial());
/** A made-up file with a part that sways, for a pack that has no real toy. */
const fake = (id: string) => {
  const scene = new THREE.Group(), lod0 = new THREE.Group(), sway = new THREE.Group();
  lod0.name = 'lod0'; sway.name = 'sway'; sway.position.y = 0.4; sway.add(mesh()); lod0.add(sway, mesh()); scene.add(lod0);
  addModel('museum', toyName(id), { scene, animations: [] });
};

describe('The exhibit toys', () => {
  it('every exhibit has a toy, and none is too heavy', () => {
    for (const p of DISCOVERY_PACKS) expect(list[toyName(p.id)], p.id).toBeTruthy();
    for (const [n, e] of Object.entries(list)) expect(e.tris.lod0, n).toBeLessThan(5200);
  });
  it('a case shows the picture until its toy arrives, then the toy', () => {
    const before = exhibitCase(DISCOVERY_PACKS[0], '#7BC74D');
    expect(exhibitModel(DISCOVERY_PACKS[0].id)).toBeNull();
    const boards = (g: THREE.Object3D) => { let n = 0; g.traverse((o) => { if ((o as THREE.Mesh).geometry?.type === 'PlaneGeometry') n++; }); return n; };
    expect(boards(before.group)).toBe(1);
    fake(DISCOVERY_PACKS[0].id);
    expect(boards(exhibitCase(DISCOVERY_PACKS[0], '#7BC74D').group)).toBe(0);
  });
  it('sways a little, more when it is silly, and hardly at all when the family wants calm', () => {
    fake('test');
    const toy = exhibitModel('test')!, part = toy.group.getObjectByName('sway')!;
    const most = (jig: number, calm: boolean) => Math.max(...Array.from({ length: 60 }, (_, k) => { toy.update(k * 0.13, jig ? 0.5 + (k % 10) * 0.02 : 0, calm); return Math.abs(part.rotation.z); }));
    expect(most(0, true)).toBe(0);
    expect(most(0, false)).toBeGreaterThan(0.03);
    expect(most(1, false)).toBeGreaterThan(most(0, false));
    expect(most(1, true)).toBeLessThan(most(1, false));
  });
  it('leaving the room never throws away the shapes the next room needs', () => {
    fake('kept');
    const g = (exhibitModel('kept')!.group.getObjectByName('sway')!.children[0] as THREE.Mesh).geometry;
    expect(g.userData.shared).toBe(true);
    expect(cloneModel('museum', 'toy_kept')).not.toBeNull();
  });
  it('only big parts throw a shadow', () => {
    const root = new THREE.Group(), big = mesh(), small = mesh();
    big.castShadow = small.castShadow = true; small.scale.setScalar(0.1); root.add(big, small);
    fewShadows(root, 0.4);
    expect([big.castShadow, small.castShadow]).toEqual([true, false]);
  });
});

describe('Painting still things together', () => {
  it('many colours become one shape, and pictures and glass are left alone', () => {
    const root = new THREE.Group();
    for (const c of ['#7BC74D', '#F2729B', '#FFD84D']) root.add(new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ color: c, roughness: 0.8 })));
    const glass = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshStandardMaterial({ transparent: true }));
    root.add(glass); root.children[1].position.x = 5;
    paintTogether(root);
    expect(root.children).toHaveLength(2);
    expect(root.children).toContain(glass);
    const g = (root.children[1] as THREE.Mesh).geometry, want = new THREE.Color('#F2729B');
    expect(g.attributes.position.count).toBe(108);
    g.computeBoundingBox(); expect(g.boundingBox!.max.x).toBe(5.5);
    expect(g.attributes.color.getY(40)).toBeCloseTo(want.g, 4);
  });
});
