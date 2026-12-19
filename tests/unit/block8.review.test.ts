// Review of 9266fc0 (block 8): single-key shortcut setting recorded in the session (initial value + changes), its CSV
// column, the 0.3.0-b8 label with the same schema, and the screen-reader announcement of the panel.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { floorPlanSchema } from '../../src/sim/world/floorplan.ts';
import { scenarioSchema } from '../../src/sim/world/scenario.ts';
import { MissionSim, APP_VERSION, SESSION_SCHEMA } from '../../src/sim/mission/mission.ts';
import { eventsCsv, sessionIds, UNKNOWN } from '../../src/sim/export/csv.ts';
import { kioskModel, kioskAnnouncement } from '../../src/apps/shared/kioskModel.ts';
import { CATALOGUE, buildEntry } from '../../src/apps/inspect/stateCatalogue.ts';

const plan = floorPlanSchema.parse(JSON.parse(readFileSync('src/data/floorplans/t4-p2-checkin.json', 'utf8')));
const ab = scenarioSchema.parse(JSON.parse(readFileSync('src/data/scenarios/t4-p2-checkin.scenario.json', 'utf8')));
const clocks = { wall: () => '2026-12-09T00:00:00.000Z', real: () => 0 };

describe('single-key shortcuts setting (WCAG 2.1.4)', () => {
  it('is on by default and recorded at the start of the session', () => {
    const sim = new MissionSim(plan, ab, { sessionId: 'S-K1' }, undefined, clocks);
    expect(sim.meta.input).toEqual({ singleKeyShortcuts: 'on' });
    expect(sim.snapshot().input).toEqual({ singleKeyShortcuts: 'on' });
  });
  it('can start off (?shortcuts=off) and every change is an event; a non-change is not logged', () => {
    const sim = new MissionSim(plan, ab, { sessionId: 'S-K2', input: { singleKeyShortcuts: 'off' } }, undefined, clocks);
    expect(sim.meta.input.singleKeyShortcuts).toBe('off');
    expect(sim.setSingleKeyShortcuts(false)).toBe(false);
    sim.acceptTask('T-A');
    expect(sim.setSingleKeyShortcuts(true)).toBe(true);
    expect(sim.setSingleKeyShortcuts(false)).toBe(true);
    const ev = sim.events().filter((e) => e.type === 'participant.shortcuts_changed');
    expect(ev.map((e) => [e.actor, e.data['singleKeyShortcuts']])).toEqual([['participant', 'on'], ['participant', 'off']]);
    expect(sim.meta.input.singleKeyShortcuts).toBe('off'); // meta keeps the INITIAL value
    expect(sim.snapshot().input.singleKeyShortcuts).toBe('off');
  });
  it('is not a simulation parameter: it does not change the configuration hashes', () => {
    const on = new MissionSim(plan, ab, { sessionId: 'S-K3' }, undefined, clocks);
    const off = new MissionSim(plan, ab, { sessionId: 'S-K4', input: { singleKeyShortcuts: 'off' } }, undefined, clocks);
    expect(off.meta.config).toEqual(on.meta.config);
  });
  it('CSV: single_key_shortcuts column; unknown in files before block 8', () => {
    const s = new MissionSim(plan, ab, { sessionId: 'S-K5', input: { singleKeyShortcuts: 'off' } }, undefined, clocks).exportSession();
    expect(sessionIds(s).single_key_shortcuts).toBe('off');
    const header = eventsCsv(s).split('\r\n')[0]!.split(',');
    expect(header).toContain('single_key_shortcuts');
    const old = JSON.parse(JSON.stringify(s)) as { meta: Record<string, unknown> }; delete old.meta['input'];
    expect(sessionIds(old).single_key_shortcuts).toBe(UNKNOWN);
  });
});

describe('version label (approved: 0.3.0-b8)', () => {
  it('changes the label only: schema and build identity stay', () => {
    const sim = new MissionSim(plan, ab, { sessionId: 'S-V' }, undefined, clocks);
    expect(APP_VERSION).toBe('0.4.0-b9');
    expect(SESSION_SCHEMA).toBe('airport-hri-lab/session@0.3');
    expect(sim.meta.appVersion).toBe('0.4.0-b9');
    expect(Object.keys(sim.meta.build)).toEqual(expect.arrayContaining(['commit', 'builtAtUtc', 'treeClean']));
  });
});

describe('screen-reader announcement of the panel (4.1.3)', () => {
  const ann = (id: string) => kioskAnnouncement(kioskModel(buildEntry(CATALOGUE.find((e) => e.id === id)!).snapshot()));
  it('announces when «Reanudar» becomes available or is withdrawn, although the title does not change', () => {
    const near = ann('ST-14'), recovered = ann('ST-15');
    expect(near).toBe('Te espero aquí. Te has quedado atrás. Acércate para continuar.');
    expect(recovered).toBe('Te espero aquí. Ya estás cerca. Pulsa «Reanudar» para seguir.');
  });
  it('leaves out the remaining distance (it changes every 100 ms) and keeps the block notice', () => {
    expect(ann('ST-07')).toBe('Sígueme. Mostrador A');
    expect(ann('ST-12')).toBe('Sígueme. Mostrador A Hay alguien delante: me detengo hasta que quede libre.');
  });
  it('task, selection, confirmation and success are announced with their own texts', () => {
    expect(ann('ST-03')).toBe('¿A qué mostrador vas?');
    expect(ann('ST-05')).toBe('¿Te acompaño a este mostrador? Mostrador A');
    expect(ann('ST-17')).toBe('Has llegado ✓ Mostrador A');
    expect(ann('ST-09')).toBe('Sígueme. Acércate al robot para usar su pantalla.');
  });
});
