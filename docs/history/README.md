# Documentation history

## `es/`: Spanish originals

Until 2026-12-12 the documentation of Airport HRI Lab was written in Spanish (D-012). On that date Fabricio decided that the repository becomes English (D-035, phase E). Every Markdown document translated in phase E is kept in [`es/`](es/) **verbatim, as it was before the translation**, at the same relative path it has in the repository. For example, `es/DECISIONS.md` is the Spanish original of `DECISIONS.md`, and `es/README.md` is the Spanish original of the root `README.md`.

- These copies are a historical record. They are not maintained, and they are not edited after the translation. Each one is byte-identical to the file at `b98294b`, the commit approved at the end of phase D and the base of phase E; `tools/docs/i18n/check-originals.ts` checks it.
- One exception, recorded in E2 (Codex review, finding C-7): §8.5 and the «Limitación registrada» paragraph of `DOCS_PHASE_D_REPORT.md` were written in Spanish during phase E, before the translation. They are not in the archived original, which is the text of `b98294b`; they are kept verbatim in [`es/docs/phases/DOCS_PHASE_D_REPORT.addendum-E.md`](es/docs/phases/DOCS_PHASE_D_REPORT.addendum-E.md), with their origin and date.
- Their relative links were written for their original location, so many of them do not resolve from `es/`. The link check (`tools/docs/validation/references.ts`) skips `docs/history/` on purpose.
- For the approved documents written by others, such as the Maestro v1 (Work) and the source register export (Claude Desktop), the Spanish original kept in `es/` is the approved text. The English version in the repository is a translation of it, and the English Maestro says so at its top.
- `tools/docs/i18n/preserve-es.ts` made the copies and never overwrites an existing one. `tools/docs/i18n/check-translation.ts` compares each translation with its original (headings, tables, lists, code blocks, links, inline code and numbers).

Three files are not in `es/` because they stay Spanish in the repository:

- `docs/STATE_CATALOGUE.md`: generated from the frozen code and compared with it by a test.
- `docs/samples/c09/LEEME.md`: written by a frozen end-to-end test.
- `docs/academic/Registro_de_fuentes_Airport_HRI_Lab.xlsx`: the canonical source register.

[`README.es.md`](../../README.es.md) is the Spanish entry point of the repository.
