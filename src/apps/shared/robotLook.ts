// Maps the mission snapshot to the look of the integrated robot B (D-025). Pure and unit-tested.
// Key distinction: 'waiting' = the ROBOT arrived and waits ("Mostrador A · Te espero aquí");
//                  'arrived' = the PASSENGER succeeded (3 s in the right zone after asking for that counter, D-019).
// Rectification: while the panel is choosing or confirming, the FRONT screen follows the panel ('help', with the short id
// being confirmed) and the rest of the robot keeps signalling the ACTIVE route (paused / waiting) until «Guíame».
// Destinations (D-028): `destination` is the short id for the banner (letter, airline code or desk number); `place` is
// where the robot guides to, as shown on its screens; `choices` are the labels offered on the help screen.
import type { Snapshot } from '../../sim/mission/mission.ts';
import type { ConceptState, LookDetail } from '../../scene/robot/concepts/common.ts';
import { CHOOSE_TITLE, CONFIRM_TITLE, labelOf, type DestinationInfo } from './kioskCopy.ts';
export interface RobotLook { state: ConceptState; destination: string; choices: string[]; confirming: string | null; route: LookDetail['route']; place: string; confirmingPlace: string | null; chooseTitle: string; confirmTitle: string; recovered?: boolean; /** block 9: C09 oral request — the idle screen offers no button */ oral?: boolean }
const shortOf = (dests: readonly DestinationInfo[], id: string | null | undefined) => (id ? (dests.find((d) => d.counterId === id)?.short ?? id.replace('CK-', '').replace('DESK-', '')) : '');
/** Place as the robot's screens show it: "Mostrador A", "Mostradores 850–853", "Mostrador 839" (the island goes on the signs). */
const placeOf = (dests: readonly DestinationInfo[], id: string | null | undefined) => (labelOf(dests, id ?? null, 'place').split(' · ')[0] ?? '');
export function robotLookFor(s: Snapshot): RobotLook {
  const a = s.attempt, dests = s.destinations;
  const activeId = a.guideRequestedFor ?? a.selectedCounterId ?? a.targetCounterId;
  const destination = shortOf(dests, activeId) || 'A';
  const choices = dests.map((d) => d.label['es'] ?? d.label['en'] ?? d.counterId);
  const kindOf = (id: string | null | undefined) => dests.find((d) => d.counterId === id)?.kind ?? 'counter';
  const chooseKind = dests.some((d) => d.kind === 'flight') ? 'flight' : 'counter';
  const look = (state: ConceptState, extra: Partial<RobotLook> = {}): RobotLook => ({
    state, destination, choices, confirming: null, route: null, place: placeOf(dests, activeId), confirmingPlace: null,
    chooseTitle: CHOOSE_TITLE[chooseKind], confirmTitle: CONFIRM_TITLE[kindOf(a.selectedCounterId)], ...(s.control.mode === 'wizard' ? { oral: true } : {}), ...extra,
  });
  // block 9 (C09): the front screen shows the scripted reply the operator presented (as the panel does)
  const reply = s.wizard?.reply ?? null;
  if (a.status === 'open' && s.kiosk === 'wizard_reply' && reply) return look('help', { chooseTitle: reply.text, choices: [] });
  if (a.status === 'closed') return look(a.outcome === 'success_independent' || a.outcome === 'success_assisted' ? 'arrived' : 'idle');
  if (s.kiosk === 'choose' || s.kiosk === 'confirm') {
    const selected = shortOf(dests, a.selectedCounterId);
    const active = shortOf(dests, a.guideRequestedFor);
    const route = active && s.robot.state === 'arrived' ? { state: 'waiting' as const, destination: active, place: placeOf(dests, a.guideRequestedFor) }
      : active && s.robot.state === 'waiting_passenger' ? { state: 'follow_wait' as const, destination: active, place: placeOf(dests, a.guideRequestedFor) }
      : active && s.robot.state === 'paused' ? { state: 'paused' as const, destination: active, place: placeOf(dests, a.guideRequestedFor) } : null;
    return look('help', { ...(s.kiosk === 'choose' && reply?.screen === 'choose' ? { chooseTitle: reply.text } : {}), destination: selected || destination, confirming: s.kiosk === 'confirm' && selected ? selected : null, confirmingPlace: s.kiosk === 'confirm' && selected ? placeOf(dests, a.selectedCounterId) : null, route });
  }
  if (s.robot.state === 'arrived') return look('waiting');
  if (s.robot.state === 'guide') return look('guiding');
  if (s.robot.state === 'paused') return look('paused');
  if (s.robot.state === 'waiting_passenger') return look('follow_wait', { recovered: s.follow.recovered });
  if (s.robot.state === 'blocked') return look('blocked');
  if (s.robot.state === 'interact') return look('help');
  return look('idle');
}
export const IDLE_LOOK: RobotLook = { state: 'idle', destination: 'A', choices: [], confirming: null, route: null, place: 'Mostrador A', confirmingPlace: null, chooseTitle: CHOOSE_TITLE.counter, confirmTitle: CONFIRM_TITLE.counter };
/** Stable key of a look (re-apply the robot's screens only when it changes). */
export const lookKey = (l: RobotLook) => `${l.state}|${l.recovered ? 'rec' : ''}|${l.oral ? 'oral' : ''}|${l.chooseTitle}|${l.destination}|${l.place}|${l.choices.join(',')}|${l.confirming ?? ''}|${l.confirmingPlace ?? ''}|${l.route ? `${l.route.state}:${l.route.destination}:${l.route.place ?? ''}` : ''}`;
