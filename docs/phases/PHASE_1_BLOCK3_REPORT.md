# Fase 1 · Bloque 3 — Activación del plano v2 (D-021)

Fecha: 2026-12-02 · Estado: **entregado para revisión del mapa** (el diseño del robot no cambia, para evaluar el mapa por sí solo).

## 1. Qué cambia
- **Plano activo v2:** `floorplans/t4-p2-checkin.svg`, sustituto de la v1 didáctica. La v1 queda congelada en `docs/floorplans/comparison/t4-p2-checkin-v1.json` para el comparador histórico. Contenido:
  - Sector de 144 × 57 m con las islas R2–R5 de T-12, con etiquetas propias I1–I4 (14 × 36,5 m, paso de 36 m, pasillos de 22 m).
  - Una fila de pilares en Y, tal como aparecen dibujados.
  - Banda de huecos al sur, de 20,5 m, con el puente de la entrada **AC-2** (5 m).
  - START-1 en la boca de AC-2.
  - **A** en la cara oeste de R3 (I2), **B** en la cara oeste de R4 (I3) y CK-C en I4 como prueba de extensibilidad.
  - Punto de información junto a R3 (aproximado, T-02) y control de seguridad como referencia central al fondo.
  - Escala documental estimada C: rango por ejes de 0,27149 a 0,27536 m/px.
- **Escenario:** el robot espera en (44, 51,5), a 2,5 m de START-1, mirando al pasajero.
- **Regenerado desde el mismo SVG:** el JSON (hash `1c6707e1dba8…`, 32 elementos, 3 mostradores), el inventario, el plano 2D y la figura de rutas.
  - El inventario y el plano 2D toman ahora el título y la descripción del propio SVG.
  - La leyenda del plano 2D describe los elementos de la v2.
- **Escena 3D** (procedural, desde el JSON):
  - La banda de huecos se ve como vacío oscuro con barandillas de vidrio, y el puente de AC-2 como entrada.
  - El rótulo «Control de seguridad» cuelga al fondo, en el centro.
  - El rótulo general de facturación se sitúa respecto a START-1, y las franjas de luz pasan sobre la banda de huecos.
  - La vista isométrica del investigador se ajusta al tamaño del sector.
  - **El robot no cambia.**
- **Navegación:** las rutas empiezan en la posición exacta de origen y terminan en el punto exacto de destino, no en el centro de la celda. Antes el robot podía quedarse hasta unos 0,18 m más lejos de su parada; en la v2 la prueba de parada lo detectó (0,258 m frente a 0,25). Los tramos añadidos quedan dentro de las celdas libres de inicio y fin, así que la garantía de holgura no cambia.

## 2. Rutas finales (A* del simulador; radio 0,275 m + holgura 0,15 m)
| Destino | Robot (desde su espera) | Pasajero (desde START-1 hasta el centro de la zona) |
|---|---|---|
| A · cara oeste de R3 | **35,87 m** | 38,37 m |
| B · cara oeste de R4 | **35,95 m** | 38,43 m |

La diferencia entre A y B es de 0,08 m. Valores en `docs/floorplans/t4-p2-checkin-routes.json`.

## 3. Figuras para la revisión
| Archivo | Qué muestra |
|---|---|
| `docs/screenshots/b3-view-from-AC-2.png` | **Vista desde el puente de AC-2** hacia el vestíbulo, con el robot esperando |
| `docs/floorplans/t4-p2-checkin-routes.png` | **Plano con ambas rutas y sus longitudes**, entrada, inicio, destinos, información y control |
| `docs/floorplans/t4-p2-checkin-plan.png` | Plano 2D con celdas no transitables e inventario visual |
| `docs/screenshots/b3-passenger-kiosk-choose.png`, `b3-passenger-guiding.png`, `b3-passenger-full-route-at-counter-A.png` | Perspectiva del pasajero en la misión |
| `docs/screenshots/b3-researcher-robot-arrived.png`, `b3-researcher-session-switch.png`, `b3-researcher-session-closed.png` | Vista del investigador |
Las capturas del bloque 2 (`b2-*`) se conservan como registro del mapa anterior.

## 4. Pruebas repetidas
| Comando | Resultado |
|---|---|
| `npm run typecheck` | sin errores |
| `npm test` | **66/66**. Las pruebas del compilador, la de rectificación y la de holgura del contorno se adaptaron a la v2; la holgura se comprueba ahora también con contornos poligonales |
| `npm run e2e` | **9/9** sobre la build de producción: prueba decisiva, recorrido completo con teclado a ×1 y JSON descargado del investigador, sesión única, cierre de ventana con descarga, ventana oculta, observar sin mover, vista del investigador, **vista desde AC-2** y pantalla de lejos |

## 5. Limitaciones
- Las medidas son estimaciones documentales (C), no cotas oficiales; T-15 sigue pendiente.
- El sector es un recorte del vestíbulo: los cortes este y oeste se muestran como mamparas translúcidas.
- Sin medición de rendimiento en el M2 (F1-14); la escena es mayor que en la v1.
- El robot conserva el arquetipo de la Fase 0, como se pidió.
