// Documentation coverage matrix (master §7.2): every visible element of the simulator → source → sheet → exported model.
// Status is COMPUTED, never hand-claimed: 'cubierto' only when every referenced sheet/model/evidence file exists on disk.
// Links per element live in tools/docs/traceability/links.json and are filled phase by phase.
// Usage: node --no-warnings tools/docs/traceability/build-coverage.ts
import { existsSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { abs, lineOf, rel, sourceCommit } from '../lib/env.ts';
import { record } from '../lib/manifest.ts';
import { anchorExists } from '../lib/markdown.ts';
import { allItems } from './inventory.ts';

interface Link { sheets?: string[]; models?: string[]; evidence?: string[]; limitation?: string; notApplicable?: Array<'sheets' | 'models'> }
const LINKS = 'tools/docs/traceability/links.json';
const links = (existsSync(abs(LINKS)) ? JSON.parse(readFileSync(abs(LINKS), 'utf8')) : {}) as Record<string, Link>;
const commit = sourceCommit().slice(0, 7);
// D.3 · a link with #anchor must point to a real heading of that Markdown file (GitHub slug rule, lib/markdown.ts)
const errors: string[] = [];

const rows = allItems().map((it) => {
  const line = lineOf(it.file, it.needle);
  if (line === null) errors.push(`${it.id}: no se encuentra «${String(it.needle)}» en ${it.file}`);
  const l = links[it.id] ?? {};
  const missing = [...(l.sheets ?? []), ...(l.models ?? []), ...(l.evidence ?? [])].filter((p) => !existsSync(abs(p.split('#')[0]!)) || (p.includes('#') && !anchorExists(p)));
  for (const m of missing) errors.push(`${it.id}: el enlace ${m} no existe${m.includes('#') ? ' (archivo o ancla)' : ''}`);
  const needSheets = !(l.notApplicable ?? []).includes('sheets'), needModels = !(l.notApplicable ?? []).includes('models') && it.layer !== 'interfaz-html' && it.layer !== 'luz';
  const hasSheets = (l.sheets ?? []).length > 0, hasModels = (l.models ?? []).length > 0, hasEvidence = (l.evidence ?? []).length > 0;
  const covered = missing.length === 0 && (!needSheets || hasSheets) && (!needModels || hasModels) && hasEvidence;
  const partial = !covered && (hasSheets || hasModels || hasEvidence);
  return {
    id: it.id, element: it.element, layer: it.layer, scenario: it.scenario,
    source: `${it.file}${line ? `:${line}` : ''}`, commit,
    sheets: l.sheets ?? [], models: l.models ?? [], modelsNotApplicable: !needModels, evidence: l.evidence ?? [],
    status: covered ? 'cubierto' : partial ? 'parcial' : `pendiente ${it.phase}`,
    limitation: l.limitation ?? it.note ?? '',
  };
});
for (const id of Object.keys(links)) if (!rows.some((r) => r.id === id)) errors.push(`links.json: ${id} no corresponde a ningún elemento del inventario`);

const OUT = 'docs/technical/validation';
mkdirSync(abs(OUT), { recursive: true });
writeFileSync(abs(`${OUT}/coverage.json`), JSON.stringify({ schema: 'airport-hri-lab/coverage@1', sourceCommit: sourceCommit(), rows }, null, 2) + '\n');
const csvCell = (v: unknown) => { const s = Array.isArray(v) ? v.join(' | ') : String(v); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
const COLS = ['id', 'element', 'layer', 'scenario', 'source', 'commit', 'sheets', 'models', 'status', 'evidence', 'limitation'] as const;
writeFileSync(abs(`${OUT}/coverage.csv`), [COLS.join(','), ...rows.map((r) => COLS.map((c) => csvCell(r[c])).join(','))].join('\n') + '\n');

const count = (f: (r: (typeof rows)[number]) => boolean) => rows.filter(f).length;
const byStatus = [...new Set(rows.map((r) => r.status))].sort().map((s) => `| ${s} | ${count((r) => r.status === s)} |`).join('\n');
const byLayer = [...new Set(rows.map((r) => r.layer))].map((l) => `| ${l} | ${count((r) => r.layer === l)} | ${count((r) => r.layer === l && r.status === 'cubierto')} |`).join('\n');
const md = (v: string[]) => v.map((p) => `[${p.split('/').at(-1)!.replace(/#.*/, '')}${p.includes('#') ? ' §' + decodeURIComponent(p.split('#')[1]!).split('--')[0] : ''}](../../../${p})`).join('<br>') || '—';
const table = rows.map((r) => `| \`${r.id}\` | ${r.element} | [${r.source}](../../../${r.source.split(':')[0]}) | ${r.scenario} | ${md(r.sheets)} | ${r.modelsNotApplicable && !r.models.length ? 'no aplica' : md(r.models)} | **${r.status}** | ${md(r.evidence)} | ${r.limitation || '—'} |`).join('\n');
writeFileSync(abs(`${OUT}/COVERAGE.md`), `# Matriz de cobertura documental

Cada elemento visible del simulador (versión \`${commit}\`) con su fuente, su plano, su modelo exportado y la evidencia. Generada por \`tools/docs/traceability/build-coverage.ts\`; **el estado se calcula**: «cubierto» solo si existen en el repositorio el plano, el modelo (cuando procede) y la evidencia enlazados. Las mallas del robot, los elementos del plano y el mobiliario se enumeran desde los objetos y datos reales; las piezas procedurales de la escena React y la interfaz HTML, desde un inventario con referencia a código que se comprueba en cada generación. Datos: [coverage.json](coverage.json) · [coverage.csv](coverage.csv).

## Resumen

| Estado | Elementos |
|---|---|
${byStatus}

| Capa | Elementos | Cubiertos |
|---|---|---|
${byLayer}

## Matriz

| ID semántico | Elemento visible | Archivo fuente | Escenario | Plano / vista | Modelo exportado | Estado | Evidencia | Limitación |
|---|---|---|---|---|---|---|---|---|
${table}
`);
for (const f of ['coverage.json', 'coverage.csv', 'COVERAGE.md']) record(`${OUT}/${f}`, { format: f.split('.').at(-1)!, reproducibility: 'geometric', command: 'node --no-warnings tools/docs/traceability/build-coverage.ts', sources: ['tools/docs/traceability/inventory.ts', 'tools/docs/traceability/build-coverage.ts', ...(existsSync(abs(LINKS)) ? [LINKS] : [])] });

console.log(`${rows.length} elementos · ${byStatus.replace(/\n/g, ' ').replace(/\|/g, ' ')}`);
if (errors.length) { console.error(errors.join('\n')); process.exitCode = 1; }
console.log(`→ ${rel(`${OUT}/COVERAGE.md`)}`);
