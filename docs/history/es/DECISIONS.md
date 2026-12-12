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

## D-013 · 2026-12-01 · propuesta v0.2 (revisada tras ajustes de Work; cierre pendiente de autorización) · Pipeline de modelado: SVG semántico → JSON como única fuente geométrica; Blender condicionado a aprobación
Contexto: petición de reconstruir un sector reconocible de la T4 con referencias públicas y de estudiar Blender por script desde TRAE. Propuesta completa en `docs/research/MODELING_PIPELINE_PROPOSAL.md`.
Decisión (pendiente de revisión): (1) un SVG por planta, calcado sobre el plano vectorial del CRTM, con capas semánticas y atributos `data-source`/`data-assumption` obligatorios; (2) compilador Node SVG→JSON validado con zod; escena 3D, grid A* y minimapa se generan solo desde el JSON; (3) Blender (una versión fijada; Homebrew ofrece blender@lts 5.2.5) ejecutado en segundo plano para pilares en Y, módulo de cubierta y robot "hero", optimizados con gltf-transform e instanciados en R3F; (4) el resto de la terminal sigue procedural en Three.js; (5) imágenes de Aena y fotos de prensa solo como referencia privada; (6) benchmark automático en el MacBook Air M2 (8 GB) con umbral ≥ 50 fps medio.
Alternativas: modelar toda la terminal en Blender (descartado: duplica la fuente geométrica y dificulta parametrizar la planta); navmesh desde Blender (pospuesto, D-010).
Consecuencias: coherencia entre lo que se ve y lo que navega el robot; coste de autoría del SVG; dependencia opcional de Blender.

Revisión v0.2 (2026-12-01): incorpora T-12 y S-01 como fuentes de P2 y del robot; separa procedencia `documented-relative` / `didactic`; IDs propios `CK-A`/`CK-B`; M-5 condicionado al uso efectivo de Blender (versión sin fijar); protocolo de rendimiento armonizado (ensayo de defensa 2 min + micro-benchmarks 10 s; FPS medio y p95); M-10 ampliado al historial git; criterios M-11…M-17 (misión completa, prueba decisiva, cuatro desenlaces, tercer destino, zona de espera, anchura en giros, punto inaccesible). Detalle en `docs/research/MODELING_PIPELINE_PROPOSAL.md`.

## D-014 · 2026-12-01 · aceptada (aprobación de Fabricio registrada en Work, Maestro v1 §2) · Escenario y misión
Decisión: T4 de Madrid-Barajas, **P2 zona de facturación**, una sola planta, una sola misión principal (pedir acompañamiento a un mostrador). Dos mostradores didácticos con identificadores propios del simulador (`CK-A`, `CK-B`) como mínimo; catálogo de destinos extensible por configuración (prueba: `CK-C`). Zona de inicio `START-1` y un hito visible. No se simulan facturación, vuelos, controles ni cambios de planta. Robot de referencia: guía/patrulla de Incheon, generación de mayo de 2026; aviso permanente «Prototipo académico · escenario hipotético T4-P2». Dimensiones, velocidades y distancias siguen siendo supuestos configurables.
Reemplaza la parte "propuesta" de D-004 (sección ≈180 × 72 m): la sección y su escala pasan a `data-assumption` en el SVG y se fijan cuando se dibuje.

## D-015 · 2026-12-01 · abierta (decisión de Fabricio) · Política de material de terceros en el repositorio
Contexto: fotos de prensa © IIAC/medios ya en el historial (ebc55b5); aviso legal de Aena (T-11). Opciones en `assets/MANIFEST.md`. Mientras tanto: todo material de terceros nuevo va a `assets/reference-private/` (ignorado), y ningún material de terceros entra en `public/`.

## D-016 · 2026-12-01 · propuesta · Contrato mínimo del intento (Maestro §6)
Decisión: sesión con `appVersion`, `scenarioId`, `floorplanHash`, `sessionType` (demo/piloto/estudio), `participantCode`, `condition`, `taskId`, `destinationId`, `attempt`, `seed`, `robotParams`; eventos con `seq`, `t_elapsed` (monotónico), `t_wall`, `actor` (participant/robot/moderator/system), `type`, `data`; poses de pasajero y robot a intervalo declarado (5 Hz por defecto, supuesto). El tiempo empieza al aceptar la consigna; éxito = el pasajero entra en la `waitZone` del mostrador correcto tras haber solicitado guía y permanece `dwellSeconds` (supuesto); fin también por abandono o límite preestablecido con motivo. Desenlaces: llegada independiente, llegada asistida, destino erróneo, abandono. La pausa del experimento se contabiliza aparte de la parada del robot pedida en la tarea. Medición a ×1; el auto-seguimiento es una vista ilustrativa marcada. Ajusta D-008 (actor en lugar de solo `source`; se mantiene la separación sim/participant/researcher como `actor`).

## D-017 · 2026-12-01 · propuesta (revisión de Work sobre 9606521) · El sector es una sección didáctica, no un recorte
Contexto: Work pidió aclarar si las islas I1–I4 corresponden a un recorte identificable de T-12 p. 14. No es así: la página muestra una fila de unas diez islas sin escala, con el control de seguridad como bloque central; el SVG toma cuatro islas con paso supuesto de 18 m y una franja de seguridad a lo largo de todo el límite norte, sin calibrar posiciones isla a isla.
Decisión: el plano, el inventario, el informe y la PR se etiquetan como «sección didáctica inspirada en la disposición relativa de T4-P2». Lo documentado es la disposición relativa (fila de islas perpendiculares a la fachada, seguridad al fondo, accesos desde el vial); la selección de islas, su número, sus cotas y la forma de la franja de seguridad son supuestos. No se produce comparación con la p. 14 porque no hay correspondencia que mostrar.

## D-018 · 2026-12-01 · propuesta (bloque 2) · Supuestos de la primera misión jugable
Todos son parámetros de simulación configurables, no datos del robot real ni de la T4:
- Robot: posición inicial (21, 52,5) mirando al sur, a 2,5 m de `START-1`; velocidad de crucero 1,0 m/s, aceleración 0,5 m/s², giro 90°/s, tolerancia de llegada 0,2 m (D-005).
- Pasajero: velocidad 1,4 m/s, giro 1,6 rad/s, radio de colisión 0,25 m, altura de ojos 1,60 m; se mueve solo por entrada del participante y no colisiona con el robot (limitación).
- Pantalla del robot utilizable a ≤ 4 m. Textos propios en español, neutrales, sin indicar éxito o fracaso.
- Éxito (D-016): el pasajero entra en la zona de espera del mostrador de la tarea después de haber pedido guía y permanece 3 s. La llegada del robot nunca cierra el intento. Desenlaces registrados: éxito independiente, éxito asistido (hubo «Marcar ayuda»), abandono; el destino erróneo se registra como error y el intento continúa.
- Poses de robot y pasajero cada 200 ms. Reloj de simulación de paso fijo 50 ms.
- Escena: cubierta a 13 m con onda de 1,4 m y periodo 18 m, techo de bambú y franjas de luz, pilares en Y con gradiente amarillo→naranja, señalética propia (blanco sobre azul oscuro, sin identidad de Aena ni de Incheon).
- `speed>1` solo para pruebas; se registra como `simSpeed` y fuerza `sessionType=demo`.
- La vista del investigador va en otra ventana y se sincroniza por `BroadcastChannel` local. La simulación avanza también con la pestaña del pasajero oculta.

## D-019 · 2026-12-01 · propuesta (auditoría de Work sobre 0bf6268) · Éxito guiado, sesión única y modelo de tiempo
1. **Éxito guiado.** El intento se cierra con éxito solo si el **último** destino pedido al robot es el mostrador de la tarea y el pasajero permanece 3 s en su zona de espera, contados desde que se cumplen ambas condiciones. Llegar al mostrador de la tarea con la última petición apuntando a otro (o sin petición) se registra como `participant.reached_target_unguided` y no es éxito. El error `wrong_destination_requested` se conserva; el pasajero puede rectificar pidiendo el mostrador correcto. Sustituye la regla de D-016/D-018 («tras pedir guía»).
2. **Una sola sesión.** Solo una ventana puede ser la del pasajero (Web Locks); una segunda muestra un aviso y no simula ni emite. Cada ventana del pasajero tiene un `sessionId` nuevo, también tras recargar. La vista del investigador se vincula a una sesión; si esta se despide (cierre o recarga, con entrega de la sesión completa) o deja de emitir más de 3 s, se vincula a la siguiente y archiva la anterior. Las órdenes llevan `sessionId` e intento; si no coinciden con el intento visible, se rechazan y el rechazo queda registrado (`moderator.command_rejected`). Cada evento lleva su número de intento.
3. **Tiempo.** Cada evento lleva `t_elapsed` (reloj de simulación), `t_real` (tiempo real monotónico desde el inicio de la sesión) y `t_wall`. La simulación recupera todo el tiempo real transcurrido aunque la ventana esté oculta o congelada (hasta 10 min por actualización; el exceso se registra como `capped`). Se registran `system.visibility_changed` y `system.time_gap` (saltos > 1,5 s). `system.attempt_closed` incluye `timeOnTaskMs` (simulación) y `timeOnTaskRealMs` (real). A ×1 ambos coinciden salvo un salto recortado; con `speed>1` la simulación avanza ×N.

## D-020 · 2026-12-02 · propuesta (prueba de Work sobre 433d6d0) · Panel del investigador: última sesión y aviso de intento abierto
1. Si la ventana del pasajero se cierra o deja de emitir, su sesión sigue en el panel con un botón para descargarla: la sesión completa entregada al cerrar o, si no llegó, los eventos recibidos marcados como parciales. No hace falta abrir otra ventana de pasajero.
2. El aviso de intento abierto se calcula a partir de la posición del pasajero, el último destino pedido y la espera de 3 s, con cuatro casos: el robot ha llegado y el pasajero está a X m de la zona del destino pedido; el pasajero espera en la zona correcta, con los segundos acumulados y los que faltan; está en la zona del objetivo, pero el último destino pedido es otro o no pidió guía; está en la zona de otro mostrador. Sin aviso cuando el intento no está abierto.

## D-021 · 2026-12-02 · **aceptada** (Work, 2026-12-02) · Ajuste del sector T4-P2 a las proporciones verificadas de T-12
Contexto: comparación visual en `docs/research/T4_P2_VISUAL_COMPARISON.md`. Las proporciones medidas en T-12 p. 14 (sin escala) difieren del modelo en el ancho de isla, el paso, las filas de pilares, la banda de núcleos de la fachada y la alineación del acceso de START-1.
Opciones: A) mantener la sección didáctica (D-017); B) adoptar las proporciones verificadas con un supuesto de escala (largo de isla); C) como B, con una escala externa verificable. Correspondencia propuesta: I2 ↔ R3 (CK-A), I3 ↔ R4 (CK-B), A-1/START-1 ↔ AC-2.
Pendiente de decisión: no se modifica el floorplan ni la escena hasta entonces.
Actualización 2026-12-02 (revisión de Work sobre 671eed7):
- **Adoptado:** AC-2 como entrada, R3/R4 como islas de A/B con etiquetas propias, control de seguridad como referencia central al fondo, punto de información junto a R3 como hito aproximado, y pilares descritos como dibujados.
- **Comprobación de escala:** T-15 no accesible. La escala se obtiene con T-14 (350 × 57 m) sobre los muros del vestíbulo en dos ejes: 0,27149 y 0,27536 m/px. La lectura aporta ±0,26 % y ±1,62 % por eje; la diferencia del 1,4 % entre ejes se atribuye al supuesto de identificación de los muros. El valor de referencia es 0,2716 m/px. El contraste con T-13 da un paso de los pilares dibujados de 35,9–36,4 m (≈ 2 × 18 m).
- **Recomendación de Code: C**, con islas de 14 × 36,5 m, paso de 36 m, pasillo de 22 m, vestíbulo de 57 m, banda sur de 20,5 m y acceso de 5 m. B con la cara oeste de R4 para igualar las rutas a A y B (35,5 y 35,6 m).
- Detalle en el §8–§10 de `docs/research/T4_P2_VISUAL_COMPARISON.md`.
**Cierre (2026-12-02, Work):**
- Se adopta **C como escala documental estimada** (rango por ejes 0,27149–0,27536 m/px).
- CK-B pasa a la **cara oeste de R4** para igualar las rutas; A queda en la cara oeste de R3 y AC-2 es la entrada.
- T-15 sigue como fuente pendiente.
- Antes del cierre se corrigió la afirmación sobre el ±0,7 % y se separaron lectura e identificación; el ancho de acceso usa la lectura específica de AC-2 (19 px).
- La activación del nuevo plano se hace en una PR separada.

## D-022 · 2026-12-02 · propuesta (bloque 3) · Activación del plano v2 y extremos exactos de las rutas
1. El plano activo pasa a ser la v2 (propuesta C de D-021), con hash `1c6707e1dba8…`. La v1 queda congelada para el comparador histórico. El escenario sitúa al robot en (44, 51,5). El diseño del robot no cambia en este bloque.
2. `findPath` empieza en la posición exacta de origen y termina en el punto exacto de destino, no en el centro de la celda. Los tramos añadidos quedan dentro de las celdas libres de inicio y fin, así que la holgura garantizada se mantiene. Rutas finales: robot 35,87 m a A y 35,95 m a B; pasajero 38,37 y 38,43 m.

## D-023 · 2026-12-02 · registro (revisión de Work sobre c941946) · Resultado del ensayo de defensa en el M2
- **M-9:** cumple el umbral de fluidez del ensayo (p95 ≤ 33 ms) en las cinco ejecuciones, a 1920 × 1080 / DPR 1 y a resolución nativa / DPR 2, con las vistas del pasajero y del investigador abiertas.
- **M-7:** la vista del investigador alcanza 149 llamadas de dibujo frente al presupuesto de 60. La vista del pasajero (25–35) cumple. Queda pendiente reducir llamadas en la vista del investigador.
- **Picos aislados** de 250 a 733 ms en tres de las cuatro ejecuciones principales: **causa sin aislar**. Una ejecución de contraste limpia no permite descartar ninguna causa.
- El siguiente ensayo de rendimiento se hará con el modelo de robot elegido integrado en la terminal (D-024).

## D-024 · 2026-12-02 · aceptada (Fabricio, vía Work) · Robot con diseño industrial e interfaz propios; Incheon como referente funcional
- **Decisión:** el robot de Airport HRI Lab tiene diseño industrial e interfaz propios. El robot de guía y patrulla de Incheon (2026) es el **referente funcional** del estudio: acompañamiento a destino, servicio multilingüe, conversación por voz (simulada por Mago de Oz) y modo patrulla (pospuesto). **No se reproduce su forma** ni su interfaz.
- **Reemplaza** la intención morfológica de D-005 y el criterio M-6 («robot ajustado a S-01»). Los parámetros de navegación de D-005 se mantienen como supuestos: huella circular de 0,275 m de radio y velocidades.
- **Propuestas:** se presentan dos conceptos originales, A «Faro» y B «Compañero» (`docs/design/ROBOT_CONCEPTS.md`), con vistas frontal y trasera que muestran cómo se pide ayuda, cómo se identifica al robot durante el recorrido y cómo se reconoce la llegada.
- **Hasta la elección:** la misión conserva el robot provisional. El siguiente ensayo de rendimiento se hará con el modelo elegido integrado en la terminal (D-023).
- **Elección (2026-12-02, Fabricio vía Work):** **B · «Compañero»** es el diseño propio de Airport HRI Lab. Se conservan las dos láminas (A y B) como registro del proceso. La integración en la misión va en una PR separada, con estos cambios:
  - Botón frontal «Pedir ayuda» y señalización trasera del destino.
  - La llegada del robot («Mostrador A/B · Te espero aquí») se distingue del éxito del pasajero («Has llegado ✓»), con la regla de los tres segundos (D-019).
  - Se mantienen el mapa y las rutas aprobados (D-021, D-022).

## D-025 · 2026-12-02 · **aceptada** (Work, 2026-12-03; PR #8 fusionada en `98026f3`) · Integración del robot B «Compañero» en la misión
- **Sustitución:** B reemplaza al robot provisional en las vistas del pasajero y del investigador. Se retiran `src/scene/robot/buildRobot.ts` y `src/data/robot/robot-params.json`. `tools/robot-proto/` (Fase 0) queda como registro.
- **Correspondencia misión → aspecto del robot** (`src/apps/shared/robotLook.ts`, función pura con pruebas):

| Situación de la misión | Aspecto | Pantalla frontal | Pantalla trasera | Banda · estandarte · suelo |
|---|---|---|---|---|
| Intento abierto, sin destino pedido | En espera | «Hola. ¿Te acompaño?» con botón «Pedir ayuda» | «Asistente de guía» | Banda cálida tenue; asa iluminada; sin estandarte |
| Quiosco en elección o confirmación | Ayuda | «¿A qué mostrador vas?» con los destinos | «Atendiendo» | Banda coral media; asa iluminada |
| Robot guiando | Guiando | «Vamos al Mostrador X» · «Pulsa «Detener» en la pantalla» | «Sígueme» con la letra grande | Banda coral; estandarte con la letra |
| Robot detenido por el pasajero | Parado | «Me he detenido» · «Pulsa «Reanudar» para seguir» (ámbar) | «Parado» con la letra | Banda y estandarte ámbar |
| **Robot llegado, intento abierto** | Te espera | **«Mostrador X · Te espero aquí»** | **«Mostrador X · Te espero aquí»** | Arco coral en el suelo; estandarte con la letra |
| **Intento cerrado con éxito (D-019)** | Llegada | **«Has llegado ✓»** | **«Has llegado ✓»** | Banda, arco y estandarte en verde con ✓ |
| Intento cerrado sin éxito (abandono, tiempo) | En espera | Como en espera | Como en espera | Como en espera |

- **Llegada del robot frente a éxito del pasajero.** La llegada del robot nunca cierra el intento ni muestra «Has llegado». Solo cuando se cumple la regla de D-019 (el último destino pedido es el de la tarea y el pasajero pasa 3 s en su zona de espera) el robot y la pantalla del quiosco cambian a «Has llegado ✓».
- **Orientación tras llegar:** el robot gira en el sitio hasta mirar al centro de la zona de espera, para que su pantalla quede hacia quien llega. Solo gira; no se desplaza, así que las rutas no cambian.
- **Botón «Pedir ayuda»:** sustituye a «Elegir mostrador» como primer botón de la pantalla del robot. En el modelo 3D es un rótulo impreso bajo el asa luminosa.
- **Fin de tarea:** el aviso «Tarea finalizada» pasa de ventana modal a franja superior, para que «Has llegado ✓» siga visible.
- **Sin cambios:** plano v2 (hash `1c6707e1dba8…`) y rutas aprobadas (35,87 m a A y 35,95 m a B, D-021 y D-022). Las láminas A y B de `docs/design/robot-concepts/` se conservan tal como se aprobaron en D-024; no muestran el rótulo ni los aspectos «Parado» y «Te espera», que sí aparecen en el explorador.
- **Rendimiento:** el ensayo de dos minutos en el M2 se repitió con B integrado (`docs/phases/PHASE_1_BLOCK4_REPORT.md`).
- **Cambio de destino (corrección tras la revisión de Work sobre `ec23c4e`).** Antes, si el pasajero elegía otro destino con el robot esperando o parado, la pantalla frontal seguía mostrando «Mostrador B · Te espero aquí» o «Me he detenido» mientras el panel confirmaba A. Ahora, mientras el panel elige o confirma:
  - **La pantalla frontal sigue al panel.** Al elegir, muestra «¿A qué mostrador vas?» con los destinos. Al confirmar, muestra la misma pregunta del panel, «¿Te acompaño a este mostrador?», con la letra elegida en grande.
  - **El resto del robot conserva la ruta activa** hasta pulsar «Guíame»: pantalla trasera, estandarte, banda y arco del suelo. Con el robot esperando en B siguen «Mostrador B · Te espero aquí», la B y el arco coral; con el robot parado, «Parado», la B y el ámbar.
  - **La ruta solo se sustituye al pulsar «Guíame».** Elegir o confirmar otro destino no mueve al robot ni cambia su ruta.
  - **Los errores anteriores se conservan.** Pedir después el mostrador de la tarea no añade error.
  - «Te espero aquí» y «Has llegado ✓» se mantienen como antes.
  - **Aprobado por Work sobre `af1019b`.** El estandarte sigue mostrando el destino activo hasta que el pasajero pulsa «Guíame».
- **Instrucciones de la pantalla frontal (revisión de Work sobre `af1019b`).** Nombran el botón que ofrece el panel en ese momento:
  - Guiando: «Pulsa «Detener» en la pantalla». Sustituye a «Toca el asa para parar».
  - En pausa: «Pulsa «Reanudar» para seguir». Sustituye a «Toca la pantalla para seguir».

## D-026 · 2026-12-03 · **aceptada** (Work, 2026-12-11, cierre del bloque 10) · Agrupación estática de la terminal en la vista del investigador (M-7)
- **Contexto:** la vista del investigador dibujaba 151 llamadas frente al presupuesto de 60 de M-7 (D-023). Cada pieza de la terminal era una malla propia, y cada rótulo, una textura propia.
- **Decisión:** la vista del investigador envuelve `<Terminal>` en `<StaticBatch>`. Tras el montaje, fusiona las mallas estáticas:
  - Las que no tienen textura, una por grupo de parámetros de material, con el color en los vértices.
  - Los rótulos, en un atlas de texturas.
  - Las transparentes agrupadas no escriben profundidad.
  - Las mallas originales quedan montadas y ocultas: `<Terminal>` sigue siendo la única fuente de geometría.
- **Alcance:** solo la vista del investigador. La del pasajero no cambia y conserva el recorte por campo de visión. `?batch=off` dibuja sin lotes, solo para la prueba de paridad.
- **Alternativas descartadas:**
  - Mallas instanciadas por tipo de pieza: no resuelven los rótulos, que llevan texturas distintas.
  - Reescribir `<Terminal>` como geometría fusionada fija: duplicaría la fuente para la vista del pasajero.
- **Resultado (M2, mismo ensayo):** 151 → **28** llamadas en la vista del investigador. p95 de 17,4–17,6 ms antes y después. Paridad visual con un 0,009 % de píxeles distintos. Detalle en `docs/phases/PERF_M7_RESEARCHER_VIEW.md`.
- **Consecuencias:**
  - Los triángulos dibujados suben de 7 716 a 8 036, porque los lotes no se recortan por partes.
  - Los rótulos del atlas van a media resolución.
  - Cualquier elemento dinámico que se añada a `<Terminal>` debe marcarse `userData.noBatch`.

## D-027 · 2026-12-03 · **aceptada** (Work, 2026-12-11, cierre del bloque 10) · Identificador de versión para el ensayo de la defensa
- **Contexto:** la versión etiquetada para el ensayo (`defense-rehearsal-2026-12-03`, en `9a9b1ec`) exporta las sesiones con `meta.appVersion = "0.2.2-b2"`, un identificador que no distingue esa compilación de las anteriores.
- **Decisión:** la siguiente compilación lleva `APP_VERSION = "0.2.3-rehearsal.1"` (propuesta de Fabricio). La introduce el commit **`39ad323`**. El esquema de exportación sigue siendo `airport-hri-lab/session@0.1`: solo cambia el valor de `meta.appVersion`.
- **La etiqueta no se mueve.** `defense-rehearsal-2026-12-03` sigue en `9a9b1ec`, cuyo código es el medido en el ensayo (M-7 y M-9). Si se ensaya con la nueva versión, el código de la escena y la simulación es el mismo; cambia el identificador exportado y el panel del investigador lo muestra.
- **Comprobación:** la prueba E2E del recorrido completo exige que la versión mostrada en el panel del investigador sea la escrita en `meta.appVersion` del JSON descargado y que coincida con `0.2.3-rehearsal.1`; una prueba unitaria fija el valor y el esquema.
- **Consecuencia:** las sesiones exportadas a partir de `39ad323` se distinguen por `meta.appVersion`; las de la etiqueta siguen diciendo `0.2.2-b2`.
- **Comprobado en el ensayo del 2026-12-03 con ambas ventanas visibles** (`docs/phases/REHEARSAL_2026-12-03_DWELL_VERSION.md`): los ocho JSON exportados durante el ensayo llevan `0.2.3-rehearsal.1` y el esquema `session@0.1`, y el panel del investigador mostró la espera de 3 s en los ocho intentos, entre 3 y 107 ms después de la entrada en la zona.
- **Registro de tiempos (mismo PR):** la ventana del investigador guarda cuándo recibe cada snapshot y cada evento de zona, y cuándo cambia el aviso en el DOM (`src/apps/shared/researcherTiming.ts`, `window.__hriResearcherTiming()`); cada snapshot lleva `sentAt`. Es de solo lectura y no cambia la simulación ni la exportación.

## D-028 · 2026-12-03 · **aceptada** (Work, 2026-12-11, cierre del bloque 10; numeración didáctica y cotas estimadas, D-018) · Facturación realista en T4-P2: una configuración, dos vuelos, bloque frente a mostrador
- **Contexto:** encargo de una primera versión jugable de facturación: tarjeta de vuelo simulada, panel de facturación, cartel elevado de la isla, números por puesto y Compañero guiando a la cola correcta. El escenario A/B de la defensa debe seguir reproducible.
- **Numeración (decisión didáctica).** Aena publica la asignación de mostradores **por compañía** (T-17), por ejemplo Iberia 780-799, 810-829, 840-859 y 870-899; sus etiquetas de localización agrupan decenas. **No publica** qué números están en cada isla física (`docs/research/T4_CHECKIN_NUMBERING.md`). Los saltos entre decenas y la correspondencia rango–isla del sector son por tanto **decisiones didácticas** allí donde falta evidencia: 20 puestos por cara a 1,8 m (estimación), dos caras por isla, R2 = 720–769, R3 = 780–829, R4 = 840–889, R5 = 900–949 (etiquetas propias del plano v2; el sector no se atribuye a ninguna lámina pendiente), con saltos de decena entre caras leídos de las etiquetas de Aena. Los números crecen hacia el norte (lejos de AC-2).
- **Una sola configuración** (`src/data/checkin/t4-p2.checkin.json`, validada por `src/sim/world/checkin.ts`) alimenta la tarjeta de embarque, el panel (3D y HTML), los carteles elevados de isla y de bloque, las tiras de números de los puestos, las pantallas de Compañero y su destino de navegación. Añadir vuelos, compañías o destinos es un cambio de configuración. Los vuelos y las compañías son **ficticios** (ZM «Aerovías Meridiano», ZK «Línea Cantábrica»).
- **Bloque frente a mostrador.** Un destino puede ser un vuelo (→ el robot guía a la **entrada de la cola** de su bloque: la zona de espera del plano WZ-CK-A / WZ-CK-B), un puesto individual (→ zona de espera derivada 2 m delante del puesto, parada del robot a 4 m) o, en el escenario A/B, un mostrador del plano. `CK-A` y `CK-B` siguen siendo los identificadores internos de los bloques (796–799 en la cara oeste de R3; 840–843 en la cara oeste de R4). El intento se completa con la regla del escenario (3 s en la zona, D-019).
- **Escenarios:** `?scenario=facturacion` abre la facturación (tareas T-ZM2041, T-ZK1187 y T-D785); sin parámetro se abre el escenario A/B de la defensa, que no cambia. Los campos `counterId` / `targetCounterId` del esquema `session@0.1` guardan ahora el identificador genérico del destino (vuelo, `DESK-n` o mostrador); el esquema no cambia.
- **Lo que se ve:** tira de números sobre todos los puestos del sector (abiertos en el color de su compañía, el resto «Cerrado»), cartel elevado de bloque sobre el pasillo (letra, rango, compañía, isla), carteles de isla con su rango, panel de facturación colgado en la boca de AC-2 y legible desde START-1, barreras de cola en la entrada de cada bloque. Posiciones y tamaños son supuestos de simulación.
- **Nuevo evento:** `participant.board_consulted {open}` cuando el pasajero abre o cierra el panel legible (tecla F). La mecánica de navegación no cambia (plano v2, D-022).
- **Alternativas descartadas:** editar el SVG para dibujar 160 puestos (rompería la fuente geométrica única por un mobiliario derivable); poner el panel en la tarjeta de embarque (anularía la consulta del panel).
- **Revisión de Work sobre `d63cb71` (2026-12-03):**
  - **Aislamiento entre escenarios en ambas vistas.** El mobiliario y la cartelería de facturación (puestos, carteles, panel, barreras, kioscos) solo se muestran cuando el escenario tiene configuración de facturación. El pasajero lo decide por el escenario abierto; el investigador, por el `scenarioId` de la sesión vinculada. El escenario A/B se ve como en la versión etiquetada, con el piloto visual (D-029).
  - **Barreras y kioscos en el mapa de navegación.** La configuración genera elementos `blocked` (cintas de cola de 0,1 m y kioscos de 0,55 × 0,55 m) que entran en las rejillas del robot y del pasajero. Las cintas van de 0,8 a 2,4 m delante de la cara para no cruzar las rutas aprobadas (D-022): las rutas del robot a A y a B no cambian de longitud.
  - **Minimapa:** dibuja la zona real de cada destino de la sesión (cola del bloque o zona del puesto) con la zona de la tarea resaltada y la última pedida marcada, además de los obstáculos del mobiliario.
  - **Dos vuelos en una misma cola:** ZM 2043 (París) comparte el bloque CK-A con ZM 2041. Cuando varios destinos comparten una zona, la zona en la que está el pasajero se atribuye al objetivo de la tarea (si procede), después al último destino pedido y, si no, al primero; así ambas tareas se cierran correctamente y pedir el vuelo hermano sigue contando como destino equivocado.

## D-029 · 2026-12-03 · **aceptada** (Work, 2026-12-11, cierre del bloque 10; acabado procedural y estimado, no una reconstrucción medida) · Piloto visual T4: cubierta, árboles, luz, suelo y mobiliario
- **Contexto:** el sector debe reconocerse como la T4 desde los ojos del pasajero. Referencias: textos de RSHP, Lamela, MOSO, Dezeen y Aena (T-19, T-21) y fotografías públicas listadas (T-22), no inspeccionadas en pantalla en esta fase.
- **Cambios (procedurales, sobre el motor 3D actual):** lucernarios circulares en las crestas de cada onda y costillas de acero siguiendo la onda; «árboles» con tronco y cuatro ramas inclinadas (dos a lo largo del vestíbulo, dos a través) sobre base de hormigón; lamas de bambú de 100 mm con juntas; luz cálida rebotada de la cubierta y luz fría desde la fachada acristalada; suelo de losas de 1,5 m con tono variable; kioscos de autoservicio junto al pasillo de entrada. Todas las cotas son estimaciones (D-018).
- **Vista piloto:** `docs/screenshots/pilot-ac2-antes.png` (commit `322beee`) y `pilot-ac2-despues.png`, tomadas con la **misma cámara** por `tools/pilot/capture-ac2.ts` (START-1, mirando al norte, ojos a 1,6 m). Como la escena es procedural, el acabado se aplica a todo el sector; la revisión de la pareja de imágenes decide si se mantiene, se ajusta o se retira.
- **Rendimiento:** la vista del pasajero pasa a usar la agrupación estática (D-026) con las tiras de números y el panel fuera del atlas (resolución completa). Resultado en el ensayo de dos minutos: `docs/phases/PHASE_1_BLOCK5_REPORT.md`.
- **Fuera de alcance:** AutoCAD o Blender, reservados a una necesidad geométrica o visual concreta.

## D-030 · 2026-12-08 · **aceptada** (Work, 2026-12-08; PR #15 fusionada en `46b0fee`) · Identidad de compilación y de configuración en las exportaciones; CSV y diccionario de datos
- **Contexto:** `meta.appVersion` era la única identidad de una sesión y builds distintos exportaban la misma etiqueta: `8a91a40` y `9a9b1ec` dan `0.2.2-b2`; `322beee` y `e74552e` dan `0.2.3-rehearsal.1`. R5 pide exportación abierta con diccionario; R7, reproducibilidad.
- **Identidad de compilación (`meta.build`):** commit completo, fecha UTC de la compilación y estado del árbol (`treeClean`, `dirtyPaths`), inyectados por `vite.config.ts` al construir. Fuera de una compilación de Vite, por ejemplo en las pruebas unitarias, valen `unknown`/`null`. El panel del investigador muestra los mismos valores que la exportación.
- **Identidad de configuración (`meta.config`):** SHA-256 del JSON canónico (claves ordenadas) del escenario, de la configuración de facturación y de los parámetros, más el hash del plano ya existente y un `effectiveHash` de los cuatro. El identificador de sesión y el participante no entran: dos sesiones con la misma configuración dan los mismos hashes.
- **Esquema `airport-hri-lab/session@0.2`:** añade `meta.build`, `meta.config` y el intento de cada pose (`poses[].attempt`); los demás campos no cambian. En archivos `session@0.1` esos datos figuran como **desconocidos** (`unknown`), nunca supuestos. Compatibilidad en `docs/DATA_DICTIONARY.md` §3.
- **CSV:** tres tablas por sesión (eventos, poses e intentos), con los identificadores de sesión, compilación y configuración en cada fila, unidades en los nombres de columna y columna `origin` (`participant`, `robot`, `moderator`, `system`, `sim`, `derived`). Se descargan desde la vista del investigador o con `tools/export/session-to-csv.ts`, que también convierte archivos 0.1.
- **Diccionario de datos:** `docs/DATA_DICTIONARY.md`. La prueba `tests/unit/dataDictionary.test.ts` falla si se exporta un campo, una columna o un tipo de evento no documentado. Recorre una sesión que emite los 23 tipos de evento del simulador.
- **Defecto corregido al calcular la configuración efectiva — cambio de comportamiento respecto a `e74552e`:** la aplicación pasaba la configuración de facturación también a la misión A/B. El aislamiento aprobado en `6361cc9` cubría el dibujo, pero las cintas de cola y los kioscos, invisibles en A/B, bloqueaban sus rejillas de navegación. Ahora la configuración solo interviene si el escenario la declara (`checkinId`): la misión A/B no la usa ni en la navegación ni en su identidad (`checkinId: null`). **En la misión A/B el pasajero puede volver a pasar por donde estaban esas cintas y kioscos invisibles.** Las rutas del robot no cambian.
- **Intento de cada pose (revisión de Work sobre `bd24dcd`):** cada pose registra el intento vigente al capturarla (`poses[].attempt`) y el CSV lo usa tal cual. La derivación anterior por eventos asignaba al intento nuevo la pose capturada en el instante de un reinicio. Para archivos sin ese dato, la reconstrucción por reinicios y los casos `unknown` están en `docs/DATA_DICTIONARY.md` §3.1.
- **Arranque sin acceso externo (F1-13):** prueba E2E que bloquea cualquier host que no sea el servidor local y recorre misión y exportaciones en los dos escenarios; exige que no se intente ninguna petición externa.

## D-031 · 2026-12-08 · **aceptada** (Work, 2026-12-08; PR #16 fusionada en `f8b3ee5`, cabeza `ed2e313`) · Seguimiento adaptativo y colisiones como condiciones opcionales
- **Contexto:** decisiones de Work del 2026-12-08 (`docs/phases/PLAN_CIERRE.md` §7). El guiado fijo es el comportamiento histórico y sigue siendo el valor por defecto.
- **Dos ajustes independientes** en `params` (y por tanto en `config.paramsHash`, en `meta.conditions` y en todas las exportaciones). En la vista del pasajero se eligen con `?following=adaptive` y `?collisions=on`:
  - `following.mode`: `fixed` (por defecto) o `adaptive`.
  - `collisions.mode`: `off` (por defecto) u `on`.
- **Seguimiento adaptativo:**
  - Si la separación entre los centros del robot y del pasajero en el plano es mayor de **6 m** durante **2 s continuos**, el robot se detiene en el sitio y muestra «Te espero aquí». Estado `waiting_passenger`, evento `robot.follow_lost`.
  - Con **3 m o menos** durante **1 s continuo** se habilita «Reanudar» (`robot.follow_recovered`). **No hay reanudación automática.** Al pulsar «Reanudar» el robot sigue guiando (`robot.follow_resumed`).
  - **La recuperación es revocable (revisión de 4b041ce):** si, ya habilitado «Reanudar», el pasajero vuelve a superar los 3 m antes de pulsarlo, «Reanudar» se retira (`robot.follow_recovery_revoked`), el contador vuelve a 0 y hace falta otro segundo continuo a 3 m o menos. El robot sigue esperando en el sitio.
  - El robot no vuelve a buscar al pasajero.
  - Una pausa manual (`paused`) no inicia la espera ni se elimina al recuperar la distancia.
- **Colisiones:**
  - Huellas declaradas: robot 0,275 m (`robotNav.footprintRadius`) y pasajero 0,25 m (`passengerNav.footprintRadius`). El pasajero no puede entrar en la huella del robot, pero siempre puede alejarse; nunca es empujado ni teletransportado.
  - **Comprobación del movimiento real (revisión de 4b041ce):** antes de aplicar cada desplazamiento, el robot comprueba el punto al que llegaría. Si ese punto queda más cerca del pasajero que la suma de huellas más 0,3 m y además lo acerca, el desplazamiento no se aplica: el robot se detiene (`blocked`, evento `robot.blocked` con `reason: passenger_in_path`). Moverse para alejarse siempre está permitido.
  - Sustituye a la zona delantera de ±70° de la propuesta inicial. Esa zona dejaba avanzar al robot durante un giro hacia un pasajero que estaba a un lado: Work reprodujo 0,476 m de separación con 0,525 m de suma de huellas. Desaparece el parámetro `frontHalfAngle`.
  - Sigue por sí solo cuando el siguiente desplazamiento ya no se rechaza; mientras está bloqueado se exige 0,2 m adicionales (`releaseMargin`) para no alternar en el límite (`robot.unblocked`, `reason: passenger_clear`).
  - Una pausa manual sustituye al bloqueo (`robot.unblocked`, `reason: manual_pause`).
- **Supuestos configurables del simulador**, no especificaciones de sensores reales. La distancia es entre centros en el plano. Los temporizadores usan el reloj de simulación en pasos fijos de 50 ms: se evalúan una vez por paso, después de mover al pasajero y antes de mover al robot, y un paso que no cumple la condición los pone a 0.
- **Tres paradas distintas:** pausa manual (`paused`), espera por distancia (`waiting_passenger`) y bloqueo por proximidad (`blocked`), cada una con su estado, sus eventos y su aspecto en el robot.
- **Datos:**
  - La espera y el bloqueo no añaden errores, no cierran el intento y **no descuentan** tiempo de la tarea. El resumen por intento informa aparte de esperas, bloqueos y su duración (`follow_waits`, `follow_wait_ms`, `blocks`, `blocked_ms`).
  - La regla de éxito no cambia: destino correcto pedido y 3 s en su zona (D-019).
  - **Instante de corte (revisión de 4b041ce):** cada exportación registra `exportedAt` (`t_elapsed`, `t_real`, `t_wall`). Una espera o un bloqueo que sigue abierto en el intento abierto se mide hasta `exportedAt.t_elapsed`. La exportación no cierra el intento ni añade eventos, así que una exportación posterior vuelve a medir desde el inicio del intervalo hasta su propio corte y no suma tiempo dos veces. Los intervalos de un intento cerrado terminan en el cierre y no cambian entre exportaciones.
  - Los archivos anteriores no registran las condiciones: figuran como `unknown`. Tampoco tienen `exportedAt`: sus intervalos abiertos se informan como `null` en JSON y `unknown` en CSV, nunca como 0 (`docs/DATA_DICTIONARY.md` §4.1).
- **Consecuencia:** como `params` incluye ahora los dos ajustes, el `paramsHash` de una sesión con guiado fijo y sin colisiones es distinto del de las sesiones del bloque 6, aunque el comportamiento sea el mismo.

## D-032 · 2026-12-08 · **aceptada** (Work, 2026-12-09; PR #17 fusionada en `656b20d`, cabeza `14855a7`) · Recorrido por teclado, revisión de accesibilidad acotada, catálogo de estados y modo de inspección
- **Contexto:** autorización de Work del 2026-12-08 para el bloque 8 (`PLAN_CIERRE.md` §5.3; F2-2, F2-3, F2-8; C01, C02, C03; R10). La versión académica sigue siendo `8a91a40`; los resultados de este bloque se identifican por el commit del build y se guardan aparte.
- **Panel del pasajero desde un modelo puro** (`src/apps/shared/kioskModel.ts`): título, textos y botones de cada pantalla. Lo usan el componente y el catálogo, así que el catálogo enumera lo que ve el participante. Los textos no cambian.
- **Foco tras un cambio de pantalla:** si el foco se perdió con los botones anteriores, o ya estaba en el panel, pasa al **panel** (`tabindex="-1"`, sin anillo) y el siguiente Tab llega a su primer botón. No se enfoca un botón porque resaltaría una opción: en T-A, «Mostrador A» es la respuesta correcta y la primera de la lista. Nunca se quita el foco a otro control. Con ratón no hay cambio visible.
- **Orden de lectura:** los elementos superpuestos van en un contenedor en el orden tarea → controles → panel de facturación → panel del robot. Coincide con el orden visual en pantallas anchas (de izquierda a derecha) y en estrechas (una columna).
- **Indicador de foco de dos colores** (técnica C40): halo amarillo `#f2c14e` junto al control y anillo `#0b1626` alrededor; contraste entre ambos 10,8:1.
- **Correcciones de contraste** detectadas por axe-core o por cálculo: cabecera de la tarjeta de embarque (4,03:1 → 4,95:1), eventos `system` en la vista del investigador (3,46:1 → 5,35:1), aviso de velocidad de prueba (3,43:1 → 5,55:1).
- **Pantallas estrechas (320 px):** la tarjeta de la tarea queda por encima del panel del robot (antes lo tapaba y ocultaba «Empezar»), y los paneles se apilan en una columna que se desplaza.
- **Título del panel como región `aria-live="polite"`:** anuncia el cambio de pantalla. No se ha verificado con un lector de pantalla.
- **Catálogo de estados** (`src/apps/inspect/stateCatalogue.ts`, 23 fichas ST-01…ST-23; el prefijo S- ya identifica fuentes): cada ficha se construye con la misión real y declara el estado del robot, la pantalla del panel y el intento. `docs/STATE_CATALOGUE.md` se genera desde el código (`npm run catalogue`) y una prueba falla si no coincide o si falta algún estado del robot o pantalla.
- **Modo de inspección** (`?view=inspect`, `?view=inspect&state=ST-xx`): acceso directo a cada ficha con la escena 3D y el robot B, vista «sin color» (escala de grises) y vista de observación. **No es una sesión:** no avanza la simulación, no toma el bloqueo de ventana, no abre el canal con el investigador y los botones del panel no actúan.
- **Herramienta de prueba:** `@axe-core/playwright` 4.14.1 como dependencia de desarrollo (licencia MPL-2.0; no entra en el build). Solo cubre una parte automatizable de WCAG y no acredita conformidad.
- **Sin cambios** en la simulación, los datos exportados, el esquema `session@0.2` ni la misión académica.
- **Ensayo:** el guion de `tools/bench/defense-rehearsal.ts` guarda ahora el cierre exacto de cada intento desde `system.attempt_closed` (petición de Work tras `ed2e313`).
- **Alternativas descartadas:**
  - Enfocar el primer botón de cada pantalla: más rápido con teclado, pero resalta una opción.
  - Un modo de inspección con botones activos: el estado dejaría de ser el catalogado.
- **Revisión de Work sobre `9266fc0`** (2026-12-09):
  - **Tarjeta de la tarea como diálogo modal:** `aria-modal`, el foco se queda dentro con Tab y Mayús+Tab, y el resto lleva `inert`. Mientras está abierta no actúan los atajos ni el movimiento. Es un cambio de comportamiento: en `8a91a40` y hasta `0.2.3-rehearsal.1` el pasajero podía caminar detrás de la tarjeta, así que el intento podía empezar desde una posición distinta del punto de salida; desde `0.3.0-b8` siempre empieza en el punto de salida.
  - **Rejilla del investigador:** columnas y filas con `minmax(0, …)`. El lienzo 3D conservaba su ancho anterior al estrechar la ventana o ampliar al 400 %.
  - **Atajos de una tecla (WCAG 2.1.4):** se pueden desactivar con una casilla o con `?shortcuts=off`; por defecto siguen activados. Mayús + ←/→ es el paso lateral alternativo a Q/E. Registro: `meta.input.singleKeyShortcuts` (valor inicial), evento `participant.shortcuts_changed` y columna CSV `single_key_shortcuts`. Es un ajuste de interfaz: no entra en los hashes. Campo aditivo: el esquema sigue siendo `session@0.2`.
  - **Pantallas del robot B:** fondo de los botones `#c23f25` (aprobado por Work). Pantallas y etiqueta impresa **sin mapeo tonal**: con el mapeo, el contraste renderizado era 3,75:1; sin él es 5,17:1. Su aspecto pasa a ser el de los colores de diseño.
  - **Región de estado del panel:** el título y el mensaje visibles (`role="status"`, `aria-atomic`). Anuncia el cambio de disponibilidad de «Reanudar» y no repite el mensaje. La distancia restante queda fuera.
  - **Etiqueta de versión** `0.3.0-b8` (aprobada por Work). La identidad sigue en `meta.build` y `meta.config`.
  - **Modo de inspección:** vista «Pantalla del robot de cerca» para leer y medir la pantalla frontal.
- **Revisión de Work sobre la PR #17** (2026-12-09):
  - **Aceptado:** pantallas del robot B sin mapeo tonal.
  - **Aceptado como regla del protocolo actual** (desde `0.3.0-b8`): sin movimiento ni atajos antes de «Empezar». La referencia académica `8a91a40` no cambia. En `8a91a40` y hasta `0.2.3-rehearsal.1` el pasajero podía caminar detrás de la tarjeta, así que el intento podía empezar desde una posición distinta del punto de salida; desde `0.3.0-b8` siempre empieza en el punto de salida.
  - **Corrección:** los controles terminan antes del panel del robot y crecen hacia arriba. A 1280 × 720 en facturación, el panel tapaba la casilla de atajos. Prueba de visibilidad completa entre 641 y 1920 px.
  - **VoiceOver:** pendiente de una comprobación manual de Fabricio antes de la defensa. Se distingue «región de estado actualizada y verificada automáticamente» de «mensaje escuchado con VoiceOver», y no se declara conformidad de accesibilidad.

## D-033 · 2026-12-10 · **aceptada** (Work, 2026-12-10; PR #19 fusionada en `8feea4f`, cabeza `cdbe5e5`) · Modo C09 «Mago de Oz»: operador en otra ventana, guion cerrado e interacción mixta
- **Contexto:** autorización de Work del 2026-12-10 para el bloque 9 (C09; F3-1…F3-3; R6, R12; D-007). La versión académica `8a91a40` y la misión por defecto no cambian.
- **Alcance:** el modo C09 es opcional (`?mode=wizard`) y solo existe para la misión A/B, tarea T-A, guiado fijo y colisiones desactivadas. Cualquier otra combinación se rechaza **antes** de crear la sesión: aviso en la vista del pasajero y error en la simulación.
- **Canal fijado por Work: interacción mixta.**
  - La petición es **oral** y la escucha el operador en la sala.
  - La respuesta es **escrita** en la pantalla del robot.
  - Sin reconocimiento de voz, LLM ni servicios externos. La comprensión de la voz es **simulada** por el operador (R12).
  - Registrado como `meta.conditions.channel = oral_request_written_response`.
- **Guion cerrado** (`src/data/wizard/c09.script.json`, `c09-v2` desde la revisión de la PR #19; `c09-v1` en `58df637`, validado con zod). Consigna, tarjeta, ramas y respuestas tal como las fija Work:
  - **Petición clara de A:** se tramita A sin aclaración.
  - **Petición clara de B:** se tramita B sin corregirla hacia A, y se registra la discrepancia con la tarea (`system.request_target_discrepancy`).
  - **Petición ambigua:** «¿A qué mostrador quieres ir?»; si sigue ambigua, «Dime la letra de tu mostrador»; si no concreta, la **salida en pantalla** «Puedes elegir tu mostrador en la pantalla», con la lista de mostradores. La salida en pantalla **no cuenta como aclaración** (revisión de la PR #19).
  - **Petición ajena a la tarea** (no pide un mostrador): «Puedo ayudarte a llegar a un mostrador. ¿A qué mostrador quieres ir?», registrada aparte. No es un error del participante (Work, revisión de la PR #19).
  - **Destino fuera del catálogo:** «En esta prueba puedo acompañarte al mostrador A o al B. ¿A cuál quieres ir?»; después siguen las ramas.
- **Ciclo de aclaración** (Work, revisión de la PR #19): la n-ésima petición ambigua del ciclo recibe el n-ésimo peldaño de la rama ambigua: dos aclaraciones y después la salida en pantalla, que se mantiene. El contador se conserva aunque se intercalen peticiones fuera del catálogo o ajenas a la tarea, y vuelve a 0 al tramitar un destino.
- **Vista del operador** (`?view=operator`, otra ventana; F3-1):
  - Marcas **manuales** de inicio y fin de turno, declaradas así en los datos: no son tiempos de habla detectados.
  - Transcripción y notas en texto libre, que nunca se muestran al participante.
  - Clasificación en cuatro categorías.
  - Respuesta solo del guion, con la prescrita destacada. Una respuesta distinta exige confirmar y se registra como error del operador (`operator.error`, `script_deviation`).
  - Explicación final, con el intento cerrado.
- **El participante conserva «Guíame»:** tramitar un destino solo muestra la confirmación existente. La bienvenida C09 no ofrece «Pedir ayuda», porque la petición es oral.
- **Registro (F3-2, F3-3):**
  - Nuevo actor `operator`.
  - Tres registros distintos:
    - la petición transcrita (`operator.request_transcribed`, `origin: manual_transcription`);
    - la decisión del operador (`operator.request_classified`, `operator.response_selected`);
    - la respuesta efectivamente presentada (`robot.response_presented`, con la latencia desde el fin del turno en reloj real).
  - Errores, órdenes rechazadas y notas del operador, separados de los del participante.
- **Aislamiento:** cada orden del operador nombra sesión, intento y turno, y la valida la simulación del pasajero. Se rechazan y registran:
  - la orden para otra sesión, incluida la de una pestaña recargada;
  - el identificador de orden repetido;
  - la de otro intento o de un turno anterior;
  - el paso imposible en ese momento.
- **Identidad de la configuración:**
  - `params.control = {mode, channel, scriptId}` **solo en sesiones C09**. Las guionizadas conservan `params` y por tanto `paramsHash` y `effectiveHash` de antes.
  - `meta.config.wizardScriptId` y `wizardScriptHash`; el hash del guion entra en `effectiveHash` solo en C09.
  - `meta.conditions.control` y `channel`.
  - `meta.automatedTest` marca las sesiones de pruebas automáticas.
  - Campos aditivos: el esquema sigue siendo `session@0.2`.
  - CSV: columnas nuevas (`na` fuera de C09, `unknown` en archivos anteriores) y la tabla `…_turnos.csv`.
- **Explicación final de C09:** la muestra el operador al terminar el intento. Texto **aprobado por Work** (2026-12-10), que incluye la posibilidad de retirar los datos: «Gracias por participar. En esta prueba, una persona del equipo escuchaba tus peticiones y seleccionaba las respuestas escritas y el destino del robot. El robot no reconocía tu voz automáticamente. Puedes hacer preguntas y, si prefieres que no utilicemos tus datos, comunicárselo ahora a quien modera.»
- **La etiqueta «voz simulada»** aparece en la vista del operador, la del investigador, los datos y la explicación final. No aparece en la vista del participante durante la tarea, porque R6 pide que no delate al operador.
- **Alternativas descartadas:**
  - Que el operador pulse «Guíame»: excluido por Work.
  - Texto libre hacia el participante: excluido por R6 y por Work.
  - Reconocimiento de voz: fuera de alcance (R12).
- **Revisión de Work sobre la PR #19** (`58df637`, 2026-12-10):
  - **Nota con turno:** una nota se dirige a un turno (0 antes del primero); la orden atrasada para un turno anterior se rechaza con motivo `stale_turn`.
  - **Discrepancia por turno y por clasificación final:** se registra una vez por turno respondido, al presentar la respuesta, a partir de la última clasificación. Todas las revisiones quedan en los eventos; una corrección antes de responder no cuenta como petición equivocada del participante.
  - **Decisión y presentación separadas:** `operator.response_selected` es la decisión y su aplicación al estado de la pantalla (mismo instante en el simulador). `robot.response_presented` lo emite la **vista del pasajero** cuando su panel HTML está pintado con la respuesta, después del fotograma que la pinta; una vez por respuesta, con los duplicados rechazados y registrados. Dos latencias: hasta la decisión y hasta la confirmación de pintado. Límites: no se mide la pantalla 3D y no se demuestra que el participante haya leído la respuesta.
  - **Procedencia del error del participante:** en C09, `participant.error` lleva `provenance` (`participant_choice`, `operator_route` u `operator_route_after_deviation`) y `operatorTurn`. La acción de confirmar se conserva; un error tras una desviación del operador no se interpreta como petición oral equivocada. La misión guionizada no añade estas claves.
  - **Nombres y recuentos:** la salida en pantalla se cuenta aparte de las aclaraciones; «turnos posteriores a una aclaración» sustituye a «reformulaciones», que queda reservada a una codificación de lo dicho.
  - **Bienvenida C09:** sin «Pedir ayuda» (aceptado). La etiqueta impresa del robot B dice «Pide ayuda hablando» solo en C09, y la tarjeta inicial no invita a tocar la pantalla antes de hablar.
  - **Etiqueta de versión** `0.4.0-b9`, aprobada por Work; commit, hashes y compatibilidad de exportación sin cambios.

## D-034 · 2026-12-11 · **aceptada** (Work, 2026-12-11, visto bueno técnico sobre `2b70b6c`; límites del reproductor y carácter estimado del acabado conservados) · Reproductor de sesiones y acabado visual acotado
- **Contexto:** cierre del simulador (Work, 2026-12-10): bloque 10 agrupado con reproductor (C10; F3-4, F3-5; R8), acabado visual acotado, documentación para Claude Desktop y validación final. La misión predeterminada y la referencia académica `8a91a40` no cambian.
- **Reproductor** (`?view=replay`, `src/sim/replay/replay.ts` puro y `src/apps/replay/ReplayApp.tsx`):
  - Carga un JSON exportado (`session@0.1` o `0.2`) en el navegador. Rechaza archivos de otro plano o que no sean sesiones.
  - **No vuelve a simular:** reconstruye cada instante plegando los eventos hasta ese instante y leyendo las poses a 5 Hz.
  - **Fidelidad declarada por dato:** `exacto` (eventos y muestras de pose), `interpolado` (poses entre dos muestras del mismo intento, lineal), `mantenido` (última muestra), `estimado` (distancia restante: línea recta hasta la parada del destino pedido) y `no registrado` (ruta planificada, temporizador de espera de 3 s, cámara del participante, pulsaciones).
  - Tras un reinicio, robot y pasajero se sitúan en sus posiciones de salida: exacto en el instante del reinicio y «mantenido» hasta la primera muestra del intento nuevo (revisión de la PR #20). En archivos sin `poses[].attempt` el intento de cada muestra se reconstruye desde los reinicios; la muestra tomada en el instante de un reinicio es ambigua y no se usa; nunca se interpola entre intentos.
  - La zona del pasajero sigue la regla de la simulación para colas compartidas: objetivo de la tarea, último destino pedido y después otro destino coincidente (revisión de la PR #20).
  - **Compatibilidad declarada:** los textos del panel y de las pantallas del robot solo son los que vio el participante en archivos de `0.3.0-b8` y `0.4.0-b9` (mismo código de textos). Con archivos anteriores, incluida la referencia `8a91a40` (mismo plano, otra interfaz), el reproductor carga la sesión, reconstruye pantallas, estados y posiciones del archivo y **advierte** de que los textos mostrados son los actuales y no evidencia histórica. La configuración del archivo se compara **por hash** con la de esta versión (plano, escenario, facturación cuando se usa y guion C09 cuando la sesión es C09), con el mismo `hashOf` de las exportaciones: una diferencia se rechaza aunque el identificador coincida; un hash ausente se declara no verificado y los textos dejan de darse por exactos (revisión de `e468fe5`).
  - El panel del pasajero y las pantallas del robot B se reconstruyen con el **mismo código** que la vista en vivo (`kioskModel`, `robotLookFor`) a partir del estado reconstruido: mismo título, mensaje y botones.
  - Reproducción en reloj real por una velocidad (×0,5 a ×4), pausa, barra de instante, salto al evento anterior o siguiente y lista de eventos.
  - **Comparación original / reconstruido** (F3-5): una E2E captura momentos de una sesión en vivo a ×1, exporta el JSON y compara los mismos instantes en el reproductor; el resultado se guarda en `docs/samples/c10/comparacion-original-reconstruido.json`. Las unitarias comparan todos los pasos de 50 ms de cuatro sesiones.
- **Acabado visual acotado** (sin cambios de geometría, navegación ni presupuesto de llamadas; sin mapas de sombras):
  - Suelo: piedra gris más fría con junta y veteado leves (textura procedural), rugosidad 0,5.
  - Luz: menos luz ambiente plana, luz cálida principal más intensa y relleno frío desde la fachada acristalada; una luz de contra tenue. Intensidades estimadas (D-029).
  - Islas: remate superior oscuro satinado y cuerpo más claro.
  - Compañero: carcasa más brillante y plinto satinado. **Solo acabado:** el diseño y las cotas de D-024/D-025 no cambian.
  - Referencias: textos de D-029 y las fotografías de prensa del robot de Incheon (`assets/reference-private`, no publicadas), solo como pista de acabado general (robot blanco brillante, suelo pulido); **no se reproduce la forma** del robot real (D-024).
  - Capturas comparables con la misma cámara: `docs/screenshots/visual-before/` y `visual-after/`.
- **Alternativas descartadas:**
  - Volver a simular desde los eventos para reproducir: daría posiciones distintas de las registradas y ocultaría qué está en el archivo.
  - Mapas de sombras: duplicarían las llamadas de dibujo y pondrían en riesgo M-7.

