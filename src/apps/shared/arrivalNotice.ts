// Researcher notice for an OPEN attempt: explains, from the passenger's position, the last requested destination and the
// 3 s dwell, why the attempt is (not yet) a guided success. Pure function, unit-tested (Work review on 433d6d0).
import type { ArrivalState, AttemptStatus } from '../../sim/mission/mission.ts';
import { counterLabel } from './kioskCopy.ts';

export type ArrivalNoticeKind = 'robot_arrived_passenger_away' | 'dwelling' | 'in_target_zone_unguided' | 'in_wrong_zone';
export interface ArrivalNotice { kind: ArrivalNoticeKind; text: string }
const m1 = (v: number) => v.toFixed(1).replace('.', ',');
const s1 = (ms: number) => (ms / 1000).toFixed(1).replace('.', ',');

export function arrivalNotice(status: AttemptStatus, a: ArrivalState, labelOf: (id: string | null) => string = counterLabel): ArrivalNotice | null {
  if (status !== 'open') return null;
  const req = labelOf(a.requestedCounterId), target = labelOf(a.targetCounterId), required = s1(a.dwellRequiredMs);
  if (a.zoneCounterId) {
    const zone = labelOf(a.zoneCounterId);
    if (a.countsForSuccess) {
      return { kind: 'dwelling', text: `El pasajero está en la zona del ${zone} (destino pedido y objetivo). Lleva ${s1(a.dwellElapsedMs)} s de los ${required} s de espera; faltan ${s1(a.dwellRequiredMs - a.dwellElapsedMs)} s para cerrar el intento.` };
    }
    if (a.zoneCounterId === a.targetCounterId) {
      return { kind: 'in_target_zone_unguided', text: a.requestedCounterId
        ? `El pasajero está en la zona del ${zone}, que es el objetivo, pero el último destino pedido al robot es el ${req}: no cuenta como llegada guiada. El intento sigue abierto.`
        : `El pasajero está en la zona del ${zone}, que es el objetivo, pero no ha pedido guía al robot: no cuenta como llegada guiada. El intento sigue abierto.` };
    }
    return { kind: 'in_wrong_zone', text: `El pasajero está en la zona del ${zone}; el objetivo es el ${target}${a.requestedCounterId ? ` y el último destino pedido, el ${req}` : ''}. El intento sigue abierto.` };
  }
  if (a.robotArrived && a.requestedCounterId) {
    return { kind: 'robot_arrived_passenger_away', text: `El robot ha llegado al ${req}. El pasajero está a ${m1(a.distanceToRequestedZone ?? 0)} m de su zona de espera (necesita ${required} s dentro${a.requestedCounterId !== a.targetCounterId ? `; además, el objetivo es el ${target}` : ''}). El intento sigue abierto.` };
  }
  return null;
}
