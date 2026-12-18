/**
 * The other children in a 3D scene when playing together: one character (or
 * car, or ship) each, with a name tag, gliding smoothly to where their tablet
 * says they are. Used by Brick Town, Turbo Town and Comet Couriers.
 */
import * as THREE from 'three';
import { here, onPos, onRoster, type Peer, type PeerPos } from './together';
import { playerTag } from '../hub/signs';
import { avatarIcon } from '../ui/avatarIcon';
import type { AnimalId } from './types';

export interface PeerModel {
  group: THREE.Object3D;
  /** Called each frame with how fast they are going (0 to 1). */
  update?(dt: number, t: number, speed: number): void;
  dispose?(): void;
}

interface Shown { peer: Peer; model: PeerModel; tag: THREE.Sprite; at: THREE.Vector3; to: THREE.Vector3; h: number; toH: number; s: number; seen: number; fresh: boolean }

export interface PeersInScene {
  update(dt: number, t: number): void;
  /** The others shown now, with where they are (for minimaps and "is here" lines). */
  list(): { peer: Peer; x: number; z: number; h: number }[];
  dispose(): void;
}

export function peersInScene(scene: THREE.Object3D, o: {
  build(peer: Peer): PeerModel;
  /** Height of the name tag above their position. */
  tagY: number;
  /** Bigger tags where the camera is far away (space). */
  tagScale?: number;
  /** Someone arrived or left. */
  onArrive?(peer: Peer): void;
  onLeave?(peer: Peer): void;
}): PeersInScene {
  const shown = new Map<string, Shown>();
  const sync = () => {
    const now = here();
    for (const [sid, s] of shown) if (!now.some((p) => p.sid === sid)) { remove(sid); o.onLeave?.(s.peer); }
    for (const p of now) {
      const was = shown.get(p.sid);
      // Changed their character (new outfit, new animal): build them again
      if (was && (was.peer.animal !== p.animal || was.peer.colour !== p.colour || was.peer.look !== p.look || was.peer.name !== p.name)) {
        const keep = { at: was.at.clone(), h: was.h, fresh: was.fresh };
        remove(p.sid);
        add(p);
        const s = shown.get(p.sid)!;
        if (!keep.fresh) { s.at.copy(keep.at); s.to.copy(keep.at); s.h = s.toH = keep.h; s.fresh = false; s.seen = performance.now(); s.model.group.visible = s.tag.visible = true; }
        continue;
      }
      if (was) continue;
      add(p);
      o.onArrive?.(p);
    }
  };
  function add(p: Peer) {
    const model = o.build(p);
    model.group.visible = false; // until we know where they are
    model.group.userData.live = true; // always moving: never merged into the scenery
    const tag = playerTag(avatarIcon(p.animal as AnimalId, p.colour), p.name, p.colour);
    tag.visible = false;
    tag.userData.live = true;
    if (o.tagScale) tag.scale.multiplyScalar(o.tagScale);
    scene.add(model.group, tag);
    shown.set(p.sid, { peer: p, model, tag, at: new THREE.Vector3(), to: new THREE.Vector3(), h: 0, toH: 0, s: 0, seen: 0, fresh: true });
  }
  function remove(sid: string) {
    const s = shown.get(sid);
    if (!s) return;
    s.model.group.removeFromParent(); s.tag.removeFromParent();
    s.model.dispose?.();
    (s.tag.material as THREE.SpriteMaterial).map?.dispose(); (s.tag.material as THREE.SpriteMaterial).dispose();
    shown.delete(sid);
  }
  const offRoster = onRoster(sync);
  const offPos = onPos((sid: string, p: PeerPos) => {
    const s = shown.get(sid);
    if (!s) return;
    s.to.set(p.x, p.y, p.z); s.toH = p.h; s.s = p.s; s.seen = performance.now();
    if (s.fresh) { s.at.copy(s.to); s.h = s.toH; s.fresh = false; s.model.group.visible = true; s.tag.visible = true; }
  });
  sync();
  return {
    update(dt, t) {
      const k = Math.min(1, dt * 10);
      for (const s of shown.values()) {
        if (s.fresh) continue;
        // A tablet that has gone quiet for a while: stand still
        const quiet = performance.now() - s.seen > 1500;
        s.at.lerp(s.to, k);
        let dh = s.toH - s.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh));
        s.h += dh * k;
        s.model.group.position.copy(s.at);
        s.model.group.rotation.y = s.h;
        s.model.update?.(dt, t, quiet ? 0 : Math.min(1, Math.abs(s.s)));
        s.tag.position.set(s.at.x, s.at.y + o.tagY, s.at.z);
      }
    },
    list: () => [...shown.values()].filter((s) => !s.fresh).map((s) => ({ peer: s.peer, x: s.at.x, z: s.at.z, h: s.h })),
    dispose() { offRoster(); offPos(); for (const sid of [...shown.keys()]) remove(sid); },
  };
}
