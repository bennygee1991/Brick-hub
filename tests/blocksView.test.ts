import * as THREE from 'three';
import { describe, expect, it, vi } from 'vitest';
import type { Stage } from '../src/core/engine';
import { createDigby, TIPS } from '../src/games/blocks/digby';
import { createSky } from '../src/games/blocks/sky';
import { createView } from '../src/games/blocks/view';
import { makeWorld } from '../src/games/blocks/world';

vi.mock('../src/core/speak', async (o) => ({ ...(await o<object>()), speak: vi.fn(async () => {}), hush: vi.fn() }));

const stage = () => { const scene = new THREE.Scene(); scene.background = new THREE.Color(); scene.fog = new THREE.Fog(0xffffff); scene.add(new THREE.HemisphereLight()); return { scene, sun: new THREE.DirectionalLight(), camera: new THREE.PerspectiveCamera() } as unknown as Stage; };

describe('Block Builder’s scene', () => {
  it('leaves nothing behind when a new world is made', () => {
    const s = stage(), sky = createSky(s);
    let v = createView(s, makeWorld(1)), inside = 0;
    v.group.traverse(() => { inside++; });
    const n = s.scene.children.length;
    for (let i = 0; i < 3; i++) { v.dispose(); v = createView(s, makeWorld(i + 2)); }
    expect(s.scene.children).toHaveLength(n);
    let now = 0; v.group.traverse(() => { now++; });
    expect(now).toBe(inside);
    v.dispose(); sky.dispose();
    expect(s.scene.children).toHaveLength(n - 2);
  });
  it('gives back every shape and material it made', () => {
    const s = stage(), v = createView(s, makeWorld(1)), left = new Set<object>();
    v.group.traverse((o) => { const m = o as THREE.Mesh; if (!m.geometry) return; for (const x of [m.geometry, ...[m.material].flat()]) { left.add(x); x.addEventListener('dispose', () => left.delete(x)); } });
    expect(left.size).toBeGreaterThan(20);
    v.dispose();
    expect(left.size).toBe(0);
  });
  it('is never dark at night', () => {
    const s = stage(), sky = createSky(s); sky.setDaylight(0);
    const hemi = s.scene.children.find((c) => (c as THREE.HemisphereLight).isHemisphereLight) as THREE.HemisphereLight;
    expect(hemi.intensity).toBeGreaterThanOrEqual(0.55);
    expect(`#${(s.scene.background as THREE.Color).getHexString()}`.toUpperCase()).toBe('#2B2F6B');
  });
});

describe('Digby', () => {
  it('gives each tip once, ever, and never talks over himself', () => {
    document.body.replaceChildren(); const given: string[] = []; let said = 0;
    const timers = { after: (_: number, f: () => void) => { later = f; return () => {}; }, every: () => () => {}, clear() {}, close() {} }; let later = () => {};
    const d = createDigby(new THREE.Scene(), document.body, timers, given, () => { said++; });
    const words = () => document.querySelector('.blocks-digby b')!.textContent;
    d.tip('dig'); expect(words()).toBe(TIPS.dig);
    d.tip('gem'); expect([words(), given]).toEqual([TIPS.dig, ['dig']]);
    later(); d.tip('dig'); expect(said).toBe(1);
    d.tip('gem'); expect([words(), said]).toEqual([TIPS.gem, 2]);
    for (const t of Object.keys(TIPS) as (keyof typeof TIPS)[]) { later(); d.tip(t); }
    expect(given.sort()).toEqual(Object.keys(TIPS).sort());
    d.dispose();
  });
});
