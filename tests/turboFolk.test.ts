import fs from 'node:fs';
import { describe, expect, it } from 'vitest';

/** The list at the front of a .glb file. */
function glb(name: string): { nodes: { name: string }[]; animations: { name: string }[]; skins: { joints: number[] }[] } {
  const b = fs.readFileSync(`public/models/turbo/${name}.glb`);
  return JSON.parse(b.subarray(20, 20 + b.readUInt32LE(12)).toString('utf8'));
}
const JOINTS = ['hips', 'chest', 'head', 'mouth', 'eye_l', 'eye_r', 'upper_arm_l', 'upper_arm_r', 'forearm_l', 'forearm_r', 'hand_l', 'hand_r', 'foot_l', 'foot_r'];

describe('the people of Cup Week', () => {
  it.each([
    ['char_hattie', ['idle', 'talk', 'wave', 'cheer', 'oops', 'salute'], ['ear_l', 'ear_r', 'hat', 'hand_r_prop']],
    ['char_dot', ['idle', 'talk', 'wave', 'cheer', 'bake'], ['whisk', 'bowl', 'hat', 'hand_r_prop']],
    ['char_raccoon', ['idle', 'talk', 'giggle', 'sorry', 'cheer', 'wave', 'run'], ['tail_1', 'tail_2', 'tail_3', 'cap', 'hat_cap', 'glasses', 'overalls', 'overalls_l', 'overalls_r', 'box', 'hat', 'hand_r_prop']],
  ])('%s has every movement and part', (name, moves, parts) => {
    const g = glb(name), names = g.nodes.map((n) => n.name);
    expect(g.animations.map((a) => a.name).sort()).toEqual([...moves].sort());
    // Near and far versions both, so the far one moves too
    for (const p of [...JOINTS, ...parts]) { expect(names).toContain(p); expect(names).toContain(`${p}_l1`); }
    for (const s of g.skins) expect(s.joints.length).toBeLessThanOrEqual(24);
  });
});
