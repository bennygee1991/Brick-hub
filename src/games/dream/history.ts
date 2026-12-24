/** Undo for Dream House (no Three.js): what a room was like before each change. */
import type { DreamSave, Room } from './house';

export const UNDO_STEPS = 20;
interface Snapshot { room: number; data: Room }

export interface History {
  /** Call before a change to this room. */
  push(save: DreamSave, room: number): void;
  /** The change didn't happen after all (a piece put straight back on the tray). */
  drop(): void;
  /** Puts back the last change and says which room it was in, or null if there is nothing to undo. */
  undo(save: DreamSave): number | null;
  readonly size: number;
}

export function history(): History {
  const stack: Snapshot[] = [];
  return {
    push(save, room) { stack.push({ room, data: structuredClone(save.rooms[room]) }); if (stack.length > UNDO_STEPS) stack.shift(); },
    drop() { stack.pop(); },
    undo(save) {
      const s = stack.pop();
      if (!s) return null;
      save.rooms[s.room] = s.data;
      return s.room;
    },
    get size() { return stack.length; },
  };
}
