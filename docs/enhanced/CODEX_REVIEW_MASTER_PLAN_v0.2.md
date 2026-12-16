# Codex review of the Enhanced Edition Master Plan v0.2 (Phase G.0)

| | |
|---|---|
| Reviewed document | `AIRPORT_HRI_ENHANCED_MASTER_PLAN.md` v0.2, SHA-256 `4b9e33deee1732ab999a43ae32418573b1a7c31d92f8c53152d9a33f73662193` |
| Repository state | `main` = `af7d6d0` in `~/Projects/Airport-HRI-Lab-publish` |
| Reviewer | Codex CLI 0.174.0, `codex exec -s read-only -C <repo>`, single pass, authorised by Fabricio on 2026-12-16 |
| Scope given to Codex | the 8 areas requested by Fabricio; only problems that could really compromise the implementation (blocking or major), at most 12, no style or preferences |
| Side effects | none: `git status --porcelain` empty before and after; Codex reports no builds, tests, benchmarks or installs |
| Verification | every finding was checked by Claude Code against the code and the plan (section "Verification" under each finding) |
| Status of the fixes | **not applied to the plan.** They are proposed for v0.3 and wait for Fabricio's OK |

Codex's text is reproduced below as delivered, with one editorial change: absolute local paths were rewritten as repository-relative paths.

## Summary

| ID | Title | Area(s) | Severity (Codex) | Verified | Proposed handling in v0.3 |
|---|---|---|---|---|---|
| F-1 | The footprint gate rejects required architecture | 1, 7, 8 | blocking | **confirmed** | rewrite EG-5 / GN-3 as a collision-relevant check by height band, with overhead and furniture-envelope classes |
| F-2 | Replay lacks a graphics identity and fallback fidelity contract | 3 | major | **confirmed** (design gap) | §5.10: verify profile + asset-manifest hash in Replay; rule for fallback intervals; tests |
| F-3 | Render snapshots cannot verify whole-frame peak budgets | 4, 8 | major | **confirmed** | per-frame aggregation of all passes (`info.autoReset = false`), frame maxima exported each second |
| F-4 | The native-resolution glyph gate conflicts with DPR caps | 5, 8 | major | **confirmed**, with an addition | compare at matched viewport/DPR; per-profile legibility minima; DPR cap registered as a perceptual change |
| F-5 | State-colour separation does not establish signal invariance | 5 | major | **confirmed** | absolute per-state colour and luminance tolerances vs matched `legacy` for band, grip, pennant and arc |

Areas with no blocking or major issue according to Codex: **2** (Blender–glTF–three.js integration) and **6** (resources, GPU memory and storage). Areas 3, 4, 5, 7 and 8 are covered by F-1…F-5.

Codex's verdict: *"The plan is implementable through G.1–G.2 once these findings are addressed. The modular architecture, Blender pipeline and offline strategy do not require redesign; the necessary corrections concern geometric acceptance, Replay fidelity and measurement contracts. These should be settled before the pilot's go/no-go decision so that a technically correct implementation has attainable, verifiable gates."*

---

## F-1 · The footprint gate rejects required architecture
- **Area:** 1, 7, 8 · **Severity:** blocking · **Plan section(s):** §5.1 rule 2, §11 EG-5, §13.7 GN-3
- **Problem (Codex):** Requiring every instance's projected geometry to remain inside its semantic footprint, with no geometry over walkable cells, rejects roofs, overhead tree arms and hanging signs. Even existing desk fronts extend beyond their island faces by more than the proposed 0.02 m tolerance.
- **Evidence (Codex):** PY-2 has radius 0.6 m in `src/data/floorplans/t4-p2-checkin.json:140`, while `src/scene/Terminal.tsx:90` places branches extending 3.6 m horizontally from a height of 7 m. `src/scene/Checkin.tsx:23` places desk fronts outside the island face.
- **Consequence (Codex):** Correct pilot modules cannot pass acceptance without distorting the architecture or changing frozen navigation.
- **Minimal fix (Codex):** Apply navigation consistency checks to collision-relevant solid geometry over the actors' occupied height range, with explicit overhead and non-colliding classifications. Define baseline visual envelopes for furniture overhangs and separate dimensional/seam checks for roofs and suspended elements.

**Verification (Claude Code): confirmed.**
- `Terminal.tsx` L92–93: the four arms end at ±3.6 m from the trunk axis, at about the roof height; the plan circle of each tree has r = 0.6 m. The roof, skylights, ribs, island signs, block signs and the board also project over walkable cells.
- `src/sim/world/checkin.ts` L81/L85: each desk sits on the island face line (`faceX = rect.x` for the west face). `Checkin.tsx` L23 translates the desk fronts to `faceX + normal · 0.07` with depth 0.14 m, so they protrude **0.14 m** outside the island rectangle; the gantry posts sit at 0.30 m. None of them is a navigation element (only barriers and kiosks are added to the grid, D-028). The v1.0 geometry itself would therefore fail EG-5 as written.
- The underlying intent of EG-5 (what can be bumped into must match what blocks the grid) remains valid; the wording is what has to change.

## F-2 · Replay lacks a graphics identity and fallback fidelity contract
- **Area:** 3 · **Severity:** major · **Plan section(s):** §5.10, §11 EG-1b, §15.3
- **Problem (Codex):** The plan records an asset-manifest hash but does not require Replay to compare it with installed assets. Replay also selects the starting profile without specifying how a recorded mid-session fallback affects the displayed visual condition or its fidelity.
- **Evidence (Codex):** an inferred design gap in §5.10: missing profiles trigger a note, but mismatching asset hashes and fallback intervals have no corresponding rule. Existing Replay explicitly verifies configuration hashes in `src/sim/replay/replay.ts:74` and declares reconstruction limitations in `src/sim/replay/replay.ts:117`.
- **Consequence (Codex):** Replay can show a different asset revision — or Enhanced graphics after the participant experienced `legacy` — without identifying that visual reconstruction as approximate.
- **Minimal fix (Codex):** Require Replay to resolve and verify the recorded profile and manifest hash, declaring any substitution explicitly. Specify whether fallback events change the replayed scene or mark affected intervals as visually approximate, and cover both cases in compatibility tests.

**Verification (Claude Code): confirmed (design gap in the plan, not a code defect).** `replay.ts` L74–92 compares the file's configuration hashes with this build's and L116–124 records the limits as notes; §5.10 of the plan adds `meta.build.assets` and `system.graphics_fallback` but gives Replay no rule for either. The fix fits the existing D-034 pattern (fidelity declared per item).

## F-3 · Render snapshots cannot verify whole-frame peak budgets
- **Area:** 4, 8 · **Severity:** major · **Plan section(s):** §5.8, §8.2–§8.3, §11 EG-3
- **Problem (Codex):** Sampling renderer counters once per second cannot establish maximum per-frame calls or triangles. With contact-shadow or composer passes, retaining the current probe semantics can also report only the most recent render call rather than the complete visual frame.
- **Evidence (Codex):** `src/scene/RenderInfoProbe.tsx:11` returns the current counters directly. Installed three.js documents their reset on each render call and the need for explicit aggregation with multiple passes in `node_modules/three/src/renderers/WebGLRenderer.js:546`. §8.3 specifies one-second snapshots while §8.2 budgets include shadow/post passes.
- **Consequence (Codex):** EG-3 can pass despite over-budget frames or omitted auxiliary-pass costs, invalidating pilot extrapolation and profile acceptance.
- **Minimal fix (Codex):** Collect counters for every complete visual frame, aggregate all its rendering passes, and retain frame maxima; exporting those aggregates once per second is sufficient. Define GPU-query scope consistently with that complete-frame boundary.

**Verification (Claude Code): confirmed.** `WebGLRenderer.js` L540–552 (r187): "By default these data are reset at each render call but when having multiple render passes per frame (e.g. when using post processing) it can be preferred to reset with a custom pattern … `renderer.info.autoReset = false`"; `WebGLInfo.js` L65 `autoReset: true`. `RenderInfoProbe.tsx` reads `gl.info.render.*` directly. The plan's §8.3 item 5 ("render info sampled every second (max and mean)") gives the maximum of the samples, not of the frames — the same limitation that §2.10 now documents for v1.0.

## F-4 · The native-resolution glyph gate conflicts with DPR caps
- **Area:** 5, 8 · **Severity:** major · **Plan section(s):** §5.2, §8.3, §13.6–§13.7, §14.3
- **Problem (Codex):** The requirement that rendered glyph height in pixels never fall below `legacy` is incompatible with comparing native `legacy` at DPR 2 against Performance at DPR 1 or Balanced at DPR 1.5. Unchanged cameras and signal geometry necessarily produce fewer framebuffer pixels.
- **Evidence (Codex):** Proposed caps are in §5.2; the existing native benchmark uses a 1440 × 932 viewport at DPR 2 in `tools/bench/defense-rehearsal.ts:19`. The resulting pixel-height reduction is inferred from the proposed caps; no resolution-matching rule appears in §14.3.
- **Consequence (Codex):** A correct implementation fails GN-2/EG-4, or acceptance silently changes measurement units between profiles.
- **Minimal fix (Codex):** Compare asset/signal changes against `legacy` rendered at the same viewport and DPR. Measure angular or CSS-pixel size separately, and approve explicit legibility minima at each profile's delivered resolution.

**Verification (Claude Code): confirmed.** `defense-rehearsal.ts` L19–20: configurations 1920 × 1080 @ DPR 1 and 1440 × 932 @ DPR 2; v1.0 canvases use `dpr={[1, 2]}`, so `legacy` renders at DPR 2 on the native configuration, while §5.2 caps Performance at 1 and Balanced at 1.5.
**Addition (Claude Code, not from Codex):** the DPR cap is itself a change of visual condition with respect to the Academic Edition on a DPR 2 display (text and robot screens rendered with fewer pixels). If the caps are kept, they belong in the §7.4 register and in `PERCEPTUAL_CHANGES.md` (P-8), like any other H-x change.

## F-5 · State-colour separation does not establish signal invariance
- **Area:** 5 · **Severity:** major · **Plan section(s):** §5.4, §7.3–§7.4, §14.3
- **Problem (Codex):** Absolute colour deviation is bounded only for screen pixels. For the band, grip, pennant and arc, preserving pairwise colour separation does not constrain each state's hue or brightness relative to Academic rendering.
- **Evidence (Codex):** These signals use lit/emissive materials in `src/scene/robot/concepts/conceptB.ts:26` and `:65`; their state-dependent intensities are assigned in `conceptB.ts:102`. Consequently, retaining palette constants does not protect their rendered appearance when lighting, exposure or tone mapping changes.
- **Consequence (Codex):** EG-4 can accept materially altered HRI signals while claiming their colours and intensities remain invariant.
- **Minimal fix (Codex):** Add absolute per-state rendered colour and luminance tolerances against matched `legacy` captures for all four signal types, alongside separation tests. Intentional departures need an explicit acceptance exception through the perceptual-change process.

**Verification (Claude Code): confirmed.** `conceptB.ts` L26 `glow()` and L65 `flagMat()` are `MeshStandardMaterial` with emissive colour, so their rendered colour depends on lights, environment and tone mapping; L102–107 set colour and intensity per state through `setLight`. §14.3 bounds screens absolutely (ΔE2000 ≤ 2) but these four signals only by pairwise separation.

---

## What happens next (proposal, waiting for OK)
1. With Fabricio's OK, the five corrections (plus the F-4 addition) are written into **v0.3** of the plan; no new review round is proposed for them.
2. The open decisions P-1, P-3, P-5, P-6, P-9 and P-11 remain for the joint review with ChatGPT.
3. G.1 does not start until it is expressly authorised.
