# Compañero · observaciones técnicas (sin corregir)

La versión entregada (`final-2026-12-11`, `7976663`) **no se modifica**. Estas observaciones se han medido sobre la geometría implementada y se documentan como posibles mejoras futuras. Medidas: [data/companero.dimensions.json](data/companero.dimensions.json). Lámina: [ROB-005](sheets/ROB-005.pdf).

| ID | Observación | Medida | Código | Efecto visible | Mejora futura posible (no aplicada) |
|---|---|---|---|---|---|
| OBS-1 | El mástil **no toca** la carcasa: arranca a 1240 mm (constante `bodyTop`) y el cuerpo termina a 1220 mm. Además, en la posición del mástil la carcasa está redondeada (radio 120 mm) | Hueco medido por raycast bajo la base del mástil: **24,4 a 32,8 mm** | `conceptB.ts` L32 (cuerpo, alto 1,10 desde y = 0,12) y L53 (mástil desde `D.bodyTop`) | Separación visible de cerca y en las vistas laterales | Arrancar el mástil en la superficie real de la carcasa o reducir `bodyTop` a 1,22 |
| OBS-2 | El arco de suelo queda **detrás** del robot, aunque el comentario y la documentación dicen «delante» | z de **−560 a −204 mm** (el frente es +Z) | `conceptB.ts` L69–L70: `RingGeometry(…, 0,15π, 0,7π)` girada −π/2 en X, que lleva +Y a −Z | En espera y llegada, quien llega de frente ve el arco tras el robot (render [waiting, espalda](../renders/webgl/companero_waiting_back.jpg)) | Girar el sector π o usar θ inicial 1,15π. Afecta al requisito RD-3 («marca en el suelo»), que se cumple pero detrás. La ficha de la propuesta B dentro de la propia aplicación (`?view=robot-concepts&board=B`) también dice «delante del robot» ([captura](../renders/app/app_robot-concepts_board-B.jpg)) |
| OBS-3 | El comentario dice que la pantalla frontal está «slightly tilted», pero el panel es **vertical** | Rotación del grupo del panel: (0, 0, 0) | `conceptB.ts` L40–L42 | Ninguno (el comentario siguiente dice «vertical screen») | Corregir el comentario |

Otras diferencias con las constantes de diseño, que no son defectos:
- **Fondo:** `B_DIMENSIONS.depth` vale 420 mm, pero el fondo efectivo es **450 mm** porque el asidero sobresale 30 mm del anillo.
- **Huella:** el radio máximo de la geometría en planta, sin el arco, es **273,6 mm**, dentro de la huella de navegación de 275 mm. Lo comprueba vértice a vértice `tests/unit/robotConcepts.test.ts`.
- **Arco:** el arco de suelo (R 450–560 mm) sobresale de esa huella. Es una señal sobre el suelo y no participa en la colisión.
