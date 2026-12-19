// Enhanced P-4 (Master Plan v1.0 §5.10): the graphics identity recorded with a session, the refusal of a profile change
// during a session, recorded fallbacks with their moment, the CSV columns, and Replay's verdict against this build.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { floorPlanSchema } from '../../../src/sim/world/floorplan.ts';
import { scenarioSchema } from '../../../src/sim/world/scenario.ts';
import { MissionSim, DEFAULT_MISSION_PARAMS } from '../../../src/sim/mission/mission.ts';
import type { GraphicsIdentity } from '../../../src/sim/mission/graphics.ts';
import { eventsCsv, sessionIds } from '../../../src/sim/export/csv.ts';
import { replayGraphicsVerdict } from '../../../src/scene/enhanced/graphicsSession.ts';
import { GRAPHICS_PROFILES } from '../../../src/scene/enhanced/profiles.ts';

const plan = floorPlanSchema.parse(JSON.parse(readFileSync('src/data/floorplans/t4-p2-checkin.json', 'utf8')));
const ab = scenarioSchema.parse(JSON.parse(readFileSync('src/data/scenarios/t4-p2-checkin.scenario.json', 'utf8')));
const newSim = () => new MissionSim(plan, ab, { sessionId: 'S-GFX' }, DEFAULT_MISSION_PARAMS, { wall: () => 'x', real: () => 0 });
const files = [{ path: 'models/a.glb', sha256: 'aa' }, { path: 'models/b.glb', sha256: 'bb' }];
const balanced: GraphicsIdentity = { selected: 'balanced', effective: 'balanced', profileVersion: GRAPHICS_PROFILES.balanced.version, source: 'url', status: 'available', assets: { kitVersion: 'k1', manifestSha256: 'mm', files }, render: { dpr: 1.5, bufferWidth: 2400, bufferHeight: 1500, viewportCss: [1600, 1000], fov: 70 }, fallbacks: [] };
const versions = Object.fromEntries(Object.values(GRAPHICS_PROFILES).map((p) => [p.id, p.version]));
const build = { profileVersions: versions, manifestSha256: 'mm', files: { 'models/a.glb': 'aa', 'models/b.glb': 'bb' } };

describe('graphics identity in the session (P-4)', () => {
  it('records profile, version, resources and render conditions in meta, the conditions and an event', () => {
    const sim = newSim();
    expect(sim.noteGraphics(balanced)).toBe(true);
    const s = sim.exportSession();
    expect(s.schema).toBe('airport-hri-lab/session@0.3');
    expect(s.meta.graphics).toEqual(balanced);
    expect(s.meta.conditions.graphics).toBe('balanced');
    const e = s.events.find((x) => x.type === 'system.graphics_identity')!;
    expect(e.actor).toBe('system');
    expect(e.data).toEqual({ selected: 'balanced', effective: 'balanced', profileVersion: balanced.profileVersion, manifestSha256: 'mm' });
  });
  it('refuses a change of profile during the session and keeps the recorded one', () => {
    const sim = newSim(); sim.noteGraphics(balanced);
    expect(sim.noteGraphics({ ...balanced, selected: 'cinematic', effective: 'cinematic' })).toBe(false);
    const s = sim.exportSession();
    expect(s.meta.graphics!.selected).toBe('balanced');
    expect(s.events.filter((x) => x.type === 'system.graphics_change_rejected').map((x) => x.data)).toEqual([{ from: 'balanced', to: 'cinematic' }]);
  });
  it('records a fallback with its moment and keeps the selected profile', () => {
    const sim = newSim(); sim.noteGraphics(balanced); sim.acceptTask('T-A');
    for (let i = 0; i < 40; i++) sim.step(0.05);
    sim.noteGraphics({ ...balanced, effective: 'legacy', assets: null }, 'webgl_context_lost');
    const s = sim.exportSession();
    expect(s.meta.graphics!.selected).toBe('balanced');
    expect(s.meta.graphics!.effective).toBe('legacy');
    expect(s.meta.graphics!.fallbacks).toEqual([{ t_elapsed: 2000, from: 'balanced', to: 'legacy', reason: 'webgl_context_lost' }]);
    expect(s.events.find((x) => x.type === 'system.graphics_fallback')).toMatchObject({ t_elapsed: 2000, data: { from: 'balanced', to: 'legacy', reason: 'webgl_context_lost' } });
  });
  it('writes the graphics columns in the CSV, and unknown for older files', () => {
    const sim = newSim(); sim.noteGraphics(balanced);
    const ids = sessionIds(sim.exportSession());
    expect(ids).toMatchObject({ graphics_profile: 'balanced', graphics_effective: 'balanced', graphics_profile_version: balanced.profileVersion, graphics_manifest_sha256: 'mm' });
    const legacy = newSim(); legacy.noteGraphics({ ...balanced, selected: 'legacy', effective: 'legacy', profileVersion: GRAPHICS_PROFILES.legacy.version, status: 'reference', assets: null });
    expect(sessionIds(legacy.exportSession())).toMatchObject({ graphics_profile: 'legacy', graphics_manifest_sha256: '' });
    const old = { ...newSim().exportSession(), schema: 'airport-hri-lab/session@0.2' }; delete (old.meta as { graphics?: unknown }).graphics;
    expect(sessionIds(old)).toMatchObject({ graphics_profile: 'unknown', graphics_effective: 'unknown', graphics_profile_version: 'unknown', graphics_manifest_sha256: 'unknown' });
    expect(eventsCsv(sim.exportSession()).split('\r\n')[0]).toContain('graphics_profile,graphics_effective,graphics_profile_version,graphics_manifest_sha256');
  });
});

describe('Replay verdict on the recorded graphics condition (P-4)', () => {
  it('Academic Edition files and legacy sessions: the v1.0 scene', () => {
    expect(replayGraphicsVerdict(undefined, build)).toEqual({ profile: 'legacy', fidelity: 'legacy', warnings: [], fallbackAt: null });
    expect(replayGraphicsVerdict({ ...balanced, selected: 'legacy' }, build).fidelity).toBe('legacy');
  });
  it('same profile version and resource hashes: exact', () => {
    expect(replayGraphicsVerdict(balanced, build)).toEqual({ profile: 'balanced', fidelity: 'exacto', warnings: [], fallbackAt: null });
  });
  it('a different profile version, manifest or resource: approximate, with the reason', () => {
    const v = replayGraphicsVerdict({ ...balanced, profileVersion: 'old' }, build);
    expect(v.fidelity).toBe('aproximado'); expect(v.warnings.join(' ')).toMatch(/Versión del perfil distinta/);
    const r = replayGraphicsVerdict(balanced, { ...build, manifestSha256: 'other', files: { 'models/a.glb': 'aa', 'models/b.glb': 'changed' } });
    expect(r.fidelity).toBe('aproximado'); expect(r.profile).toBe('balanced');
    expect(r.warnings.join(' ')).toMatch(/manifiesto/); expect(r.warnings.join(' ')).toMatch(/models\/b\.glb/);
    expect(replayGraphicsVerdict(balanced, { ...build, manifestSha256: null, files: {} }).fidelity).toBe('aproximado');
  });
  it('an unknown profile: the v1.0 scene and a warning', () => {
    const v = replayGraphicsVerdict({ ...balanced, selected: 'ultra' as never }, build);
    expect(v).toMatchObject({ profile: 'legacy', fidelity: 'aproximado' }); expect(v.warnings[0]).toMatch(/no existe/);
  });
  it('reproduces a recorded fallback from its moment', () => {
    const v = replayGraphicsVerdict({ ...balanced, effective: 'legacy', fallbacks: [{ t_elapsed: 5000, from: 'balanced', to: 'legacy', reason: 'webgl_context_lost' }] }, build);
    expect(v.fallbackAt).toBe(5000); expect(v.profile).toBe('balanced');
  });
});
