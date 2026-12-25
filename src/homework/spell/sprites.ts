/**
 * The Workshop's Blender pictures. A drawing is marked with the layers that may take its place, all from one
 * sheet and all standing on the same spot:
 *
 *   <g data-ww="ww_people|quill_body quill_eyes:eyes …|60 117 .39">…the drawing…</g>
 *
 * (a name after a colon is the layer's class, for the style sheet to show and hide; more than one is joined with dots). `watch(root)` swaps the
 * pictures in as anything marked is shown. Whatever has not loaded, or never does, keeps its drawing.
 */
import { loadAtlas } from '../../core/sprites';
import { cutFrame, imageTag } from '../../core/spriteImage';

/** Marks a drawing. The sheet is one of the hub's own, or area/sheet. The layers stand at (x, y), and one picture dot is `k` of the drawing's. */
export const layered = (sheet: string, layers: string, x: number, y: number, k: number, drawing: string): string => `<g data-ww="${sheet}|${layers}|${x} ${y} ${k}">${drawing}</g>`;
/** The same for a whole <svg>: what is inside it is the drawing. */
export const layeredSvg = (svg: string, sheet: string, layers: string, x: number, y: number, k: number): string => svg.replace(/^(<svg[^>]*>)([\s\S]*)<\/svg>$/, (_, head: string, body: string) => `${head}${layered(sheet, layers, x, y, k, body)}</svg>`);

/** A sheet that would not load is not asked for again for a minute. */
const rest = new Map<string, number>();

async function put(g: SVGGElement): Promise<void> {
  const [sheet, layers, at] = g.dataset.ww!.split('|'), [x, y, k] = at.split(' ').map(Number);
  if (Date.now() < (rest.get(sheet) ?? 0)) return;
  const [area, group] = sheet.includes('/') ? sheet.split('/') : ['homework', sheet], atlas = await loadAtlas(area, group);
  if (!atlas) { rest.set(sheet, Date.now() + 60_000); return; }
  const out = layers.split(' ').map((l) => {
    const [name, cls] = l.split(':'), p = cutFrame(`${area}/${group}`, atlas, name);
    return p && `<g${cls ? ` class="${cls.split('.').map((c) => `l-${c}`).join(' ')}"` : ''}>${imageTag(p.href, x - p.ox * k, y - p.oy * k, p.w * k, p.h * k)}</g>`;
  });
  if (out.some((o) => !o)) return;
  g.innerHTML = out.join('');
  g.removeAttribute('data-ww');
  g.closest('svg')?.classList.add('dressed');
}

/** Dresses what is inside `root` now. */
export const dress = (root: Element): void => { root.querySelectorAll<SVGGElement>('[data-ww]').forEach((g) => void put(g)); };
/** A drawing with its pictures in, as text, for a canvas. Null if there are none to put in. */
export async function dressed(svg: string): Promise<string | null> {
  const box = document.createElement('div');
  box.innerHTML = svg;
  const all = [...box.querySelectorAll<SVGGElement>('[data-ww]')];
  await Promise.all(all.map(put));
  const el = box.firstElementChild;
  return el && all.some((g) => !g.dataset.ww) ? new XMLSerializer().serializeToString(el) : null;
}
/** Dresses what is there, and whatever is shown later. Give back what stops it. */
export function watch(root: Element): () => void {
  dress(root);
  if (typeof MutationObserver === 'undefined') return () => {};
  const o = new MutationObserver((all) => { for (const m of all) m.addedNodes.forEach((n) => { if (n instanceof Element) dress(n.parentElement ?? n); }); });
  o.observe(root, { childList: true, subtree: true });
  return () => o.disconnect();
}
