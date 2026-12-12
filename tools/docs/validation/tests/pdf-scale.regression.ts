// Regression of the printed-scale check: (1) NEGATIVE — a sheet whose drawn scale bar is 10 % longer than it declares
// must make robot-pdf-scale.ts exit with code 1; (2) POSITIVE control — a published sheet (ROB-001) must exit 0.
// The fake sheet is built with the real sheet standard and exported with the real PDF pipeline into tools/docs/.cache.
// Usage: node --no-warnings tools/docs/validation/tests/pdf-scale.regression.ts
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { record } from '../../lib/manifest.ts';
import { abs, REPO } from '../../lib/env.ts';
import { closeBrowser, exportSheet } from '../../sheet/export.ts';
import { FRAME, scaleBar, sheet } from '../../sheet/sheet.ts';

const DIR = 'tools/docs/.cache/regression';
mkdirSync(abs(DIR), { recursive: true });
// a 1:10 bar of 500 mm declares 50 mm of paper; it is drawn at 1:9.09 (55 mm) → must be detected
const wrong = scaleBar(FRAME.x0 + 10, FRAME.y1 - 8, 550, 10, 'mm').replace('data-model-length="550"', 'data-model-length="500"').replace(/data-paper-mm="[\d.]+"/, 'data-paper-mm="50"');
const svg = sheet({ id: 'TEST-SCALE', title: 'Prueba negativa de escala', revision: 'T', revisionDate: '2026-12-12', scale: '1:10', units: 'mm', projection: null, sourceGeometry: ['—'], sourceCommit: '—', script: 'tools/docs/validation/tests/pdf-scale.regression.ts', sheetNo: 1, sheetCount: 1 }, wrong);
writeFileSync(abs(`${DIR}/TEST-SCALE.svg`), svg);
await exportSheet(`${DIR}/TEST-SCALE.svg`); await closeBrowser();

const run = (sheets: string) => spawnSync('node', ['--no-warnings', 'tools/docs/validation/robot-pdf-scale.ts', '--sheets', sheets, '--out', `${DIR}/out.json`], { cwd: REPO, encoding: 'utf8' });
const neg = run(`${DIR}/TEST-SCALE.svg`), pos = run('docs/technical/robot/sheets/ROB-001.svg');
console.log(`negativa (barra un 10 % más larga): código ${neg.status} · ${neg.stdout.trim()}`);
console.log(`positiva (ROB-001 publicado): código ${pos.status} · ${pos.stdout.trim()}`);
const ok = neg.status === 1 && pos.status === 0;
console.log(ok ? 'REGRESIÓN OK' : 'REGRESIÓN FALLA');
const OUT = 'docs/technical/validation/robot/pdf-scale-regression.json';
writeFileSync(abs(OUT), JSON.stringify({ test: 'robot-pdf-scale.ts debe terminar con código 1 ante una escala gráfica dibujada un 10 % más larga de lo que declara, y con 0 ante una lámina publicada', negative: { sheet: 'TEST-SCALE (tools/docs/.cache, generada con el estándar real)', expectedExit: 1, exit: neg.status, output: neg.stdout.trim() }, positive: { sheet: 'ROB-001 publicado', expectedExit: 0, exit: pos.status, output: pos.stdout.trim() }, passed: ok }, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'visual', command: 'node --no-warnings tools/docs/validation/tests/pdf-scale.regression.ts', sources: ['tools/docs/validation/robot-pdf-scale.ts', 'tools/docs/validation/tests/pdf-scale.regression.ts', 'docs/technical/robot/sheets/ROB-001.pdf'] });
if (!ok) process.exitCode = 1;
