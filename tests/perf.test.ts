import { afterEach, describe, expect, it, vi } from 'vitest';
import { artDownloaded, isArt, perfReadout, perfText, report } from '../src/core/perf';

afterEach(() => { vi.useRealTimers(); vi.restoreAllMocks(); document.body.innerHTML = ''; history.replaceState(null, '', '/'); });
const p = { fps: 30, cap: 30, calls: 191, triangles: 41886, cpuMs: 4, pixelRatio: 1 };

describe('the speed readout', () => {
  it('is only there with ?perf', () => {
    perfReadout();
    expect(document.querySelector('.perf')).toBeNull();
  });

  it('shows the scene being drawn, then says when there is none', () => {
    vi.useFakeTimers();
    history.replaceState(null, '', '/?perf');
    perfReadout();
    report(p);
    vi.advanceTimersByTime(1500);
    expect(document.querySelector('.perf')!.textContent).toBe('30 fps (of 30)  191 draw calls  41,886 triangles  0.0 MB art');
    vi.advanceTimersByTime(1500);
    expect(document.querySelector('.perf')!.textContent).toBe('no 3D scene  0.0 MB art');
  });

  it('counts models and pictures, not code', () => {
    expect(['/models/hub/cottage.glb?v=1a', '/assets/sprites/shared/coin@2x.webp', '/assets/toy-CWxrd3aY.js', '/icons/icon-180.png'].map((u) => isArt(`http://h${u}`))).toEqual([true, true, false, false]);
    vi.spyOn(performance, 'getEntriesByType').mockReturnValue([{ name: 'http://h/models/a/b.glb', encodedBodySize: 2097152 }, { name: 'http://h/assets/x.js', encodedBodySize: 9e6 }] as any);
    expect(artDownloaded()).toBe(2);
    expect(perfText(null, 2)).toBe('no 3D scene  2.0 MB art');
  });
});
