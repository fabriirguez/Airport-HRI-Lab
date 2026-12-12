# Compañero · capacidades: implementado, no modelado, documentado y propuestas

Este documento separa cinco cosas que no deben confundirse:
1. lo que **existe en el código** del simulador (versión `7976663`);
2. la **cinemática** implementada;
3. las **capacidades HRI simuladas**;
4. lo que **no se ha modelado**;
5. lo **documentado del robot real de Incheon**.

Al final aparecen, marcadas como tales, algunas **propuestas** para una implementación física futura. Lámina: [ROB-008](sheets/ROB-008.pdf). Diagrama fuente: [`diagrams/robot-functional-architecture.mmd`](../diagrams/robot-functional-architecture.mmd).

```mermaid
flowchart LR
  subgraph IMP["IMPLEMENTADO · 7976663"]
    MIS["Misión (MissionSim)"] --> KIN["Cinemática (RobotController)"] --> NAV["Navegación A*"]
    ORA["Percepción por oráculo"] --> MIS
    MIS --> HRI["Interfaz HRI: panel HTML + pantallas 3D"]
    MIS --> SIG["Señales: anillo, asidero, banderín, arco"]
    WOZ["C09 Mago de Oz (operador humano)"] --> HRI
  end
  subgraph NOM["NO MODELADO"]
    N1["Sensores"]; N2["Ruedas y motores"]; N3["Batería, electrónica, chasis"]; N4["Voz automática / LLM"]
  end
  ORA -. sustituye a .-> N1
  KIN -. abstrae .-> N2
  WOZ -. simula .-> N4
```

## 1. Geometría realmente modelada

- **12 mallas**, enumeradas en [COMPONENTS.md](COMPONENTS.md) con su línea de código:
  - zócalo, cuerpo, anillo, marco, pantalla frontal, asidero, rótulo, pantalla trasera, mástil, dos caras del banderín y arco de suelo.
- **Envolvente efectiva:** 480 × 450 × 1950 mm ([DIMENSIONS.md](DIMENSIONS.md)).
- **Es una forma de presentación.** No tiene espesores, uniones ni piezas internas.

## 2. Cinemática implementada

| Parámetro | Valor | Significado en el código | Fuente |
|---|---|---|---|
| `cruiseSpeed` | 1,0 m/s | velocidad de crucero sobre la polilínea de la ruta | `src/sim/robot/robotController.ts` L10 (D-005) |
| `accel` | 0,5 m/s² | aceleración y frenado de llegada (perfil `√(2 · accel · d)`, 0,5 m/s²). La velocidad no baja más de 1,0 m/s² (`2 × accel`), un tope que se alcanza al detenerse con «Detener», al esperar al pasajero o en un giro cerrado. *Corregido en D6: antes decía «el frenado usa el doble (1,0 m/s²)»* | ídem |
| `turnRate` | π/2 rad/s | giro máximo; al llegar gira en el sitio hacia el destino | ídem (D-018) |
| `arriveTolerance` | 0,2 m | distancia al punto de parada que cuenta como llegada | ídem |
| Paso de simulación | 50 ms fijos | `DT = 0.05` | `src/apps/passenger/PassengerApp.tsx` L23 |
| Huella de navegación | radio 0,275 m | círculo con el que el robot ocupa la rejilla (no la malla) | `src/sim/nav/grid.ts` L7 (D-005) |
| Holgura | 0,15 m | distancia mínima garantizada a obstáculos | ídem |
| Rejilla | celda de 0,25 m; inflado 0,602 m | A* de 8 vecinos, sin cortar esquinas, con suavizado por visibilidad | `src/sim/nav/grid.ts`, `src/sim/nav/astar.ts` L88 (D-010) |

El robot es **cinemático**: sigue una polilínea con velocidad y aceleración limitadas. No simula dinámica, masa, ruedas, deslizamiento ni consumo.

## 3. «Percepción» simulada: oráculo de distancias

El robot **no percibe**. El simulador calcula distancias exactas entre las posiciones del robot y del pasajero en el plano (`src/sim/mission/mission.ts`):

| Uso | Regla | Código |
|---|---|---|
| Panel utilizable | distancia de centro a centro ≤ 4 m | `canUseKiosk()` L240 (D-018) |
| Seguimiento adaptativo (opcional, `following=adaptive`) | se detiene si el pasajero está a más de 6 m durante 2 s; reanuda bajo 3 m durante 1 s | L68, L514 (D-031) |
| Colisiones (opcional, `collisions=on`) | bloqueo si el pasajero entra en 0,275 + 0,25 + 0,3 m delante | `blockDistance()` (D-031) |

El código lo declara explícitamente: *«SIMULATION ASSUMPTIONS, not real sensor specifications»*.

## 4. Capacidades HRI simuladas

| Canal | Implementación | Qué no es |
|---|---|---|
| Panel de la pantalla del robot | Panel **HTML** de la aplicación (`Kiosk`, `src/apps/passenger/PassengerApp.tsx` L131). Es lo que se pulsa, con ratón o teclado | No es una pantalla táctil física |
| Pantallas 3D frontal y trasera | Texturas canvas que repiten la información por estado ([ROB-006](sheets/ROB-006.pdf), [STATES.md](STATES.md)) | No detectan clics |
| Asidero «Pedir ayuda» y rótulo | Pieza luminosa y rótulo impreso; en C09 el rótulo dice «Pide ayuda hablando» | No es un botón físico |
| Señales de estado | Anillo de 360°, banderín con la letra o ✓, arco de suelo, colores ámbar, coral y verde | — |
| Voz (solo C09) | **Mago de Oz:** un operador humano oye la petición y elige la respuesta escrita del guion `c09-v2` (`src/apps/operator/OperatorApp.tsx`, D-033) | No hay micrófono, reconocimiento de voz, LLM ni síntesis de voz. El simulador no tiene audio (R11) |

## 5. No modelado (no existe en el prototipo)

- **Sensores:** lidar, cámaras, micrófonos, ultrasonidos, detección de personas.
- **Locomoción física:** ruedas, motores, tracción, frenos, suspensión.
- **Energía y estructura:** batería, electrónica, cableado, chasis, estructura interna, espesores.
- **Voz autónoma:** reconocimiento de voz, LLM, síntesis de voz.
- **Pantalla táctil física y altavoces.**

**Ningún plano, modelo ni render de esta documentación representa estos componentes como existentes.**

La única excepción histórica es el prototipo de la fase 0 (`tools/robot-proto`). Incluye una banda `sensorBand` que su propio código describe como marcador genérico, *«not a claim about the real robot»*, y no forma parte de Compañero.

## 6. Documentado del robot real de Incheon

Fuente: [`ROBOT_SPECIFICATION.md`](../../../ROBOT_SPECIFICATION.md) §1–§2. Los identificadores remiten a [`SOURCE_REGISTER.md`](../../../SOURCE_REGISTER.md).

| Hecho documentado | Fuente |
|---|---|
| Robot de guía y patrulla de Incheon International Airport Corporation (IIAC); despliegue en mayo de 2026 | S-02, S-05 |
| 19 unidades (9 en T1, 10 en T2) | S-03 |
| Conversación por voz basada en IA generativa (LLM); 4 idiomas de servicio | S-02, S-03 |
| Modo patrulla con vídeo en tiempo real al centro de control; red privada 5G; gemelo digital | S-02, S-03 |
| **No publicados:** fabricante, modelo, dimensiones, masa, velocidad, sensores, autonomía, tracción, pantalla | §2 |

Compañero es un **diseño propio** (D-024). El robot de Incheon es el **referente funcional**: de él se toman funciones, no forma, interfaz ni especificaciones.

## 7. Propuestas para una futura implementación física

> **PROPUESTAS** del equipo, sin especificación, sin selección de componentes y sin compromiso. **No son características del prototipo.**

- Sustituir el oráculo de distancias por detección real de personas y medir su efecto en el seguimiento.
- Sustituir el Mago de Oz por entrada de voz real y evaluar su comprensión con el mismo guion C09.
- Montar una plataforma física para pruebas con participantes que conserve la interfaz y los estados documentados aquí.
