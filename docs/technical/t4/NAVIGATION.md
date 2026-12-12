# T4-P2 · navegación implementada (A/B frente a facturación)

Generado por `tools/docs/t4/docs-md.ts` desde [data/navigation.json](data/navigation.json), que `tools/docs/t4/data.ts` calcula con el código del simulador sin modificarlo: `resolveDestinations`, `planWithFurniture`, `buildGrid` y `findPath`. Láminas: [T4-008](sheets/T4-008.pdf) (rejillas) y [T4-009](sheets/T4-009.pdf) (rutas).

## Qué cambia entre escenarios

La misión usa el mobiliario de facturación como obstáculo **solo si el escenario declara la configuración de facturación** ([mission.ts L196](../../../src/sim/mission/mission.ts#L196)):
- **A/B** (`t4-p2-checkin-mission-ab`): navega sin mobiliario. Dos destinos, los mostradores A y B.
- **Facturación** (`t4-p2-facturacion`): navega con 7 obstáculos de mobiliario (QB-CK-A-0, QB-CK-A-1, QB-CK-B-0, QB-CK-B-1, KIOSK-1, KIOSK-2, KIOSK-3). Destinos: tres vuelos (dos comparten la cola del bloque 796–799) y un mostrador por número.

## Rejillas

Celda de 0,25 m, 576 × 320 = 184.320 celdas. Una celda está bloqueada si su centro queda a menos del **inflado** de un obstáculo o del borde del sector; inflado = huella + holgura + media diagonal de celda (0,177 m).

| Rejilla | Huella + holgura (m) | Inflado (m) | Bloqueadas A/B | Bloqueadas facturación | Diferencia |
|---|---|---|---|---|---|
| Robot | 0,275 + 0,150 (D-005) | 0,602 | 94.308 | 94.644 | +336 |
| Pasajero | 0,250 + 0,000 | 0,427 | 92.692 | 92.926 | +234 |

Los recuentos del robot coinciden con la auditoría de la fase A (N-4 en [../validation/audit-verification.json](../validation/audit-verification.json)). Celdas añadidas por cada obstáculo de mobiliario (robot): QB-CK-A-0 56, QB-CK-A-1 48, QB-CK-B-0 48, KIOSK-1 44, KIOSK-2 44, KIOSK-3 40, QB-CK-B-1 56.

## Rutas A*

Robot: desde su reposo (44,00; 51,50) hasta la parada de la zona de espera de cada destino. Pasajero: desde START-1 (44,00; 54,00) hasta el centro de la zona de espera; es una **ruta de referencia**, porque en la sesión el pasajero lo mueve la persona participante. A* de 8 vecinos con suavizado por línea de visión (`findPath`).

| Escenario | Destino (pantalla) | Tipo | Lugar al que guía | Parada del robot | Robot (m) | Pasajero (m) | Nodos expandidos |
|---|---|---|---|---|---|---|---|
| A/B | Mostrador A | mostrador | Mostrador A | (43,00; 16,00) | 35,87 | 38,37 | 143 |
| A/B | Mostrador B | mostrador | Mostrador B | (79,00; 45,00) | 35,95 | 38,43 | 203 |
| facturación | ZM 2041 · Londres | vuelo | Mostradores 796–799 · Isla R3 | (43,00; 16,00) | 35,87 | 38,77 | 143 |
| facturación | ZM 2043 · París | vuelo | Mostradores 796–799 · Isla R3 | (43,00; 16,00) | 35,87 | 38,77 | 143 |
| facturación | ZK 1187 · Lisboa | vuelo | Mostradores 840–843 · Isla R4 | (79,00; 45,00) | 35,95 | 38,43 | 203 |
| facturación | Mostrador 785 | mostrador | Mostrador 785 · Isla R3 | (43,00; 37,35) | 14,59 | 17,08 | 58 |

Las rutas A/B coinciden con la referencia aprobada [docs/floorplans/t4-p2-checkin-routes.json](../../floorplans/t4-p2-checkin-routes.json) (D-022): CK-A 35,87 / 38,37 m; CK-B 35,95 / 38,43 m.

**Efecto del mobiliario:** a la misma cola del bloque 796–799 (zona WZ-CK-A), la ruta del robot no cambia (35,87 m), pero la de referencia del pasajero pasa de 38,37 m a 38,77 m porque las cintas de fila cierran el paso directo.
