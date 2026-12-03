// Maps the mission snapshot to the look of the integrated robot B (D-025). Pure and unit-tested.
// Key distinction: 'waiting' = the ROBOT arrived and waits ("Mostrador A · Te espero aquí");
//                  'arrived' = the PASSENGER succeeded (3 s in the right zone after asking for that counter, D-019).
// Rectification: while the panel is choosing or confirming, the FRONT screen follows the panel ('help', with the letter
// being confirmed) and the rest of the robot keeps signalling the ACTIVE route (paused / waiting) until «Guíame».
import type { Snapshot } from '../../sim/mission/mission.ts';
import type { ConceptState, LookDetail } from '../../scene/robot/concepts/common.ts';
export interface RobotLook { state: ConceptState; destination: string; choices: string[]; confirming: string | null; route: LookDetail['route'] }
const letter = (id: string | null | undefined) => (id ? id.replace('CK-', '') : '');
export function robotLookFor(s: Snapshot): RobotLook {
  const a = s.attempt;
  const destination = letter(a.guideRequestedFor ?? a.selectedCounterId ?? a.targetCounterId) || 'A';
  const choices = s.destinations.map((d) => letter(d.counterId));
  const look = (state: ConceptState, extra: Partial<RobotLook> = {}): RobotLook => ({ state, destination, choices, confirming: null, route: null, ...extra });
  if (a.status === 'closed') return look(a.outcome === 'success_independent' || a.outcome === 'success_assisted' ? 'arrived' : 'idle');
  if (s.kiosk === 'choose' || s.kiosk === 'confirm') {
    const selected = letter(a.selectedCounterId);
    const active = letter(a.guideRequestedFor);
    const route = active && s.robot.state === 'arrived' ? { state: 'waiting' as const, destination: active }
      : active && s.robot.state === 'paused' ? { state: 'paused' as const, destination: active } : null;
    return look('help', { destination: selected || destination, confirming: s.kiosk === 'confirm' && selected ? selected : null, route });
  }
  if (s.robot.state === 'arrived') return look('waiting');
  if (s.robot.state === 'guide') return look('guiding');
  if (s.robot.state === 'paused') return look('paused');
  if (s.robot.state === 'interact') return look('help');
  return look('idle');
}
/** Stable key of a look (re-apply the robot's screens only when it changes). */
export const lookKey = (l: RobotLook) => `${l.state}|${l.destination}|${l.choices.join(',')}|${l.confirming ?? ''}|${l.route ? `${l.route.state}:${l.route.destination}` : ''}`;
