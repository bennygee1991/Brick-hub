import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { beforeAll, describe, expect, it } from 'vitest';
import { addModel, cloneModel, clipsOf, named } from '../src/core/models';
import { animate } from '../src/core/animate';

/** tests/fixtures/animated.py: a flag that turns and a bendy post ('wave'), and a ball that hops and squashes ('hop'). */
beforeAll(async () => {
  const b = readFileSync(resolve(__dirname, 'fixtures/animated.glb'));
  const data = new Uint8Array(new ArrayBuffer(b.length)); // the page's own kind of buffer, not Node's
  data.set(b);
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);
  const file = await loader.parseAsync(data.buffer, '');
  addModel('test', 'animated', file);
});

const make = () => { const o = cloneModel('test', 'animated')!; return { o, moves: animate(o, clipsOf('test', 'animated')) }; };
const turn = (o: THREE.Object3D, name: string, axis: 'x' | 'y' | 'z', level = 0) => named(o, name)[level].rotation[axis];
const run = (m: { update(dt: number): void }, secs: number) => { for (let i = 0; i < Math.round(secs * 50); i++) m.update(0.02); };

describe('models that move', () => {
  it('brings its movements, and says which ones repeat', () => {
    expect(clipsOf('test', 'animated').map((c) => c.name).sort()).toEqual(['hop', 'wave']);
    const { moves } = make();
    expect(moves.has('wave')).toBe(true);
    expect(moves.has('dance')).toBe(false);
    expect(clipsOf('test', 'nothing')).toEqual([]);
  });

  it('plays two copies separately, bones and all', () => {
    const a = make(), b = make();
    a.moves.play('wave');
    b.moves.play('wave');
    run(a.moves, 0.5);
    expect(turn(a.o, 'flag', 'y')).toBeCloseTo(1, 1);
    expect(turn(b.o, 'flag', 'y')).toBeCloseTo(0, 5);
    const bone = (o: THREE.Object3D) => named(o, 'high')[0];
    expect(bone(a.o).quaternion.angleTo(bone(b.o).quaternion)).toBeCloseTo(0.8, 1);
    const skin = (o: THREE.Object3D) => { let s: THREE.SkinnedMesh | null = null; o.traverse((x) => { if (!s && (x as THREE.SkinnedMesh).isSkinnedMesh) s = x as THREE.SkinnedMesh; }); return s! as THREE.SkinnedMesh; };
    expect(skin(a.o).skeleton.bones[0]).not.toBe(skin(b.o).skeleton.bones[0]);
    expect(skin(a.o).skeleton.bones).toContain(bone(a.o));
  });

  it('bends the top of the post and not the bottom', () => {
    const { o, moves } = make();
    moves.play('wave');
    run(moves, 0.5);
    o.updateMatrixWorld(true);
    let top = 0, low = 0;
    o.traverse((x) => {
      const s = x as THREE.SkinnedMesh;
      if (!s.isSkinnedMesh || top) return;
      const p = new THREE.Vector3(), rest = new THREE.Vector3();
      for (let i = 0; i < s.geometry.attributes.position.count; i++) {
        s.getVertexPosition(i, p);
        s.localToWorld(p);
        s.localToWorld(rest.fromBufferAttribute(s.geometry.attributes.position, i));
        if (p.y < 0.2) low = Math.max(low, Math.abs(p.x)); else top = Math.max(top, Math.abs(p.x));
      }
    });
    expect(low).toBeLessThan(0.12);
    expect(top).toBeGreaterThan(0.4);
  });

  it('moves the far-away version too', () => {
    const { o, moves } = make();
    expect(named(o, 'flag')).toHaveLength(2);
    moves.play('wave');
    run(moves, 0.5);
    expect(turn(o, 'flag', 'y', 1)).toBeCloseTo(turn(o, 'flag', 'y', 0), 5);
  });

  it('squashes the ball once and stays put at the end', () => {
    const { o, moves } = make();
    const ball = named(o, 'ball')[0];
    const squash = () => { let v = -1; ball.traverse((x) => { const m = x as THREE.Mesh; if (m.morphTargetInfluences) v = m.morphTargetInfluences[0]; }); return v; };
    const y0 = ball.position.y;
    moves.play('hop');
    run(moves, 0.5);
    expect(ball.position.y).toBeCloseTo(y0 + 0.5, 1);
    expect(squash()).toBeCloseTo(1, 1);
    run(moves, 2);
    expect(ball.position.y).toBeCloseTo(y0, 2);
    expect(squash()).toBeCloseTo(0, 2);
  });

  it('only moves when the game updates it, and never jumps after a pause', () => {
    const { o, moves } = make();
    moves.update(1);
    expect(turn(o, 'flag', 'y')).toBeCloseTo(0, 5);
    moves.play('dance'); // not there: nothing happens
    moves.play('wave');
    moves.update(0);
    expect(turn(o, 'flag', 'y')).toBeCloseTo(0, 5);
    moves.update(30);
    expect(turn(o, 'flag', 'y')).toBeLessThan(0.3);
    moves.stop();
    expect(turn(o, 'flag', 'y')).toBeCloseTo(0, 5);
  });

  it('is never merged into the scenery', () => {
    expect(make().o.userData.live).toBe(true);
    expect(cloneModel('test', 'animated', { lod: false })!.userData.live).toBe(true);
  });

  it('keeps each part turning about its own pivot', () => {
    for (const flag of named(make().o, 'flag')) {
      expect(flag.position.x).toBeCloseTo(0.3, 3);
      expect(flag.position.y).toBeCloseTo(0.6, 3);
      expect(flag.scale.x).toBe(1);
    }
  });
});

describe('materials', () => {
  const metalOf = (name: string, metalness: number) => {
    const scene = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ metalness });
    mat.name = name;
    scene.add(new THREE.Mesh(new THREE.BoxGeometry(), mat));
    addModel('test', name, { scene, animations: [] });
    return ((cloneModel('test', name)!.children[0] as THREE.Mesh).material as THREE.MeshStandardMaterial).metalness;
  };
  it('keeps the shine on metal and tin only', () => {
    expect(metalOf('metal', 0.6)).toBe(0.6);
    expect(metalOf('plank', 1)).toBe(0);
    let tin = -1;
    named(make().o, 'flag')[0].traverse((x) => { const m = (x as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined; if (m?.name === 'tin') tin = m.metalness; });
    expect(tin).toBe(0.25);
  });
});
