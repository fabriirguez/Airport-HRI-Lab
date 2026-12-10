// Copy of the robot screen (own academic design, Spanish). Neutral wording: no success/failure feedback (D-018).
import type { KioskScreen } from '../../sim/mission/mission.ts';
export const KIOSK_TITLE: Record<KioskScreen, string> = {
  welcome: 'Hola. Puedo acompañarte a tu mostrador.',
  choose: '¿A qué mostrador vas?',
  confirm: '¿Te acompaño a este mostrador?',
  guiding: 'Sígueme.',
  paused: 'Me he detenido.',
  arrived: 'Te espero aquí.',
  follow_wait: 'Te espero aquí.', // block 7: the passenger fell behind (adaptive following)
  wizard_reply: '', // block 9 (C09): the title is the scripted response the operator presented
};
/** Titles that depend on what is being chosen (D-028): a counter, a flight (→ its counters' queue) or an individual desk. */
export const CHOOSE_TITLE: Record<'counter' | 'flight' | 'desk', string> = { counter: KIOSK_TITLE.choose, flight: '¿Qué vuelo facturas?', desk: KIOSK_TITLE.choose };
export const CONFIRM_TITLE: Record<'counter' | 'flight' | 'desk', string> = { counter: KIOSK_TITLE.confirm, flight: '¿Te acompaño a la cola de tus mostradores?', desk: KIOSK_TITLE.confirm };
export const counterLabel = (id: string | null): string => (id ? `Mostrador ${id.replace('CK-', '')}` : '');

export interface DestinationInfo { counterId: string; kind?: 'counter' | 'flight' | 'desk'; label: Record<string, string>; place: Record<string, string>; short: string }
/** Label of a destination id from the snapshot's destinations ('label' = what was chosen, 'place' = where the robot guides). */
export function labelOf(dests: readonly DestinationInfo[] | undefined, id: string | null, field: 'label' | 'place' = 'label'): string {
  if (!id) return '';
  const d = dests?.find((x) => x.counterId === id);
  if (d) return d[field]['es'] ?? d[field]['en'] ?? '';
  if (id.startsWith('DESK-')) return `Mostrador ${id.slice(5)}`;
  return counterLabel(id);
}
/** Place with its article for the researcher notice: "al Mostrador A", "al bloque de mostradores 850–853 (Isla R3)". */
export function placeForNotice(dests: readonly DestinationInfo[] | undefined, id: string | null): string {
  const d = id ? dests?.find((x) => x.counterId === id) : undefined;
  if (!d || d.kind === 'counter' || !d.kind) return labelOf(dests, id, 'place');
  const place = d.place['es'] ?? '';
  const [range, island] = place.split(' · ');
  return d.kind === 'flight' ? `bloque de ${range!.toLowerCase()}${island ? ` (${island})` : ''}` : `${range!.charAt(0).toLowerCase()}${range!.slice(1)}${island ? ` (${island})` : ''}`;
}
/** Notice of a second passenger window (only one window runs the session). Shared with the state catalogue (block 8). */
export const BUSY_NOTICE = {
  title: 'Ya hay una ventana de pasajero abierta',
  text: 'Solo una ventana puede ejecutar la sesión del pasajero. Usa la ventana existente o ciérrala y pulsa «Reintentar».',
  button: 'Reintentar',
} as const;
