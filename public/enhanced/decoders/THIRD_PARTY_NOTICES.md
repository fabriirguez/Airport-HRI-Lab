# Third-party decoders shipped with the Enhanced Edition

These decoders are **not** original work of Airport HRI Lab and are **not** covered by the project's all-rights-reserved
notice (`LICENSE`, section 4): they keep their own licences. They come unmodified from the installed `three` package
(0.187.0) and are bundled into the build by Vite, so the simulator decodes compressed assets **offline**, without any CDN
(R15).

| Component | Files | Author | Licence | Where it is used |
|---|---|---|---|---|
| Basis Universal transcoder | `three/examples/jsm/libs/basis/basis_transcoder.js` and `.wasm` (SHA-256 `8478b5b6…`, `6cf17dc8…`), referenced by three's `KTX2Loader` with `import.meta.url` and emitted by Vite as `assets/basis_transcoder-<hash>.js` / `.wasm` | Binomial LLC | Apache License 2.0 — full text in `basis/LICENSE`, attribution notices in `basis/NOTICE` (copied from github.com/BinomialLLC/basis_universal) | KTX2 textures (`KTX2Loader`, from G.2) |
| meshoptimizer decoder | `three/examples/jsm/libs/meshopt_decoder.module.js`, bundled into the application JavaScript by Vite (WebAssembly embedded) | Arseny Kapoulkine | MIT — "This file is part of meshoptimizer library and is distributed under the terms of MIT License. Copyright (C) 2016-2026, by Arseny Kapoulkine" (file header) | Meshopt-compressed GLB (`EXT_meshopt_compression`) |

The MIT licence text of meshoptimizer: https://github.com/zeux/meshoptimizer/blob/master/LICENSE.md
