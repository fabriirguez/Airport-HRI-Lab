// What the passenger panel of the robot ("Pantalla del robot") shows for a snapshot: title, lines and buttons, in order.
// Pure and shared by the kiosk component and the state catalogue (block 8, F2-3), so the catalogue lists exactly the
// texts and buttons the participant sees. Neutral wording: no success/failure feedback for a wrong choice (D-018).
import type { Snapshot, KioskScreen } from '../../sim/mission/mission.ts';
import { KIOSK_TITLE, CHOOSE_TITLE, CONFIRM_TITLE, labelOf } from './kioskCopy.ts';

export type KioskAction = 'openDestinations' | 'selectDestination' | 'requestGuide' | 'stopRobot' | 'resumeRobot';
/** `announce: false` = rendered after the status region and left out of it (the remaining distance changes every 100 ms);
 *  only the last line of a screen may be `false`, so the visual order does not change */
export interface KioskLine { text: string; style: 'big' | 'place' | 'muted' | 'plain'; testid?: string; announce?: boolean }
export interface KioskButton { label: string; action: KioskAction; arg?: string; primary?: boolean; testid?: string }
/** `view` = what the panel is showing: a kiosk screen, or a panel state that is not a screen of the robot's FSM. */
export type KioskView = KioskScreen | 'success' | 'standby' | 'out_of_range';
export interface KioskModel { view: KioskView; title: string; lines: KioskLine[]; buttons: KioskButton[]; layout: 'none' | 'single' | 'list' | 'row' }

export function kioskModel(snap: Snapshot): KioskModel {
  const a = snap.attempt, sel = a.selectedCounterId, req = a.guideRequestedFor;
  const L = (id: string | null, field: 'label' | 'place' = 'label') => labelOf(snap.destinations, id, field);
  const placeShort = (id: string | null) => L(id, 'place').split(' · ')[0] ?? '';
  const kindOf = (id: string | null) => snap.destinations.find((d) => d.counterId === id)?.kind ?? 'counter';
  const chooseKind = snap.destinations.some((d) => d.kind === 'flight') ? 'flight' : 'counter';
  const success = a.status === 'closed' && (a.outcome === 'success_independent' || a.outcome === 'success_assisted');
  const change = (label: string): KioskButton => ({ label, action: 'openDestinations' });
  // the title follows the screen even when the passenger is out of range (as before block 8)
  // block 9 (C09): a reply the operator presented is the title of its screen (also the list after «Puedes elegir…»)
  const reply = snap.wizard?.reply ?? null;
  const screenTitle = (k: KioskScreen): string => k === 'wizard_reply' ? (reply?.text ?? '') : k === 'choose' && reply?.screen === 'choose' ? reply.text : k === 'arrived' ? `${placeShort(req)} · Te espero aquí` : k === 'choose' ? CHOOSE_TITLE[chooseKind] : k === 'confirm' ? CONFIRM_TITLE[kindOf(sel)] : KIOSK_TITLE[k];
  if (success) return { view: 'success', title: 'Has llegado ✓', lines: [{ text: L(req, 'place'), style: 'big', testid: 'kiosk-success' }], buttons: [], layout: 'none' };
  if (a.status !== 'open') return { view: 'standby', title: '', lines: [{ text: 'Pantalla en espera.', style: 'muted' }], buttons: [], layout: 'none' };
  if (!snap.canUseKiosk) return { view: 'out_of_range', title: screenTitle(snap.kiosk), lines: [{ text: 'Acércate al robot para usar su pantalla.', style: 'muted', testid: 'kiosk-out-of-range' }], buttons: [], layout: 'none' };
  const k = snap.kiosk;
  switch (k) {
    case 'welcome':
      // C09: the request is ORAL — no «Pedir ayuda» button (the channel fixed by Work: oral request, written response)
      if (snap.control.mode === 'wizard') return { view: k, title: KIOSK_TITLE.welcome, lines: [], buttons: [], layout: 'none' };
      return { view: k, title: KIOSK_TITLE.welcome, lines: [], buttons: [{ label: 'Pedir ayuda', action: 'openDestinations', primary: true }], layout: 'single' };
    case 'wizard_reply':
      return { view: k, title: screenTitle(k), lines: [], buttons: [], layout: 'none' };
    case 'choose':
      return { view: k, title: screenTitle(k), lines: [], buttons: snap.destinations.map((d) => ({ label: d.label['es'] ?? d.counterId, action: 'selectDestination', arg: d.counterId, testid: 'kiosk-choice' })), layout: 'list' };
    case 'confirm': {
      const lines: KioskLine[] = [{ text: L(sel), style: 'big' }];
      if (L(sel, 'place') !== L(sel)) lines.push({ text: L(sel, 'place'), style: 'place', testid: 'kiosk-place' });
      return { view: k, title: screenTitle(k), lines, buttons: [{ label: 'Guíame', action: 'requestGuide', primary: true }, change('Cambiar')], layout: 'row' };
    }
    case 'guiding':
      return {
        view: k, title: KIOSK_TITLE.guiding, layout: 'single', buttons: [{ label: 'Detener', action: 'stopRobot' }],
        lines: [{ text: L(req, 'place'), style: 'big' }, snap.robot.state === 'blocked'
          ? { text: 'Hay alguien delante: me detengo hasta que quede libre.', style: 'plain', testid: 'kiosk-blocked' }
          : { text: `Quedan ${snap.robot.remaining.toFixed(0)} m`, style: 'plain', announce: false }],
      };
    case 'paused':
      return { view: k, title: KIOSK_TITLE.paused, lines: [], buttons: [{ label: 'Reanudar', action: 'resumeRobot', primary: true }, change('Cambiar destino')], layout: 'row' };
    case 'arrived':
      return { view: k, title: screenTitle(k), lines: [{ text: L(req, 'place'), style: 'big' }], buttons: [change('Elegir otro mostrador')], layout: 'single' };
    case 'follow_wait':
      return snap.follow.recovered
        ? { view: k, title: KIOSK_TITLE.follow_wait, lines: [{ text: 'Ya estás cerca. Pulsa «Reanudar» para seguir.', style: 'plain', testid: 'follow-wait-text' }], buttons: [{ label: 'Reanudar', action: 'resumeRobot', primary: true }, change('Cambiar destino')], layout: 'row' }
        : { view: k, title: KIOSK_TITLE.follow_wait, lines: [{ text: 'Te has quedado atrás. Acércate para continuar.', style: 'plain', testid: 'follow-wait-text' }], buttons: [change('Cambiar destino')], layout: 'row' };
  }
}
/** What a screen reader announces when the panel changes (block 8, review of 9266fc0): the title and the screen's message.
 *  It changes when «Reanudar» becomes available or is withdrawn, although the title stays «Te espero aquí.». */
export const kioskAnnouncement = (m: KioskModel): string => [m.title, ...m.lines.filter((l) => l.announce !== false).map((l) => l.text)].filter(Boolean).join(' ');
/** Stable key of what the panel offers: focus is moved only when it changes (not on every distance update). */
export const kioskFocusKey = (m: KioskModel): string => `${m.view}|${m.buttons.map((b) => `${b.action}:${b.arg ?? ''}`).join(',')}`;

/** Runs a panel button on the mission (the passenger app; the inspection view does not act). */
export function runKioskAction(sim: { openDestinations(): boolean; selectDestination(id: string): boolean; requestGuide(): boolean; stopRobot(): boolean; resumeRobot(): boolean }, b: KioskButton): boolean {
  switch (b.action) {
    case 'openDestinations': return sim.openDestinations();
    case 'selectDestination': return sim.selectDestination(b.arg!);
    case 'requestGuide': return sim.requestGuide();
    case 'stopRobot': return sim.stopRobot();
    case 'resumeRobot': return sim.resumeRobot();
  }
}
