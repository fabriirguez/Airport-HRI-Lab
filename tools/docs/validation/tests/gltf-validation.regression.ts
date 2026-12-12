// C8 · Regression of the glTF validation (Codex review of phase C): a terminal GLB fills the first 50 messages with
// informational UNUSED_OBJECT notes, so with the former `maxIssues: 50` a real error in the buffers went unreported.
// (1) NEGATIVE: a copy of terminal_ab_geometry.glb with a NaN in a vertex position must FAIL the shared validation;
// (2) the former limit must be rejected as truncated (it would have hidden the error); (3) POSITIVE: the published GLB
// must pass with 0 errors and 0 warnings. The corrupted copy only exists in memory.
// Usage: node --no-warnings tools/docs/validation/tests/gltf-validation.regression.ts
import { readFileSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { abs } from '../../lib/env.ts';
import { record } from '../../lib/manifest.ts';
import { validateGlbBytes } from '../glb.ts';

const GLB = 'docs/technical/models/t4/terminal_ab_geometry.glb', OUT = 'docs/technical/validation/gltf-regression.json';
const raw = createRequire(abs('tools/docs/package.json'))('gltf-validator') as { validateBytes(d: Uint8Array, o: Record<string, unknown>): Promise<{ issues: { numErrors: number; truncated?: boolean } }> };
const bytes = new Uint8Array(readFileSync(abs(GLB)));
// NaN in the first x coordinate of the POSITION accessor of the first mesh
const buf = Buffer.from(bytes), jsonLen = buf.readUInt32LE(12), json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString('utf8')) as { meshes: Array<{ primitives: Array<{ attributes: Record<string, number> }> }>; accessors: Array<{ bufferView: number; byteOffset?: number }>; bufferViews: Array<{ byteOffset?: number }> };
const acc = json.accessors[json.meshes[0]!.primitives[0]!.attributes['POSITION']!]!, bv = json.bufferViews[acc.bufferView]!;
const at = 20 + jsonLen + 8 + (bv.byteOffset ?? 0) + (acc.byteOffset ?? 0);
const bad = Buffer.from(buf); bad.writeFloatLE(NaN, at);
const corrupted = new Uint8Array(bad);

const former = await raw.validateBytes(corrupted, { maxIssues: 50 });
let formerRejected = false; try { await validateGlbBytes(corrupted, 50); } catch { formerRejected = true; }
const now = await validateGlbBytes(corrupted);
const good = await validateGlbBytes(bytes);
const ok = former.issues.truncated === true && formerRejected && now.errors > 0 && good.errors === 0 && good.warnings === 0;
const result = {
  test: 'Un error real en los búferes de un GLB de la terminal (NaN en una posición) debe hacer fallar la validación compartida; el límite anterior de 50 mensajes lo ocultaba',
  corruptedCopy: { source: GLB, change: 'NaN en la primera coordenada x del accesor POSITION de la malla 0 (solo en memoria)' },
  formerLimit50: { errorsReported: former.issues.numErrors, truncated: former.issues.truncated === true, rejectedByTheSharedUtilityNow: formerRejected },
  noLimit: { errors: now.errors, firstErrors: now.firstErrors },
  positive: { glb: GLB, errors: good.errors, warnings: good.warnings, infos: good.infos },
  passed: ok,
};
writeFileSync(abs(OUT), JSON.stringify(result, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/validation/tests/gltf-validation.regression.ts', sources: [GLB, 'tools/docs/validation/glb.ts', 'tools/docs/validation/tests/gltf-validation.regression.ts'], tools: { 'gltf-validator': good.validatorVersion } });
console.log(`límite anterior (50): ${former.issues.numErrors} errores notificados · informe truncado ${former.issues.truncated === true} · rechazado ahora ${formerRejected}`);
console.log(`sin límite: ${now.errors} errores (${now.firstErrors.join('; ')})`);
console.log(`positiva (${GLB.split('/').at(-1)}): ${good.errors} errores, ${good.warnings} avisos, ${good.infos} informativos`);
console.log(ok ? 'REGRESIÓN OK' : 'REGRESIÓN FALLA');
if (!ok) process.exitCode = 1;
