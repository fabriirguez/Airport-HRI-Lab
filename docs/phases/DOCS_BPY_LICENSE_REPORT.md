# Licence of the published Blender Python scripts (P-11)

Date: 2026-12-16 · Branch `docs/bpy-scripts-license` from `main` (`af7d6d0`) · Documentation-only change: no file in `src/`, `tests/`, `tools/` or the models changes; no tag moves; the history is not rewritten.

## 1. Decision and reason

During phase G.0 (Enhanced Edition Master Plan), blender.org's licence page was read on 2026-12-16. It states that Blender is released under the GNU GPL and that "Blender's Python API is an integral part of the software … The GNU GPL license therefore requires that such scripts (if published) are being shared under a GPL compliant license" (<https://www.blender.org/about/license/>). The same page says that what is created with Blender (images, `.blend` files and other data files) is the property of its author.

The repository became public on 2026-12-16 under an all-rights-reserved notice that also covered four scripts using that API. Fabricio approved, as direction (decision P-11 of the Master Plan, 2026-12-16), a split licence:

- **GPL-3.0-or-later** for the published scripts that use the `bpy` API, after checking compatibility and authorship;
- **all rights reserved** for every other original contribution: the simulator, its algorithms, the 3D models, Compañero and the documentation;
- third-party components keep their own licences.

This report records the check (section 2), the four files and what depends on them (section 3), how the grant applies to earlier versions (section 4) and the changes of this branch (section 5). It states facts and the author's decision; it is not a legal opinion.

## 2. Check before the grant

**Authorship.** Every commit that created or changed the four files was made with Fabricio's git identity. Each one carries an AI co-author trailer (Claude), and the project's citation data names Fabricio as sole human author: AI tools are not authors ([CITATION.cff](../../CITATION.cff)). No other person contributed to these files.

| File | First published commit | Commits | Third-party code |
|---|---|---|---|
| `tools/blender/robot_procedural.py` | `831048e` (2026-12-01, phase 0) | 1 | none found |
| `tools/docs/blender/build_robot_blend.py` | `2899348` (2026-12-12, phase B) | 2 | none found |
| `tools/docs/blender/build_t4_blend.py` | `08944ef` (2026-12-12, phase C) | 3 | none found |
| `tools/docs/blender/inspect_blend.py` | `f8deb33` (2026-12-13, phase F.2) | 2 | none found |

"None found": no copied code, no URLs, credits or licence headers of other projects in the files (searched for `http`, `copyright`, `license`, `based on`, `adapted`, `credit`); the code was written for this project.

**Compatibility.** The scripts import only `bpy` and `mathutils` (Blender's API) and modules of the Python standard library (`json`, `math`, `os`, `re`, `sys`). They contain no code under a licence incompatible with GPL-3.0-or-later. Blender's own source is GPL-2.0-or-later and its binaries are distributed under GPL-3.0-or-later (blender.org), so GPL-3.0-or-later is consistent with Blender's requirement.

## 3. The four files and what depends on them

| Item | Relation | Licence after this change |
|---|---|---|
| The four scripts (section 2) | use the `bpy` API | **GPL-3.0-or-later** |
| `tools/docs/robot/blender.ts`, `tools/docs/t4/blender.ts`, `tools/docs/validation/blender-inspect.ts` | launch Blender as a separate process with a script and a JSON configuration; they do not import `bpy` | all rights reserved (unchanged) |
| `tools/docs/t4/release.ts`, `tools/docs/validation/tests/t4-integrity.regression.ts` | refer to the scripts by path | all rights reserved (unchanged) |
| Outputs of the scripts: `companero.blend`, `terminal_t4.blend` (release `docs-t4-models-c1`), silhouettes, Cycles renders, `blender_bboxes*.json` | data produced with Blender, the author's property according to blender.org | all rights reserved (unchanged) |
| [manifest.json](../technical/validation/manifest.json) | records the scripts as sources of those outputs by path and commit (for example `"ref": "b98294b"`) | unchanged; the scripts' bytes do not change, so every recorded source stays valid |
| The documents that mention the scripts (phase reports, `TOOLS.md`, `DECISIONS.md`, research notes) | descriptions | unchanged |

The scripts are **not edited** (no licence header is added): this keeps them byte-identical to the versions recorded in the manifest and in the tags, and one notice in `LICENSE` covers all their versions in the same way (section 4).

## 4. Earlier versions of the scripts

The four files also exist, unchanged or in earlier versions, in snapshots that do not move:

| Snapshot | Contains |
|---|---|
| tag `final-2026-12-11` (`7976663`) and tag `defense-rehearsal-2026-12-03` (`9a9b1ec`) | `robot_procedural.py` |
| tag `docs-t4-models-c1` | `robot_procedural.py`, `build_robot_blend.py`, `build_t4_blend.py` |
| tag `academic-edition-v1.0` (`ef7134b`) | the four files |
| the source archives that GitHub generates for those tags and for the releases `academic-edition-v1.0` and `docs-t4-models-c1` | the same as their tags |
| branches kept on GitHub (`docs/presentacion-ingenieria`, `docs/plan-cierre` and the `fase*` branches) | `robot_procedural.py`; `docs/presentacion-ingenieria` also the other three |

Tags are protected and are not moved, and the history is not rewritten, so these snapshots keep their files without a notice of their own. Section 8 of [LICENSE](../../LICENSE) therefore states, as the author's grant, that **GPL-3.0-or-later applies to every version of these four files published in this repository, including those in earlier commits, branches, tags and generated source archives**. The grant takes effect when this change is merged into `main`. It does not extend to any other file of those snapshots.

## 5. Changes in this branch

| File | Change |
|---|---|
| [LICENSE](../../LICENSE) | introduction and section 1 name the exception; new section 8 (the four files, the GPL-3.0-or-later grant with its warranty disclaimer, earlier versions, limits); one paragraph added to the Spanish summary |
| [LICENSES/GPL-3.0-or-later.txt](../../LICENSES/GPL-3.0-or-later.txt) | new: the GPL version 3 text, downloaded unmodified from <https://www.gnu.org/licenses/gpl-3.0.txt> on 2026-12-16 (674 lines, 35,149 bytes, SHA-256 `3972dc9744f6499f0f9b2dbf76696f2ae7ad8af9b23dde66d6af86c9dfb36986`) |
| [README.md](../../README.md), [README.es.md](../../README.es.md) | the licence paragraph names the exception and points to section 8 of `LICENSE` |
| [CITATION.cff](../../CITATION.cff) | the `message` names the exception; `license-url` unchanged |
| This report | new |
| Validation outputs | regenerated by the documentation tools and recorded in the manifest (see the pull request) |

Kept on purpose: the licence badge of the READMEs still reads "all rights reserved", which remains true for everything except the four scripts and links to `LICENSE`, where the exception is stated. Before this change GitHub's API reports the repository licence as "Other" (`NOASSERTION`); the value after the change is read by `github-presentation.ts` and recorded in the pull request.

## 6. After the merge

- Merge with a merge commit (never squash or rebase), as for the earlier documentation PRs, so that cited SHA-1s remain valid.
- Scripts that use `bpy` and are published later (for example those of the Enhanced Edition pipeline) are added to the list of section 8 in the same pull request that publishes them.
- No tag, release or ruleset changes.
