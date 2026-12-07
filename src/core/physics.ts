/** Loads Rapier (physics) once, only when a game that needs it starts. */
import type RAPIER_NS from '@dimforge/rapier3d-compat';

export type Rapier = typeof RAPIER_NS;
let loading: Promise<Rapier> | null = null;

export function loadRapier(): Promise<Rapier> {
  loading ??= import('@dimforge/rapier3d-compat').then(async (m) => {
    const R = (m as any).default ?? m;
    await R.init();
    return R as Rapier;
  });
  return loading;
}
