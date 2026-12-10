// Generates docs/STATE_CATALOGUE.md from the state catalogue (block 8, F2-3). Run through vitest, which resolves the JSON
// data imports: `npm run catalogue` writes the file; tests/unit/stateCatalogue.test.ts fails if the file is out of date.
import { CATALOGUE, buildEntry, boardReadable, type CatalogueEntry } from '../../src/apps/inspect/stateCatalogue.ts';
import { ROBOT_STATES, KIOSK_SCREENS, type Snapshot } from '../../src/sim/mission/mission.ts';
import { kioskModel, kioskAnnouncement, type KioskModel } from '../../src/apps/shared/kioskModel.ts';
import { robotLookFor, type RobotLook } from '../../src/apps/shared/robotLook.ts';
import { BUSY_NOTICE } from '../../src/apps/shared/kioskCopy.ts';
import { C09_SCRIPT } from '../../src/data/mission.ts';
import { buildConceptB } from '../../src/scene/robot/concepts/conceptB.ts';
import { named } from '../../src/scene/robot/concepts/common.ts';

export interface ScreenText { title: string; big: string | null; sub: string | null; buttons: string[] }
export interface EntryView { entry: CatalogueEntry; snap: Snapshot | null; panel: KioskModel | null; look: RobotLook | null; front: ScreenText | null; rear: ScreenText | null; errors: string[]; boardReadable: boolean | null }

/** Robot B's front and rear screens for a look, read from the meshes exactly as the 3D view sets them. */
export function robotScreens(look: RobotLook): { front: ScreenText; rear: ScreenText } {
  const robot = buildConceptB();
  robot.setState(look.state, look.destination, look.choices, { confirming: look.confirming, confirmingPlace: look.confirmingPlace, place: look.place, chooseTitle: look.chooseTitle, confirmTitle: look.confirmTitle, route: look.route, recovered: look.recovered, oral: look.oral });
  const read = (name: string) => named(robot.group, name).userData['screen'] as ScreenText;
  return { front: read('frontScreen'), rear: read('rearDisplay') };
}

export function viewOf(entry: CatalogueEntry): EntryView {
  if (entry.ui?.gate) return { entry, snap: null, panel: null, look: null, front: null, rear: null, errors: [], boardReadable: null };
  const sim = buildEntry(entry), snap = sim.snapshot(), look = robotLookFor(snap), { front, rear } = robotScreens(look);
  const errors = sim.events().filter((e) => e.type === 'participant.error').map((e) => String(e.data['kind']));
  return { entry, snap, panel: kioskModel(snap), look, front, rear, errors, boardReadable: entry.ui?.board ? boardReadable(sim) : null };
}

const SCEN = { ab: 'A/B', facturacion: 'Facturación' } as const;
const cond = (e: CatalogueEntry) => `${SCEN[e.scenario]} · seguimiento ${e.following === 'fixed' ? 'fijo' : 'adaptativo'} · colisiones ${e.collisions === 'off' ? 'desactivadas' : 'activadas'}${e.control === 'wizard' ? ' · Mago de Oz (C09): petición oral, respuesta escrita' : ''}`;
const code = (s: string | null | undefined) => (s ? `\`${s}\`` : '—');
const screenLine = (t: ScreenText | null) => !t ? '—' : [t.title, t.big ? `**${t.big}**` : null, t.sub, t.buttons.length ? `botones: ${t.buttons.map((b) => `«${b}»`).join(', ')}` : null].filter(Boolean).join(' · ');
const esc = (s: string) => s.replace(/\|/g, '\\|');

export function catalogueMarkdown(): string {
  const views = CATALOGUE.map(viewOf);
  const out: string[] = [];
  out.push('# Catálogo de estados', '');
  out.push('> **Archivo generado** desde `src/apps/inspect/stateCatalogue.ts` con `npm run catalogue`. No se edita a mano: `tests/unit/stateCatalogue.test.ts` falla si no coincide con el código.', '');
  out.push('Cada estado se construye con la misión real (acciones públicas y pasos fijos de 50 ms), con el pasajero donde estaría un participante. Los textos son los que muestran el panel del pasajero y las pantallas del robot B en ese estado. Bloque 8 (F2-2, F2-3, R10, C01).', '');
  out.push('**Acceso directo:** `?view=inspect` abre el índice y `?view=inspect&state=ST-07` abre un estado. La vista de inspección no registra datos de participantes, no se comunica con la vista del investigador y sus botones no actúan.', '');
  out.push('## Cobertura', '');
  out.push('| Estado del robot | Fichas |', '|---|---|');
  for (const r of ROBOT_STATES) out.push(`| \`${r}\` | ${views.filter((v) => v.snap?.robot.state === r).map((v) => v.entry.id).join(', ')} |`);
  out.push('', '| Pantalla del panel | Fichas |', '|---|---|');
  for (const k of KIOSK_SCREENS) out.push(`| \`${k}\` | ${views.filter((v) => v.panel?.view === k).map((v) => v.entry.id).join(', ')} |`);
  for (const k of ['out_of_range', 'success', 'standby'] as const) out.push(`| \`${k}\` (no es pantalla de la máquina de estados) | ${views.filter((v) => v.panel?.view === k).map((v) => v.entry.id).join(', ')} |`);
  out.push('', '## Índice', '');
  out.push('| Ficha | Estado | Grupo | Escenario y condiciones | Robot | Panel |', '|---|---|---|---|---|---|');
  for (const v of views) out.push(`| ${v.entry.id} | ${esc(v.entry.name)} | ${v.entry.group} | ${cond(v.entry)} | ${code(v.snap?.robot.state)} | ${code(v.panel?.view)} |`);
  out.push('', '## Fichas', '');
  for (const v of views) {
    const e = v.entry;
    out.push(`### ${e.id} · ${e.name}`, '');
    out.push(`- **Grupo:** ${e.group}. **Escenario y condiciones:** ${cond(e)}.`);
    out.push(`- **Cómo se llega:** ${e.reach}`);
    out.push(`- **Inspección:** \`?view=inspect&state=${e.id}\``);
    if (e.ui?.gate) {
      out.push(`- **Vista del pasajero:** sustituida por el aviso «${BUSY_NOTICE.title}». ${BUSY_NOTICE.text} Botón «${BUSY_NOTICE.button}».`, '');
      continue;
    }
    const s = v.snap!, p = v.panel!;
    out.push(`- **Robot:** estado \`${s.robot.state}\`; aspecto \`${v.look!.state}\`${v.look!.route ? ` con la ruta activa \`${v.look!.route.state}\` en la trasera` : ''}. **Intento:** \`${s.attempt.status}\`${s.attempt.outcome ? ` (\`${s.attempt.outcome}\`)` : ''}, errores ${s.attempt.errors}.`);
    if (e.following === 'adaptive') out.push(`- **Seguimiento:** «Reanudar» ${s.follow.recovered ? 'habilitado' : 'no habilitado'}; distancia al robot ${s.distances.robotToPassenger.toFixed(1)} m.`);
    if (v.errors.length) out.push(`- **Errores registrados:** ${v.errors.map((k) => `\`${k}\``).join(', ')} (solo en los datos y en la vista del investigador).`);
    out.push(`- **Panel del pasajero** (\`${p.view}\`): título «${p.title || '(sin título)'}»${p.lines.length ? `; texto: ${p.lines.map((l) => `«${l.text}»`).join(', ')}` : ''}${p.buttons.length ? `; botones: ${p.buttons.map((b) => `«${b.label}»${b.primary ? ' (principal)' : ''}`).join(', ')}` : '; sin botones'}.`);
    out.push(`- **Anuncio para lectores de pantalla** (región de estado del panel): «${kioskAnnouncement(p)}».`);
    out.push(`- **Pantalla frontal del robot:** ${screenLine(v.front)}.`);
    out.push(`- **Pantalla trasera del robot:** ${screenLine(v.rear)}.`);
    if (e.ui?.debrief) out.push(`- **Explicación final** (C09, propuesta pendiente de aprobación): «${C09_SCRIPT.debrief.title['es']}». ${C09_SCRIPT.debrief.text['es']}`);
    if (e.control === 'wizard' && s.wizard) out.push(`- **Operador:** turno ${s.wizard.turn}${s.wizard.category ? `, última clasificación \`${s.wizard.category}\`` : ''}${s.wizard.reply ? `, respuesta presentada \`${s.wizard.reply.responseId}\`` : ''}. Solo lo ven el operador y el investigador.`);
    if (v.boardReadable !== null) out.push(`- **Panel de facturación:** abierto; ${v.boardReadable ? 'legible (tabla de vuelos)' : 'demasiado lejos: «Acércate al panel de facturación de la entrada para leerlo.»'}.`);
    out.push('');
  }
  out.push('## Estados del robot sin depender del color', '');
  out.push('Cada aspecto del robot se distingue por su texto, no solo por el color de la banda o de la pantalla (WCAG 1.4.1, revisión acotada del bloque 8). La prueba del catálogo comprueba que los pares de títulos no se repiten entre aspectos.', '');
  out.push('| Aspecto | Título frontal | Título trasero | Fichas |', '|---|---|---|---|');
  const looks = new Map<string, { front: string; rear: string; ids: string[] }>();
  for (const v of views) if (v.look) {
    const k = v.look.route ? `${v.look.state} + ruta ${v.look.route.state}` : v.look.state;
    const cur = looks.get(k) ?? { front: v.front!.title, rear: v.rear!.title, ids: [] }; cur.ids.push(v.entry.id); looks.set(k, cur);
  }
  for (const [k, l] of looks) out.push(`| \`${k}\` | ${esc(l.front)} | ${esc(l.rear)} | ${l.ids.join(', ')} |`);
  out.push('');
  return out.join('\n');
}
