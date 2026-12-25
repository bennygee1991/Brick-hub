import { existsSync, readFileSync } from 'node:fs';
import * as THREE from 'three';
import { describe, expect, it } from 'vitest';
import { biscuitModel } from '../src/homework/biscuit';
import { dress, gather, KIT, kitTable } from '../src/homework/kit3d';
import { ticketPrinter } from '../src/homework/printer';

describe('the Blender classroom', () => {
  it('has a finished file for every piece it asks for', () => {
    const list = readFileSync('public/models/classroom/models.json', 'utf8');
    for (const name of KIT) { expect(existsSync(`public/models/classroom/${name}.glb`), name).toBe(true); expect(list).toContain(`"${name}"`); }
  });
  it('has the moving parts the game looks for', () => {
    const nodes = (name: string) => { const b = readFileSync(`public/models/classroom/${name}.glb`); return (JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()).nodes as { name: string }[]).map((n) => n.name); };
    for (const [name, parts] of [['biscuit', ['tummy', 'head', 'jaw', 'eyes', 'feet_a', 'feet_b', 'happy', 'asleep']], ['ticket_printer', ['roll', 'knob', 'cog']], ['station_door', ['door_leaf']], ['butterfly', ['wing_l', 'wing_r']]] as const)
      for (const p of parts) expect(nodes(name), `${name}: ${p}`).toContain(p);
  });
  it('keeps the simple room when the models are not here', () => {
    const g = new THREE.Group(); g.add(new THREE.Object3D());
    expect(dress(g, 'hutch')).toBeNull();
    expect(g.children).toHaveLength(1);
    expect(kitTable('spell', '#F472B6')).toBeNull();
    const pet = biscuitModel(), p = ticketPrinter(), n = pet.group.children.length;
    pet.use(); p.use();
    expect(pet.group.children).toHaveLength(n);
  });
  it('joins still pieces into one, with their colours, and leaves the rest', () => {
    const g = new THREE.Group(), lid = new THREE.Group(); lid.name = 'lid';
    const box = (c: string) => new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({ color: c }));
    const a = box('#ff0000'), b = box('#0000ff'); b.position.x = 4;
    lid.add(box('#00ff00')); g.add(a, b, lid); g.position.y = 7;
    gather(g, (o) => o.name === 'lid');
    expect(g.children).toHaveLength(2);
    expect(lid.children).toHaveLength(1);
    const one = g.children[1] as THREE.Mesh, at = one.geometry.attributes.position, col = one.geometry.attributes.color;
    one.geometry.computeBoundingBox();
    expect(one.geometry.boundingBox!.max.toArray()).toEqual([4.5, 0.5, 0.5]);
    for (let i = 0; i < at.count; i++) expect([col.getX(i), col.getZ(i)]).toEqual(at.getX(i) < 2 ? [1, 0] : [0, 1]);
  });
});
