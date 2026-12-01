# DECISIONS — Registro de decisiones (ADR)

Formato: ID · fecha · estado (propuesta / aceptada / reemplazada) · contexto · decisión · alternativas · consecuencias. Las decisiones de Fase 0 quedan en estado **propuesta** hasta la revisión del usuario.

## D-001 · 2026-12-01 · propuesta · Repositorio independiente y flujo por fases
Contexto: el proyecto debe convivir con WorldLore sin tocarlo y seguir un sistema de validación por fases similar.
Decisión: carpeta `~/Projects/Airport-HRI-Lab` con repositorio git propio (rama `main`), documentos raíz (`CLAUDE.md`, `PROJECT_SCOPE.md`, `SOURCE_REGISTER.md`, `ROBOT_SPECIFICATION.md`, `DECISIONS.md`), roadmap con criterios de aceptación y un informe por fase. Ninguna fase arranca sin revisión de la anterior.
Alternativas: monorepo con WorldLore (descartado: acoplamiento innecesario).
Consecuencias: trazabilidad explícita; coste de documentación asumido.

## D-002 · 2026-12-01 · propuesta · Stack y versiones
Contexto: stack fijado por el usuario (React, TypeScript, Vite, Three.js, R3F, Zustand, Vitest, Playwright). Versiones actuales en npm (A-05).
Decisión: React 19 + @react-three/fiber 9 (R3F 9 requiere React 19), three 0.187, Vite 8, TypeScript 7, Zustand 5, Vitest 5, Playwright 1.65. Se instalarán en Fase 1 y se fijarán con lockfile; si alguna combinación falla, se degrada el major concreto y se anota aquí.
Alternativas: Vite 7 / TS 5 (más conservador). Se decide en Fase 1 con evidencia de instalación y build.
Consecuencias: ecosistema moderno; riesgo de incompatibilidades tempranas mitigado con el gate de Fase 1.

## D-003 · 2026-12-01 · propuesta · Sin backend; persistencia local y exportación cliente
Decisión: todo el estado vive en el navegador (Zustand + IndexedDB/localStorage para sesiones); exportación CSV/JSON generada en cliente. Sin servicios externos.
Consecuencias: despliegue estático; los datos de participantes se descargan al final de cada sesión y el investigador los custodia.

## D-004 · 2026-12-01 · propuesta · Escenario: Planta 2 (Salidas/facturación) de la T4, sección esquemática
Contexto: Aena no publica planos PDF (T-01); el plano CRTM (T-02) da el esquema de plantas sin cotas; prensa arquitectónica (T-05) describe tres módulos lineales, lucernarios tipo "cañón", pilares en Y coloreados por zona y techo de bambú; la cota "72 m de ancho" de hall está sin verificar (T-07).
Decisión: modelar una sección rectangular de la Planta 2 de aproximadamente 180 × 72 m (largo × ancho) con: fila de islas de facturación con mostradores numerados en el rango 800–900 (T-04), zona comercial, puntos de información, núcleos de comunicación vertical (escaleras/ascensores) y acceso a control de seguridad como "destino" terminal. El ancho se parametriza (`floor.width`) para ajustarlo cuando T-07 se verifique. La geometría será esquemática (volúmenes, señalética simplificada, pilares en Y de colores como referencia de orientación).
Alternativas: Planta 0 (llegadas; menos casos de uso del robot), Planta 1 (embarque; zona estéril, menos variedad de tareas).
Consecuencias: tareas experimentales naturales (encontrar mostrador, llegar a seguridad, localizar información); se pierde la verticalidad (ascensores solo como destino).

## D-005 · 2026-12-01 · propuesta · Robot como arquetipo parametrizado, no réplica
Contexto: no hay especificaciones publicadas del robot de 2026 (ROBOT_SPECIFICATION §2).
Decisión: robot simulado = arquetipo "service guide robot" con parámetros físicos iniciales de orden de magnitud (envolvente 0,55 × 1,40 × 0,55 m; 1,0 m/s) tomados de la categoría (S-06) y declarados como supuestos. Todos los parámetros se exportan con cada sesión. Etiqueta visible de "representación esquemática".
Consecuencias: honestidad metodológica; posibilidad de estudios paramétricos (altura, velocidad, distancia social).

## D-006 · 2026-12-01 · propuesta · Máquina de estados del robot y modelo guía/patrulla
Decisión: estados `idle | approach | interact | guide | patrol | return | error`, con transición `guide → patrol` disparada por evento de emergencia (Control Room o guion), implementada como máquina de estados pura en `src/sim/robot/` sin dependencias de React/Three, testeable en Vitest.
Consecuencias: la representación "conceptual" de Control Room es un reflejo directo del estado.

## D-007 · 2026-12-01 · propuesta · Diálogo por guion + Wizard of Oz, sin LLM
Decisión: el robot responde mediante árbol de diálogo multilingüe (JSON) y/o respuestas manuales del investigador (WoZ). No se integra ningún LLM ni reconocimiento de voz.
Consecuencias: control experimental y reproducibilidad; se documenta como diferencia respecto al sistema real (que usa LLM).

## D-008 · 2026-12-01 · propuesta · Separación de datos `sim.*` / `participant.*`
Decisión: esquema de eventos con campos obligatorios `source ∈ {sim, participant, researcher}`, `t_sim` (reloj de simulación, ms) y `t_wall` (ISO 8601). Las exportaciones CSV incluyen la columna `source`. Nunca se generan datos `participant.*` automáticamente.
Consecuencias: cualquier análisis puede filtrar por origen; evita confundir métricas internas con datos humanos.

## D-009 · 2026-12-01 · propuesta · Idiomas
Decisión: base ES/EN en Fase 3 con i18n por archivos JSON; KO/ZH/JA/FR como extensión si el protocolo lo requiere (el sistema real ofrece KO/EN/ZH/JA + FR/ES en interpretación, S-02).
Consecuencias: coste de traducción diferido; estructura preparada.

## D-010 · 2026-12-01 · propuesta · Navegación por grid + A* propio
Decisión: mapa de ocupación 2D (celda 0,5 m) derivado del esquema de planta; A* determinista implementado en `src/sim/nav/` con tests. Navmesh (three-pathfinding / recast) se evalúa solo si el grid resulta insuficiente.
Alternativas: three-pathfinding (navmesh; requiere autoría de malla), yuka (steering; añade complejidad).
Consecuencias: trayectorias reproducibles y testeables; menos realismo de suavizado (se mitiga con suavizado de ruta).

## D-011 · 2026-12-01 · propuesta · Modelo 3D del robot: procedural en código, Blender opcional
Contexto: Blender no está instalado en la máquina de desarrollo; estudio en `docs/research/ROBOT_MODELING_STUDY.md`.
Decisión: el robot se construye con primitivas parametrizadas en Three.js (`src/scene/robot/`), con un prototipo verificable en Node (`tools/robot-proto/`). Se mantiene un script de Blender equivalente (`tools/blender/robot_procedural.py`) para producir un glTF de mayor calidad cuando haya Blender disponible; hasta entonces no está verificado.
Consecuencias: cero dependencia de assets externos para el robot; coherencia paramétrica entre simulación y modelo.

## D-012 · 2026-12-01 · propuesta · Idioma de la documentación
Decisión: documentación del proyecto en español; código, identificadores, tests y commits en inglés (misma convención que WorldLore).

## D-013 · 2026-12-01 · propuesta · Pipeline de modelado: SVG semántico → JSON como única fuente geométrica; Blender solo para piezas "hero"
Contexto: petición de reconstruir un sector reconocible de la T4 con referencias públicas y de estudiar Blender por script desde TRAE. Propuesta completa en `docs/research/MODELING_PIPELINE_PROPOSAL.md`.
Decisión (pendiente de revisión): (1) un SVG por planta, calcado sobre el plano vectorial del CRTM, con capas semánticas y atributos `data-source`/`data-assumption` obligatorios; (2) compilador Node SVG→JSON validado con zod; escena 3D, grid A* y minimapa se generan solo desde el JSON; (3) Blender (una versión fijada; Homebrew ofrece blender@lts 5.2.5) ejecutado en segundo plano para pilares en Y, módulo de cubierta y robot "hero", optimizados con gltf-transform e instanciados en R3F; (4) el resto de la terminal sigue procedural en Three.js; (5) imágenes de Aena y fotos de prensa solo como referencia privada; (6) benchmark automático en el MacBook Air M2 (8 GB) con umbral ≥ 50 fps medio.
Alternativas: modelar toda la terminal en Blender (descartado: duplica la fuente geométrica y dificulta parametrizar la planta); navmesh desde Blender (pospuesto, D-010).
Consecuencias: coherencia entre lo que se ve y lo que navega el robot; coste de autoría del SVG; dependencia opcional de Blender.
