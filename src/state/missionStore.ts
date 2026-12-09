// UI-facing state (throttled snapshot). The simulation instance lives in the passenger tab; React overlays read this store.
import { create } from 'zustand';
import type { Snapshot } from '../sim/mission/mission.ts';
import type { SimEvent } from '../sim/events/eventLog.ts';
/** 'robotScreen' = close-up of the robot's front screen, only in the inspection view (block 8) */
export type PassengerCamera = 'firstPerson' | 'observeRobot' | 'robotScreen';
interface MissionUi { snap: Snapshot | null; events: SimEvent[]; camera: PassengerCamera; setSnap: (s: Snapshot) => void; addEvents: (e: SimEvent[]) => void; setCamera: (c: PassengerCamera) => void; reset: () => void }
export const useMissionUi = create<MissionUi>((set) => ({
  snap: null, events: [], camera: 'firstPerson',
  setSnap: (snap) => set({ snap }),
  addEvents: (e) => set((s) => ({ events: [...s.events, ...e].slice(-400) })),
  setCamera: (camera) => set({ camera }),
  reset: () => set({ events: [] }),
}));
