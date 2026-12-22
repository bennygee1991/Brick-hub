// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import * as THREE from 'three';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { addModel } from '../src/core/models';
import { poseRobot, robot3d } from '../src/homework/workshop/robot3d';

const paper = new THREE.MeshStandardMaterial();
const NODES = ['trunk', 'head', 'arm_l', 'arm_r', 'leg_l', 'leg_r', 'wheel_l', 'wheel_r', 'antenna', 'ball', 'jetpack', 'flame', 'heart'];
/** The model's own shape: the head and arms hang on the body, the antenna on the head. */
function model(): THREE.Object3D {
  const scene = new THREE.Group(), lod0 = new THREE.Group(); lod0.name = 'lod0'; scene.add(lod0);
  const at: Record<string, string> = { head: 'trunk', arm_l: 'trunk', arm_r: 'trunk', jetpack: 'trunk', heart: 'trunk', antenna: 'head', ball: 'antenna', flame: 'jetpack' };
  const made = new Map<string, THREE.Object3D>();
  for (const n of NODES) { const m = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ name: 'toy' })); m.name = n; made.set(n, m); (made.get(at[n]) ?? lod0).add(m); }
  return scene;
}
afterEach(() => vi.restoreAllMocks());

describe('the robot on the classroom shelf', () => {
  it('is left to the simple shapes until the model is in', () => {
    expect(robot3d(new Set(['body']), 0, paper)).toBeNull();
    expect(() => poseRobot(new THREE.Group(), 'dance', 1)).not.toThrow();
  });
  it('has paper templates for just the parts still to win', () => {
    addModel('homework', 'workshop_robot', { scene: model(), animations: [] });
    vi.stubGlobal('fetch', () => new Promise(() => {}));
    const g = robot3d(new Set(['body', 'arms']), 0, paper)!, pale: string[] = [];
    g.traverse((o) => { if (o instanceof THREE.Mesh && o.material === paper) pale.push(o.name); });
    expect(pale.sort()).toEqual(NODES.filter((n) => !['trunk', 'arm_l', 'arm_r'].includes(n)).sort());
  });
  it('moves its arms and wheels, and stands still again', () => {
    const g = robot3d(new Set(['body']), 0, paper)!, z = (n: string) => Math.abs(g.getObjectByName(n)!.rotation.z);
    poseRobot(g, 'dance', 0.1); expect(z('arm_l')).toBeGreaterThan(0.5);
    poseRobot(g, 'roll', 0.1); expect(z('wheel_l')).toBeGreaterThan(1);
    poseRobot(g, 'still', 0); expect([z('arm_l'), z('arm_r'), z('head')]).toEqual([0, 0, 0]);
  });
  it('is inside its budget', () => {
    const list = JSON.parse(readFileSync(resolve(__dirname, '../public/models/homework/models.json'), 'utf8')) as Record<string, { tris: { lod0: number }; bytes: number }>;
    expect(list.workshop_robot.tris.lod0).toBeLessThanOrEqual(6000);
    expect(list.workshop_robot.bytes).toBeLessThan(250_000);
  });
});
