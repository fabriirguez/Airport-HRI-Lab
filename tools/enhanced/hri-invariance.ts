// Enhanced G.2 · minimal operational HRI signal invariance (Master Plan v1.0 §14.3, GN-2): every robot signal and the
// wayfinding signs measured ON THEIR OWN against `legacy`, under matched conditions (§14.4: same camera pose, FOV 70°,
// viewport 1600 × 1000, DPR 1, buffer size), in the pilot development view, headed Chrome with the real GPU, offline.
// Noise floor first: `legacy` is captured three times (fresh page loads) and the tolerances are read against that floor.
// Pixels: mean sRGB of a 7 × 7 window at a probe point on the visible face of each part (PilotApp.tsx ROBOT_PROBES, SIGN_PROBES).
// Usage: npx vite build && npx vite preview --port 4174 --host 127.0.0.1 &
//        node --no-warnings tools/enhanced/hri-invariance.ts http://127.0.0.1:4174 [tier] [out dir] [section|terminal]
import { chromium } from '@playwright/test';
import { mkdirSync, writeFileSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://127.0.0.1:4174';
const TIER = process.argv[3] ?? 'g2'; // G.3: the lighting tier of the profile measured (g2 = the G.2 pilot look)
const OUT = process.argv[4] ?? 'docs/enhanced/g2';
const SCOPE = process.argv[5] ?? 'section'; // G.6: 'terminal' = the scene of the Enhanced profiles in sessions
const LOOKS = ['idle', 'help', 'guiding', 'paused', 'waiting', 'arrived'];
const LEGACY_REPEATS = 3;
type RGB = [number, number, number];
type Sample = { station: string; buffer: [number, number]; dpr: number; probes: Record<string, { x: number; y: number; rgb: RGB }> };

// ---- colour science (sRGB D65 → CIELAB, CIEDE2000; WCAG relative luminance and contrast)
const lin = (c: number) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
const luminance = ([r, g, b]: RGB) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
const contrast = (a: RGB, b: RGB) => { const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number]; return (l1 + 0.05) / (l2 + 0.05); };
function lab([r, g, b]: RGB): [number, number, number] {
  const [R, G, B] = [lin(r), lin(g), lin(b)];
  const X = (0.4124 * R + 0.3576 * G + 0.1805 * B) / 0.95047, Y = 0.2126 * R + 0.7152 * G + 0.0722 * B, Z = (0.0193 * R + 0.1192 * G + 0.9505 * B) / 1.08883;
  const f = (t: number) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}
function deltaE2000(c1: RGB, c2: RGB): number {
  const [L1, a1, b1] = lab(c1), [L2, a2, b2] = lab(c2), rad = Math.PI / 180;
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cb = (C1 + C2) / 2, G = 0.5 * (1 - Math.sqrt(Cb ** 7 / (Cb ** 7 + 25 ** 7)));
  const a1p = (1 + G) * a1, a2p = (1 + G) * a2, C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
  const h = (b: number, a: number) => { const v = Math.atan2(b, a) / rad; return v < 0 ? v + 360 : v; };
  const h1p = h(b1, a1p), h2p = h(b2, a2p), dLp = L2 - L1, dCp = C2p - C1p;
  let dhp = 0; if (C1p * C2p !== 0) { dhp = h2p - h1p; if (dhp > 180) dhp -= 360; else if (dhp < -180) dhp += 360; }
  const dHp = 2 * Math.sqrt(C1p * C2p) * Math.sin((dhp / 2) * rad), Lbp = (L1 + L2) / 2, Cbp = (C1p + C2p) / 2;
  let hbp = h1p + h2p; if (C1p * C2p !== 0) { if (Math.abs(h1p - h2p) > 180) hbp += h1p + h2p < 360 ? 360 : -360; hbp /= 2; }
  const T = 1 - 0.17 * Math.cos((hbp - 30) * rad) + 0.24 * Math.cos(2 * hbp * rad) + 0.32 * Math.cos((3 * hbp + 6) * rad) - 0.2 * Math.cos((4 * hbp - 63) * rad);
  const dTh = 30 * Math.exp(-(((hbp - 275) / 25) ** 2)), Rc = 2 * Math.sqrt(Cbp ** 7 / (Cbp ** 7 + 25 ** 7));
  const Sl = 1 + (0.015 * (Lbp - 50) ** 2) / Math.sqrt(20 + (Lbp - 50) ** 2), Sc = 1 + 0.045 * Cbp, Sh = 1 + 0.015 * Cbp * T, Rt = -Math.sin(2 * dTh * rad) * Rc;
  return Math.sqrt((dLp / Sl) ** 2 + (dCp / Sc) ** 2 + (dHp / Sh) ** 2 + Rt * (dCp / Sc) * (dHp / Sh));
}

// ---- capture
mkdirSync(OUT, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--window-position=0,0', '--window-size=1600,1000'] });
const context = await browser.newContext({ viewport: { width: 1600, height: 1000 }, deviceScaleFactor: 1 });
const external: string[] = [];
await context.route('**/*', (route) => { const u = new URL(route.request().url()); if (u.hostname === '127.0.0.1' || u.hostname === 'localhost' || u.protocol === 'data:' || u.protocol === 'blob:') return route.continue(); external.push(u.href); return route.abort(); });
const page = await context.newPage();
async function sample(variant: string, station: string, look: string): Promise<Sample> {
  await page.goto(`${BASE}/?view=enhanced-pilot&variant=${variant}&tier=${TIER}&station=${station}&look=${look}&scope=${SCOPE}&ui=0`);
  await page.waitForFunction(() => (window as unknown as { __hriPilot?: { state(): { ready: boolean } } }).__hriPilot?.state().ready === true, undefined, { timeout: 60_000 });
  await page.waitForTimeout(1500);
  return page.evaluate(() => (window as unknown as { __hriPilotProbe: { sample(r: number): Sample } }).__hriPilotProbe.sample(3));
}
type Run = { station: string; look: string; legacy: Sample[]; enhanced: Sample };
const runs: Run[] = [];
const plan: Array<[string, string]> = [...['CS-3', 'CS-4'].flatMap((s) => LOOKS.map((l) => [s, l] as [string, string])), ['CS-1', 'guiding'], ['CS-2', 'guiding']];
for (const [station, look] of plan) {
  const legacy: Sample[] = []; for (let i = 0; i < LEGACY_REPEATS; i++) legacy.push(await sample('legacy', station, look));
  runs.push({ station, look, legacy, enhanced: await sample('enhanced', station, look) });
  console.log(station, look, 'done');
}
await browser.close();

// ---- analysis
// intended differences of the Enhanced profiles, each with its perceptual-change entry (P-8): reported, not failures
const INTENDED: Record<string, string> = TIER === 'g2' ? {} : { blockSign: 'PC-G3-1 + PC-G6-1 (T4-OBS-3, H-8): the block sign faces are visible, with corrected typography', shellRear: 'PC-G5-2 + PC-G6-2 (H-6): rear grille and seams of the industrial finish', arrivalArc: 'PC-G5-1 (OBS-2, H-7): the arc is in front of the robot; same material (unit test), measured at another point and over another floor' };
const intended: Array<Record<string, unknown>> = [];
const SIGNALS: Record<string, { tolDE: number; lum: boolean }> = { band: { tolDE: 3, lum: true }, helpGrip: { tolDE: 3, lum: true }, helpLabel: { tolDE: 2, lum: true }, frontScreen: { tolDE: 2, lum: true }, rearDisplay: { tolDE: 2, lum: true }, flagBack: { tolDE: 3, lum: true }, arrivalArc: { tolDE: 3, lum: true }, board: { tolDE: 2, lum: true }, blockSign: { tolDE: 2, lum: true }, numberStrip: { tolDE: 2, lum: true } };
const mean = (xs: RGB[]): RGB => [0, 1, 2].map((i) => xs.reduce((s, x) => s + x[i]!, 0) / xs.length) as RGB;
const rows: Array<Record<string, unknown>> = []; const failures: string[] = []; let noiseFloor = 0;
for (const r of runs) {
  for (const [probe, spec] of Object.entries(SIGNALS)) {
    if (!r.enhanced.probes[probe]) continue;
    const L = r.legacy.map((s) => s.probes[probe]!.rgb), Lm = mean(L), E = r.enhanced.probes[probe]!.rgb;
    const noise = Math.max(...L.flatMap((a) => L.map((b) => deltaE2000(a, b)))); noiseFloor = Math.max(noiseFloor, noise);
    const dE = deltaE2000(Lm, E), dLum = luminance(Lm) > 0.002 ? luminance(E) / luminance(Lm) - 1 : 0;
    // the arc is drawn only while waiting / arrived; elsewhere the probe sees the floor (not a signal): skipped
    if (probe === 'arrivalArc' && !['waiting', 'arrived'].includes(r.look)) continue;
    // the pennant is shown only while guiding, stopped, waiting or arrived (conceptB.ts); otherwise the probe sees the floor
    if (probe === 'flagBack' && !['guiding', 'paused', 'waiting', 'arrived'].includes(r.look)) continue;
    const ok = dE <= spec.tolDE + noise && Math.abs(dLum) <= 0.1;
    if (!ok && INTENDED[probe]) { intended.push({ station: r.station, look: r.look, signal: probe, deltaE2000: +dE.toFixed(2), luminanceChange: +(dLum * 100).toFixed(1), entry: INTENDED[probe] }); continue; }
    if (!ok) failures.push(`${r.station} ${r.look} ${probe}: ΔE2000 ${dE.toFixed(2)} (tolerance ${spec.tolDE} + noise ${noise.toFixed(2)}), luminance ${(dLum * 100).toFixed(1)} %`);
    rows.push({ station: r.station, look: r.look, signal: probe, legacy: Lm.map((x) => Math.round(x)), enhanced: E.map((x) => Math.round(x)), deltaE2000: +dE.toFixed(2), noise: +noise.toFixed(2), luminanceChange: +(dLum * 100).toFixed(1), ok });
  }
}
// contrasts: band vs the adjacent shell (front and rear), robot vs background at CS-4; both ≥ legacy − 5 % / ≥ legacy
const contrasts: Array<Record<string, unknown>> = [];
for (const r of runs.filter((x) => x.station === 'CS-3' || x.station === 'CS-4')) {
  const shell = r.station === 'CS-3' ? 'shellFront' : 'shellRear';
  const L = mean(r.legacy.map((s) => s.probes['band']!.rgb)), Ls = mean(r.legacy.map((s) => s.probes[shell]!.rgb)), E = r.enhanced.probes['band']!.rgb, Es = r.enhanced.probes[shell]!.rgb;
  const cl = contrast(L, Ls), ce = contrast(E, Es), ok = ce >= cl * 0.95;
  if (!ok) failures.push(`${r.station} ${r.look} band vs shell contrast ${ce.toFixed(2)} < legacy ${cl.toFixed(2)} − 5 %`);
  contrasts.push({ station: r.station, look: r.look, pair: `band/${shell}`, legacy: +cl.toFixed(3), enhanced: +ce.toFixed(3), ok });
  if (r.station === 'CS-4') {
    const bg = (s: Sample) => mean([s.probes['bgLeft']!.rgb, s.probes['bgRight']!.rgb]);
    const cl2 = contrast(Ls, mean(r.legacy.map(bg))), ce2 = contrast(Es, bg(r.enhanced)), ok2 = ce2 >= cl2;
    contrasts.push({ station: r.station, look: r.look, pair: 'robot shell/background', legacy: +cl2.toFixed(3), enhanced: +ce2.toFixed(3), ok: ok2, note: ok2 ? '' : 'robot vs background lower than legacy' });
    if (!ok2) failures.push(`${r.station} ${r.look} robot vs background contrast ${ce2.toFixed(2)} < legacy ${cl2.toFixed(2)}`);
  }
}
// separation between states: pairwise ΔE2000 of the band colour (and coral vs amber), not lower than legacy by more than 10 %
const sep: Array<Record<string, unknown>> = [];
for (const station of ['CS-3', 'CS-4']) {
  const byLook = (variant: 'legacy' | 'enhanced') => Object.fromEntries(runs.filter((r) => r.station === station).map((r) => [r.look, variant === 'legacy' ? mean(r.legacy.map((s) => s.probes['band']!.rgb)) : r.enhanced.probes['band']!.rgb]));
  const Lb = byLook('legacy'), Eb = byLook('enhanced');
  for (let i = 0; i < LOOKS.length; i++) for (let j = i + 1; j < LOOKS.length; j++) {
    const a = LOOKS[i]!, b = LOOKS[j]!, dl = deltaE2000(Lb[a]!, Lb[b]!), de = deltaE2000(Eb[a]!, Eb[b]!);
    if (dl < 1) continue; // same band colour in both looks (e.g. two coral looks): nothing to separate
    const ok = de >= dl * 0.9; if (!ok) failures.push(`${station} band ${a} vs ${b}: ΔE ${de.toFixed(2)} < legacy ${dl.toFixed(2)} − 10 %`);
    sep.push({ station, pair: `${a}/${b}`, legacy: +dl.toFixed(2), enhanced: +de.toFixed(2), ok });
  }
}
const report = { note: 'Minimal operational HRI invariance of the G.2 pilot (Master Plan §14.3, GN-2): each signal against legacy under matched conditions (1600 × 1000 @ DPR 1, fov 70°, same pose); legacy captured 3 times for the noise floor. Generated by tools/enhanced/hri-invariance.ts.', date: new Date().toISOString(), conditions: { viewport: [1600, 1000], dpr: 1, fov: 70, window: '7 × 7 px', legacyRepeats: LEGACY_REPEATS }, externalRequests: external, noiseFloorDeltaE: +noiseFloor.toFixed(3), signals: rows, contrasts, stateSeparation: sep, intendedChanges: intended, failures, pass: failures.length === 0 };
writeFileSync(`${OUT}/hri-invariance${TIER === 'g2' ? '' : '-' + TIER}.json`, JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify({ noiseFloor: report.noiseFloorDeltaE, tier: TIER, intended: intended.length, signals: rows.length, maxDeltaE: Math.max(...rows.map((r) => r['deltaE2000'] as number)), contrasts: contrasts.length, separation: sep.length, failures, external }, null, 1));
