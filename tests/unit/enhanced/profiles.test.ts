// Enhanced G.1: graphics-profile selection (Master Plan v1.0 §5.2, §5.10 (b)).
import { describe, it, expect } from 'vitest';
import { selectProfile, profileNotice, GRAPHICS_PROFILES, DEFAULT_PROFILE } from '../../../src/scene/enhanced/profiles.ts';

describe('graphics profile selection', () => {
  it('defaults to legacy (the Academic Edition scene) with no notice', () => {
    const s = selectProfile('');
    expect(DEFAULT_PROFILE).toBe('legacy');
    expect(s.profile.id).toBe('legacy'); expect(s.source).toBe('default'); expect(s.implemented).toBe(true);
    expect(profileNotice(s)).toBeNull();
  });
  it('takes the URL first, then the build configuration', () => {
    expect(selectProfile('?gfx=balanced', 'performance').profile.id).toBe('balanced');
    expect(selectProfile('?gfx=balanced', 'performance').source).toBe('url');
    expect(selectProfile('?participant=X', 'performance').profile.id).toBe('performance');
    expect(selectProfile('?participant=X', 'performance').source).toBe('config');
    expect(selectProfile('?gfx=LEGACY').profile.id).toBe('legacy');
  });
  it('never guesses: an unknown value falls back to legacy and is reported', () => {
    const s = selectProfile('?gfx=ultra');
    expect(s.profile.id).toBe('legacy'); expect(s.rejected).toBe('ultra');
    expect(profileNotice(s)).toMatch(/«ultra» desconocido/);
  });
  it('since G.3 the three Enhanced profiles render the Enhanced scene as development profiles, not for study sessions', () => {
    for (const id of ['performance', 'balanced', 'cinematic'] as const) {
      const s = selectProfile(`?gfx=${id}`);
      expect(GRAPHICS_PROFILES[id].status).toBe('development');
      expect(s.implemented).toBe(true);
      expect(profileNotice(s)).toMatch(/no usar en sesiones de estudio/);
    }
    // the budgets of §8.2 tie the DPR caps and the lighting tiers to the profiles; legacy stays the reference, untouched
    expect([GRAPHICS_PROFILES.performance.dprCap, GRAPHICS_PROFILES.balanced.dprCap, GRAPHICS_PROFILES.cinematic.dprCap]).toEqual([1, 1.5, 2]);
    expect([GRAPHICS_PROFILES.performance.lighting?.shadowMap, GRAPHICS_PROFILES.balanced.lighting?.shadowMap, GRAPHICS_PROFILES.cinematic.lighting?.shadowMap]).toEqual([0, 0, 4096]); // Balanced: contact shadows and occlusion only (§4.3, §5.2)
    expect(GRAPHICS_PROFILES.legacy).toMatchObject({ status: 'reference', dprCap: null, lighting: null });
  });
});
