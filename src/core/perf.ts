/**
 * ?perf in the address shows how hard a 3D scene is working: frames a second, draw calls,
 * triangles, and how much art has been downloaded. For grown-ups and testing only; the
 * children's address never has it.
 */
export interface Perf { fps: number; cap: number; calls: number; triangles: number; cpuMs: number; pixelRatio: number }
let last: Perf | null = null;
/** The engine reports here once a second. */
export function report(p: Perf): void { last = p; (globalThis as { __perf?: Perf }).__perf = p; }

/** Is this one of our models or pictures? */
export const isArt = (url: string): boolean => /\/(models|sprites)\/.+\.(glb|png|webp|json)(\?|$)/.test(url);
/** Megabytes of art this page has fetched, counted at the size of the files. */
export function artDownloaded(): number {
  const files = (performance.getEntriesByType?.('resource') ?? []) as PerformanceResourceTiming[];
  return files.filter((f) => isArt(f.name)).reduce((n, f) => n + (f.encodedBodySize || 0), 0) / 1048576;
}
export const perfText = (p: Perf | null, mb: number): string =>
  (p ? `${p.fps} fps (of ${p.cap})  ${p.calls} draw calls  ${p.triangles.toLocaleString('en-GB')} triangles  ` : 'no 3D scene  ') + `${mb.toFixed(1)} MB art`;

/** Is a round's little scene moving, or resting between answers? Empty when there isn't one. */
export function sceneText(): string {
  const el = document.querySelector('.hw-skin');
  if (!el) return '';
  const n = el.getAnimations?.({ subtree: true }).filter((a) => a.playState === 'running').length ?? 0;
  return n ? `  scene: ${n} moving` : '  scene: still';
}
const heapText = (): string => { const m = (performance as { memory?: { usedJSHeapSize: number } }).memory; return m ? `  ${Math.round(m.usedJSHeapSize / 1048576)} MB in use` : ''; };

/** Puts the readout on the page, if it was asked for. */
export function perfReadout(): void {
  if (typeof location === 'undefined' || !new URLSearchParams(location.search).has('perf') || document.querySelector('.perf')) return;
  // A long visit loads more than the browser's usual 250 files
  performance.setResourceTimingBufferSize?.(5000);
  const el = document.createElement('div');
  el.className = 'perf';
  el.setAttribute('aria-hidden', 'true');
  document.body.append(el);
  let seen: Perf | null = null;
  setInterval(() => {
    // The same report twice means nothing is being drawn now
    el.textContent = perfText(last === seen ? null : last, artDownloaded()) + sceneText() + heapText();
    seen = last;
  }, 1500);
}
