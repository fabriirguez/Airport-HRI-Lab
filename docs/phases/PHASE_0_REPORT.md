# Informe de Fase 0 — Fundación

Fecha: 2026-12-01 · Estado: **en revisión** (no se inicia la Fase 1 hasta recibir la revisión del usuario y de ChatGPT).

## 1. Objetivos y criterios de aceptación
| ID | Criterio | Resultado | Evidencia |
|---|---|---|---|
| F0-1 | Repositorio independiente con los 5 documentos raíz | Cumplido | `git init -b main` en `~/Projects/Airport-HRI-Lab`; `CLAUDE.md`, `PROJECT_SCOPE.md`, `SOURCE_REGISTER.md`, `ROBOT_SPECIFICATION.md`, `DECISIONS.md` |
| F0-2 | Arquitectura modular y roadmap | Cumplido | `docs/ARCHITECTURE.md`, `docs/ROADMAP.md` |
| F0-3 | Estudio de modelos 3D con licencias | Cumplido | `docs/research/ASSETS_3D.md`, `assets/MANIFEST.md` |
| F0-4 | Referencias visuales y planos públicos de la T4 | Parcial | `docs/research/T4_REFERENCES.md`; plano CRTM renderizado en `assets/reference/`; Aena no publica planos; cota de 72 m sin verificar (T-07) |
| F0-5 | Estudio procedural vs Blender con prototipo | Cumplido (Blender no verificado) | `docs/research/ROBOT_MODELING_STUDY.md`; `tools/robot-proto` genera `robot-proto.glb` y pasa 3/3 tests; `tools/blender/robot_procedural.py` solo compilado |
| F0-6 | Propuesta de interfaz | Cumplido | `docs/design/UI_DESIGN_PROPOSAL.md` |
| F0-7 | Criterios de aceptación y pruebas para todas las fases | Cumplido | `docs/ROADMAP.md` (Fases 0–6) |
| F0-8 | Informe final | Cumplido | este documento |

## 2. Decisiones adoptadas (todas en estado *propuesta*, ver `DECISIONS.md`)
- D-001 repositorio independiente y flujo por fases · D-002 stack y versiones (React 19, R3F 9, three 0.187, Vite 8, TS 7; se confirman en Fase 1) · D-003 sin backend · **D-004 escenario: Planta 2 (facturación) de la T4, sección ≈ 180 × 72 m parametrizada** · **D-005 robot como arquetipo parametrizado (0,55 × 1,40 × 0,55 m; 1,0 m/s), nunca réplica** · D-006 FSM `idle/approach/interact/guide/patrol/return/error` · D-007 diálogo por guion + Wizard of Oz, sin LLM · **D-008 separación obligatoria `sim.*` / `participant.*` / `researcher.*` con `t_sim` y `t_wall`** · D-009 idiomas ES/EN base · D-010 grid + A* propio · D-011 robot procedural en código, Blender opcional · D-012 docs en español, código en inglés.

## 3. Recursos localizados
**Sistema de referencia (Incheon 2026).** Verificado en prensa (S-02 Asia Business Daily 2026-05-18; S-03 Kyunghyang 2026-05-19): 31 robots (10 self check-in, **19 guía/patrulla: 9 en T1 y 10 en T2**, 2 docentes); robot guía/patrulla con LLM, voz, 4 idiomas de servicio (KO/EN/ZH/JA) y 6 de interpretación (+FR/ES), acompañamiento a destino, foto AR/IA, cambio a modo patrulla en emergencias con retransmisión al centro de control; red privada 5G y plataforma de control con gemelo digital. **No publicado:** fabricante, modelo, dimensiones, sensores, velocidad. El comunicado oficial de airport.kr (S-01) **no lo he localizado yo**: el tablón de prensa usa URLs codificadas y la búsqueda por título no lo devuelve; necesito que ChatGPT aporte la URL exacta y los nombres de las fotos adjuntas. AirStar (2018) fue retirado en 2025 según S-05; no se usa como nombre del robot de 2026. Conflicto registrado: Kyunghyang atribuye el hardware de AirStar a Pureun Technology + LG CNS, mientras prensa de 2017 lo atribuía a LG Electronics; no se resuelve sin fuente oficial.

**T4 Madrid-Barajas.** Aena solo ofrece mapa interactivo (Mapbox), sin PDF (T-01). El plano zonal del CRTM (T-02, abril 2020) da el esquema de las tres plantas (P0 llegadas, P1 embarque H/J/K, P2 salidas) sin cotas; está renderizado en `assets/reference/crtm_t4_plano_zonal_2020-04.png`. Aena "Conexión de vuelos" (T-03) confirma la organización vertical. Rangos de mostradores (T-04): 810–829, 850–859, 870–884, 900–904. Descripción arquitectónica fiable en Dezeen/ArchDaily (T-05/T-06): tres módulos lineales, cañones de luz, pilares en Y con gradiente azul→amarillo→rojo, techo de bambú. Anchura de hall 72 m solo en extracto de Structurae (403 en acceso directo).

**Assets 3D.** Kenney Furniture Kit (CC0, 140 assets), Quaternius (mobiliario y figurantes, CC0 declarada por pack), Poly Haven (props CC0: sofás, sillas, plantas, señal de suelo mojado). Sketchfab: mayoría CC-BY, sin robots guía aeroportuarios útiles. Conclusión: terminal y robot **procedurales**; mobiliario CC0 opcional desde Fase 3.

**Bibliografía candidata (pendiente de verificación por el equipo).** SPENCER/Schiphol (Joosse & Evers HRI'17; Triebel et al. FSR 2015), Godspeed (Bartneck 2009), RoSAS (Carpinella 2017), SUS (Brooke 1996), NASA-TLX (Hart & Staveland 1988), HRI Scale Database (GMU). No se han leído los textos completos; no citar hasta confirmar DOI y páginas.

## 4. Estructura del repositorio
```
Airport-HRI-Lab/
  CLAUDE.md  PROJECT_SCOPE.md  SOURCE_REGISTER.md  ROBOT_SPECIFICATION.md  DECISIONS.md  README.md  .gitignore
  assets/MANIFEST.md  assets/reference/crtm_t4_plano_zonal_2020-04.png
  docs/ARCHITECTURE.md  docs/ROADMAP.md
  docs/phases/PHASE_0_REPORT.md
  docs/research/ASSETS_3D.md  T4_REFERENCES.md  ROBOT_MODELING_STUDY.md
  docs/design/UI_DESIGN_PROPOSAL.md
  docs/templates/PHASE_REPORT_TEMPLATE.md
  tools/robot-proto/   (package.json, robot-params.json, robot-geometry.mjs, build-robot.mjs, robot-geometry.test.mjs, robot-proto.glb)
  tools/blender/robot_procedural.py
```
Todavía **no** existe `src/` ni `package.json` raíz: el esqueleto Vite/React se crea en Fase 1, tal como se pidió.

## 5. Pruebas y verificaciones ejecutadas
| Comprobación | Comando | Resultado |
|---|---|---|
| Entorno | `node -v`, `git --version`, `python3 --version`, `which blender` | Node 23.7.0, npm 11.4.2, git 2.39.5, Python 3.13.1, Codex CLI 0.157.1; **Blender no instalado** |
| Versiones npm del stack | `npm view <pkg> version` | react 19.3.1, vite 8.4.0, typescript 7.0.2, three 0.187.0, @react-three/fiber 9.8.2, drei 10.7.9, zustand 5.1.0, vitest 5.1.2, playwright 1.65.1 |
| Prototipo robot | `npm run build` en `tools/robot-proto` | GLB válido (cabecera `glTF`), bbox 0,55 × 1,40 × 0,55 m, min Y = 0, 9 mallas, 3.068 triángulos, 94.936 bytes |
| Tests prototipo | `npm test` (Node test runner) | 3/3 OK tras corregir dos defectos: parachoques y marcador fuera de la huella (1ª iteración) y un invariante de test mal formulado (2ª) |
| Script Blender | `python3 -m py_compile` + import del módulo | Sintaxis OK, parámetros cargados; **no ejecutado en Blender** |
| PDF CRTM | render con `sips` y lectura visual | Contenido confirmado (plano de accesos + esquema de plantas) |

## 6. Limitaciones
1. Sin comunicado oficial (S-01) ni fotografías: la morfología del arquetipo es un supuesto y así se etiqueta.
2. Sin planos acotados de la T4: la sección es esquemática y la anchura 72 m está sin verificar; todo es paramétrico.
3. Script de Blender sin ejecutar (sin Blender).
4. Compatibilidad de versiones del stack (React 19 + R3F 9 + Vite 8 + TS 7) no probada hasta Fase 1.
5. Referencias bibliográficas solo candidatas.
6. El servidor MCP de verificación de referencias (research-desk) no conectó en esta sesión (429); verificación bibliográfica pendiente del equipo o de una sesión posterior.

## 7. Preguntas abiertas para el equipo de investigación (bloquean partes de la Fase 1–2)
1. URL exacta del comunicado S-01 y descripción verificable de las fotos del robot (silueta, pantalla, altura relativa, color).
2. Confirmar escenario: Planta 2 (facturación) frente a Planta 1 (embarque H/J/K).
3. ¿Qué variables experimentales son prioritarias (velocidad, distancia social, altura, idioma, modo WoZ vs guion)? Determina qué parámetros exponer primero en Researcher Mode.
4. ¿Idiomas mínimos del participante: ES/EN basta para el primer protocolo?
5. ¿Qué instrumentos (SUS, Godspeed, RoSAS, NASA-TLX) se administrarán fuera del simulador? Afecta al diseño de la exportación (IDs de sesión/participante compatibles).

## 8. Propuesta para la Fase 1 — Esqueleto de aplicación y escenario esquemático
Alcance (criterios F1-1…F1-8 en `docs/ROADMAP.md`):
1. Crear el proyecto Vite + React 19 + TypeScript con ESLint (reglas de capas), Vitest, Playwright y scripts `dev/build/typecheck/lint/test/e2e`; confirmar o degradar versiones (D-002).
2. Núcleo `src/sim/`: `SimClock` de paso fijo, modelo `FloorPlan` + esquema zod, generador de grid de ocupación, A* con tests.
3. `data/floorplans/t4-p2-schematic.json` con la sección parametrizada (180 × 72 m, islas 800–920, POIs, núcleos verticales, acceso a seguridad).
4. Escena R3F estática: suelo, islas de facturación con rótulos numerados, pilares en Y instanciados con gradiente de color, cubierta ondulada simplificada, zona comercial, señalética básica; cámaras órbita y cenital; etiqueta "representación esquemática".
5. Log de eventos `sim.clock.*` y medición de rendimiento (objetivo ≥ 50 fps).
6. Informe `docs/phases/PHASE_1_REPORT.md` y revisión con Codex al cierre.
Estimación: 1 fase de trabajo con 2 puntos de control (tras el esqueleto con tests, y tras la escena).
