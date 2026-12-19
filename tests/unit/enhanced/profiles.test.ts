// Enhanced G.1: graphics-profile selection (Master Plan v1.0 §5.2, §5.10 (b)).
import { describe, it, expect } from 'vitest';
import { selectProfile, profileNotice, rendersEnhanced, GRAPHICS_PROFILES, DEFAULT_PROFILE } from '../../../src/scene/enhanced/profiles.ts';

describe('graphics profile selection', () => {
  it('defaults to legacy (the Academic Edition scene) with no notice', () => {
    const s = selectProfile('');
    expect(DEFAULT_PROFILE).toBe('legacy');
    expect(s.profile.id).toBe('legacy'); expect(s.source).toBe('default'); expect(s.implemented).toBe(true);
    expect(profileNotice(s)).toBeNull();
  });
  it('takes the URL first, then the build configuration', () => {
    expect(selectProfile('?gfx=balanced', 'cinematic').profile.id).toBe('balanced');
    expect(selectProfile('?gfx=balanced', 'cinematic').source).toBe('url');
    expect(selectProfile('?participant=X', 'cinematic').profile.id).toBe('cinematic');
    expect(selectProfile('?participant=X', 'cinematic').source).toBe('config');
    expect(selectProfile('?gfx=LEGACY').profile.id).toBe('legacy');
  });
  it('never guesses: an unknown value falls back to legacy and is reported', () => {
    const s = selectProfile('?gfx=ultra');
    expect(s.profile.id).toBe('legacy'); expect(s.rejected).toBe('ultra');
    expect(profileNotice(s)).toMatch(/«ultra» desconocido/);
  });
  it('G.6 release: Balanced for studies (no notice), Cinematic for demonstrations (notice), Performance disabled (legacy, notice)', () => {
    const b = selectProfile('?gfx=balanced');
    expect(b.profile).toMatchObject({ id: 'balanced', status: 'available' }); expect(rendersEnhanced(b.profile)).toBe(true); expect(profileNotice(b)).toBeNull();
    const c = selectProfile('?gfx=cinematic');
    expect(c.profile).toMatchObject({ id: 'cinematic', status: 'demo' }); expect(rendersEnhanced(c.profile)).toBe(true); expect(profileNotice(c)).toMatch(/para demostraciones/);
    // D-050: a request for Performance draws the v1.0 scene and says so; the budgets are not relaxed
    for (const s of [selectProfile('?gfx=performance'), selectProfile('', 'performance')]) {
      expect(s.profile.id).toBe('legacy'); expect(s.disabled).toBe('performance'); expect(rendersEnhanced(s.profile)).toBe(false);
      expect(profileNotice(s)).toMatch(/«Performance» deshabilitado/);
    }
    expect(GRAPHICS_PROFILES.performance.status).toBe('disabled'); expect(rendersEnhanced(GRAPHICS_PROFILES.performance)).toBe(false);
    // the budgets of §8.2 tie the DPR caps and the lighting tiers to the profiles; legacy stays the reference, untouched
    expect([GRAPHICS_PROFILES.performance.dprCap, GRAPHICS_PROFILES.balanced.dprCap, GRAPHICS_PROFILES.cinematic.dprCap]).toEqual([1, 1.5, 2]);
    expect([GRAPHICS_PROFILES.performance.lighting?.shadowMap, GRAPHICS_PROFILES.balanced.lighting?.shadowMap, GRAPHICS_PROFILES.cinematic.lighting?.shadowMap]).toEqual([0, 0, 4096]); // Balanced: contact shadows and occlusion only (§4.3, §5.2)
    expect(GRAPHICS_PROFILES.legacy).toMatchObject({ status: 'reference', dprCap: null, lighting: null });
  });
});
