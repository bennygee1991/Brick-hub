/**
 * The Discovery Museum (both children), grown from the Discovery Table.
 * Curio the guide shows each child round galleries of exhibits; every exhibit
 * has six stages: Meet, Explore (picture cards and real photos), Investigate,
 * Experiment, Create and Discover (the quiz). Finished exhibits, and what the
 * child made, go on show in My Museum.
 * Ezra hears every card read aloud and answers with pictures. Ebony-Rose
 * reads at her level, taps key words to see what they mean, and sees where
 * the facts came from (as text, never links). Passing the quiz fills the
 * object with gold and earns its sticker. It comes back later as a Mystery
 * Crate (3, 7, 21 and 60 days on), so the facts are remembered. Three stars on
 * an exhibit earn a stamp in the Explorer Passport, and stars earn ranks.
 *
 * This file opens the museum and looks after the keys. The screens are in
 * museum/screens/, and museum/app.ts is the way between them.
 */
import type { Stage } from '../discovery/exhibits';
import { DISCOVERY_PACKS } from '../discovery/packs';
import type { Child, Ticket } from '../family/family';
import { ACTIVITY_ICONS } from './activities';
import { museumApp } from './museum/app';
import { openPack } from './museum/screens/hall';
import { canWalk, openMuseumWorld } from './museum/world3d';
import { shell } from './practice';
import { speak } from './speech';

export { packsFor, packState, type PackState } from './museum/packs';
export { passMark } from './museum/levels';

export function openDiscovery(parent: HTMLElement, o: { child: Child; rng?: () => number; onClose(sum: { ticket: Ticket | null }): void }): () => void {
  let left = false;
  const s = shell(parent, { title: 'Discovery Museum', icon: ACTIVITY_ICONS.discover, colour: '#2EC4B6', cls: 'discovery', young: o.child.track === 'rocket', onClose: () => leave() });
  const flat = location.search.includes('flatmuseum');
  const app = museumApp(o.child, s, o.rng ?? Math.random);
  const leave = () => {
    if (left) return;
    left = true;
    window.removeEventListener('keydown', onKey);
    app.close();
    o.onClose({ ticket: app.ticket });
    if (!app.ticket) void speak(app.curio.line('goodbye'));
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); if (app.up) app.up(); else if (app.world) app.world.back(); else leave(); return; }
    if (/^[1-9]$/.test(e.key)) app.onDigit?.(Number(e.key));
    if ((e.key === 'ArrowRight' || e.key === 'ArrowLeft') && app.onArrow) { e.preventDefault(); app.onArrow(e.key === 'ArrowRight' ? 1 : -1); }
  };
  window.addEventListener('keydown', onKey);
  if (location.search.includes('test')) {
    const pack = (id: string) => DISCOVERY_PACKS.find((x) => x.id === id)!;
    const hall = () => app.go('hall');
    (window as any).__disc = {
      hall, table: hall, mine: () => app.go('mine'),
      exhibit: (id: string) => app.go('exhibit', pack(id)), stage: (id: string, st: Stage) => app.go('stage', pack(id), st),
      open: (id: string) => openPack(app, pack(id)), card: (id: string, k: number) => app.go('card', pack(id), k),
      passport: (id?: string) => app.go('passport', id), crate: (id: string) => app.go('crate', pack(id)),
      tryIt: (id: string) => app.go('tryIt', pack(id)), quiz: (id: string) => app.go('quiz', pack(id)), game: (id: string, g: string) => app.go('game', pack(id), g),
    };
  }
  if (canWalk(o.child) && !flat) { try { app.world = openMuseumWorld(parent, app, { exhibit: (p) => openPack(app, p), leave }); } catch (e) { console.warn('The 3D museum could not open', e); app.world = null; } }
  app.go('hall');
  return leave;
}
