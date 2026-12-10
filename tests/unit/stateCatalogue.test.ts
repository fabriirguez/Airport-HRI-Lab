// Block 8 (F2-2, F2-3): the state catalogue covers the robot FSM and the passenger panel, each entry reaches the state it
// declares with the real mission, and docs/STATE_CATALOGUE.md is the generated file (UPDATE_CATALOGUE=1 rewrites it).
import { describe, it, expect } from 'vitest';
import { readFileSync, writeFileSync } from 'node:fs';
import { CATALOGUE } from '../../src/apps/inspect/stateCatalogue.ts';
import { ROBOT_STATES, KIOSK_SCREENS } from '../../src/sim/mission/mission.ts';
import { catalogueMarkdown, viewOf } from '../../tools/catalogue/catalogueDoc.ts';

const DOC = 'docs/STATE_CATALOGUE.md';
const views = CATALOGUE.map(viewOf);

describe('state catalogue (block 8)', () => {
  it('ids are unique, consecutive and do not use the S-xx prefix of the source register', () => {
    expect(CATALOGUE.map((e) => e.id)).toEqual(CATALOGUE.map((_, i) => `ST-${String(i + 1).padStart(2, '0')}`));
  });

  it.each(views.map((v) => [v.entry.id, v] as const))('%s reaches the state it declares with the real mission', (_id, v) => {
    const x = v.entry.expect;
    if (v.entry.ui?.gate) { expect(v.snap).toBeNull(); return; }
    const s = v.snap!;
    expect(s.robot.state).toBe(x.robot);
    expect(s.kiosk).toBe(x.kiosk);
    expect(v.panel!.view).toBe(x.view);
    expect(s.attempt.status).toBe(x.attempt);
    expect(s.meta.conditions).toEqual({ following: v.entry.following, collisions: v.entry.collisions, control: v.entry.control ?? 'scripted', channel: v.entry.control === 'wizard' ? 'oral_request_written_response' : 'screen' });
    if (x.recovered !== undefined) expect(s.follow.recovered).toBe(x.recovered);
    if (x.errors !== undefined) expect(s.attempt.errors).toBe(x.errors);
    if (x.boardReadable !== undefined) expect(v.boardReadable).toBe(x.boardReadable);
    if (v.entry.errorKind) expect(v.errors).toContain(v.entry.errorKind);
    else expect(v.errors).toEqual([]);
  });

  it('covers every robot state and every panel screen, plus out of range, success and stand-by', () => {
    for (const r of ROBOT_STATES) expect(views.some((v) => v.snap?.robot.state === r), r).toBe(true);
    for (const k of KIOSK_SCREENS) expect(views.some((v) => v.panel?.view === k), k).toBe(true);
    for (const k of ['out_of_range', 'success', 'standby']) expect(views.some((v) => v.panel?.view === k), k).toBe(true);
    // both scenarios, both block-7 conditions, and the errors (R10: "incluidos errores")
    expect(new Set(CATALOGUE.map((e) => e.scenario))).toEqual(new Set(['ab', 'facturacion']));
    expect(CATALOGUE.some((e) => e.following === 'adaptive') && CATALOGUE.some((e) => e.collisions === 'on')).toBe(true);
    expect(new Set(CATALOGUE.map((e) => e.errorKind).filter(Boolean))).toEqual(new Set(['wrong_destination_requested', 'wrong_counter_reached']));
  });

  it('every robot look is told apart by its texts, not only by colour (WCAG 1.4.1)', () => {
    const byLook = new Map<string, string>();
    for (const v of views) if (v.look) {
      const key = v.look.route ? `${v.look.state}+${v.look.route.state}` : v.look.state;
      // destination-dependent words are removed: what must differ is the kind of message
      const texts = `${v.front!.title.replace(/Mostrador(es)? [^·]+/, 'X')}|${v.rear!.title}`;
      if (!byLook.has(key)) byLook.set(key, texts);
    }
    const all = [...byLook.values()];
    expect(new Set(all).size, JSON.stringify([...byLook])).toBe(all.length);
  });

  it(`${DOC} is the generated file`, () => {
    const md = catalogueMarkdown();
    if (process.env['UPDATE_CATALOGUE'] === '1') writeFileSync(DOC, md);
    expect(readFileSync(DOC, 'utf8')).toBe(md);
  }, 60_000); // 31 entries rebuilt with the real mission (block 9 added C09)
});
