import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { petBody, pomPom, visitorBody } from '../src/games/dream/friends';

/** The names of everything in a .glb. */
function parts(id: string): string[] {
  const b = readFileSync(`public/models/dream/${id}.glb`), json = JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString()) as { nodes: { name?: string }[] };
  return json.nodes.map((n) => n.name ?? '');
}
const listed = JSON.stringify(JSON.parse(readFileSync('public/models/dream/models.json', 'utf8')));

describe('Dream House people and house', () => {
  it.each([
    ['pompom', 'tuft hand_l hand_r foot_l foot_r'], ['nb_lulu', 'head arm_l arm_r leg_l leg_r bag'], ['nb_barnaby', 'head arm_l arm_r leg_l leg_r ear_l ear_r cupcake'],
    ['nb_bumble', 'head arm_l arm_r leg_l leg_r antenna_l antenna_r wing_l wing_r'], ['pet_kitten', 'head tail tail_2 tail_3 leg_fl leg_fr leg_bl leg_br'],
    ['pet_puppy', 'head tail ear_l ear_r leg_fl leg_fr leg_bl leg_br'], ['pet_bunny', 'head tail nose ear_l ear_r foot_l foot_r leg_fl leg_fr'],
  ])('%s has every part the game moves', (id, names) => {
    const have = parts(id);
    for (const n of [...names.split(' '), 'eye_l', 'eye_r']) expect(have, n).toContain(n);
    expect(listed).toContain(id);
  });

  it('has the fixed parts of the house', () => {
    for (const id of ['house_stairs', 'house_door', 'house_hooks', 'house_roof']) { expect(parts(id).length, id).toBeGreaterThan(0); expect(listed).toContain(id); }
  });

  it('still has everybody when the models have not loaded', async () => {
    const pose = { walking: true, speed: 1, wave: 1, hop: 0.2 };
    for (const id of ['lulu', 'barnaby', 'bumble'] as const) { const b = await visitorBody(id); b.animate(0.05, 1, pose); expect(b.group.children.length, id).toBeGreaterThan(0); }
    for (const k of ['kitten', 'puppy', 'bunny'] as const) { const p = petBody(k); p.update(0.05, 1, true); expect(p.group.children.length, k).toBeGreaterThan(0); }
    const pom = pomPom(); pom.hop(); pom.update(0.05, 1); expect(pom.group.children.length).toBeGreaterThan(0);
  });
});
