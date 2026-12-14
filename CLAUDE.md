# Airport HRI Lab

3D web simulator (React + TypeScript + Three.js) for evaluating passenger–airport service robot interaction as an academic instrument. It is not a video game or a visual demo.

## Priority rule: no assumptions
- Never invent facts, robot specifications, terminal dimensions, bibliographic references, pages, DOIs, results or the user's intent.
- Every statement about the reference system (the 2026 Incheon robot) or about T4 must be backed by an entry in `SOURCE_REGISTER.md`. Without a source, it is labeled **SIMULATION ASSUMPTION** and recorded in `DECISIONS.md`.
- When in doubt about something that affects the product, data, methodology or contracts: ask the user. Implementation details without that effect: decide and note them in the phase report.
- Do not use "AirStar" as the commercial name of the 2026 robot. Do not invent manufacturer, sensors, dimensions or model.

## Roles (Maestro v1, 2026-12-01)
- Fabricio (user): approves the scenario, cases, materials and the authorization of each implementation phase.
- ChatGPT Work: technical direction, planning, consolidation of decisions, evidence audit and record of approvals. Maintains the current version: `docs/academic/Airport_HRI_Lab_Maestro_v1.md`.
- Claude Desktop: academic research, usability pages and technique sheets, source register (`docs/academic/Registro_de_fuentes_Airport_HRI_Lab.xlsx`, IDs F01–F29 and R01–R04, which are kept).
- Claude Code (this agent): full development of the simulator, tests, technical documentation, technical source register and decisions. Presents proposals to Work; does not implement phases without Fabricio's authorization.
- Codex: code review when closing heavy tasks (`codex review`), when the user asks for it.

## Current reference documents
- `docs/academic/Airport_HRI_Lab_Maestro_v1.md` (approved academic and functional requirements) and `docs/academic/AIRPORT_HRI_LAB_CONTEXTO.md` (R1–R15). If they conflict with a technical document of this repo, the master document prevails and the adjustment is recorded in `DECISIONS.md`.
- Scope rule: every function of the simulator must serve a technique or case of `docs/TRACEABILITY.md`; whatever serves none is not built.

## Working in phases
- The roadmap and the acceptance criteria are in `docs/ROADMAP.md`. Each phase produces `docs/phases/PHASE_N_REPORT.md` using `docs/templates/PHASE_REPORT_TEMPLATE.md`.
- Do not start phase N+1 without the user's explicit review of the report of phase N.
- Each phase includes: objectives and acceptance criteria, real implementation, tests run (with output), documented decisions, final report with limitations and next steps.

## Conventions
- Project documentation in English (D-035, Fabricio, 2026-12-12). The Spanish originals of the documents translated in phase E are kept verbatim in `docs/history/es/`, and `README.es.md` is the Spanish entry point. Text produced by the frozen simulator (its user interface and `docs/STATE_CATALOGUE.md`) stays in Spanish. Code, identifiers, comments, tests, commit messages and technical file names in English. *(Until 2026-12-12 the convention was project documentation in Spanish, D-012.)*
- Stack: React, TypeScript, Vite, Three.js, React Three Fiber, Zustand, Vitest, Playwright. No backend, databases, ROS 2 or external services unless a recorded decision says otherwise.
- Modular architecture according to `docs/ARCHITECTURE.md`: the simulation logic (`src/sim`) does not depend on React or Three.js and is testable in Node.
- Always separate **internal simulation metrics** (`sim.*`: positions, engine times, robot events) from **human participant data** (`participant.*`: answers, observed task times, questionnaires). Never mix them in the same table without an origin column.
- SI units; 1 scene unit = 1 meter; Y axis up.
- Third-party 3D assets only with a license recorded in `assets/MANIFEST.md` (CC0, CC-BY with attribution, or own). Without a verifiable license, it is not incorporated.

## Academic rigor and traceability
- `SOURCE_REGISTER.md`: every source with ID, URL, access date, status (verified / secondary / pending) and what it states and what it does NOT state.
- `ROBOT_SPECIFICATION.md`: table of documented facts versus simulation assumptions, each with its source or its decision ID.
- `DECISIONS.md`: ADR-style record (ID, date, context, decision, alternatives, consequences, status).
- Candidate bibliographic references are marked "pending verification by the research team" until ChatGPT/the user confirm DOI and pages.

## Verification and closure
- Run focused checks first (`npm run typecheck`, `npm run test`), then the broad ones (`npm run build`, `npm run e2e`) when shared interfaces change.
- Report what changed, what was actually checked, what failed and what remained unverified. Do not declare success without test output.
- Do not commit, push or publish unless the user asks. The phase report is delivered before the closing commit.
- When a heavy task is finished, ask whether a Codex review is wanted.
