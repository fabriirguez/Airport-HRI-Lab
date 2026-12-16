import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { PassengerGate } from './apps/passenger/PassengerApp.tsx';
import { ResearcherApp } from './apps/researcher/ResearcherApp.tsx';
import { RobotConceptsApp } from './apps/concepts/RobotConceptsApp.tsx';
import { InspectApp } from './apps/inspect/InspectApp.tsx';
import { OperatorApp } from './apps/operator/OperatorApp.tsx';
import { ReplayApp } from './apps/replay/ReplayApp.tsx';
import './styles.css';
// Enhanced Edition development view (G.1 Hello Module), loaded only when asked for: the default pages do not import it.
const HelloModuleApp = lazy(() => import('./apps/enhanced/HelloModuleApp.tsx').then((m) => ({ default: m.HelloModuleApp })));
// Enhanced G.2 architectural pilot (development view, ?view=enhanced-pilot), loaded the same way
const PilotApp = lazy(() => import('./apps/enhanced/PilotApp.tsx').then((m) => ({ default: m.PilotApp })));
// Enhanced G.1: graphics profile of the page (apps/shared/graphicsProfile.tsx), loaded dynamically like the view above, so the
// static imports of main.tsx stay those of the Academic Edition (docs/ARCHITECTURE.md, layer check of verify-architecture).
const GraphicsProfileNotice = lazy(() => import('./apps/shared/graphicsProfile.tsx').then((m) => ({ default: m.GraphicsProfileNotice })));
const view = new URLSearchParams(location.search).get('view');
document.title = view === 'researcher' ? 'Airport HRI Lab · Investigador' : view === 'robot-concepts' ? 'Airport HRI Lab · Propuestas de robot' : view === 'inspect' ? 'Airport HRI Lab · Inspección de estados' : view === 'operator' ? 'Airport HRI Lab · Operador C09' : view === 'replay' ? 'Airport HRI Lab · Reproducción de sesiones' : view === 'enhanced-hello' ? 'Airport HRI Lab · Enhanced · Hello Module' : view === 'enhanced-pilot' ? 'Airport HRI Lab · Enhanced · Piloto' : 'Airport HRI Lab · Pasajero';
createRoot(document.getElementById('root')!).render(<StrictMode>{view === 'researcher' ? <ResearcherApp /> : view === 'robot-concepts' ? <RobotConceptsApp /> : view === 'inspect' ? <InspectApp /> : view === 'operator' ? <OperatorApp /> : view === 'replay' ? <ReplayApp /> : view === 'enhanced-hello' ? <Suspense fallback={null}><HelloModuleApp /></Suspense> : view === 'enhanced-pilot' ? <Suspense fallback={null}><PilotApp /></Suspense> : <PassengerGate />}<Suspense fallback={null}><GraphicsProfileNotice /></Suspense></StrictMode>);
