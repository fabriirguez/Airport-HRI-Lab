# Informe de la fase A (documentación de ingeniería) — Estructura y auditoría

Fecha: 2026-12-12 · Estado: en revisión · Rama `docs/presentacion-ingenieria`, creada desde `final-2026-12-11` (`7976663`).

## 1. Objetivos y criterios de aceptación

| ID | Criterio | Resultado | Evidencia |
|---|---|---|---|
| A-1 | Rama documental creada desde la etiqueta, sin mover la etiqueta | cumplido | `git rev-parse final-2026-12-11^{commit}` = `79766630…` |
| A-2 | Diagnóstico publicado y **comprobado de nuevo** contra el código | cumplido: 28 comprobaciones, 0 discrepancias, 1 corrección (N-4) | [`docs/technical/AUDIT.md`](../technical/AUDIT.md), [`audit-verification.json`](../technical/validation/audit-verification.json) |
| A-3 | Estructura `docs/technical/` e índice sin mover ni borrar nada | cumplido | [`docs/technical/README.md`](../technical/README.md) |
| A-4 | Herramientas, versiones, formatos, convenciones, riesgos y almacenamiento | cumplido | [`docs/technical/TOOLS.md`](../technical/TOOLS.md) |
| A-5 | Estándar de lámina A3 con escala impresa verificable | cumplido: calibración de 100 mm medida en **100,03 mm** (resolución 0,085 mm) | [`TPL-000-plantilla.pdf`](../technical/validation/TPL-000-plantilla.pdf), [`TPL-000-scale-check.json`](../technical/validation/TPL-000-scale-check.json) |
| A-6 | Manifiesto de generación | cumplido | [`manifest.json`](../technical/validation/manifest.json) |
| A-7 | Matriz de cobertura con estado calculado | cumplido: 94 elementos (26 pendientes de B, 60 de C, 8 de D) | [`COVERAGE.md`](../technical/validation/COVERAGE.md) |
| A-8 | Invariantes: `src/`, `tests/`, `floorplans/`, `package.json` y configuración idénticos a la etiqueta | cumplido | `tools/docs/lib/invariants.ts` |

## 2. Cambios realizados

Solo archivos nuevos:
- `docs/technical/`:
  - `README.md`, `AUDIT.md`, `TOOLS.md`;
  - las carpetas `robot/`, `t4/`, `models/`, `renders/`, `diagrams/` y `results/`, con su alcance;
  - `validation/`: manifiesto, cobertura, verificación de la auditoría y plantilla TPL-000.
- `docs/assets/readme/README.md`: marcador para la fase E.
- `tools/docs/`: `lib/` (entorno, invariantes, manifiesto, fuentes), `audit/verify-audit.ts`, `coverage/`, `sheet/` (estándar A3, exportación a PDF y PNG, plantilla) y `validation/pdf-scale.ts`.
- `docs/phases/DOCS_PHASE_A_REPORT.md`: este informe.

Herramienta externa instalada: **Blender 5.3.1** (`brew install --cask blender`), fuera del proyecto.

## 3. Pruebas y verificaciones ejecutadas

```
$ node --no-warnings tools/docs/audit/verify-audit.ts
28 comprobaciones · 0 discrepancias → docs/technical/validation/audit-verification.json (215a0896c833)
$ node --no-warnings tools/docs/sheet/template.ts
docs/technical/validation/TPL-000-plantilla.svg · MediaBox [0,0,1191.12,841.91998] · calibración 100.032 mm (±0.085)
$ node --no-warnings tools/docs/traceability/build-coverage.ts
94 elementos · pendiente B 26 · pendiente C 60 · pendiente D 8
$ node --no-warnings tools/docs/lib/invariants.ts
OK tag final-2026-12-11 → 7976663
OK git diff final-2026-12-11 -- src tests package.json package-lock.json vite.config.ts index.html tsconfig.json playwright.config.ts vitest.config.ts floorplans · vacío
OK assets/reference-private sin archivos versionados · ninguno
```

**Determinismo:** dos ejecuciones de `verify-audit.ts` dieron el mismo SHA-256 (`215a0896c833…`).

No se ejecutaron `typecheck`, `test` ni `e2e`: el código del simulador y sus pruebas son byte a byte los de la etiqueta. Se ejecutarán al cerrar B y en F.

## 4. Decisiones adoptadas

No se añaden decisiones a `DECISIONS.md`. Convenciones de esta documentación, todas en `TOOLS.md`:
- proyección de primer diedro;
- mm para el robot y m para la terminal;
- clases de reproducibilidad `geometric`, `visual` y `documentary`;
- fecha de revisión fija en los metadatos de cada lámina.

## 5. Fuentes añadidas

Ninguna.

## 6. Limitaciones y riesgos

- **El PDF que escribe Chrome mide 420,20 × 297,01 mm**, por el redondeo a píxeles CSS. La escala del contenido es exacta (medida).
- **Los recursos del manifiesto de esta fase se generaron antes del primer commit de la rama:** registran `toolsCommit` = `7976663` con el árbol de trabajo modificado (`toolsTreeClean: false`). Se regenerarán con el árbol limpio al cerrar B.
- **La matriz de cobertura enumera la escena React a mano**, desde `Terminal.tsx`, `Checkin.tsx` y `Actors.tsx`, con referencias de código comprobadas. La enumeración automática de esas mallas en el navegador se hará en la fase C.

## 7. Preguntas abiertas

Ninguna que bloquee la fase B.

## 8. Siguiente fase

**B — Robot:**
- láminas ROB-001 a ROB-010;
- GLB por estado y `.blend`;
- renders WebGL y Cycles;
- robot provisional `8a91a40` y evolución del diseño;
- comparación entre simulador, lámina y Blender;
- matriz de cobertura del robot al 100 %.
