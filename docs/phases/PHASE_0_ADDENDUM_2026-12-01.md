# Phase 0 Addendum — Documentation integration and modeling proposal v0.2

Date: 2026-12-01 · Status: delivered to Work for audit · Iteration limited to documentation (no geometry, no tool installation, no Phase 1).

## 1. What has been incorporated
- The four academic originals and the master v1 in `docs/academic/` (kept unchanged; the Excel file additionally exported to read-only Markdown).
- `docs/TRACEABILITY.md`: cases C01–C10 ↔ techniques ↔ R1–R15 ↔ roadmap criteria ↔ phases; postponed functions; mapping of academic IDs ↔ technical IDs.
- `docs/ROADMAP.md` v0.2: Phase 1 = functional A/B mission on P2 (C02, C06, C04), with a decisive test and four outcomes; Phases 2–3 = support for C01/C03/C07/C08 and C09/C10; patrol and control room postponed (optional Phase 4).
- `docs/research/MODELING_PIPELINE_PROPOSAL.md` v0.2 with Work's five adjustments.
- New verified sources: **S-01** original IIAC press release (URL, attachments, official photo of the guide/patrol robot), **S-10** presentation by Seo (IIAC) with slides 11–12, **T-12** Aena/Exterior Plus catalog p. 14. S-11 (ZDNet) recorded as pending.
- `ROBOT_SPECIFICATION.md` §2b expanded with the official photo; `CLAUDE.md` with the roles from the master; `PROJECT_SCOPE.md` v0.2; D-013 revised, D-014 (approved scenario), D-015 (third-party material, open), D-016 (attempt contract).

## 2. Findings Work should know about
1. The "P2 check-in drawing hosted by Aena" is page 14 of a **commercial catalog of advertising media** (Exterior Plus) hosted on aena.es. It is useful for relative position (islands, security, accesses), **not** as an orientation drawing or a source of dimensions, and it is not distributable.
2. The original Incheon press release has been located and verified; its attachment 1 is the same photograph Hankyung published. It supports morphology, not dimensions.
3. The three press photos are already in the git history (commit ebc55b5). Options in `assets/MANIFEST.md`; decision D-015 pending from Fabricio. All new third-party material is in `assets/reference-private/` (ignored).
4. The ZDNet Korea article (R04/S-11) has not been verified against the text; it is not used as a source for the manufacturer.

## 3. Checks executed
- Download and analysis of the Aena PDF (103 pages, p. 14 identified and rendered), of the IIAC PDF (34 pages, slides 11–12 = pp. 20–21) and of attachment 1 of the press release (JPEG 6000×4002, hash differing from Hankyung's only due to recompression).
- Check that `assets/reference-private/` is ignored and that the patched documents contain the new IDs.

## 4. Pending decision (Fabricio / Work)
- Authorize D-013 v0.2 and the start of Phase 1.
- D-015 (git history).
- D-007: free text from the WoZ operator (still open).
- Date, duration and projector of the defense (affects the benchmark resolutions).
