// UI-facing state (throttled snapshot). The simulation instance lives in the passenger tab; React overlays read this store.
import { create } from 'zustand';
import type { Snapshot } from '../sim/mission/mission.ts';
import type { SimEvent } from '../sim/events/eventLog.ts';
export type PassengerCamera = 'firstPerson' | 'observeRobot';
interface MissionUi { snap: Snapshot | null; events: SimEvent[]; camera: PassengerCamera; setSnap: (s: Snapshot) => void; addEvents: (e: SimEvent[]) => void; setCamera: (c: PassengerCamera) => void; reset: () => void }
export const useMissionUi = create<MissionUi>((set) => ({
  snap: null, events: [], camera: 'firstPerson',
  setSnap: (snap) => set({ snap }),
  addEvents: (e) => set((s) => ({ events: [...s.events, ...e].slice(-400) })),
  setCamera: (camera) => set({ camera }),
  reset: () => set({ events: [] }),
}));
