// Maps the mission snapshot to the look of the integrated robot B (D-025). Pure and unit-tested.
// Key distinction: 'waiting' = the ROBOT arrived and waits ("Mostrador A · Te espero aquí");
//                  'arrived' = the PASSENGER succeeded (3 s in the right zone after asking for that counter, D-019).
import type { Snapshot } from '../../sim/mission/mission.ts';
import type { ConceptState } from '../../scene/robot/concepts/common.ts';
export interface RobotLook { state: ConceptState; destination: string; choices: string[] }
const letter = (id: string | null | undefined) => (id ? id.replace('CK-', '') : '');
export function robotLookFor(s: Snapshot): RobotLook {
  const a = s.attempt;
  const destination = letter(a.guideRequestedFor ?? a.selectedCounterId ?? a.targetCounterId) || 'A';
  const choices = s.destinations.map((d) => letter(d.counterId));
  let state: ConceptState = 'idle';
  if (a.status === 'closed' && (a.outcome === 'success_independent' || a.outcome === 'success_assisted')) state = 'arrived';
  else if (a.status === 'closed') state = 'idle';
  else if (s.robot.state === 'arrived') state = 'waiting';
  else if (s.robot.state === 'guide') state = 'guiding';
  else if (s.robot.state === 'paused') state = 'paused';
  else if (s.kiosk === 'choose' || s.kiosk === 'confirm' || s.robot.state === 'interact') state = 'help';
  return { state, destination, choices };
}
