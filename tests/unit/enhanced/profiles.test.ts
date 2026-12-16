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
  it('the three Enhanced profiles are declared as skeletons in G.1 and say so', () => {
    for (const id of ['performance', 'balanced', 'cinematic'] as const) {
      const s = selectProfile(`?gfx=${id}`);
      expect(GRAPHICS_PROFILES[id].status).toBe('skeleton');
      expect(s.implemented).toBe(false);
      expect(profileNotice(s)).toMatch(/esqueleto, todavía no implementado/);
    }
    expect(GRAPHICS_PROFILES.legacy.status).toBe('reference');
  });
});
