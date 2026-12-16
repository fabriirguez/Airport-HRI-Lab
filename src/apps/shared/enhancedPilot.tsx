// Enhanced G.2 · in-context pilot (Master Plan v1.0 §13.4): with ?enhanced=pilot (an explicit development parameter, never
// reachable otherwise) the passenger and researcher windows draw the pilot section of the kit instead of its v1.0 objects;
// the rest of the hall, the mission, navigation, signals and exports are the v1.0 ones. The scene code is loaded only then.
import { lazy, Suspense, type ComponentProps } from 'react';

export const ENHANCED_PILOT = typeof location !== 'undefined' && new URLSearchParams(location.search).get('enhanced') === 'pilot';
const PilotScene = lazy(() => import('../../scene/enhanced/pilotScene.tsx').then((m) => ({ default: m.PilotScene })));
export function EnhancedPilotScene(props: ComponentProps<typeof PilotScene>) {
  return <Suspense fallback={null}><PilotScene {...props} /></Suspense>;
}
