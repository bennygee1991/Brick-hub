import fs from 'node:fs';
import * as THREE from 'three';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { addModel } from '../src/core/models';
import { atrium, crate3d, gallery, paintTogether, piece, PIECES, piecesReady } from '../src/homework/museum/rooms3d';

const list = JSON.parse(fs.readFileSync('public/models/museum/models.json', 'utf8')) as Record<string, { tris: Record<string, number> }>;
const meshes = (o: THREE.Object3D) => { let n = 0; o.traverse((q) => { if ((q as THREE.Mesh).isMesh) n++; }); return n; };

describe('the museum made in Blender', () => {
  // There is no drawing here, so a pen that does nothing
  beforeEach(() => { vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(new Proxy({}, { get: (_t, k) => (k === 'measureText' ? () => ({ width: 10 }) : () => undefined), set: () => true }) as any); });
  afterEach(() => vi.restoreAllMocks());

  it('has a light file for every piece the rooms ask for', () => {
    for (const n of PIECES) {
      expect(fs.existsSync(`public/models/museum/${n}.glb`), n).toBe(true);
      expect(list[n].tris.lod0, n).toBeLessThan(6000);
    }
    // There can be six of these in one room
    expect(list.case.tris.lod0).toBeLessThan(1500);
  });

  it('draws every room in code when no file has come', () => {
    expect(piecesReady()).toBe(false);
    expect(piece('hall_desk')).toBeNull();
    const hall = atrium({ galleries: ['plants', 'space'], arrivals: true, young: true, mine: '<svg></svg>' });
    expect(meshes(hall.group)).toBeGreaterThan(8);
    expect(hall.doors.map((d) => d.id)).toEqual(['plants', 'space', 'new', 'mine']);
    for (const id of ['plants', 'animals', 'body', 'space', 'science', 'earth', 'past']) expect(meshes(gallery(id, { title: id, colour: '#7BC74D', packs: [], home: '<svg></svg>' }).group), id).toBeGreaterThan(5);
    expect(meshes(crate3d('#7BC74D'))).toBeGreaterThan(1);
  });

  it('paints the parts that take a gallery colour, and opens out packed positions before joining', () => {
    const geo = () => {
      // As in the files: whole numbers standing for -1 to 1
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(new Int16Array([0, 0, 0, 32767, 0, 0, 0, 32767, 0]), 3, true));
      g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array([0, 0, 127, 0, 0, 127, 0, 0, 127]), 3, true));
      g.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(9).fill(255), 3, true));
      return g;
    };
    const scene = new THREE.Group(), a = new THREE.Mesh(geo(), new THREE.MeshStandardMaterial({ name: 'accent', vertexColors: true }));
    a.scale.setScalar(3); a.position.x = 5; scene.add(a);
    addModel('museum', 'test_piece', { scene, animations: [] });
    const p = piece('test_piece', '#FF0000')!;
    paintTogether(p);
    const g = (p.children[0] as THREE.Mesh).geometry;
    g.computeBoundingBox();
    expect(g.boundingBox!.max.x).toBeCloseTo(8, 2); expect(g.boundingBox!.max.y).toBeCloseTo(3, 2);
    const c = g.attributes.color;
    expect([c.getX(0), c.getY(0), c.getZ(0)]).toEqual([1, 0, 0]);
  });
});
