# Fase 1 · Bloque 1 — Sector de facturación T4-P2 y mapa de navegación

Fecha: 2026-12-01 · Estado: **entregado para revisión visual en Work** (parada acordada antes de construir la escena 3D). Autorización: D-013 v0.2 aprobada; alcance limitado a plano, inventario, grid y pruebas. Revisión 2 (tras la auditoría de Work sobre `9606521`): §7.

**Sección didáctica inspirada en la disposición relativa de T4-P2.** No es un recorte de un plano (D-017).

## 1. Qué se simula (vista en planta)
`docs/floorplans/t4-p2-checkin-plan.png` (y `.svg`), generados desde `src/data/floorplans/t4-p2-checkin.json`, que a su vez se compila desde el SVG de elaboración propia `floorplans/t4-p2-checkin.svg`.

| Elemento | Procedencia | Detalle |
|---|---|---|
| Sector rectangular del vestíbulo de facturación, islas perpendiculares a la fachada en fila, control de seguridad al fondo, tres accesos desde el vial | **Posición relativa documentada** (T-12 catálogo Aena/Exterior Plus p. 14; T-02 CRTM) | Marcados en el plano con trazo azul/violeta |
| Cota del sector (84 × 60 m), islas de 5 × 28 m con paso 18 m, retícula de pilares 18 × 9 m (r 0,6 m), anchura de accesos, fachada | **Supuestos** (D-014, D-004) | Trazo violeta (= posición documentada con cota supuesta) |
| Mostradores `CK-A` (isla I2, cara oeste), `CK-B` (I3, este), `CK-C` (I4, oeste); zonas de espera (r 1,5 m) y puntos de parada del robot; `START-1` junto al acceso A-1; obstáculos didácticos (carros, asientos, barrera de cola); hito `POI-INFO-1` | **Didácticos** (D-014, D-016) | Trazo naranja discontinuo |

Inventario completo (57 elementos, 3 mostradores físicos) en `docs/floorplans/t4-p2-checkin-inventory.md`, con procedencia y si bloquea navegación. Hash del floorplan: `5712fcae0f63…` (revisión 2).

## 2. Por dónde se mueve el robot
- Grid de ocupación 336 × 240 celdas de 0,25 m derivado del mismo JSON; obstáculos inflados 0,602 m (radio de huella 0,275 + holgura 0,15, supuestos D-005, + margen de discretización 0,177 m; revisión 2). Las cuatro islas bloquean, también `I1` e `I4` que no son destino.
- A* 8-conexo sin corte de esquinas, determinista, con suavizado por línea de visión que conserva la holgura.
- Ruta de ejemplo `START-1 → parada de CK-A`: **34,14 m, 4 vértices** (revisión 2; antes 33,97 m), pasa por el pasillo entre I1 e I2 rodeando pilares y la barrera de cola (visible en el plano).

## 3. Cómo se añaden destinos
`src/data/scenarios/t4-p2-checkin.scenario.json` lista los destinos seleccionables (`CK-A`, `CK-B`) como subconjunto de los mostradores físicos. `CK-C` existe en el plano (marco gris discontinuo) y la prueba añade su entrada solo en configuración: aparece como destino, tiene zona de espera y ruta válida. Un ID que no sea mostrador físico se rechaza. La prueba de selector y exportación queda para cuando exista la aplicación.

## 4. Pruebas ejecutadas (`npm test`, vitest 5.1.2, Node 23.7)
| Suite | Pruebas | Criterios |
|---|---|---|
| `floorplan.compile` | 6 | M-1 procedencia obligatoria, M-2 determinismo y hash, esquema zod, JSON comprometido = SVG, isla inexistente rechazada |
| `nav.grid` | 8 | M-18/F1-15 inventario ↔ grid (cada obstáculo bloquea su centroide; islas no destino incluidas; inicio, zonas de espera y paradas libres; holgura mínima muestreada), rutas a CK-A y CK-B con holgura, determinismo, M-14 parcial (CK-C por configuración), destino inválido rechazado |
| `nav.fixtures` | 6 | M-16 paso recto de 0,6 m sin ruta y de 1,5 m con ruta por el hueco; giro en L de 2,0 m transitable y de 0,6 m no; M-17 punto libre pero encerrado dentro del perímetro ⇒ sin ruta |
Resultado en `9606521`: 20/20; tras la revisión 2: **31/31** (ver §7). `npm run typecheck` (tsc 5.9, strict): sin errores. `npm run floorplan:build` regenera JSON, inventario y plano.

## 7. Revisión 2 · respuesta a la auditoría de Work sobre 9606521
**Correspondencia espacial.** Las islas I1–I4 no corresponden a un recorte identificable de T-12 p. 14: la página muestra una fila de unas diez islas sin escala y el control de seguridad como bloque central, mientras que el SVG toma cuatro islas con paso supuesto y una franja de seguridad continua. Por eso no se produce comparación local; plano, inventario, SVG y este informe se etiquetan como «sección didáctica inspirada en la disposición relativa de T4-P2» (D-017). Las cotas siguen siendo supuestos.

**Suavizado de rutas.** Reproducido el caso de Work (grid 2×2, origen (0,0), destino (1,1), celda (0,1) bloqueada): `lineOfSight` devolvía `true` a la ida y `false` a la vuelta, y `smoothPath` eliminaba el paso por (1,0). Causa: en un paso diagonal la traversal comprobaba la celda lateral en x y la diagonal, pero no la lateral en y. Corrección:
- `lineOfSight` reescrito como traversal exacta de celdas en aritmética entera; en un cruce exacto por una esquina exige libres las dos celdas laterales, la misma regla que A* aplica a los pasos diagonales (que no cambia). Es simétrico por construcción.
- Holgura a lo largo de los segmentos, no solo en los vértices: una celda libre solo garantizaba la holgura en su centro. El grid se infla ahora con radio 0,275 + holgura 0,15 + margen de discretización (media diagonal de celda, 0,177 m) = 0,602 m, de modo que **cualquier punto** de una celda libre está a ≥ 0,425 m de todo obstáculo. Todo segmento aceptado por `lineOfSight` y todo paso de A* recorre solo celdas libres.
- En este plano la ruta antigua no violaba la holgura (pasillos anchos; mínimo 0,494 m frente a 0,425 m), pero la garantía no estaba demostrada.

Pruebas nuevas (`nav.los`, 9 casos y 2 en `nav.grid`): el caso 2×2 de Work y su espejo, ambos sentidos; el suavizado conserva (1,0); simetría en 20 grids pseudoaleatorios × 200 pares (0 discrepancias); diagonal con una celda lateral bloqueada; segmento rasante aceptado; holgura muestreada cada 2 cm a lo largo de las rutas suavizadas y sin suavizar a CK-A, CK-B y CK-C. Contra el código de `9606521`, 6 de los 9 casos de `nav.los` fallan; con la corrección pasan todos.

Ruta de ejemplo regenerada: START-1 → parada de CK-A, **34,14 m, 4 vértices** (antes 33,97 m). Hash del floorplan: `5712fcae0f63…` (cambia por las etiquetas D-017). Resultado: **31/31** pruebas, typecheck sin errores.

## 5. Limitaciones
- Todas las cotas son supuestos; la escala del SVG se declara con `data-assumption="D-014"`.
- Pasillos de 13 m entre islas: en la T4 real las colas los estrechan; si se quiere forzar pasos estrechos se añaden barreras en `nav-blocked` (la prueba M-16 ya cubre el caso).
- Sin escena 3D todavía (parada acordada); el render es 2D.
- `npm install` requiere `--legacy-peer-deps` con npm 11.4 por un fallo de resolución de peers de vitest 5 (documentado en README).

## 6. Siguiente paso tras la revisión visual
Escena 3D procedural desde el mismo JSON (F1-4…F1-7), robot ajustado, cámaras y misión completa, según `docs/ROADMAP.md`.
