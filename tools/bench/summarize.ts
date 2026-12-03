// Turns a defense-rehearsal results JSON into Markdown tables (numbers copied from the measurement, nothing estimated).
// Usage: node --no-warnings tools/bench/summarize.ts bench/results/<file>.json
import { readFileSync } from 'node:fs';
const file = process.argv[2]!;
const d = JSON.parse(readFileSync(file, 'utf8'));
type S = { avgFps: number; p50Ms: number; p95Ms: number; p99Ms: number; maxMs: number; over33msPct: number; frames: number; seconds: number };
const fmt = (n: number) => String(n).replace('.', ',');
const lines: string[] = [];
lines.push(`Equipo: ${d.machine.model} · pantalla ${d.machine.display} · macOS ${d.machine.macos} · ${d.machine.chrome} · ${d.machine.power} · commit ${d.machine.commit} · ${d.machine.date}`, '');
lines.push('| Configuración | Ejecución | Vista | FPS medios | p95 (ms) | p50 (ms) | p99 (ms) | Máx. (ms) | Fotogramas > 33 ms | Duración medida (s) |', '|---|---|---|---|---|---|---|---|---|---|');
for (const r of d.results) for (const [view, s] of [['Pasajero', r.passenger], ['Investigador', r.researcher]] as Array<[string, S]>)
  lines.push(`| ${r.config} | ${r.run} | ${view} | ${fmt(s.avgFps)} | ${fmt(s.p95Ms)} | ${fmt(s.p50Ms)} | ${fmt(s.p99Ms)} | ${fmt(s.maxMs)} | ${fmt(s.over33msPct)} % | ${fmt(s.seconds)} |`);
lines.push('', '| Configuración | Búfer del pasajero | Llamadas de dibujo (pasajero / investigador) | Triángulos (pasajero / investigador) | Guion |', '|---|---|---|---|---|');
for (const r of d.results) lines.push(`| ${r.config} · ${r.run} | ${r.passengerRender?.bufferWidth} × ${r.passengerRender?.bufferHeight} | ${r.passengerRender?.calls} / ${r.researcherRender?.calls} | ${r.passengerRender?.triangles} / ${r.researcherRender?.triangles} | ${r.script.join('; ')} |`);
lines.push('', `GPU: ${[...new Set(d.results.map((r: { passengerRenderer: string }) => r.passengerRenderer))].join(', ')}`);
type Dwell = { attempt: number; sessionId: string | null; appVersion: string | null; schema: string | null; zoneSamples: number; benchFirstDwellingSeenAt: number | null; deltaMs: { enteredToSnapshotReceived: number | null; enteredToEventReceived: number | null; enteredToDwellingShown: number | null; snapshotReceivedToShown: number | null } };
if (d.results.some((r: { dwellChecks?: Dwell[] }) => r.dwellChecks?.length)) {
  const ms = (x: number | null) => (x === null ? '—' : `${x} ms`);
  lines.push('', '| Configuración · ejecución | Intento | Sesión | appVersion | Esquema | Entrada en zona → snapshot recibido | → evento recibido | → aviso de espera mostrado | Recibido → mostrado | Visto por el guion |', '|---|---|---|---|---|---|---|---|---|---|');
  for (const r of d.results) for (const c of (r.dwellChecks ?? []) as Dwell[])
    lines.push(`| ${r.config} · ${r.run} | ${c.attempt} | ${c.sessionId ?? '—'} | ${c.appVersion ?? '—'} | ${c.schema ?? '—'} | ${ms(c.deltaMs.enteredToSnapshotReceived)} | ${ms(c.deltaMs.enteredToEventReceived)} | ${ms(c.deltaMs.enteredToDwellingShown)} | ${ms(c.deltaMs.snapshotReceivedToShown)} | ${c.benchFirstDwellingSeenAt !== null ? 'sí' : 'NO'} (${c.zoneSamples} muestras) |`);
}
console.log(lines.join('\n'));
