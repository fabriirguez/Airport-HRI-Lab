# Technical documentation

Engineering documentation of **Airport HRI Lab**: drawings, 3D models, renders, diagrams, validation and traceability, **derived from the actual geometry and data** of the final version of the simulator (tag `final-2026-12-11`, commit `7976663`). The goal is that any element visible in the simulation can be looked up here: its drawing, its exported model, the code file it comes from and its limitations.

> **Notice.** The robot «Compañero» is an in-house design (D-024) and the terminal is a didactic reconstruction of Madrid-Barajas T4-P2 (hypothetical scenario). The robot drawings are not those of a manufacturable product, and the T4 drawings are not official Aena drawings. Dimensions are exact with respect to the **simulated model**.

## Status by phase

| Phase | Content | Status |
|---|---|---|
| A | Structure, verified audit, sheet standard, manifest, coverage matrix | delivered |
| B | Robot: sheets ROB-001 to ROB-010, GLB, `.blend`, WebGL and Cycles renders, provisional robot, evolution and validation | delivered; sheets regenerated in C because of a fix in the hidden-line engine |
| C | T4 terminal: sheets T4-001 to T4-011, occupancy maps and A* routes (A/B and check-in), comparison with our own measurements, GLB, `.blend` (private release), renders and validation | delivered for review |
| D | T4 identifier validation closed; architecture v1.0 with 13 diagrams checked against the code; documentation of the 8 HTML interfaces with screenshots of the final version (coverage 94/94); consistency of `ROBOT_SPECIFICATION.md` §5, TRACEABILITY, ROADMAP and DATA_DICTIONARY. **D6:** correction of the 28 findings of an independent review, with before/after regressions | delivered for review |
| E | Bilingual README, visual identity, `CITATION.cff` | pending |
| F | `npm run docs:build`, verification and closure | pending |

## Index

| Document | Content |
|---|---|
| [AUDIT.md](AUDIT.md) | Baseline audit, checked against the code (28 checks) |
| [TOOLS.md](TOOLS.md) | Tools, versions, formats, conventions, reproducibility, storage and risks |
| [robot/](robot/README.md) | Robot Compañero, provisional robot and design evolution |
| [t4/](t4/README.md) | Terminal T4-P2: sheets, dimensions with provenance, navigation, observations and sources |
| [models/](models/README.md) | 3D models (GLB, `.blend`) |
| [renders/](renders/README.md) | WebGL and Cycles renders |
| [diagrams/](diagrams/README.md) | Mermaid diagrams: architecture ARQ-01…ARQ-13 ([docs/ARCHITECTURE.md](../ARCHITECTURE.md)) and robot |
| [interfaces/](interfaces/README.md) | The 8 HTML interfaces (panel, card, notice, controls, researcher, operator, player, inspection) with screenshots of the final version |
| [history/](history/ARCHITECTURE_v0.1.md) | Superseded documents kept as a record (architecture v0.1) |
| [results/](results/README.md) | Already existing verified results (tests and performance) |
| [validation/](validation/README.md) | Generation manifest, coverage matrix, comparisons and sheet template |

**Previous documentation kept unchanged:** [`DECISIONS.md`](../../DECISIONS.md), [`SOURCE_REGISTER.md`](../../SOURCE_REGISTER.md), [`docs/LIMITATIONS.md`](../LIMITATIONS.md), [`docs/STATE_CATALOGUE.md`](../STATE_CATALOGUE.md) and [`docs/phases/`](../phases/).

**Previous documentation annotated in phase D**, keeping its history and without changing any status:
- [`ROBOT_SPECIFICATION.md`](../../ROBOT_SPECIFICATION.md) §5: initial specification, effective implementation and limitations;
- [`docs/TRACEABILITY.md`](../TRACEABILITY.md);
- [`docs/ROADMAP.md`](../ROADMAP.md);
- [`docs/DATA_DICTIONARY.md`](../DATA_DICTIONARY.md): three rows corrected.

**Superseded documentation.** [`docs/ARCHITECTURE.md`](../ARCHITECTURE.md) moves to v1.0; v0.1 is preserved in `history/`.
