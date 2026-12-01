import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { PassengerGate } from './apps/passenger/PassengerApp.tsx';
import { ResearcherApp } from './apps/researcher/ResearcherApp.tsx';
import './styles.css';
const view = new URLSearchParams(location.search).get('view');
document.title = view === 'researcher' ? 'Airport HRI Lab · Investigador' : 'Airport HRI Lab · Pasajero';
createRoot(document.getElementById('root')!).render(<StrictMode>{view === 'researcher' ? <ResearcherApp /> : <PassengerGate />}</StrictMode>);
