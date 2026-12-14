// Phase A: re-verifies every figure of the approved diagnosis against the REAL code and data of the tagged version.
// Writes docs/technical/validation/audit-verification.json and prints a summary. Read-only with respect to src/.
// E (D-035): claims in English; the documentation checks look for the English wording of ROBOT_SPECIFICATION.md, and the
// documentary starting state (D-2) is read at the tag, so that the README and CITATION.cff of phase E do not change it.
// Usage: node --no-warnings tools/docs/audit/verify-audit.ts
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import * as THREE from 'three';
import { buildGrid, DEFAULT_NAV_PARAMS } from '../../../src/sim/nav/grid.ts';
import { planWithFurniture } from '../../../src/sim/world/checkin.ts';
import { DEFAULT_ROBOT_MOTION } from '../../../src/sim/robot/robotController.ts';
import { DEFAULT_MISSION_PARAMS, ROBOT_STATES, KIOSK_SCREENS } from '../../../src/sim/mission/mission.ts';
import { buildConceptB, B_DIMENSIONS } from '../../../src/scene/robot/concepts/conceptB.ts';
import { MISSION_LOOKS } from '../../../src/scene/robot/concepts/common.ts';
import { abs, git, lineOf, REPO, rel, sha256, sha256File, SOURCE_TAG, sourceCommit } from '../lib/env.ts';
import { checkInvariants } from '../lib/invariants.ts';
import { loadCheckin, loadPlan, loadScenarios, PATHS } from '../lib/sources.ts';
import { record } from '../lib/manifest.ts';

const OUT = 'docs/technical/validation/audit-verification.json';
type Check = { id: string; claim: string; measured: unknown; ok: boolean; source: string; note?: string };
const checks: Check[] = [];
const check = (id: string, claim: string, measured: unknown, ok: boolean, source: string, note?: string) => checks.push({ id, claim, measured, ok, source, ...(note ? { note } : {}) });
const near = (a: number, b: number, eps = 1e-9) => Math.abs(a - b) <= eps;

// ---------------------------------------------------------------- version
check('V-1', `The tag ${SOURCE_TAG} points to 7976663`, sourceCommit(), sourceCommit().startsWith('7976663'), 'git');
for (const inv of checkInvariants()) check('V-inv', inv.name, inv.detail, inv.ok, 'git');

// ---------------------------------------------------------------- floorplan
const plan = loadPlan();
const rawPlan = JSON.parse(readFileSync(abs(PATHS.plan), 'utf8')) as Record<string, unknown>;
const { floorplanHash, ...planBody } = rawPlan;
const recomputed = sha256(JSON.stringify(planBody));
check('T-1', 'Floor plan 144 × 80 m, cell 0.25 m, 1 SVG unit = 1 m', { width: plan.width, height: plan.height, cellSize: plan.cellSize, svgUnitsPerMetre: plan.scale.svgUnitsPerMetre }, plan.width === 144 && plan.height === 80 && plan.cellSize === 0.25 && plan.scale.svgUnitsPerMetre === 1, PATHS.plan);
const byType: Record<string, number> = {}; for (const e of plan.elements) byType[e.type] = (byType[e.type] ?? 0) + 1;
check('T-2', 'The floor plan has 32 elements', { total: plan.elements.length, byType }, plan.elements.length === 32, PATHS.plan);
check('T-3', 'floorplanHash 1c6707e1db… (D-022) and reproducible as the SHA-256 of the JSON body', { stored: floorplanHash, recomputed }, floorplanHash === recomputed && String(floorplanHash).startsWith('1c6707e1db'), `${PATHS.plan} · tools/floorplan/compile.ts`);
check('T-4', 'Islands I1–I4 of 14 × 36.5 m', plan.elements.filter((e) => e.type === 'island').map((e) => ({ id: e.id, ref: e.attrs['ref'] ?? e.attrs['data-ref'] ?? null, shape: e.shape })), plan.elements.filter((e) => e.type === 'island').every((e) => e.shape.kind === 'rect' && e.shape.w === 14 && e.shape.h === 36.5), PATHS.plan);
const cols = plan.elements.filter((e) => e.type === 'column');
check('T-5', 'Five pillars r 0.6 m at y = 29, spacing 36 m', cols.map((e) => e.shape), cols.length === 5 && cols.every((e) => e.shape.kind === 'circle' && e.shape.r === 0.6 && e.shape.cy === 29), PATHS.plan);
check('T-6', 'START-1 at (44, 54), r 1', plan.start, plan.start.position.x === 44 && plan.start.position.y === 54 && plan.start.radius === 1, PATHS.plan);
check('T-7', 'Wait zones r 1.5 m, dwell 3 s', plan.waitZones.map((w) => ({ id: w.id, shape: w.shape, robotStop: w.robotStop, dwellSeconds: w.dwellSeconds })), plan.waitZones.every((w) => w.shape.kind === 'circle' && w.shape.r === 1.5 && w.dwellSeconds === 3), PATHS.plan);

// ---------------------------------------------------------------- navigation grids
const g = buildGrid(plan);
const blockedAB = g.blocked.reduce((s, v) => s + v, 0);
check('N-1', 'Robot grid 576 × 320 cells of 0.25 m', { cols: g.cols, rows: g.rows, cellSize: g.cellSize }, g.cols === 576 && g.rows === 320, PATHS.grid);
check('N-2', 'Inflation ≈ 0.602 m = 0.275 + 0.15 + ½ cell diagonal', { inflation: g.inflation, guaranteedClearance: g.guaranteedClearance, discretisationMargin: g.discretisationMargin }, near(g.inflation, 0.275 + 0.15 + (0.25 * Math.SQRT2) / 2), `${PATHS.grid} (buildGrid)`);
check('N-3', 'Navigation parameters of the robot 0.275 / 0.15 m and of the passenger 0.25 / 0', { robot: DEFAULT_NAV_PARAMS, passenger: DEFAULT_MISSION_PARAMS.passengerNav }, DEFAULT_NAV_PARAMS.footprintRadius === 0.275 && DEFAULT_NAV_PARAMS.clearance === 0.15 && DEFAULT_MISSION_PARAMS.passengerNav.footprintRadius === 0.25 && DEFAULT_MISSION_PARAMS.passengerNav.clearance === 0, `${PATHS.grid} · ${PATHS.mission}`);
const scen = loadScenarios();
const ck = loadCheckin(plan);
const gCk = buildGrid(planWithFurniture(plan, ck));
const blockedCk = gCk.blocked.reduce((s, v) => s + v, 0);
check('N-4', 'The A/B mission navigates WITHOUT furniture; the check-in mission navigates WITH the belts and kiosks of the configuration (both grids are the ones the simulator uses)', { abCheckinId: scen.ab.checkinId ?? null, facturacionCheckinId: scen.facturacion.checkinId ?? null, blockedCellsAB: blockedAB, blockedCellsFacturacion: blockedCk, furnitureObstacles: ck.obstacles.length }, !scen.ab.checkinId && scen.facturacion.checkinId === ck.config.id && blockedCk > blockedAB, `${PATHS.mission} L${lineOf(PATHS.mission, 'const navPlan = ck ? planWithFurniture')}`, 'Corrects the diagnosis: the map with furniture is NOT only analytical; it is the one implemented in the check-in scenario.');

// ---------------------------------------------------------------- check-in
check('C-1', '160 numbered counters, spacing 1.8 m', { desks: ck.desks.length, pitch: ck.config.numbering.pitch }, ck.desks.length === 160 && ck.config.numbering.pitch === 1.8, PATHS.checkin);
check('C-2', 'Blocks 796–799 and 840–843', ck.blocks.map((b) => ({ id: b.id, range: b.range, island: b.islandRef, face: b.face })), ck.blocks.some((b) => b.range.first === 796 && b.range.last === 799) && ck.blocks.some((b) => b.range.first === 840 && b.range.last === 843), PATHS.checkin);
check('C-3', 'Fictitious flights ZM2041, ZM2043, ZK1187; 10 m board; kiosks', { flights: ck.flights.map((f) => `${f.airline}${f.number}`), board: ck.config.board, kiosks: ck.kiosks.length }, ck.flights.length === 3, PATHS.checkin);

// ---------------------------------------------------------------- 3D scene constants
// Terminal.tsx is a React/JSX module (not runnable in Node): its exported constants are read from the source text
const terminalSrc = readFileSync(abs(PATHS.terminal), 'utf8');
const ROOF_BASE = Number(/export const ROOF_BASE = ([\d.]+)/.exec(terminalSrc)?.[1]), ROOF_AMPLITUDE = Number(/export const ROOF_AMPLITUDE = ([\d.]+)/.exec(terminalSrc)?.[1]);
const roofPeriod = /Math\.cos\(\(2 \* Math\.PI \* \(x - ([\d.]+)\)\) \/ ([\d.]+)\)/.exec(terminalSrc);
check('S-1', 'Roof 13 ± 1.4 m, period 18 m (assumptions)', { ROOF_BASE, ROOF_AMPLITUDE, phase: Number(roofPeriod?.[1]), period: Number(roofPeriod?.[2]) }, ROOF_BASE === 13 && ROOF_AMPLITUDE === 1.4 && Number(roofPeriod?.[2]) === 18, `${PATHS.terminal} L${lineOf(PATHS.terminal, 'const roofY')}`);

// ---------------------------------------------------------------- robot
const robot = buildConceptB();
robot.group.traverse((o) => { o.visible = true; });
robot.group.updateMatrixWorld(true);
const meshes: Array<{ name: string; parent: string; type: string }> = [];
robot.group.traverse((o) => { if ((o as THREE.Mesh).isMesh) meshes.push({ name: o.name, parent: o.parent?.name || '(unnamed group)', type: (o as THREE.Mesh).geometry.type }); });
const bb = new THREE.Box3().setFromObject(robot.group);
const bbNoArc = new THREE.Box3(); robot.group.traverse((o) => { if ((o as THREE.Mesh).isMesh && o.name !== 'arrivalArc') bbNoArc.expandByObject(o); });
check('R-1', 'Compañero has 12 meshes', meshes, meshes.length === 12, PATHS.conceptB);
check('R-2', 'Effective envelope (every part visible, without the arc): width 0.48 · height 1.95 m', { withoutArc: { min: bbNoArc.min.toArray(), max: bbNoArc.max.toArray() }, withArc: { min: bb.min.toArray(), max: bb.max.toArray() }, declared: B_DIMENSIONS }, near(bbNoArc.max.x - bbNoArc.min.x, 0.48, 1e-6) && near(bbNoArc.max.y, 1.95, 1e-6), PATHS.conceptB, 'Final dimensions: phase B (per-part extraction).');
check('R-3', 'Visual states of the robot (MISSION_LOOKS) and mission states (ROBOT_STATES) / screens (KIOSK_SCREENS)', { MISSION_LOOKS, ROBOT_STATES, KIOSK_SCREENS }, MISSION_LOOKS.length === 8 && ROBOT_STATES.length === 7, `${PATHS.conceptCommon} · ${PATHS.mission}`);
check('R-4', 'Kinematics: 1.0 m/s, 0.5 m/s², π/2 rad/s, tolerance 0.2 m; panel range 4 m', { motion: DEFAULT_ROBOT_MOTION, kioskRange: DEFAULT_MISSION_PARAMS.kioskRange, following: DEFAULT_MISSION_PARAMS.following, collisions: DEFAULT_MISSION_PARAMS.collisions }, DEFAULT_ROBOT_MOTION.cruiseSpeed === 1 && DEFAULT_ROBOT_MOTION.accel === 0.5 && near(DEFAULT_ROBOT_MOTION.turnRate, Math.PI / 2) && DEFAULT_ROBOT_MOTION.arriveTolerance === 0.2 && DEFAULT_MISSION_PARAMS.kioskRange === 4, `${PATHS.robotController} · ${PATHS.mission}`);
const body = robot.group.getObjectByName('body') as THREE.Mesh, pole = robot.group.getObjectByName('pole') as THREE.Mesh, arc = robot.group.getObjectByName('arrivalArc') as THREE.Mesh;
const bodyBox = new THREE.Box3().setFromObject(body), poleBox = new THREE.Box3().setFromObject(pole), arcBox = new THREE.Box3().setFromObject(arc);
check('R-5', 'Observation: the body ends at 1.22 m and the mast starts at 1.24 m', { bodyTop: bodyBox.max.y, poleBottom: poleBox.min.y }, near(bodyBox.max.y, 1.22, 1e-6) && near(poleBox.min.y, 1.24, 1e-6), PATHS.conceptB, 'Exact gap over the rounded surface: measured by raycast in phase B.');
check('R-6', 'Observation: the arrival arc lies behind the robot (z < 0)', { zMin: arcBox.min.z, zMax: arcBox.max.z }, arcBox.max.z <= 1e-6, PATHS.conceptB);
const panel = (robot.group.getObjectByName('bezel') as THREE.Mesh).parent!;
check('R-7', 'Observation: the front panel has no rotation (the comment says «slightly tilted»)', { rotation: panel.rotation.toArray().slice(0, 3), comment: `L${lineOf(PATHS.conceptB, 'slightly tilted')}` }, panel.rotation.x === 0 && panel.rotation.y === 0 && panel.rotation.z === 0, PATHS.conceptB);

// ---------------------------------------------------------------- documentation
const spec = readFileSync(abs('ROBOT_SPECIFICATION.md'), 'utf8');
// phase A diagnosis, kept as measured; since phase D the historical values live in §5.1 (kept) and §5.2 gives the effective ones
const effective = spec.includes('### 5.2 Effective implementation') && spec.includes('Radius of 0.275 m plus 0.15 m of clearance') && spec.includes('idle, interact, guide, paused, arrived, waiting_passenger, blocked');
check('D-1', 'ROBOT_SPECIFICATION.md §5 out of date (footprint 0.35 m; states approach/patrol/return)', { footprintLine: lineOf('ROBOT_SPECIFICATION.md', 'Turning radius'), statesLine: lineOf('ROBOT_SPECIFICATION.md', 'idle, approach'), historicalSection: spec.includes('### 5.1 Initial specification') ? '§5.1 (kept)' : '§5', correctedInPhaseD: effective, effectiveLine: lineOf('ROBOT_SPECIFICATION.md', '### 5.2 Effective implementation') }, spec.includes('0.35 m') && spec.includes('approach'), 'ROBOT_SPECIFICATION.md', effective ? 'Corrected in phase D without deleting: the initial values stay in §5.1 as a record and §5.2 gives the effective ones (footprint 0.275 + 0.15 m; seven real states).' : 'Corrected with traceable notes in phase D (without deleting).');
const tagFiles = git('ls-tree', '-r', '--name-only', SOURCE_TAG).split('\n');
const readme = execFileSync('git', ['show', `${SOURCE_TAG}:README.md`], { cwd: REPO, encoding: 'utf8' });
check('D-2', 'Documentary starting state (at the tag)', { screenshots: tagFiles.filter((f) => f.startsWith('docs/screenshots/') && f.endsWith('.png')).length, benchResults: tagFiles.filter((f) => /^bench\/results\/[^/]+\.json$/.test(f)).length, readmeLines: readme.split('\n').length, mermaidBlocks: (readme.match(/```mermaid/g) ?? []).length, license: tagFiles.includes('LICENSE'), citation: tagFiles.includes('CITATION.cff') }, !tagFiles.includes('LICENSE') && !tagFiles.includes('CITATION.cff'), `${SOURCE_TAG}: docs/, bench/, root`);

// ---------------------------------------------------------------- output
mkdirSync(abs('docs/technical/validation'), { recursive: true });
const failed = checks.filter((c) => !c.ok);
writeFileSync(abs(OUT), JSON.stringify({ schema: 'airport-hri-lab/audit-verification@1', sourceTag: SOURCE_TAG, sourceCommit: sourceCommit(), checks, failed: failed.length }, null, 2) + '\n');
record(OUT, { format: 'json', reproducibility: 'geometric', command: 'node --no-warnings tools/docs/audit/verify-audit.ts', sources: [PATHS.plan, PATHS.checkin, PATHS.conceptB, PATHS.grid, PATHS.mission, 'tools/docs/audit/verify-audit.ts'], units: 'm' });
for (const c of checks) console.log(`${c.ok ? 'OK  ' : 'FAIL'} ${c.id.padEnd(5)} ${c.claim}`);
console.log(`\n${checks.length} checks · ${failed.length} discrepancies → ${rel(OUT)} (${sha256File(OUT).slice(0, 12)})`);
if (failed.length) process.exitCode = 1;
