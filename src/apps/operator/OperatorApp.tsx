// Operator view of C09 «Mago de Oz» (block 9, F3-1…F3-3, D-033): ANOTHER window (?view=operator), never shown to the
// participant. The operator hears the participant's oral request in the room (no speech recognition), marks the turn by
// hand, transcribes and classifies it, and presents ONLY responses of the closed script. Free text is for transcriptions
// and notes and never reaches the participant. Routing a destination shows the existing confirmation: «Guíame» stays the
// participant's action. Every step is validated by the passenger's simulation (session, attempt, turn, duplicates).
import { useEffect, useRef, useState } from 'react';
import { C09_SCRIPT } from '../../data/mission.ts';
import { openChannel, type ChannelMsg, type WizardOp } from '../shared/channel.ts';
import { bindingReducer, initialBinding, STALE_MS, type Binding } from '../shared/session.ts';
import { kioskModel } from '../shared/kioskModel.ts';
import type { Snapshot } from '../../sim/mission/mission.ts';
import type { SimEvent } from '../../sim/events/eventLog.ts';
import type { RequestCategory } from '../../sim/wizard/script.ts';

const REASONS: Record<string, string> = {
  other_session: 'la orden era para otra sesión', duplicate: 'orden repetida', other_attempt: 'la orden era para otro intento',
  stale_turn: 'la orden era para un turno anterior', turn_already_open: 'ya hay un turno abierto', no_open_turn: 'no hay ningún turno abierto',
  turn_not_ended: 'falta marcar el fin del turno', not_classified: 'falta clasificar la petición', already_responded: 'este turno ya tiene respuesta',
  guidance_already_requested: 'el participante ya pidió «Guíame»', attempt_not_open: 'el intento no está abierto', attempt_not_closed: 'el intento aún no ha terminado',
  already_shown: 'la explicación ya se mostró', empty_text: 'el texto está vacío', no_turn: 'no hay ningún turno', not_in_script: 'la respuesta no está en el guion', not_wizard_session: 'la sesión no está en modo C09',
};
const responseLabel = (id: string) => { const r = C09_SCRIPT.responses.find((x) => x.id === id)!; return r.label?.['es'] ?? `«${r.text?.['es'] ?? id}»`; };

export function OperatorApp() {
  const [binding, setBinding] = useState<Binding>(initialBinding);
  const [snap, setSnap] = useState<Snapshot | null>(null);
  const [eventsBySession, setEventsBySession] = useState<Record<string, SimEvent[]>>({});
  const [transcript, setTranscript] = useState('');
  const [note, setNote] = useState('');
  const [confirmDeviation, setConfirmDeviation] = useState<string | null>(null);
  const [result, setResult] = useState<{ status: 'applied' | 'rejected'; op: WizardOp; reason?: string } | null>(null);
  const [, tick] = useState(0);
  const bindingRef = useRef<Binding>(initialBinding);
  const pending = useRef(new Map<string, WizardOp>());
  const chan = useRef<ReturnType<typeof openChannel> | null>(null);

  useEffect(() => {
    chan.current = openChannel((m: ChannelMsg) => {
      const now = Date.now();
      if (m.kind === 'snapshot') {
        bindingRef.current = bindingReducer(bindingRef.current, { kind: 'snapshot', sessionId: m.sessionId, now }); setBinding(bindingRef.current);
        if (bindingRef.current.boundId === m.sessionId) setSnap(m.snap);
      }
      if (m.kind === 'bye') { bindingRef.current = bindingReducer(bindingRef.current, { kind: 'bye', sessionId: m.sessionId, now }); setBinding(bindingRef.current); }
      // events are kept per session (they may arrive before the snapshot that binds the session)
      if (m.kind === 'events') setEventsBySession((all) => { const cur = all[m.sessionId] ?? [], seen = new Set(cur.map((e) => e.seq)); return { ...all, [m.sessionId]: [...cur, ...m.events.filter((e) => !seen.has(e.seq))].sort((a, b) => a.seq - b.seq) }; });
      if (m.kind === 'wizard_result' && pending.current.has(m.commandId)) { const op = pending.current.get(m.commandId)!; pending.current.delete(m.commandId); setResult({ status: m.status, op, reason: m.reason }); }
    });
    chan.current.post({ kind: 'hello' });
    const iv = window.setInterval(() => tick((n) => n + 1), 1000);
    return () => { chan.current?.close(); window.clearInterval(iv); };
  }, []);
  // a newly bound session: forget the previous session's screen
  useEffect(() => { setSnap(null); }, [binding.boundId]);
  const events = binding.boundId ? (eventsBySession[binding.boundId] ?? []) : [];

  const connected = !!binding.boundId && !binding.ended && Date.now() - binding.lastSeen <= STALE_MS;
  const w = snap?.wizard ?? null, a = snap?.attempt;
  const send = (op: WizardOp, extra: { text?: string; category?: string; responseId?: string } = {}, turn: number | null = w?.turn ?? null) => {
    if (!binding.boundId || !a) return;
    const commandId = crypto.randomUUID();
    pending.current.set(commandId, op);
    chan.current?.post({ kind: 'wizard', commandId, sessionId: binding.boundId, attempt: a.attempt, turn, op, ...extra });
  };
  const respond = (id: string) => {
    if (!w) return;
    if (id !== w.expectedResponseId && confirmDeviation !== id) { setConfirmDeviation(id); return; } // a deviation needs a second click
    setConfirmDeviation(null); send('respond', { responseId: id });
  };
  const turnEvents = events.filter((e) => e.attempt === a?.attempt && (e.actor === 'operator' || e.type === 'robot.response_presented' || e.type === 'system.request_target_discrepancy'));
  const panel = snap ? kioskModel(snap) : null;
  const canAnswer = !!w && !w.turnOpen && w.turn > 0 && !!w.category && !w.responded && a?.status === 'open' && !a.guideRequestedFor;

  return (
    <main className="operator" data-testid="operator">
      <header className="operator-head">
        <h1>Operador · C09 Mago de Oz</h1>
        <p className="operator-label" data-testid="operator-channel"><b>Voz simulada.</b> Interacción mixta: tú escuchas la petición oral del participante en la sala y eliges una respuesta escrita del guion cerrado <code>{C09_SCRIPT.id}</code>, que aparece en la pantalla del robot. No hay reconocimiento de voz. Esta ventana no debe verla el participante.</p>
        <p className={connected ? 'conn ok' : 'conn'} data-testid="operator-conn">{connected ? <>Conectado a la sesión <span className="session-tag">{binding.boundId}</span> · intento {a?.attempt} ({a?.status === 'open' ? 'abierto' : a?.status === 'closed' ? 'cerrado' : 'sin empezar'})</> : 'Esperando a la ventana del pasajero…'}</p>
        {snap && !w && <p className="warn" data-testid="operator-not-wizard">La sesión conectada no está en modo C09: abre la vista del pasajero con <code>?mode=wizard</code>.</p>}
      </header>
      {snap && w && <>
        <section className="operator-box" aria-labelledby="op-screen">
          <h2 id="op-screen">Lo que ve el participante en la pantalla del robot</h2>
          {w.awaitingPresentation ? <p className="meta" data-testid="op-presentation" data-state="pending">Respuesta del turno {w.awaitingPresentation.turn} aplicada; la vista del pasajero aún no ha confirmado que esté en pantalla.</p> : w.responded ? <p className="meta" data-testid="op-presentation" data-state="confirmed">La vista del pasajero ha confirmado la respuesta del turno {w.turn} en su panel (no demuestra que la haya leído).</p> : null}
          <p data-testid="operator-sees"><b>{panel?.title || '—'}</b>{panel?.lines.length ? ` · ${panel.lines.map((l) => l.text).join(' · ')}` : ''}{panel?.buttons.length ? ` · botones: ${panel.buttons.map((b) => `«${b.label}»`).join(', ')}` : ''}</p>
        </section>
        <section className="operator-box" aria-labelledby="op-turn">
          <h2 id="op-turn">Turno {w.turn || '—'} {w.turnOpen ? '(abierto)' : w.turn ? '(cerrado)' : ''}</h2>
          <p className="meta">Marcas manuales: las pones tú al oír que empieza y termina la petición. No son tiempos de habla detectados.</p>
          <div className="mod-buttons">
            <button onClick={() => { setTranscript(''); send('turn_start', {}, null); }} disabled={!connected || w.turnOpen || a?.status !== 'open'} data-testid="op-turn-start">Inicio de turno</button>
            <button onClick={() => send('turn_end')} disabled={!connected || !w.turnOpen} data-testid="op-turn-end">Fin de turno</button>
          </div>
          <label className="operator-field">Lo que has oído (transcripción; no la ve el participante)
            <textarea value={transcript} onChange={(e) => setTranscript(e.target.value)} rows={2} data-testid="op-transcript" />
          </label>
          <button onClick={() => send('transcribe', { text: transcript })} disabled={!connected || w.turn === 0 || !transcript.trim()} data-testid="op-transcribe">Guardar transcripción</button>
          {w.transcript && <p className="meta">Guardada: «{w.transcript}»</p>}
          <fieldset className="operator-field" disabled={!connected || w.turn === 0 || w.turnOpen || w.responded}>
            <legend>Clasificación de la petición</legend>
            {C09_SCRIPT.categories.map((c) => (
              // a command, not a local choice: «pressed» shows the classification the passenger's simulation has recorded
              <button key={c.id} type="button" className="operator-choice" aria-pressed={w.category === c.id} onClick={() => send('classify', { category: c.id as RequestCategory })} data-testid={`op-cat-${c.id}`}>{c.label['es']}</button>
            ))}
          </fieldset>
        </section>
        <section className="operator-box" aria-labelledby="op-resp">
          <h2 id="op-resp">Respuesta del robot (solo guion)</h2>
          {w.expectedResponseId && <p data-testid="op-expected">Según el guion: <b>{responseLabel(w.expectedResponseId)}</b>{w.category === 'ambiguous' && !w.responded ? ` (petición ambigua n.º ${w.ambiguousSoFar + 1})` : ''}{w.responded ? ' · ya respondido en este turno' : ''}</p>}
          <div className="operator-responses">
            {C09_SCRIPT.responses.map((r) => (
              <button key={r.id} className={r.id === w.expectedResponseId ? 'primary' : undefined} disabled={!connected || !canAnswer} onClick={() => respond(r.id)} data-testid={`op-resp-${r.id}`} aria-describedby={r.id === w.expectedResponseId ? 'op-expected-note' : undefined}>
                {responseLabel(r.id)}{r.id === w.expectedResponseId ? ' · según guion' : ''}
              </button>
            ))}
          </div>
          <p id="op-expected-note" className="meta">«Guíame» lo pulsa el participante en la pantalla: tramitar un destino solo muestra la confirmación.</p>
          {confirmDeviation && <p className="warn" role="alert" data-testid="op-deviation-warning">Esa respuesta no es la que prescribe el guion para esta clasificación. Si la presentas, quedará registrada como error del operador. Pulsa de nuevo «{responseLabel(confirmDeviation)}» para presentarla, o elige otra.</p>}
        </section>
        <section className="operator-box" aria-labelledby="op-notes">
          <h2 id="op-notes">Notas (no las ve el participante)</h2>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={2} aria-labelledby="op-notes" data-testid="op-note" />
          <button onClick={() => { send('note', { text: note }); setNote(''); }} disabled={!connected || !note.trim()} data-testid="op-note-add">Añadir nota</button>
        </section>
        <section className="operator-box" aria-labelledby="op-debrief">
          <h2 id="op-debrief">Explicación final (C09)</h2>
          <p className="meta">Se muestra al participante al terminar el intento. Texto: {C09_SCRIPT.debrief.status}.</p>
          <button onClick={() => send('debrief')} disabled={!connected || a?.status !== 'closed' || w.debrief} data-testid="op-debrief">{w.debrief ? 'Explicación mostrada' : 'Mostrar explicación final'}</button>
        </section>
        {result && <p className={result.status === 'applied' ? 'conn ok' : 'warn'} role="status" data-testid="op-result" data-status={result.status}>{result.status === 'applied' ? 'Hecho.' : `No se ha aplicado: ${REASONS[result.reason ?? ''] ?? result.reason}.`}</p>}
        <section className="operator-box" aria-labelledby="op-log">
          <h2 id="op-log">Registro del intento</h2>
          <ul className="events" data-testid="op-log">{turnEvents.slice(-14).reverse().map((e) => <li key={e.seq}><b className={`actor-${e.actor}`}>{e.type}</b> {JSON.stringify(e.data)}</li>)}</ul>
        </section>
      </>}
    </main>
  );
}
