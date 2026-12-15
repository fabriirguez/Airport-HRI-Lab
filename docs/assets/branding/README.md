# Branding illustration

Visual identity of the repository since 2026-12-15: a conceptual branding illustration of the project, shown at the top of [README.md](../../../README.md) and [README.es.md](../../../README.es.md) and used as the social preview of the repository on GitHub. It completes the generated identity of [docs/assets/readme/](../readme/README.md) (mark, badges, palette), which stays in use.

**It is an illustration, not a capture of the simulator.** The robot «Compañero», the pennant «A», the screen «Sígueme · Mostrador A» and the terminal are drawn in the manner of the simulator, but nothing in it is rendered by the simulator or measured from it. The real captures, renders and sheets of the final version (`7976663`) are the ones referenced from the READMEs and `docs/technical/`.

| File | What it is |
|---|---|
| `source/Airport-HRI-Lab-Branding.png` | The illustration as supplied, unchanged: 1254 × 1254, PNG with alpha, 2 207 666 bytes, SHA-256 `52cec70ea2a823012811b737a9910e20a8483ea9ac5d427ed267ada828152e2f` |
| `branding.png` | The image for the READMEs: made opaque, scaled to 640 × 640 (twice the 320 px shown, for Retina screens), with transparent rounded corners (radius 22 px), 502 KiB. One PNG for both themes, loaded with a plain `<img>` and a relative path |
| `social-preview.jpg` | 1280 × 640 for GitHub's social preview: the whole illustration centred at 640 × 640 over a blurred, darkened enlargement of itself; nothing cropped, no text added |

## Provenance

- **Supplied by the author** of the repository on 2026-12-15, designed for this project, with the colours of its identity (orange, dark blue, white).
- **Generated with AI.** The PNG carries a C2PA manifest (chunk `caBX`) whose claim generator is ChatGPT (`gpt-image`), created 2026-12-15 20:26 UTC, with `digitalSourceType` «trainedAlgorithmicMedia». The source file is kept byte for byte so that the manifest can be verified with a Content Credentials reader; the derived JPEGs do not carry it.
- **Alpha.** The source is not opaque anywhere (alpha between 43 % and 98 %; about 97 % over most of the image, lower on the orange band at the bottom left). That is why the READMEs show an opaque derivative rather than the PNG itself; only its rounded corners are transparent, so that it reads the same on the light and on the dark theme.
- **Derivation.** `tools/docs/readme/branding.ts` (ffmpeg): it checks the SHA-256 of the source, makes it opaque, scales it and rounds the corners, builds the social preview and records both outputs in the [manifest](../../technical/validation/manifest.json). Reproducibility «visual»: encoders may differ between ffmpeg versions.

## Where it is used

- Both READMEs: a plain `<img>` at the top with a relative path, 320 px wide (the full width on narrower screens), with a one-line caption that states what it is and links here. A `<picture>` with light and dark sources was used first; GitHub Mobile does not resolve the `<source srcset>` of a private repository and showed a broken image on iPhone (2026-12-15), while the badges, plain `<img>` elements, loaded. The checks of the READMEs ([check-readme.ts](../../../tools/docs/readme/check-readme.ts), [preview.ts](../../../tools/docs/readme/preview.ts)) require the PNG to exist, to be under 1 MiB and to be the image that heads the page in both themes.
- GitHub → Settings → General → Social preview: `social-preview.jpg`, uploaded by hand (GitHub has no API for it).
- The video cards and the identity README keep the generated mark of `docs/assets/readme/`.
