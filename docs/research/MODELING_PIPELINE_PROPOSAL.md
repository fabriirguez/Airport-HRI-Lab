# Propuesta técnica: pipeline de modelado 3D de la T4 y del robot

Fecha: 2026-12-01 · Estado: **propuesta, pendiente de revisión** (no se construye geometría definitiva hasta que se cierre la planta con ChatGPT Work). Complementa, no sustituye, `docs/ARCHITECTURE.md` y las decisiones D-004, D-005, D-010 y D-011. Fuentes: IDs de `SOURCE_REGISTER.md`.

## 0. Resumen ejecutivo
1. **Una sola fuente geométrica**: un archivo SVG por planta, dibujado sobre el plano público del CRTM y anotado con capas semánticas, que se compila a `floorplan.json` (metros). De ese JSON salen **a la vez** la escena 3D, el grid de navegación y el minimapa de la sala de control. Nada se modela dos veces.
2. **Blender como generador opcional de GLB "hero"** (cubierta ondulada, pilares en Y, robot con bevels), ejecutado en segundo plano desde TRAE con `blender --background --python`. La arquitectura "estructural" (suelo, islas, mostradores, señalización, vidrio) sigue siendo **procedural en Three.js** porque es más barata, parametrizable y testeable; Blender solo entra donde el modelado por primitivas se vuelve costoso.
3. **Reconocibilidad sin cotas inventadas**: la T4 se reconoce por su gramática (pilares en Y inclinados con gradiente de color, cubierta de ala de gaviota con cañones de luz, techo de bambú, fachada acristalada con parasoles, islas de facturación numeradas). Todos los tamaños son parámetros etiquetados como supuestos hasta que una fuente los confirme.
4. **Robot**: ya existe una fotografía oficial del robot de guía y patrulla de 2026 (S-08). Permite ajustar la *morfología* del arquetipo (cuerpo abombado, pantalla grande vertical, cabeza domo con panel facial), **no sus dimensiones**.
5. **Hardware real**: MacBook Air M2, 8 GB RAM. Esto fija presupuestos (≤ 150 k triángulos visibles, ≤ 40 draw calls de instancias, texturas ≤ 2 k) y una batería de medición automática con Playwright.

## 1. Fuentes disponibles y qué permite cada una

| Fuente | Qué aporta al modelado | Límite legal / de fidelidad |
|---|---|---|
| CRTM, plano zonal T4 (T-02) | **Es un PDF vectorial** (Adobe Illustrator; 1.147 objetos de dibujo, 0 imágenes raster, 225 palabras). Se ha extraído a SVG con PyMuPDF (1,48 MB, 1.782 `<path>`). Da la silueta de las tres plantas, la posición relativa de zonas comerciales, puntos de información, núcleos y accesos, y las zonas de embarque H/J/K. El plano de accesos tiene escala 1/8.000; **el esquema de plantas no tiene escala**. | Documento público del CRTM; se usa como calco de referencia. No da cotas interiores: cualquier metro asignado es un supuesto. |
| Aena, mapa interactivo (T-01) | Orientación y topología (Mapbox). No descargable. | Aviso legal de Aena (T-11): reproducción prohibida sin autorización escrita. Solo consulta. |
| Aena, galería de prensa (T-10) | Fotografías oficiales de Madrid-Barajas (exteriores, interiores, plataforma), JPG 1–2 MB. Sirven para validar la gramática visual (pilares, cubierta, bambú, vidrio). | Mismo aviso legal: **no se incorporan al repositorio ni a la app**; solo se consultan y se cita la URL. Si se quisiera incluir alguna, pedir autorización escrita a Aena. |
| Prensa arquitectónica (T-05, T-06, T-09) | Descripción de la gramática: tres módulos lineales, cañones de luz, pilares en Y, gradiente azul→amarillo→rojo, bambú, cubierta Kalzip, 3 plantas sobre rasante. | Sin cotas de módulo verificadas; la anchura "72 m" (T-07) sigue sin verificar. |
| Fotos oficiales del robot (S-08, S-09) | Morfología cualitativa del robot de guía y patrulla y del de self check-in. | Sin dimensiones. Fotos © IIAC/medios: referencia privada, no redistribuir. |

## 2. Pipeline propuesto

```
 referencias públicas            autoría                     compilación                     consumo
 ─────────────────────   ──────────────────────────   ───────────────────────────   ────────────────────────────
 CRTM PDF ─► SVG calco   floorplans/t4-p2.svg          tools/floorplan/compile.mjs   src/data/floorplans/*.json
 fotos Aena (consulta)   (capas: walls, columns,       svgson + svgpath → JSON       ├─ scene/terminal (R3F procedural)
 prensa arquitectura     counters, glass, signage,     unidades: m; validación zod   ├─ sim/nav (grid + A*)
                         pois, nav-zones, spawn)       tests: cierre de polígonos,   └─ control-room/MiniMap (SVG 2D)
                                                       solapes, POIs dentro
 fotos robot (S-08)  ─► tools/robot-proto/robot-params.json ─► buildRobot (three) ─► GLB verificado (test envolvente)
                                                            └─► tools/blender/robot_procedural.py ─► GLB "hero" (opcional)
 params cubierta/pilares ─► tools/blender/t4_roof_columns.py ─► GLB hero ─► gltf-transform (draco/meshopt, instancias)
                                                                        └─► src/scene/terminal/HeroAssets (useGLTF + instancing)
```

### 2.1 Digitalización SVG → JSON
- **Autoría**: el SVG se dibuja en una herramienta vectorial sobre el calco del CRTM. Opciones en este Mac: Figma (conector disponible; exporta SVG limpio por capa), Inkscape (instalable: `brew install --cask inkscape`), o edición directa del SVG extraído. Recomendación: **Figma o Inkscape**, con el calco del CRTM en una capa bloqueada y las capas semánticas encima.
- **Convención de capas** (`id` del `<g>`): `ref` (calco, se ignora), `footprint`, `walls`, `glass`, `columns` (puntos), `counters` (rectángulos con `data-number="850"`), `signage` (puntos con `data-text`), `shops`, `pois` (puntos con `data-kind`, `data-label-es`, `data-label-en`), `nav-blocked` (polígonos no transitables), `nav-slow` (zonas de velocidad reducida), `spawn`.
- **Escala**: un `<g id="scale">` con un segmento y `data-metres`; el compilador deriva el factor px→m. Mientras no haya cota verificada, el segmento se etiqueta `data-assumption="D-004"`.
- **Compilador** (`tools/floorplan/compile.mjs`, Node): `svgson` parsea el SVG, `svgpath` normaliza transformaciones y aplana curvas a polilíneas (tolerancia 0,1 m), se valida con `zod` y se escribe `t4-p2-schematic.json` (`FloorPlan` de `docs/ARCHITECTURE.md`). Tests: polígonos cerrados, sin autointersección, numeración de mostradores única, POIs dentro del footprint, grid de ocupación reproducible (hash).
- **Qué sale del mismo JSON**: geometría 3D extruida (paredes, vidrio, islas), posiciones de instancias (pilares, asientos), grid A*, minimapa SVG de la sala de control (se vuelve a renderizar el JSON, no el SVG original).

### 2.2 Geometría de la terminal: procedural vs Blender
| Elemento | Método recomendado | Motivo |
|---|---|---|
| Suelo, paredes, vidrio de fachada, islas y mostradores, señalización (texto en canvas → textura), zona comercial | **Three.js procedural** desde JSON | Depende del floorplan; cambia con la planta elegida; test unitario trivial; sin pipeline de exportación |
| Pilares en Y (tronco inclinado + horquilla) | **Blender script → GLB (1 malla) + instancing en R3F** | Perfil con bevels y uniones limpias es caro con primitivas; una sola malla de ~2 k triángulos instanciada N veces; el color del gradiente se pasa por atributo de instancia |
| Cubierta ondulada (ala de gaviota) con lamas de bambú y cañones de luz | **Blender script → GLB** (módulo repetible de un vano) | Superficie por curvas/loft; el bambú como textura procedural horneada (1 mapa 2 k); se instancia por vano |
| Asientos, plantas, papeleras | GLB CC0 (Kenney/Poly Haven) vía gltf-transform | Ya evaluado en `ASSETS_3D.md` |
| Robot | `buildRobot` (three) como fuente paramétrica; Blender opcional para la versión "hero" | D-011; la huella de navegación debe seguir saliendo de los parámetros |

Regla: **Blender nunca es fuente de verdad geométrica de la planta**; recibe los mismos parámetros (JSON) que la escena procedural y produce solo piezas "hero" que se colocan según el JSON.

### 2.3 Ejecución de Blender desde TRAE
- Instalación: `brew install --cask blender@lts` (Homebrew ofrece hoy blender@lts 5.2.5 y blender 5.3.0; la 4.5 LTS, mantenida hasta julio de 2027, se descarga de blender.org si se prefiere la rama 4.x). Elegir **una** versión y fijarla en `tools/blender/README.md`.
- Invocación reproducible (sin UI): `blender --background --python tools/blender/<script>.py -- --params <json> --out <glb>`; el exportador glTF viene activado por defecto. Script npm: `npm run blender:robot`, `npm run blender:t4-hero`.
- Memoria: con 8 GB, no ejecutar Blender a la vez que `vite dev` + Chrome con la escena; los scripts se lanzan en lote y terminan en segundos.
- Verificación: cada GLB generado pasa por `tools/gltf/check.mjs` (`@gltf-transform/core`): triángulos, materiales, extensiones, bounding box vs. parámetros.

### 2.4 Optimización y carga en React Three Fiber
- `@gltf-transform/cli` (4.5.1): `dedup`, `flatten`, `join`, `weld`, `quantize`, `meshopt` (o `draco`), `resize` de texturas a 1–2 k, `webp`. Salida en `public/models/*.glb` con hash en el nombre.
- R3F: `useGLTF` (drei 10) + `<Instances>`/`InstancedMesh` para pilares, asientos y módulos de cubierta; `meshoptDecoder`/`DRACOLoader` configurados una vez; `three-mesh-bvh` solo si hace falta raycast masivo (clic en suelo).
- Presupuestos (M2 Air, 8 GB): ≤ 150 k triángulos en vista, ≤ 60 draw calls, ≤ 64 MB de texturas en GPU, GLB total ≤ 8 MB.

### 2.5 Cámaras
| Vista | Implementación | Uso académico |
|---|---|---|
| Investigador (órbita) | `OrbitControls` + `PerspectiveCamera`, límites de zoom y de pitch | Researcher Mode, recorrido cognitivo |
| Isométrica | `OrthographicCamera` fija a 35,264°/45° con `MapControls` (pan/zoom, sin rotación) | Control Room Mode, lectura de trayectorias |
| Primera persona | `PointerLockControls` o controles por teclado/ratón sin bloqueo (accesibilidad), altura de ojo parametrizada (supuesto 1,60 m), colisión contra `nav-blocked` del mismo JSON | Passenger Mode |
| Seguimiento del robot | cámara en pértiga detrás del robot, suavizada | Passenger Mode "auto-seguir", reproducción de sesiones |
Las cuatro comparten el estado de `simStore`; cambiar de vista es un evento `researcher.camera_changed`.

### 2.6 Robot: mejora a partir de fotografías verificadas
Observación fotográfica registrada en `ROBOT_SPECIFICATION.md` §2b (S-08, foto cedida por IIAC). Cambios propuestos en `robot-params.json` (solo morfología, sin cotas):
- Cuerpo: perfil abombado y troncocónico (más ancho abajo), no cilíndrico → `bodyProfile: [[0,1.0],[0.35,1.05],[0.7,0.9],[1.0,0.7]]` (radio relativo por altura).
- Pantalla: táctil vertical grande en la parte baja-media del cuerpo (proporción alto/ancho ≈ 1,6; ocupa buena parte del frontal).
- "Cuello": banda gris perimetral entre cuerpo y cabeza.
- Cabeza: domo con **panel facial oscuro** inclinado hacia delante que muestra dos "ojos" en forma de chevrón; sustituye al anillo de estado del prototipo (el anillo pasa a ser la banda del cuello).
- Color: blanco mate con banda gris; sin logotipos ni texto del aeropuerto.
- Altura: **no se fija por foto** (perspectiva). Se mantiene el parámetro 1,40 m como supuesto D-005 hasta que el equipo decida otro valor.
Verificación: mismo test de envolvente; test nuevo "la pantalla ocupa ≥ 50 % del alto del cuerpo visible". Blender genera la versión con bevels si se quiere para capturas.

## 3. Herramientas necesarias
| Herramienta | Versión disponible | Estado en este Mac | Para qué |
|---|---|---|---|
| Node / npm | 23.7 / 11.4 | instalado | compilador SVG→JSON, gltf-transform, prototipo robot |
| Python 3.13 + PyMuPDF | 1.26 (venv de pruebas) | probado en scratch | extraer SVG del PDF del CRTM (una vez) |
| Blender | blender@lts 5.2.5 o blender 5.3.0 (Homebrew); 4.5 LTS en blender.org | **no instalado** | pilares, cubierta, robot hero |
| Figma (conector) o Inkscape (`brew install --cask inkscape`) | — | Figma disponible; Inkscape no instalado | autoría del SVG semántico |
| @gltf-transform/cli, gltfpack | 4.5.1 / 1.3.0 | npm | optimización GLB |
| svgson, svgpath, zod | 5.3.1 / 2.6.0 / 4.6.7 | npm | compilador |
| @react-three/drei, three-mesh-bvh, r3f-perf, stats-gl | 10.7.9 / 0.10.0 / 7.2.3 / 4.2.3 | npm | carga, instancias, medición |
| Playwright + Chrome | 1.65.1 / instalado | npm | benchmark automático |

## 4. Evaluación de rendimiento en este Mac
Hardware: MacBook Air, Apple M2 (4P+4E), 8 GB, Metal 4, pantalla 2880×1864 (Retina ⇒ `dpr` 2 cuesta 4× píxeles). Plan:
1. `src/bench/` con tres escenas: *baseline* (suelo + 200 pilares instanciados), *terminal* (planta completa procedural + hero GLB), *terminal+robot+50 figurantes*.
2. Playwright lanza Chrome, carga `?bench=<escena>&dpr=1|2`, mide 10 s con `requestAnimationFrame` (fps medio, p5, frame time p95), `renderer.info` (draw calls, triángulos) y `performance.memory` si está disponible; escribe `bench/results/<fecha>.json`.
3. Umbral de aceptación: ≥ 50 fps medio y p5 ≥ 30 fps con `dpr` 2 en *terminal+robot*; si no, bajar `dpr` a 1,5 y reducir instancias de cubierta.
4. Se repite en cada fase que añada geometría; los resultados van al informe de fase. Medición solo en este portátil (no se extrapola).

## 5. Criterios de aceptación de la propuesta (cuando se ejecute)
| ID | Criterio | Verificación |
|---|---|---|
| M-1 | `floorplans/t4-<planta>.svg` con capas semánticas y calco del CRTM, sin cotas inventadas: cada medida lleva `data-source` (ID de fuente) o `data-assumption` (ID de decisión) | test del compilador rechaza elementos sin ninguno de los dos |
| M-2 | `compile.mjs` produce JSON validado; mismo SVG ⇒ mismo hash | Vitest |
| M-3 | Escena 3D, grid A* y minimapa se generan solo desde el JSON (lint prohíbe leer el SVG en `src/`) | ESLint + test |
| M-4 | Elementos característicos presentes: pilares en Y con gradiente, cubierta ondulada con cañones, vidrio de fachada, islas numeradas, señalización | captura Playwright por elemento + test de presencia en el grafo de escena |
| M-5 | Blender ejecutable en segundo plano desde TRAE y genera GLB reproducibles (mismo input ⇒ mismo hash tras gltf-transform) | script npm + test de hash |
| M-6 | Robot actualizado a la morfología observada (S-08); envolvente y huella siguen saliendo de `robot-params.json` | tests de `tools/robot-proto` |
| M-7 | GLB optimizados cargan en R3F con instancing; presupuesto ≤ 150 k tri y ≤ 60 draw calls | `renderer.info` en bench |
| M-8 | Vistas órbita, isométrica, primera persona y seguimiento operativas y registradas como eventos | E2E |
| M-9 | Benchmark automático ejecutado en este Mac con resultados en el informe | `bench/results/*.json` |
| M-10 | Ninguna imagen de Aena ni de prensa en `public/` ni en la app; `assets/MANIFEST.md` lista cada referencia privada | revisión + test de que `public/` no contiene JPG de `assets/reference` |

## 6. Riesgos
- **Legal**: imágenes de Aena y fotos de prensa solo como referencia privada; si el repositorio se publica, mover `assets/reference/press/` fuera o vaciarlo.
- **Cotas**: sin planos acotados, la "reconocibilidad" es cualitativa; el equipo debe aceptar que las distancias de las tareas son supuestos (afecta a tiempos de tarea en los protocolos).
- **8 GB de RAM**: Blender + Chrome + TRAE simultáneos pueden paginar; usar lotes.
- **Deriva de alcance**: la cubierta y los pilares son coste visual sin valor experimental directo; se justifican por la validez ecológica cualitativa (reconocer "un aeropuerto como la T4"), y se limitan a un módulo instanciado.

## 7. Orden de ejecución propuesto (tras cerrar la planta)
1. Calco SVG de la planta elegida + compilador + tests (M-1…M-3).
2. Escena procedural desde JSON + cámaras + bench baseline (M-4 parcial, M-8, M-9).
3. Instalar Blender; scripts de pilares y cubierta; gltf-transform; integrar (M-4, M-5, M-7).
4. Robot v2 por observación fotográfica (M-6).
5. Informe con resultados del benchmark y actualización de `DECISIONS.md`.
