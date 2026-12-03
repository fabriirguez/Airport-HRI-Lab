// Copy of the robot screen (own academic design, Spanish). Neutral wording: no success/failure feedback (D-018).
import type { KioskScreen } from '../../sim/mission/mission.ts';
export const KIOSK_TITLE: Record<KioskScreen, string> = {
  welcome: 'Hola. Puedo acompañarte a tu mostrador.',
  choose: '¿A qué mostrador vas?',
  confirm: '¿Te acompaño a este mostrador?',
  guiding: 'Sígueme.',
  paused: 'Me he detenido.',
  arrived: 'Te espero aquí.',
};
export const counterLabel = (id: string | null): string => (id ? `Mostrador ${id.replace('CK-', '')}` : '');
