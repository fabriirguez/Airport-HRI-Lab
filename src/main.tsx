import { StrictMode, lazy, Suspense } from 'react';
import { createRoot } from 'react-dom/client';
import { PassengerGate } from './apps/passenger/PassengerApp.tsx';
import { ResearcherApp } from './apps/researcher/ResearcherApp.tsx';
import { RobotConceptsApp } from './apps/concepts/RobotConceptsApp.tsx';
import { InspectApp } from './apps/inspect/InspectApp.tsx';
import { OperatorApp } from './apps/operator/OperatorApp.tsx';
import { ReplayApp } from './apps/replay/ReplayApp.tsx';
import { selectProfile, profileNotice } from './scene/enhanced/profiles.ts';
import './styles.css';
// Enhanced Edition development view (G.1 Hello Module), loaded only when asked for: the default pages do not import it.
const HelloModuleApp = lazy(() => import('./apps/enhanced/HelloModuleApp.tsx').then((m) => ({ default: m.HelloModuleApp })));
const view = new URLSearchParams(location.search).get('view');
// Enhanced G.1: graphics profile chosen once per page (URL ?gfx=, else build configuration VITE_HRI_GFX, else legacy) and
// read-only for the page's lifetime. The default (legacy) renders exactly the Academic Edition; no notice is shown.
const graphics = selectProfile(location.search, (import.meta as unknown as { env?: Record<string, string | undefined> }).env?.['VITE_HRI_GFX']);
(window as unknown as { __hriGraphics?: unknown }).__hriGraphics = Object.freeze({ id: graphics.profile.id, version: graphics.profile.version, status: graphics.profile.status, source: graphics.source, implemented: graphics.implemented, rejected: graphics.rejected });
const notice = profileNotice(graphics);
document.title = view === 'researcher' ? 'Airport HRI Lab · Investigador' : view === 'robot-concepts' ? 'Airport HRI Lab · Propuestas de robot' : view === 'inspect' ? 'Airport HRI Lab · Inspección de estados' : view === 'operator' ? 'Airport HRI Lab · Operador C09' : view === 'replay' ? 'Airport HRI Lab · Reproducción de sesiones' : view === 'enhanced-hello' ? 'Airport HRI Lab · Enhanced · Hello Module' : 'Airport HRI Lab · Pasajero';
createRoot(document.getElementById('root')!).render(<StrictMode>{view === 'researcher' ? <ResearcherApp /> : view === 'robot-concepts' ? <RobotConceptsApp /> : view === 'inspect' ? <InspectApp /> : view === 'operator' ? <OperatorApp /> : view === 'replay' ? <ReplayApp /> : view === 'enhanced-hello' ? <Suspense fallback={null}><HelloModuleApp /></Suspense> : <PassengerGate />}{notice && <div className="gfx-notice" role="status" data-testid="graphics-profile-notice">{notice}</div>}</StrictMode>);
