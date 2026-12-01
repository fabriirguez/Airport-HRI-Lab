# Fase 1 · Bloque 1 — Sector de facturación T4-P2 y mapa de navegación

Fecha: 2026-12-01 · Estado: **entregado para revisión visual en Work** (parada acordada antes de construir la escena 3D). Autorización: D-013 v0.2 aprobada; alcance limitado a plano, inventario, grid y pruebas.

## 1. Qué se simula (vista en planta)
`docs/floorplans/t4-p2-checkin-plan.png` (y `.svg`), generados desde `src/data/floorplans/t4-p2-checkin.json`, que a su vez se compila desde el SVG de elaboración propia `floorplans/t4-p2-checkin.svg`.

| Elemento | Procedencia | Detalle |
|---|---|---|
| Sector rectangular del vestíbulo de facturación, islas perpendiculares a la fachada en fila, control de seguridad al fondo, tres accesos desde el vial | **Posición relativa documentada** (T-12 catálogo Aena/Exterior Plus p. 14; T-02 CRTM) | Marcados en el plano con trazo azul/violeta |
| Cota del sector (84 × 60 m), islas de 5 × 28 m con paso 18 m, retícula de pilares 18 × 9 m (r 0,6 m), anchura de accesos, fachada | **Supuestos** (D-014, D-004) | Trazo violeta (= posición documentada con cota supuesta) |
| Mostradores `CK-A` (isla I2, cara oeste), `CK-B` (I3, este), `CK-C` (I4, oeste); zonas de espera (r 1,5 m) y puntos de parada del robot; `START-1` junto al acceso A-1; obstáculos didácticos (carros, asientos, barrera de cola); hito `POI-INFO-1` | **Didácticos** (D-014, D-016) | Trazo naranja discontinuo |

Inventario completo (57 elementos, 3 mostradores físicos) en `docs/floorplans/t4-p2-checkin-inventory.md`, con procedencia y si bloquea navegación. Hash del floorplan: `aea5d59ce1f8…`.

## 2. Por dónde se mueve el robot
- Grid de ocupación 336 × 240 celdas de 0,25 m derivado del mismo JSON; obstáculos inflados 0,425 m (radio de huella 0,275 + holgura 0,15; supuestos D-005). Las cuatro islas bloquean, también `I1` e `I4` que no son destino.
- A* 8-conexo sin corte de esquinas, determinista, con suavizado por línea de visión que conserva la holgura.
- Ruta de ejemplo `START-1 → parada de CK-A`: **33,97 m, 4 vértices**, pasa por el pasillo entre I1 e I2 rodeando pilares y la barrera de cola (visible en el plano).

## 3. Cómo se añaden destinos
`src/data/scenarios/t4-p2-checkin.scenario.json` lista los destinos seleccionables (`CK-A`, `CK-B`) como subconjunto de los mostradores físicos. `CK-C` existe en el plano (marco gris discontinuo) y la prueba añade su entrada solo en configuración: aparece como destino, tiene zona de espera y ruta válida. Un ID que no sea mostrador físico se rechaza. La prueba de selector y exportación queda para cuando exista la aplicación.

## 4. Pruebas ejecutadas (`npm test`, vitest 5.1.2, Node 23.7)
| Suite | Pruebas | Criterios |
|---|---|---|
| `floorplan.compile` | 6 | M-1 procedencia obligatoria, M-2 determinismo y hash, esquema zod, JSON comprometido = SVG, isla inexistente rechazada |
| `nav.grid` | 8 | M-18/F1-15 inventario ↔ grid (cada obstáculo bloquea su centroide; islas no destino incluidas; inicio, zonas de espera y paradas libres; holgura mínima muestreada), rutas a CK-A y CK-B con holgura, determinismo, M-14 parcial (CK-C por configuración), destino inválido rechazado |
| `nav.fixtures` | 6 | M-16 paso recto de 0,6 m sin ruta y de 1,5 m con ruta por el hueco; giro en L de 2,0 m transitable y de 0,6 m no; M-17 punto libre pero encerrado dentro del perímetro ⇒ sin ruta |
Resultado: **20/20**. `npm run typecheck` (tsc 5.9, strict): sin errores. `npm run floorplan:build` regenera JSON, inventario y plano.

## 5. Limitaciones
- Todas las cotas son supuestos; la escala del SVG se declara con `data-assumption="D-014"`.
- Pasillos de 13 m entre islas: en la T4 real las colas los estrechan; si se quiere forzar pasos estrechos se añaden barreras en `nav-blocked` (la prueba M-16 ya cubre el caso).
- Sin escena 3D todavía (parada acordada); el render es 2D.
- `npm install` requiere `--legacy-peer-deps` con npm 11.4 por un fallo de resolución de peers de vitest 5 (documentado en README).

## 6. Siguiente paso tras la revisión visual
Escena 3D procedural desde el mismo JSON (F1-4…F1-7), robot ajustado, cámaras y misión completa, según `docs/ROADMAP.md`.
