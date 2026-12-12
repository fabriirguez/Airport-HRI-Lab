# Propuesta técnica: pipeline de modelado 3D de la T4-P2 y del robot

Versión 0.2 · 2026-12-01 · Estado: **propuesta revisada para auditoría de Work; implementación no autorizada**. Referencia vigente: `docs/academic/Airport_HRI_Lab_Maestro_v1.md` (planta aprobada: T4, P2 facturación; robot guía/patrulla Incheon 2026; dos mostradores didácticos A/B como mínimo; catálogo de destinos extensible). Complementa D-004, D-005, D-010, D-011; cierra en D-013 cuando Fabricio lo autorice.

## 0. Cambios respecto a la v0.1
| Ajuste pedido por Work | Dónde se resuelve |
|---|---|
| 1. Fuentes para P2: plano de facturación localizado por Work y comunicado original de Incheon con foto; separar posición relativa documentada de dimensiones/ubicaciones didácticas; IDs propios para A/B; qué se distribuye y qué es elaboración propia | §1, §2.1, §2.7 |
| 2. Primera misión funcional adelantada; prueba decisiva (robot llega, pasajero sigue en inicio ⇒ sin éxito); cámara de seguimiento sin mover al pasajero | §2.5, §5 (M-11…M-13) y `docs/ROADMAP.md` Fase 1 |
| 3. Tercer destino por configuración; zona de espera ante el mostrador; anchura del robot en giros y pasos estrechos; punto inaccesible dentro del perímetro | §2.2, §5 (M-14…M-17) |
| 4. Mantener pilares, cubierta, señalética y vistas; medir primero la misión de defensa en el M2 con resolución y DPR declarados; armonizar 10 s / 2 min; FPS medio y p95; 50 figurantes como prueba separada | §4, M-9 |
| 5. M-5 condicionado al uso efectivo de Blender; versión sin fijar; fotos de prensa ya en commits: declararlo y revisar el segundo canal (historial git) | §2.3, §2.7, M-5, M-10 y `assets/MANIFEST.md` |

## 1. Fuentes para la P2 y qué permite cada una
| ID | Fuente | Qué documenta | Qué NO documenta | ¿Distribuible? |
|---|---|---|---|---|
| T-12 | Aena / Exterior Plus, catálogo "Soportes Aeropuerto Madrid Barajas" (PDF 103 pp., alojado en aena.es), **p. 14 "Facturación – Planta 2 – Terminal 4"** (plano raster 2122×1244 embebido). Localizado por Work. | **Posición relativa** de la P2: vestíbulo de facturación con una fila de ~10 islas de mostradores; control de seguridad en el centro del fondo; Puente Aéreo y Sala VIP más allá; Centro de Negocios al fondo derecha; accesos desde el vial en el frente (flechas Salida/Llegada); pasillos entre islas. | Escala, cotas, numeración de mostradores, alturas. Es un catálogo publicitario, no un plano de Aena para orientación. | **No** (aviso legal de Aena, T-11; marca Exterior Plus). Referencia privada. |
| T-02 | CRTM, plano zonal T4 (PDF vectorial, abril 2020) | Esquema de las tres plantas, posición de zonas comerciales, puntos i, Metro/Cercanías en P0. | Cotas interiores; escala solo en el plano de accesos. | Documento público del portal de transparencia; se cita por URL; no se redistribuye el archivo. |
| T-03, T-04 | Aena, conexión de vuelos; rangos de mostradores (810–829, 850–859, 870–884, 900–904) | Organización vertical; numeración real por rangos. | Posición geométrica de cada rango. | Texto citable. |
| T-05, T-06 | Dezeen, ArchDaily | Gramática visual: pilares en Y con gradiente, cubierta ondulada, cañones de luz, bambú, vidrio. | Cotas de módulo. | Citables; sin copiar imágenes. |
| S-01 | **Comunicado original IIAC, 2026-05-18**, tablón de prensa airport.kr (artículo 139381). Adjuntos: `별첨1_안내순찰 로봇 이용사진.jpg` (robot guía/patrulla, 6000×4002) y `별첨2_셀프체크인 로봇 이용사진.jpg`. | Funciones, idiomas, modos guía/patrulla, 5G, gemelo digital, cita de Kim Beom-ho; morfología del robot (foto oficial). | Fabricante, modelo, dimensiones, sensores. | Texto citable por apartado; **fotos © IIAC, no distribuibles**. |
| S-10 | Seo, Eun Jeong (IIAC), "Where Robots Meet Passengers", SOE Global Conference 2026 (PDF 34 pp.; diapositivas rotuladas 11–12 = páginas 20–21 del PDF) | Guide Mode (guiado interactivo multilingüe por voz; servicios personalizados "from airport arrival to escort") y Patrol Mode (vídeo en tiempo real en incidentes; alertas de emergencia). | Especificaciones físicas. | Citable por diapositiva; no redistribuir el PDF. |

**Regla de separación.** En el SVG cada elemento lleva `data-source` (posición relativa tomada de T-12/T-02) **o** `data-assumption` (dimensión o ubicación didáctica decidida por el equipo, con ID de decisión). Las dos categorías se exportan a columnas distintas del JSON (`provenance: 'documented-relative' | 'didactic'`) y el informe de fase lista ambas.

## 2. Pipeline

```
 referencias (privadas)        autoría propia (distribuible)        compilación                      consumo
 T-12 p.14 raster  ─┐          floorplans/t4-p2.svg                  tools/floorplan/compile.mjs      src/data/floorplans/t4-p2.json
 T-02 CRTM vector  ─┴─ calco ► capa ref (ignorada al compilar)       svgson + svgpath → JSON (m)      ├─ scene/terminal (procedural R3F)
                               capas: footprint, walls, glass,       zod; provenance; tests          ├─ sim/nav (grid inflado + A*)
                               columns, counters(CK-A, CK-B, …),                                      ├─ sim/world (POIs, waitZones, start)
                               signage, pois, waitZones, nav-blocked,                                 └─ researcher/MiniMap (2D desde JSON)
                               start, scale(data-assumption)
 S-01 foto ─► robot-params.json (morfología) ─► buildRobot (three) ─► GLB (test envolvente) ─► scene/robot
                                              └► tools/blender/robot_procedural.py (opcional, condicionado)
 pilares / cubierta ─► Blender (opcional) ─► gltf-transform ─► instancias R3F   | si no se usa Blender: versión procedural simplificada
```

### 2.1 Digitalización SVG → JSON (fuente geométrica común)
- **Calco**: capa `ref` con el raster de T-12 p.14 y el vector del CRTM, **fuera del repositorio** (`assets/reference-private/`, ignorado por git). El SVG del repo enlaza la capa `ref` por ruta relativa opcional; si falta, compila igual.
- **Capas semánticas (elaboración propia, distribuible):** `footprint`, `walls`, `glass`, `columns` (puntos), `counters` (rectángulos con `data-id="CK-A"`, `data-label-es="Mostrador A"`, `data-range="850-859"` solo si se quiere evocar el rango real T-04, marcado como didáctico), `signage`, `pois`, `waitZones` (polígono o círculo delante de cada mostrador, `data-counter="CK-A"`, radio `data-assumption`), `nav-blocked`, `nav-slow`, `start` (zona de inicio del pasajero), `landmark` (punto de referencia visible), `scale`.
- **Identificadores del simulador**: mostradores `CK-A`, `CK-B`, `CK-C`…; POIs `POI-<kind>-<n>`; zona de inicio `START-1`. Nunca números reales de Aena como ID (se pueden mostrar como texto didáctico).
- **Geometría física ≠ destinos seleccionables.** La capa `counters` describe *todas* las islas y mostradores del sector como obstáculos físicos (igual que `columns`, `walls`, `glass`, `nav-blocked`). El catálogo de destinos (`destinations`, en el JSON de tareas) es un **subconjunto** de esos elementos físicos: `CK-A` y `CK-B` como mínimo inicial; `CK-C` solo como prueba de extensibilidad (M-14). Un mostrador físico no incluido en `destinations` existe en la escena y bloquea el grid, pero no aparece en el selector del kiosco.
- **Cobertura del sector (M-18)**: el compilador emite un inventario (`floorplan-inventory.md`) con cada isla, mostrador, pilar, pared, vidrio y zona bloqueada del sector delimitado, su ID, su procedencia y su presencia esperada en escena 3D y en el grid.
- **Escala**: `scale` con `data-metres` y `data-assumption="D-004"` hasta tener cota verificada. Los recorridos A y B se diseñan con longitudes equivalentes (Maestro §2) y se registran en metros de simulación.
- **Compilador** (`tools/floorplan/compile.mjs`): parsea (svgson), aplana transformaciones y curvas (svgpath, tolerancia 0,1 m), valida (zod), exige `data-source`/`data-assumption` en cada elemento, calcula `provenance`, emite JSON determinista (hash estable) y un informe `floorplan-report.md` con la lista de supuestos.
- **Del JSON salen**: extrusiones 3D, posiciones de instancias, grid de ocupación **inflado por el radio del robot + margen** (D-010), zonas de espera y de inicio, minimapa 2D.

### 2.2 Navegación con anchura del robot
- Grid de 0,25 m (más fino que la v0.1 para giros y pasos estrechos); obstáculos dilatados con `robot.footprintRadius + clearance` (ambos parámetros de `RobotParams`, supuestos).
- A* 8-conexo con prohibición de cortar esquinas (corner-cutting) y suavizado por línea de visión que **reverifica la anchura** en cada segmento.
- Casos de prueba fijos (fixtures SVG mínimos): pasillo recto más estrecho que el robot ⇒ sin ruta; pasillo igual a anchura+margen ⇒ ruta; giro en L estrecho ⇒ ruta solo si cabe el giro; **punto dentro del perímetro pero rodeado de `nav-blocked` ⇒ `null`**, la UI informa "destino no accesible" y el evento `sim.nav.unreachable` queda en la exportación.
- **Zona de espera**: `waitZone` delante de cada mostrador. El robot se detiene en `waitZone.robotStop` (punto) y el éxito del pasajero se evalúa por entrada en `waitZone` con permanencia ≥ `dwellSeconds` (supuesto, Maestro §6 contrato mínimo).

### 2.3 Terminal: procedural vs Blender (condicionado)
Igual que la v0.1 en reparto, con dos matices: (a) pilares en Y, cubierta ondulada y señalética **se mantienen** como requisito de reconocibilidad (Maestro §6: "pilares en Y, ritmo de cubierta, señalética"), con una **versión procedural de reserva** (pilar = cilindro inclinado + dos brazos; cubierta = superficie senoidal) que no depende de Blender; (b) **Blender solo se instala y se fija su versión si la fase que lo usa se aprueba** (M-5 condicional). La decisión de instalarlo se toma en esa fase comparando la versión procedural de reserva con capturas.

### 2.4 Optimización y carga en R3F
Sin cambios: gltf-transform (dedup, weld, quantize, meshopt), instancing para pilares/asientos/vanos, texturas ≤ 2 k, GLB total ≤ 8 MB, carga local sin red (Maestro §6 "ejecución local sin internet").

### 2.5 Cámaras y primera misión
| Vista | Implementación | Requisito del maestro |
|---|---|---|
| Pasajero (primera persona) | Teclado/ratón sin bloqueo de puntero; altura de ojo supuesto 1,60 m; colisión con `nav-blocked`; el pasajero **solo se mueve por entrada del participante** | "Movimiento independiente del pasajero" |
| **Seguimiento del robot (observación)** | Cámara en pértiga/órbita centrada en el robot; **no desplaza al avatar del pasajero**; activable por el moderador o el participante; genera evento `researcher.camera_changed` / `participant.camera_changed`; se marca como "vista ilustrativa" cuando se usa en demo | "La cámara de seguimiento debe poder observar al robot sin mover al pasajero" |
| Investigador (órbita) | OrbitControls con límites | Vista separada del investigador |
| Isométrica | OrthographicCamera + MapControls | Resumen y reproducción (C10) |
**Prueba decisiva (Fase 1):** el robot llega a `CK-A` mientras el pasajero permanece en `START-1`; el intento sigue abierto, el resumen no declara éxito, y el registro muestra `sim.robot.arrived` sin `participant.arrived`. El éxito solo se declara cuando el pasajero entra en la `waitZone` correcta tras haber solicitado guía.

### 2.6 Robot: ajuste por fotografía oficial (S-01 adjunto 1)
Observación en `ROBOT_SPECIFICATION.md` §2b (ampliada con la foto de 6000×4002). Cambios de `robot-params.json`: perfil abombado, pantalla vertical grande en zona media-baja, banda gris perforada en el cuello, domo con panel facial oscuro (dos "ojos" en chevrón y ópticas visibles), rejilla de puntos en el lateral, ranura oscura en la base. **Sin cotas**: altura sigue en 1,40 m como supuesto D-005. La interfaz real (búsqueda de instalaciones con distancias y botón de mapa) se registra como observación; **no se copia** (R12, Maestro §2 "interfaz propia").

### 2.7 Qué viaja con el repositorio
| Material | Dónde | Estado en git | Distribuible al compartir el repo |
|---|---|---|---|
| CRTM plano renderizado | `assets/reference-private/crtm_t4_plano_zonal_2020-04.png` | **Solo local** (excluido del historial publicado con `git filter-repo`) | Se cita por URL (T-02) |
| Fotos de prensa (Hankyung, Asiae, Kyeonggi) | `assets/reference-private/press/*.jpg` | **Solo local** (excluidas del historial publicado; el repo local original las conserva) | **No** (© IIAC/medios) |
| Foto oficial S-01 adjunto 1 y 2, T-12 p.14, diapositiva 12 de S-10 | `assets/reference-private/` | **Ignorado** (`.gitignore`) | No viaja. Se re-descarga por URL registrada. |
| SVG semántico y JSON compilado | `floorplans/`, `src/data/` | tracked (futuro) | Sí: elaboración propia (sin la capa `ref`) |
| Modelos GLB propios | `public/models/` | tracked (futuro) | Sí |

## 3. Herramientas
Sin cambios respecto a v0.1 (§3), salvo: Blender **no se instala en esta iteración**; PyMuPDF solo para extraer referencias una vez (fuera del repo).

## 4. Rendimiento: protocolo armonizado
Equipo declarado: MacBook Air M2 (4P+4E), 8 GB, macOS 26.5, Chrome; pantalla nativa 2880×1864 (DPR 2). Resoluciones de medida: **ventana 1920×1080 a DPR 1** (referencia "1080p" del maestro) y **nativa a DPR 2**; proyector del aula cuando se conozca.
| Prueba | Duración | Escena | Métricas | Umbral |
|---|---|---|---|---|
| **Ensayo de defensa** (principal) | 2 min, guion fijo: inicio → selección CK-A → guiado → llegada → resumen | P2 completa + robot + 0 figurantes | FPS medio, **p95 del tiempo por fotograma**, draw calls, triángulos, memoria JS | 60 fps objetivo; **p95 ≤ 33 ms** (Maestro §6) |
| Micro-benchmark de regresión | 10 s por escena | baseline / terminal / terminal+robot | FPS medio, p95 | Sin regresión > 10 % entre commits |
| Carga (separada) | 60 s | terminal + robot + 50 figurantes estáticos | idem | Informativa; no condiciona la aceptación |
Se registra equipo, resolución, DPR, versión de app y hash del floorplan en `bench/results/<fecha>.json`; el informe de fase los reproduce. Si no se alcanza el umbral: reducir sombras y mobiliario antes que legibilidad o telemetría (Maestro §6).

## 5. Criterios de aceptación (revisados)
| ID | Criterio | Verificación |
|---|---|---|
| M-1 | SVG con capas semánticas; cada elemento con `data-source` o `data-assumption`; capa `ref` fuera del repo | compilador rechaza elementos sin procedencia; test |
| M-2 | `compile.mjs` determinista; JSON con `provenance` por elemento y `floorplan-report.md` de supuestos | Vitest + hash |
| M-3 | Escena, grid y minimapa solo desde JSON | ESLint + test |
| M-4 | Pilares en Y, cubierta ondulada, vidrio, islas con `CK-*`, señalética; versión procedural de reserva sin Blender | capturas + test de presencia |
| M-5 | **Condicional**: solo si se aprueba usar Blender. Entonces: ejecución en segundo plano reproducible, versión fijada en esa fase | script + hash |
| M-6 | ~~Robot ajustado a S-01 (morfología)~~ **Sustituido por D-024:** robot de diseño propio elegido entre las propuestas A/B, carrocería dentro de la huella de navegación | pruebas de `tests/unit/robotConcepts.test.ts` + ensayo de rendimiento con el modelo integrado |
| M-7 | Presupuestos: ≤ 150 k tri, ≤ 60 draw calls, GLB ≤ 8 MB, carga sin red | `renderer.info`; arranque offline en E2E |
| M-8 | Vistas pasajero, seguimiento (sin mover al pasajero), investigador e isométrica; cambios registrados | E2E |
| M-9 | Protocolo de rendimiento §4 ejecutado en el M2 con resolución y DPR declarados; FPS medio y p95 en el informe | `bench/results` |
| M-10 | Material de terceros: ninguno en `public/`, **ni en archivos tracked nuevos**, y revisión del historial documentada en `MANIFEST.md` | test (`git ls-files` ∩ patrones) + revisión |
| M-11 | Misión completa: elegir mostrador → pedir guía → seguir → desenlace → exportar (JSON con diccionario) | E2E |
| M-12 | **Prueba decisiva**: robot llega y pasajero en `START-1` ⇒ intento abierto, sin éxito | E2E + Vitest |
| M-13 | Cuatro desenlaces reproducibles: llegada independiente, llegada asistida, destino erróneo, abandono; corrección de destino sin borrar el error previo | Vitest + E2E |
| M-14 | Tercer destino (`CK-C`) añadido solo por configuración: aparece en el selector, genera ruta válida, admite llegada y se identifica en la exportación | E2E parametrizado |
| M-15 | `waitZone` definida por mostrador; éxito por entrada + permanencia `dwellSeconds` (supuesto declarado) | Vitest |
| M-16 | Ruta respeta anchura del robot en rectas, giros en L y pasos estrechos (fixtures) | Vitest |
| M-17 | Punto dentro del perímetro e inaccesible ⇒ sin ruta, aviso en UI y evento exportado | Vitest + E2E |
| M-18 | **Cobertura del sector P2**: (a) sector delimitado por un polígono `footprint` con procedencia; (b) inventario completo de islas y obstáculos generado por el compilador (ID, tipo, procedencia); (c) correspondencia 1:1 del inventario con la escena 3D (nodo con el mismo ID) y con el grid de navegación (celdas bloqueadas derivadas del mismo elemento). Geometría física (todas las islas) separada de destinos seleccionables (`CK-A`/`CK-B` mínimo; `CK-C` extensibilidad) | test que recorre el inventario y comprueba presencia en el grafo de escena y en el grid; test de que un mostrador físico fuera de `destinations` no aparece en el selector |

## 6. Riesgos (actualizados)
- Historial git ya contiene fotos de prensa (D-015 pendiente).
- Sin cotas: las longitudes de ruta A/B son supuestos; afecta a tiempos de tarea (se declara en el diccionario de datos).
- 8 GB RAM: Blender (si se aprueba) en lotes, nunca junto a la demo.
- La reconocibilidad depende de 3 elementos (pilares, cubierta, señalética); si el rendimiento no cumple, se degradan sombras y mobiliario, no estos.

## 7. Orden de ejecución propuesto (tras autorización)
1. SVG P2 con el sector delimitado, todas las islas y obstáculos, A/B como destinos, inicio, hito visible y zonas de espera + compilador + inventario + tests (M-1…M-3, M-15…M-18).
2. Escena procedural de reserva + robot ajustado + cámaras + misión completa con los cuatro desenlaces y exportación (M-4, M-6, M-8, M-11…M-13).
3. Ensayo de defensa de 2 min medido (M-9) y tercer destino (M-14).
4. Solo entonces, decidir Blender (M-5) y optimización fina (M-7).
