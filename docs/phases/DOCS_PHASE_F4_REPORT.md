# Phase F.4 report (engineering documentation): closure of the Academic Edition

**Date:** 2026-12-14.

**Status:**
- Submitted. The PR is ready to merge but **not merged**, and the tag `academic-edition-v1.0` is prepared but **not created**: both wait for Fabricio's express authorization.
- G has not started.

**Branch and PR:** `docs/presentacion-ingenieria`, PR #21 as a draft. The repository stays private.

**Base:** `80adc9c`, the closure of F.3 and F.3.1, approved by Fabricio after ChatGPT's review of the final evidence package.

**Documented version:** `7976663`, tag `final-2026-12-11`. `src/` and `tests/` are identical to it.

## 1. Scope

Fabricio authorized only the closure, without new phases or reviews:
1. resolve X-6, the local paths in current files, without rewriting the history;
2. check the real presentation of the repository on GitHub;
3. confirm the integrity of the frozen functional version;
4. prepare the merge of PR #21 into `main`;
5. prepare the documentary tag `academic-edition-v1.0`.

## 2. X-6 · Local paths in the current files

| File | What it held | Correction |
|---|---|---|
| `tools/docs/i18n/TRANSLATION_BRIEF.md` | a usage line with the local path of the working copy | «Run, from the root of the repository» |
| `docs/technical/validation/final-validation-regression.json` | the error text one harness case captures, with the path of the old-tree copy | Corrected at the source. `final-validation.regression.ts` now replaces the repository root by «<repo>» and the home folder by «~» before storing the text. The regression ran again: REGRESSION OK, 61 cases |

**Check of every current tracked file:**
- **Text:** no personal path (macOS `/Users/…`, Linux `/home/…`, Windows `C:\Users\…`, temporary folders), and no user name outside the URL of the repository.
- **The only matches:** the detector of `lib/png.ts` and its test cases, whose paths are invented (`/Users/example`, `C:\Users\alice`).
- **Binaries:** none of the 316 tracked binaries holds a local path or the user name.
- **The two `.blend` files:** their images are packed, with empty paths, as their native inspection shows.
- **The three assets of the private release:** none, either (checked, not modified).

**Not done, as instructed:**
- The history is not rewritten. Earlier versions of these files, and of the 12 PNG files normalized in F.3, keep the path in the commits of the private repository.
- The raw evidence outside Git (the evidence package) keeps the paths of the machine, as exact copies.

## 3. Presentation on GitHub

`tools/docs/validation/github-presentation.ts` reads, through the authenticated API, the HTML that github.com renders for `README.md` and `README.es.md` at `b25b54e`. It checks the HTML against the tree of that commit on GitHub. Result: [`validation/github-presentation.json`](../technical/validation/github-presentation.json).

| | README.md | README.es.md |
|---|---|---|
| Headings | 11 | 11 |
| Images, all present | 22 (2.72 MiB) | 22 (2.72 MiB) |
| Light/dark logo (`<picture>`, `prefers-color-scheme: dark`) | both variants present | both variants present |
| Links, all resolved | 109 | 110 |
| Mermaid diagrams, drawn by GitHub in the browser | 2 | 2 |

**Mobile:**
- Every image has a width, except the 9 badges: small SVGs shown at their own size.
- The largest image is the T4-007 preview (0.8 MiB).

**Settings:**
- private repository, default branch `main`, with a description;
- no license, consistent with `CITATION.cff` («all rights reserved»), and no topics.

**«Cite this repository»:** GitHub offers it only when `CITATION.cff` is on the default branch. It is on the PR branch and not yet on `main`, so it appears with the merge (§5).

**Not seen (needs a person):** the page in an authenticated browser session, in light and dark themes and on a phone. The repository is private, and no session was used.

## 4. Integrity of the frozen functional version

| Check | Result |
|---|---|
| Tag `final-2026-12-11` | tag object `92e4c81`, commit `7976663`, the same locally and on GitHub |
| `git diff final-2026-12-11 HEAD` over `src`, `tests`, `package.json`, `package-lock.json`, `vite.config.ts`, `index.html`, `tsconfig.json`, `vitest.config.ts`, `playwright.config.ts`, `floorplans` | empty |
| Private references (`assets/reference-private`) | no tracked file |
| Release `docs-t4-models-c1` | the three assets equal `models/t4/release.json` (SHA-256 and size); not modified |
| Delivery build of `7976663` | `index-DWjMSljD.js`, SHA-256 `ca505511…`, as recorded; the clean build of F.3 equals it except the build time |
| `git fsck` | no error |

## 5. Merge of PR #21 (prepared, not done)

**State on GitHub:**
- PR #21 is a draft, `MERGEABLE`, merge state `CLEAN`;
- 580 files, 38 commits ahead of `main` and none behind;
- `main` (`7976663`) is an ancestor of the branch and has no branch protection.

**Simulated merge:** `git merge-tree origin/main origin/docs/presentacion-ingenieria` gives tree `24bc338…`, the same as the head of the branch. There are no conflicts, and the merged `main` will hold exactly the content reviewed by ChatGPT, plus the F.4 commits.

**Recommended method: «Create a merge commit»** (`gh pr merge 21 --merge`).
- It keeps the 38 commits and their SHA-1. The reports, the matrix, the manifest and the evidence package cite them (`bfbf928`, `5968f7a`, `8685d1c`, `80adc9c`, …).
- «Squash» would replace them with one commit, and «rebase» would rewrite them, so many of those references would no longer exist on `main`.
- A fast-forward (`git push origin docs/presentacion-ingenieria:main`) would also keep them, without a merge commit; GitHub would mark the PR as merged.

**Steps, once Fabricio authorizes them:**
1. `gh pr ready 21` (a draft cannot be merged);
2. `gh pr merge 21 --merge`;
3. on `main`: `node --no-warnings tools/docs/lib/invariants.ts`, `node --no-warnings tools/docs/validation/manifest-check.ts` and `node --no-warnings tools/docs/validation/github-presentation.ts --ref main --out <json>`. The last one should find `CITATION.cff` on `main` and «Cite this repository» available;
4. the tag (§6).

## 6. Tag `academic-edition-v1.0` (prepared, not created)

- **Name:** free, locally and on GitHub.
- **Target:** the commit of `main` that the merge produces. With «Create a merge commit», that is the merge commit.
- **Type:** annotated.
- **`final-2026-12-11`:** stays where it is.

Prepared message:

```
Airport HRI Lab — Academic Edition v1.0

Frozen functional version: final-2026-12-11 (7976663), unchanged.
Engineering documentation of the simulator, phases A–F:
- A3 technical sheets of the robot and the T4-P2 terminal (22 + template);
- 3D models (GLB, Blender), renders and their validation;
- software architecture, interfaces and traceability;
- bilingual README, visual identity and CITATION.cff;
- independent audit (F.1), corrections (F.2, F.3.1) and final validation (F.3);
- generation manifest, reproducibility checks and defense guide.
Repository private; heavy T4 models in the private release docs-t4-models-c1.
No participant study has been run and no WCAG conformance is claimed.
```

**Commands, after the merge:**

```
git fetch origin && git checkout main && git pull --ff-only
git tag -a academic-edition-v1.0 -m "<the message above>" <commit of main after the merge>
git push origin academic-edition-v1.0
```

## 7. Still open (people)

- **Merge and tag:** they wait for Fabricio's express authorization.
- **Visual check on github.com:** in an authenticated session, in light and dark themes, on a phone, and «Cite this repository» after the merge.
- **Printing the sheets on paper.**
- **Academic report:** any change follows the note for Claude Desktop; the report itself is not modified.
- **Not done, and not claimed:** VoiceOver check and participant study.

## 8. Checks run

| Check | Result |
|---|---|
| `tools/docs/lib/invariants.ts` | OK |
| `tests/final-validation.regression.ts` | REGRESSION OK, 61 cases, without local paths |
| `validation/github-presentation.ts` (at `b25b54e`) | OK: 0 missing image, 0 broken link or anchor |
| `validation/references.ts` | 0 broken links |
| `i18n/check-translation.ts` | 74/74 |
| `validation/manifest-check.ts` | 0 discrepancies |
| `npm run typecheck` | no errors |

## 9. Commits

| Commit | Content |
|---|---|
| `b25b54e` | `docs(F.4): remove the local paths of the current files (X-6)`, and the GitHub presentation tool |
| this commit | `docs(F.4): closure report, merge and tag prepared` — this report, the GitHub check, X-6 in the matrix |
