import { beforeEach, describe, expect, it, vi } from 'vitest';

let reduce = false;
vi.stubGlobal('matchMedia', (q: string) => ({ get matches() { return q.includes('reduced-motion') && reduce; }, addEventListener: () => {}, removeEventListener: () => {} }));

const { applyCalm, bits, calmFrom, calmOf, cam, isCalm, jolt, linkCalm } = await import('../src/core/calm');
const { homeworkCalm, setChildCalm, setPlayerCalm } = await import('../src/family/calmLink');
const { fam, settingsFor } = await import('../src/family/family');
const { getSave, initState } = await import('../src/core/state');
const { newProfile } = await import('../src/core/save');
const { sparkleBurst } = await import('../src/hub/props');
const { confetti } = await import('../src/ui/dom');
const THREE = await import('three');

const player = () => getSave().players[0];
beforeEach(() => {
  reduce = false;
  initState(null);
  const p = newProfile('Tester', 'fox');
  getSave().players = [p];
  getSave().activePlayerId = p.id;
  for (const c of fam().family.children) settingsFor(c.key).access = undefined;
  linkCalm(homeworkCalm);
});

describe('who gets calm mode', () => {
  it('is on for Easy and off for everyone else, until a grown-up chooses', () => {
    for (const [d, on] of [['easy', true], ['normal', false], ['hard', false], ['expert', false]] as const) {
      player().difficulty = d;
      expect(isCalm(), d).toBe(on);
    }
    player().difficulty = 'easy';
    setPlayerCalm(player(), false);
    expect(isCalm()).toBe(false);
    player().difficulty = 'hard';
    setPlayerCalm(player(), true);
    expect(isCalm()).toBe(true);
  });

  it('always follows a tablet that asks for less movement', () => {
    setPlayerCalm(player(), false);
    reduce = true;
    expect(isCalm()).toBe(true);
  });

  it('is off with no player chosen', () => {
    getSave().activePlayerId = null;
    expect(isCalm()).toBe(false);
  });
});

describe('one switch for each child', () => {
  it('turning on either one turns on both, and off again', () => {
    const key = fam().family.children[0].key;
    player().child = key;
    setPlayerCalm(player(), true);
    expect(settingsFor(key).access?.calm).toBe(true);
    setChildCalm(key, false);
    expect(player().calm).toBe(false);
    setChildCalm(key, true);
    expect(calmOf(player())).toBe(true);
  });

  it('keeps the other access needs', () => {
    const key = fam().family.children[0].key;
    player().child = key;
    settingsFor(key).access = { bigText: true, readAloud: true };
    setPlayerCalm(player(), true);
    expect(settingsFor(key).access).toEqual({ bigText: true, readAloud: true, calm: true });
  });

  it('a Homework Hub setting made before this one existed counts in Brick Town', () => {
    const key = fam().family.children[0].key;
    player().child = key;
    settingsFor(key).access = { calm: true };
    expect(isCalm()).toBe(true);
  });

  it('leaves the other child and guests alone', () => {
    const [a, b] = fam().family.children;
    const guest = newProfile('Guest', 'fox');
    getSave().players.push(guest);
    player().child = a.key;
    setPlayerCalm(player(), true);
    expect(settingsFor(b.key).access?.calm).toBeUndefined();
    expect(calmOf(guest)).toBe(false);
  });
});

describe('what calm mode does', () => {
  it('halves the camera, stops shakes and keeps 30% of the sparkles', () => {
    expect([cam(4), jolt(0.2), bits(28)]).toEqual([4, 0.2, 28]);
    setPlayerCalm(player(), true);
    expect([cam(4), jolt(0.2), bits(28), bits(1)]).toEqual([2, 0, 9, 1]);
    const scene = new THREE.Scene();
    sparkleBurst(scene, new THREE.Vector3());
    expect(scene.children.map((c) => (c as InstanceType<typeof THREE.InstancedMesh>).count)).toEqual([9]);
    const box = document.createElement('div');
    confetti(box, 80);
    expect(box.querySelectorAll('i')).toHaveLength(24);
  });

  it('turns the page\'s bounces into fades, and back', () => {
    setPlayerCalm(player(), true);
    expect(document.documentElement.classList.contains('calm')).toBe(true);
    expect(document.getElementById('calm-fades')!.textContent).toContain('@keyframes pop');
    setPlayerCalm(player(), false);
    expect(document.documentElement.classList.contains('calm')).toBe(false);
    expect(document.getElementById('calm-fades')).toBeNull();
  });

  it('uses the child\'s own setting in the Homework Hub', () => {
    let on = true;
    calmFrom(() => on);
    applyCalm();
    expect(document.documentElement.classList.contains('calm')).toBe(true);
    on = false;
    applyCalm();
    expect(document.documentElement.classList.contains('calm')).toBe(false);
  });
});
