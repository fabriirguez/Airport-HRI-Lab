# Propuestas de robot · Airport HRI Lab (D-024)

Fecha: 2026-12-02 · Estado: **elegida B · «Compañero»** (Fabricio vía Work, D-024). Las dos láminas se conservan como registro. **B está integrado en la misión (D-025)**: ver «Integración» al final.

**Punto de partida.** El robot del simulador tiene diseño industrial e interfaz propios. El robot de guía y patrulla de Incheon es solo el referente funcional (`ROBOT_SPECIFICATION.md` §3). Las dos propuestas son originales, sin cabeza ni cara ni rasgos del referente (cuerpo cónico con pantalla vertical, cúpula y ojos), y responden a los requisitos RD-1 a RD-6 (`ROBOT_SPECIFICATION.md` §4). Todas las medidas son supuestos de diseño.

**Ver en la app:**
- Explorador con giro y botones de estado: `http://127.0.0.1:4173/?view=robot-concepts`.
- Láminas de cada propuesta: `?view=robot-concepts&board=A` y `&board=B`.
- Las láminas se regeneran con `node --no-warnings tools/robot-concepts/boards.ts`.

## Láminas
| Propuesta A · «Faro» | Propuesta B · «Compañero» |
|---|---|
| ![A](robot-concepts/board-A.png) | ![B](robot-concepts/board-B.png) |

Las dos propuestas, por estado: `robot-concepts/explorer-espera.png`, `explorer-ayuda.png`, `explorer-guiando.png` y `explorer-llegada.png`.

## Cómo resuelve cada una los tres momentos
| Momento | A · «Faro» | B · «Compañero» |
|---|---|---|
| **Pedir ayuda** (frontal) | Botón físico con anillo de luz a 0,82 m, que late en espera, y pantalla táctil apaisada en un atril a 1,06 m, inclinada hacia el usuario | Asa luminosa a 0,86 m bajo una pantalla apaisada a 1,03 m; banda perimetral cálida y tenue en espera |
| **Identificarlo durante el recorrido** (trasera) | Baliza de luz a 1,80 m sobre un mástil, visible por encima de las personas, y pantalla trasera «Sígueme» con la letra del destino a 0,76 m | Estandarte con la letra del destino a 1,95 m, legible por delante y por detrás; banda perimetral coral saturada y pantalla trasera «Sígueme» a 1,0 m |
| **Reconocer la llegada** | Baliza y línea frontal en verde, halo verde en el suelo alrededor del robot, pantalla «Has llegado · Mostrador A» con ✓ | Banda y estandarte en verde con ✓, arco verde en el suelo delante del robot, pantalla «Has llegado · Mostrador A» con ✓ |

## Datos medidos de los modelos
| | A · «Faro» | B · «Compañero» |
|---|---|---|
| Planta | Círculo de 0,54 m | 0,48 × 0,42 m, con esquinas redondeadas |
| Altura del cuerpo / del elemento de identificación | 0,95 m de columna, 1,06 m de atril / baliza a 1,80 m | 1,24 m / estandarte a 1,95 m |
| Carrocería dentro de la huella de navegación (r 0,275 m) | Sí (prueba vértice a vértice) | Sí (prueba vértice a vértice) |
| Llamadas de dibujo (espera / guiado / llegada) | 13 / 13 / 14 | 8 / 10 / 11 |
| Triángulos (guiado) | ~2 100 | ~4 500 |

El robot provisional que había en la misión tenía 9 mallas. Cualquiera de las dos propuestas añade pocas llamadas de dibujo a la escena; la vista del investigador sigue por encima del presupuesto de M-7 por la terminal, no por el robot (D-023).

## Diferencias para decidir (juicio de diseño, no medido)
- **Identificación en el recorrido.**
  - A usa una luz alta y uniforme en todas direcciones; funciona aunque el robot gire, pero no lleva texto.
  - B lleva la letra del destino en alto; aporta información, pero el estandarte se ve mejor de frente o de espaldas que de perfil.
- **Pedir ayuda.**
  - A ofrece un botón físico inequívoco.
  - B ofrece un asa: invita a agarrar, pero puede leerse como asidero para empujar.
- **Presencia.**
  - A es más esbelta y baja de cuerpo, con un elemento alto fino.
  - B es más voluminosa y alcanza la altura del pecho.
  - Esto puede influir en la percepción de seguridad, medible con cuestionarios (C05), no en el simulador.
- **Validez:** la evaluación en pantalla no permite concluir sobre la presencia física (Bartneck et al., 2024, §10.6.2, en estado *Localizada*).

## Siguiente paso tras la elección
1. Integrar el modelo elegido en la misión, sustituyendo al provisional, y conectar sus estados (espera, ayuda, guiado, llegada) con los de la máquina de estados de la misión.
2. Adaptar la pantalla del quiosco a la interfaz propia elegida.
3. Repetir el ensayo de defensa en el M2 con el modelo integrado (D-023) y comprobar M-7 y M-9.

## Integración de B en la misión (D-025)
- B sustituye al robot provisional en las dos vistas. Los pasos 1 y 2 anteriores están hechos; el 3 está en `docs/phases/PHASE_1_BLOCK4_REPORT.md`.
- **Cambios en el modelo respecto a la lámina:**
  - Rótulo impreso «Pedir ayuda» bajo el asa.
  - Dos aspectos nuevos: «Parado», en ámbar, y «Te espera», cuando el robot ha llegado y el pasajero aún no.
  - «Has llegado ✓», en verde, queda reservado al éxito del pasajero.
- **Coste del modelo integrado**, contando las mallas visibles en cada aspecto:

| Aspecto | Llamadas de dibujo | Triángulos |
|---|---|---|
| En espera · Ayuda | 9 | 4 510 |
| Guiando · Parado | 11 | 4 516 |
| Te espera · Llegada | 12 | 4 612 |

- El explorador (`?view=robot-concepts`) muestra los seis aspectos de la misión. Las láminas no se regeneran.
