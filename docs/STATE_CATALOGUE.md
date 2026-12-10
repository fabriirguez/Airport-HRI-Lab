# Catálogo de estados

> **Archivo generado** desde `src/apps/inspect/stateCatalogue.ts` con `npm run catalogue`. No se edita a mano: `tests/unit/stateCatalogue.test.ts` falla si no coincide con el código.

Cada estado se construye con la misión real (acciones públicas y pasos fijos de 50 ms), con el pasajero donde estaría un participante. Los textos son los que muestran el panel del pasajero y las pantallas del robot B en ese estado. Bloque 8 (F2-2, F2-3, R10, C01).

**Acceso directo:** `?view=inspect` abre el índice y `?view=inspect&state=ST-07` abre un estado. La vista de inspección no registra datos de participantes, no se comunica con la vista del investigador y sus botones no actúan.

## Cobertura

| Estado del robot | Fichas |
|---|---|
| `idle` | ST-01, ST-02, ST-20, ST-21, ST-22, ST-24 |
| `interact` | ST-03, ST-04, ST-05, ST-06, ST-25, ST-26, ST-27, ST-28, ST-29, ST-30, ST-32 |
| `guide` | ST-07, ST-08, ST-09, ST-18 |
| `paused` | ST-10, ST-11 |
| `arrived` | ST-16, ST-17, ST-19, ST-31 |
| `waiting_passenger` | ST-13, ST-14, ST-15 |
| `blocked` | ST-12 |

| Pantalla del panel | Fichas |
|---|---|
| `welcome` | ST-02, ST-21, ST-24 |
| `choose` | ST-03, ST-04, ST-11, ST-27 |
| `confirm` | ST-05, ST-06, ST-29, ST-30 |
| `guiding` | ST-07, ST-08, ST-12, ST-18 |
| `paused` | ST-10 |
| `arrived` | ST-16, ST-19 |
| `follow_wait` | ST-14, ST-15 |
| `wizard_reply` | ST-25, ST-26, ST-28, ST-32 |
| `out_of_range` (no es pantalla de la máquina de estados) | ST-09, ST-13, ST-22 |
| `success` (no es pantalla de la máquina de estados) | ST-17, ST-31 |
| `standby` (no es pantalla de la máquina de estados) | ST-01, ST-20 |

## Índice

| Ficha | Estado | Grupo | Escenario y condiciones | Robot | Panel |
|---|---|---|---|---|---|
| ST-01 | Tarea sin empezar | Tarea | A/B · seguimiento fijo · colisiones desactivadas | `idle` | `standby` |
| ST-02 | Bienvenida | Pantalla del robot | A/B · seguimiento fijo · colisiones desactivadas | `idle` | `welcome` |
| ST-03 | Elegir mostrador | Pantalla del robot | A/B · seguimiento fijo · colisiones desactivadas | `interact` | `choose` |
| ST-04 | Elegir vuelo | Pantalla del robot | Facturación · seguimiento fijo · colisiones desactivadas | `interact` | `choose` |
| ST-05 | Confirmar mostrador | Pantalla del robot | A/B · seguimiento fijo · colisiones desactivadas | `interact` | `confirm` |
| ST-06 | Confirmar vuelo (cola de sus mostradores) | Pantalla del robot | Facturación · seguimiento fijo · colisiones desactivadas | `interact` | `confirm` |
| ST-07 | Guiando | Acompañamiento | A/B · seguimiento fijo · colisiones desactivadas | `guide` | `guiding` |
| ST-08 | Guiando a la cola del vuelo | Acompañamiento | Facturación · seguimiento fijo · colisiones desactivadas | `guide` | `guiding` |
| ST-09 | Pantalla fuera de alcance | Acompañamiento | A/B · seguimiento fijo · colisiones desactivadas | `guide` | `out_of_range` |
| ST-10 | Pausa a petición del pasajero | Acompañamiento | A/B · seguimiento fijo · colisiones desactivadas | `paused` | `paused` |
| ST-11 | Cambiar destino durante la pausa | Acompañamiento | A/B · seguimiento fijo · colisiones desactivadas | `paused` | `choose` |
| ST-12 | Bloqueo por proximidad | Acompañamiento | A/B · seguimiento fijo · colisiones activadas | `blocked` | `guiding` |
| ST-13 | Espera: el pasajero se ha quedado atrás | Seguimiento adaptativo | A/B · seguimiento adaptativo · colisiones desactivadas | `waiting_passenger` | `out_of_range` |
| ST-14 | Espera: cerca, pero aún sin recuperar | Seguimiento adaptativo | A/B · seguimiento adaptativo · colisiones desactivadas | `waiting_passenger` | `follow_wait` |
| ST-15 | Espera: distancia recuperada | Seguimiento adaptativo | A/B · seguimiento adaptativo · colisiones desactivadas | `waiting_passenger` | `follow_wait` |
| ST-16 | El robot ha llegado y espera | Llegada y cierre | A/B · seguimiento fijo · colisiones desactivadas | `arrived` | `arrived` |
| ST-17 | Éxito: el pasajero ha llegado | Llegada y cierre | A/B · seguimiento fijo · colisiones desactivadas | `arrived` | `success` |
| ST-18 | Error: destino incorrecto pedido | Errores del participante | A/B · seguimiento fijo · colisiones desactivadas | `guide` | `guiding` |
| ST-19 | Error: mostrador incorrecto alcanzado | Errores del participante | A/B · seguimiento fijo · colisiones desactivadas | `arrived` | `arrived` |
| ST-20 | Intento abandonado | Llegada y cierre | A/B · seguimiento fijo · colisiones desactivadas | `idle` | `standby` |
| ST-21 | Panel de facturación legible | Panel de facturación | Facturación · seguimiento fijo · colisiones desactivadas | `idle` | `welcome` |
| ST-22 | Panel de facturación demasiado lejos | Panel de facturación | Facturación · seguimiento fijo · colisiones desactivadas | `idle` | `out_of_range` |
| ST-23 | Segunda ventana de pasajero | Sistema | A/B · seguimiento fijo · colisiones desactivadas | — | — |
| ST-24 | C09 · Bienvenida: petición oral | Mago de Oz (C09) | A/B · seguimiento fijo · colisiones desactivadas · Mago de Oz (C09): petición oral, respuesta escrita | `idle` | `welcome` |
| ST-25 | C09 · Primera aclaración | Mago de Oz (C09) | A/B · seguimiento fijo · colisiones desactivadas · Mago de Oz (C09): petición oral, respuesta escrita | `interact` | `wizard_reply` |
| ST-26 | C09 · Segunda aclaración | Mago de Oz (C09) | A/B · seguimiento fijo · colisiones desactivadas · Mago de Oz (C09): petición oral, respuesta escrita | `interact` | `wizard_reply` |
| ST-27 | C09 · Salida en pantalla (no es una aclaración) | Mago de Oz (C09) | A/B · seguimiento fijo · colisiones desactivadas · Mago de Oz (C09): petición oral, respuesta escrita | `interact` | `choose` |
| ST-28 | C09 · Destino fuera del catálogo | Mago de Oz (C09) | A/B · seguimiento fijo · colisiones desactivadas · Mago de Oz (C09): petición oral, respuesta escrita | `interact` | `wizard_reply` |
| ST-29 | C09 · Confirmación tramitada (mostrador A) | Mago de Oz (C09) | A/B · seguimiento fijo · colisiones desactivadas · Mago de Oz (C09): petición oral, respuesta escrita | `interact` | `confirm` |
| ST-30 | C09 · Petición clara de B (discrepancia registrada) | Mago de Oz (C09) | A/B · seguimiento fijo · colisiones desactivadas · Mago de Oz (C09): petición oral, respuesta escrita | `interact` | `confirm` |
| ST-31 | C09 · Explicación final | Mago de Oz (C09) | A/B · seguimiento fijo · colisiones desactivadas · Mago de Oz (C09): petición oral, respuesta escrita | `arrived` | `success` |
| ST-32 | C09 · Petición ajena a la tarea | Mago de Oz (C09) | A/B · seguimiento fijo · colisiones desactivadas · Mago de Oz (C09): petición oral, respuesta escrita | `interact` | `wizard_reply` |

## Fichas

### ST-01 · Tarea sin empezar

- **Grupo:** Tarea. **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas.
- **Cómo se llega:** Al abrir la vista del pasajero o tras «Reiniciar intento». La tarjeta de la tarea tapa la escena hasta pulsar «Empezar».
- **Inspección:** `?view=inspect&state=ST-01`
- **Robot:** estado `idle`; aspecto `idle`. **Intento:** `not_started`, errores 0.
- **Panel del pasajero** (`standby`): título «(sin título)»; texto: «Pantalla en espera.»; sin botones.
- **Anuncio para lectores de pantalla** (región de estado del panel): «Pantalla en espera.».
- **Pantalla frontal del robot:** Hola. ¿Te acompaño? · botones: «Pedir ayuda».
- **Pantalla trasera del robot:** Asistente de guía · Airport HRI Lab.

### ST-02 · Bienvenida

- **Grupo:** Pantalla del robot. **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas.
- **Cómo se llega:** Tras «Empezar», con el pasajero a 4 m o menos del robot.
- **Inspección:** `?view=inspect&state=ST-02`
- **Robot:** estado `idle`; aspecto `idle`. **Intento:** `open`, errores 0.
- **Panel del pasajero** (`welcome`): título «Hola. Puedo acompañarte a tu mostrador.»; botones: «Pedir ayuda» (principal).
- **Anuncio para lectores de pantalla** (región de estado del panel): «Hola. Puedo acompañarte a tu mostrador.».
- **Pantalla frontal del robot:** Hola. ¿Te acompaño? · botones: «Pedir ayuda».
- **Pantalla trasera del robot:** Asistente de guía · Airport HRI Lab.

### ST-03 · Elegir mostrador

- **Grupo:** Pantalla del robot. **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas.
- **Cómo se llega:** «Pedir ayuda» en la bienvenida.
- **Inspección:** `?view=inspect&state=ST-03`
- **Robot:** estado `interact`; aspecto `help`. **Intento:** `open`, errores 0.
- **Panel del pasajero** (`choose`): título «¿A qué mostrador vas?»; botones: «Mostrador A», «Mostrador B».
- **Anuncio para lectores de pantalla** (región de estado del panel): «¿A qué mostrador vas?».
- **Pantalla frontal del robot:** ¿A qué mostrador vas? · botones: «Mostrador A», «Mostrador B».
- **Pantalla trasera del robot:** Atendiendo · Un momento.

### ST-04 · Elegir vuelo

- **Grupo:** Pantalla del robot. **Escenario y condiciones:** Facturación · seguimiento fijo · colisiones desactivadas.
- **Cómo se llega:** «Pedir ayuda» en la bienvenida, en el escenario de facturación.
- **Inspección:** `?view=inspect&state=ST-04`
- **Robot:** estado `interact`; aspecto `help`. **Intento:** `open`, errores 0.
- **Panel del pasajero** (`choose`): título «¿Qué vuelo facturas?»; botones: «ZM 2041 · Londres», «ZM 2043 · París», «ZK 1187 · Lisboa», «Mostrador 785».
- **Anuncio para lectores de pantalla** (región de estado del panel): «¿Qué vuelo facturas?».
- **Pantalla frontal del robot:** ¿Qué vuelo facturas? · botones: «ZM 2041 · Londres», «ZM 2043 · París», «ZK 1187 · Lisboa», «Mostrador 785».
- **Pantalla trasera del robot:** Atendiendo · Un momento.

### ST-05 · Confirmar mostrador

- **Grupo:** Pantalla del robot. **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas.
- **Cómo se llega:** Elegir un mostrador.
- **Inspección:** `?view=inspect&state=ST-05`
- **Robot:** estado `interact`; aspecto `help`. **Intento:** `open`, errores 0.
- **Panel del pasajero** (`confirm`): título «¿Te acompaño a este mostrador?»; texto: «Mostrador A»; botones: «Guíame» (principal), «Cambiar».
- **Anuncio para lectores de pantalla** (región de estado del panel): «¿Te acompaño a este mostrador? Mostrador A».
- **Pantalla frontal del robot:** ¿Te acompaño a este mostrador? · **A** · Mostrador A · pulsa «Guíame».
- **Pantalla trasera del robot:** Atendiendo · Un momento.

### ST-06 · Confirmar vuelo (cola de sus mostradores)

- **Grupo:** Pantalla del robot. **Escenario y condiciones:** Facturación · seguimiento fijo · colisiones desactivadas.
- **Cómo se llega:** Elegir un vuelo: la pantalla añade el bloque de mostradores y la isla.
- **Inspección:** `?view=inspect&state=ST-06`
- **Robot:** estado `interact`; aspecto `help`. **Intento:** `open`, errores 0.
- **Panel del pasajero** (`confirm`): título «¿Te acompaño a la cola de tus mostradores?»; texto: «ZM 2041 · Londres», «Mostradores 796–799 · Isla R3»; botones: «Guíame» (principal), «Cambiar».
- **Anuncio para lectores de pantalla** (región de estado del panel): «¿Te acompaño a la cola de tus mostradores? ZM 2041 · Londres Mostradores 796–799 · Isla R3».
- **Pantalla frontal del robot:** ¿Te acompaño a la cola de tus mostradores? · **ZM** · Mostradores 796–799 · pulsa «Guíame».
- **Pantalla trasera del robot:** Atendiendo · Un momento.

### ST-07 · Guiando

- **Grupo:** Acompañamiento. **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas.
- **Cómo se llega:** «Guíame» en la confirmación; el pasajero sigue al robot.
- **Inspección:** `?view=inspect&state=ST-07`
- **Robot:** estado `guide`; aspecto `guiding`. **Intento:** `open`, errores 0.
- **Panel del pasajero** (`guiding`): título «Sígueme.»; texto: «Mostrador A», «Quedan 34 m»; botones: «Detener».
- **Anuncio para lectores de pantalla** (región de estado del panel): «Sígueme. Mostrador A».
- **Pantalla frontal del robot:** Vamos al Mostrador A · Pulsa «Detener» en la pantalla.
- **Pantalla trasera del robot:** Sígueme · **A** · Mostrador A.

### ST-08 · Guiando a la cola del vuelo

- **Grupo:** Acompañamiento. **Escenario y condiciones:** Facturación · seguimiento fijo · colisiones desactivadas.
- **Cómo se llega:** «Guíame» tras confirmar un vuelo.
- **Inspección:** `?view=inspect&state=ST-08`
- **Robot:** estado `guide`; aspecto `guiding`. **Intento:** `open`, errores 0.
- **Panel del pasajero** (`guiding`): título «Sígueme.»; texto: «Mostradores 796–799 · Isla R3», «Quedan 34 m»; botones: «Detener».
- **Anuncio para lectores de pantalla** (región de estado del panel): «Sígueme. Mostradores 796–799 · Isla R3».
- **Pantalla frontal del robot:** Vamos a los mostradores 796–799 · Pulsa «Detener» en la pantalla.
- **Pantalla trasera del robot:** Sígueme · **ZM** · Mostradores 796–799.

### ST-09 · Pantalla fuera de alcance

- **Grupo:** Acompañamiento. **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas.
- **Cómo se llega:** El pasajero está a más de 4 m del robot (en cualquier pantalla): los botones desaparecen.
- **Inspección:** `?view=inspect&state=ST-09`
- **Robot:** estado `guide`; aspecto `guiding`. **Intento:** `open`, errores 0.
- **Panel del pasajero** (`out_of_range`): título «Sígueme.»; texto: «Acércate al robot para usar su pantalla.»; sin botones.
- **Anuncio para lectores de pantalla** (región de estado del panel): «Sígueme. Acércate al robot para usar su pantalla.».
- **Pantalla frontal del robot:** Vamos al Mostrador A · Pulsa «Detener» en la pantalla.
- **Pantalla trasera del robot:** Sígueme · **A** · Mostrador A.

### ST-10 · Pausa a petición del pasajero

- **Grupo:** Acompañamiento. **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas.
- **Cómo se llega:** «Detener» mientras guía.
- **Inspección:** `?view=inspect&state=ST-10`
- **Robot:** estado `paused`; aspecto `paused`. **Intento:** `open`, errores 0.
- **Panel del pasajero** (`paused`): título «Me he detenido.»; botones: «Reanudar» (principal), «Cambiar destino».
- **Anuncio para lectores de pantalla** (región de estado del panel): «Me he detenido.».
- **Pantalla frontal del robot:** Me he detenido · Pulsa «Reanudar» para seguir.
- **Pantalla trasera del robot:** Parado · **A** · Mostrador A.

### ST-11 · Cambiar destino durante la pausa

- **Grupo:** Acompañamiento. **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas.
- **Cómo se llega:** «Cambiar destino» en la pausa: el panel elige de nuevo y el robot sigue señalando la ruta activa hasta «Guíame».
- **Inspección:** `?view=inspect&state=ST-11`
- **Robot:** estado `paused`; aspecto `help` con la ruta activa `paused` en la trasera. **Intento:** `open`, errores 0.
- **Panel del pasajero** (`choose`): título «¿A qué mostrador vas?»; botones: «Mostrador A», «Mostrador B».
- **Anuncio para lectores de pantalla** (región de estado del panel): «¿A qué mostrador vas?».
- **Pantalla frontal del robot:** ¿A qué mostrador vas? · botones: «Mostrador A», «Mostrador B».
- **Pantalla trasera del robot:** Parado · **A** · Mostrador A.

### ST-12 · Bloqueo por proximidad

- **Grupo:** Acompañamiento. **Escenario y condiciones:** A/B · seguimiento fijo · colisiones activadas.
- **Cómo se llega:** Con colisiones activadas, el pasajero se pone delante del robot mientras guía (D-031).
- **Inspección:** `?view=inspect&state=ST-12`
- **Robot:** estado `blocked`; aspecto `blocked`. **Intento:** `open`, errores 0.
- **Panel del pasajero** (`guiding`): título «Sígueme.»; texto: «Mostrador A», «Hay alguien delante: me detengo hasta que quede libre.»; botones: «Detener».
- **Anuncio para lectores de pantalla** (región de estado del panel): «Sígueme. Mostrador A Hay alguien delante: me detengo hasta que quede libre.».
- **Pantalla frontal del robot:** Hay alguien delante · Me detengo hasta que quede libre.
- **Pantalla trasera del robot:** Parado · **A** · Mostrador A.

### ST-13 · Espera: el pasajero se ha quedado atrás

- **Grupo:** Seguimiento adaptativo. **Escenario y condiciones:** A/B · seguimiento adaptativo · colisiones desactivadas.
- **Cómo se llega:** Con seguimiento adaptativo, más de 6 m durante 2 s: el robot se detiene. A esa distancia la pantalla queda fuera de alcance.
- **Inspección:** `?view=inspect&state=ST-13`
- **Robot:** estado `waiting_passenger`; aspecto `follow_wait`. **Intento:** `open`, errores 0.
- **Seguimiento:** «Reanudar» no habilitado; distancia al robot 8.0 m.
- **Panel del pasajero** (`out_of_range`): título «Te espero aquí.»; texto: «Acércate al robot para usar su pantalla.»; sin botones.
- **Anuncio para lectores de pantalla** (región de estado del panel): «Te espero aquí. Acércate al robot para usar su pantalla.».
- **Pantalla frontal del robot:** Te espero aquí · **A** · Acércate para continuar.
- **Pantalla trasera del robot:** Te espero aquí · **A** · Mostrador A.

### ST-14 · Espera: cerca, pero aún sin recuperar

- **Grupo:** Seguimiento adaptativo. **Escenario y condiciones:** A/B · seguimiento adaptativo · colisiones desactivadas.
- **Cómo se llega:** Entre 3 y 4 m del robot que espera: antes de recuperar, o después de que la recuperación se retire al volver a superar los 3 m.
- **Inspección:** `?view=inspect&state=ST-14`
- **Robot:** estado `waiting_passenger`; aspecto `follow_wait`. **Intento:** `open`, errores 0.
- **Seguimiento:** «Reanudar» no habilitado; distancia al robot 3.5 m.
- **Panel del pasajero** (`follow_wait`): título «Te espero aquí.»; texto: «Te has quedado atrás. Acércate para continuar.»; botones: «Cambiar destino».
- **Anuncio para lectores de pantalla** (región de estado del panel): «Te espero aquí. Te has quedado atrás. Acércate para continuar.».
- **Pantalla frontal del robot:** Te espero aquí · **A** · Acércate para continuar.
- **Pantalla trasera del robot:** Te espero aquí · **A** · Mostrador A.

### ST-15 · Espera: distancia recuperada

- **Grupo:** Seguimiento adaptativo. **Escenario y condiciones:** A/B · seguimiento adaptativo · colisiones desactivadas.
- **Cómo se llega:** 3 m o menos durante 1 s continuo: se habilita «Reanudar». El robot no reanuda solo.
- **Inspección:** `?view=inspect&state=ST-15`
- **Robot:** estado `waiting_passenger`; aspecto `follow_wait`. **Intento:** `open`, errores 0.
- **Seguimiento:** «Reanudar» habilitado; distancia al robot 2.5 m.
- **Panel del pasajero** (`follow_wait`): título «Te espero aquí.»; texto: «Ya estás cerca. Pulsa «Reanudar» para seguir.»; botones: «Reanudar» (principal), «Cambiar destino».
- **Anuncio para lectores de pantalla** (región de estado del panel): «Te espero aquí. Ya estás cerca. Pulsa «Reanudar» para seguir.».
- **Pantalla frontal del robot:** Te espero aquí · **A** · Pulsa «Reanudar» para seguir.
- **Pantalla trasera del robot:** Te espero aquí · **A** · Mostrador A.

### ST-16 · El robot ha llegado y espera

- **Grupo:** Llegada y cierre. **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas.
- **Cómo se llega:** El robot llega al punto de espera del destino pedido. El intento sigue abierto hasta que el pasajero pasa 3 s en la zona (D-019).
- **Inspección:** `?view=inspect&state=ST-16`
- **Robot:** estado `arrived`; aspecto `waiting`. **Intento:** `open`, errores 0.
- **Panel del pasajero** (`arrived`): título «Mostrador A · Te espero aquí»; texto: «Mostrador A»; botones: «Elegir otro mostrador».
- **Anuncio para lectores de pantalla** (región de estado del panel): «Mostrador A · Te espero aquí Mostrador A».
- **Pantalla frontal del robot:** Mostrador A · Te espero aquí · **A**.
- **Pantalla trasera del robot:** Mostrador A · Te espero aquí · **A**.

### ST-17 · Éxito: el pasajero ha llegado

- **Grupo:** Llegada y cierre. **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas.
- **Cómo se llega:** 3 s en la zona del mostrador de la tarea, habiendo pedido ese mostrador (D-019).
- **Inspección:** `?view=inspect&state=ST-17`
- **Robot:** estado `arrived`; aspecto `arrived`. **Intento:** `closed` (`success_independent`), errores 0.
- **Panel del pasajero** (`success`): título «Has llegado ✓»; texto: «Mostrador A»; sin botones.
- **Anuncio para lectores de pantalla** (región de estado del panel): «Has llegado ✓ Mostrador A».
- **Pantalla frontal del robot:** Has llegado ✓ · Mostrador A.
- **Pantalla trasera del robot:** Has llegado ✓ · Mostrador A.

### ST-18 · Error: destino incorrecto pedido

- **Grupo:** Errores del participante. **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas.
- **Cómo se llega:** «Guíame» hacia un destino que no es el de la tarea. La pantalla no lo señala (D-018); el investigador ve `participant.error`.
- **Inspección:** `?view=inspect&state=ST-18`
- **Robot:** estado `guide`; aspecto `guiding`. **Intento:** `open`, errores 1.
- **Errores registrados:** `wrong_destination_requested` (solo en los datos y en la vista del investigador).
- **Panel del pasajero** (`guiding`): título «Sígueme.»; texto: «Mostrador B», «Quedan 33 m»; botones: «Detener».
- **Anuncio para lectores de pantalla** (región de estado del panel): «Sígueme. Mostrador B».
- **Pantalla frontal del robot:** Vamos al Mostrador B · Pulsa «Detener» en la pantalla.
- **Pantalla trasera del robot:** Sígueme · **B** · Mostrador B.

### ST-19 · Error: mostrador incorrecto alcanzado

- **Grupo:** Errores del participante. **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas.
- **Cómo se llega:** 3 s en la zona de otro mostrador después de haber pedido guía. Se suma al error de destino si lo hubo.
- **Inspección:** `?view=inspect&state=ST-19`
- **Robot:** estado `arrived`; aspecto `waiting`. **Intento:** `open`, errores 2.
- **Errores registrados:** `wrong_destination_requested`, `wrong_counter_reached` (solo en los datos y en la vista del investigador).
- **Panel del pasajero** (`arrived`): título «Mostrador B · Te espero aquí»; texto: «Mostrador B»; botones: «Elegir otro mostrador».
- **Anuncio para lectores de pantalla** (región de estado del panel): «Mostrador B · Te espero aquí Mostrador B».
- **Pantalla frontal del robot:** Mostrador B · Te espero aquí · **B**.
- **Pantalla trasera del robot:** Mostrador B · Te espero aquí · **B**.

### ST-20 · Intento abandonado

- **Grupo:** Llegada y cierre. **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas.
- **Cómo se llega:** «Marcar abandono» en la vista del investigador.
- **Inspección:** `?view=inspect&state=ST-20`
- **Robot:** estado `idle`; aspecto `idle`. **Intento:** `closed` (`abandoned`), errores 0.
- **Panel del pasajero** (`standby`): título «(sin título)»; texto: «Pantalla en espera.»; sin botones.
- **Anuncio para lectores de pantalla** (región de estado del panel): «Pantalla en espera.».
- **Pantalla frontal del robot:** Hola. ¿Te acompaño? · botones: «Pedir ayuda».
- **Pantalla trasera del robot:** Asistente de guía · Airport HRI Lab.

### ST-21 · Panel de facturación legible

- **Grupo:** Panel de facturación. **Escenario y condiciones:** Facturación · seguimiento fijo · colisiones desactivadas.
- **Cómo se llega:** F o «Panel de facturación (F)» a 14 m o menos del panel de la entrada.
- **Inspección:** `?view=inspect&state=ST-21`
- **Robot:** estado `idle`; aspecto `idle`. **Intento:** `open`, errores 0.
- **Panel del pasajero** (`welcome`): título «Hola. Puedo acompañarte a tu mostrador.»; botones: «Pedir ayuda» (principal).
- **Anuncio para lectores de pantalla** (región de estado del panel): «Hola. Puedo acompañarte a tu mostrador.».
- **Pantalla frontal del robot:** Hola. ¿Te acompaño? · botones: «Pedir ayuda».
- **Pantalla trasera del robot:** Asistente de guía · Airport HRI Lab.
- **Panel de facturación:** abierto; legible (tabla de vuelos).

### ST-22 · Panel de facturación demasiado lejos

- **Grupo:** Panel de facturación. **Escenario y condiciones:** Facturación · seguimiento fijo · colisiones desactivadas.
- **Cómo se llega:** F lejos del panel: pide acercarse para leerlo.
- **Inspección:** `?view=inspect&state=ST-22`
- **Robot:** estado `idle`; aspecto `idle`. **Intento:** `open`, errores 0.
- **Panel del pasajero** (`out_of_range`): título «Hola. Puedo acompañarte a tu mostrador.»; texto: «Acércate al robot para usar su pantalla.»; sin botones.
- **Anuncio para lectores de pantalla** (región de estado del panel): «Hola. Puedo acompañarte a tu mostrador. Acércate al robot para usar su pantalla.».
- **Pantalla frontal del robot:** Hola. ¿Te acompaño? · botones: «Pedir ayuda».
- **Pantalla trasera del robot:** Asistente de guía · Airport HRI Lab.
- **Panel de facturación:** abierto; demasiado lejos: «Acércate al panel de facturación de la entrada para leerlo.».

### ST-23 · Segunda ventana de pasajero

- **Grupo:** Sistema. **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas.
- **Cómo se llega:** Abrir otra pestaña de pasajero con una sesión en curso: solo una ventana ejecuta la sesión.
- **Inspección:** `?view=inspect&state=ST-23`
- **Vista del pasajero:** sustituida por el aviso «Ya hay una ventana de pasajero abierta». Solo una ventana puede ejecutar la sesión del pasajero. Usa la ventana existente o ciérrala y pulsa «Reintentar». Botón «Reintentar».

### ST-24 · C09 · Bienvenida: petición oral

- **Grupo:** Mago de Oz (C09). **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas · Mago de Oz (C09): petición oral, respuesta escrita.
- **Cómo se llega:** Tras «Empezar» en modo C09: la pantalla saluda sin botones; el participante pide ayuda de viva voz.
- **Inspección:** `?view=inspect&state=ST-24`
- **Robot:** estado `idle`; aspecto `idle`. **Intento:** `open`, errores 0.
- **Panel del pasajero** (`welcome`): título «Hola. Puedo acompañarte a tu mostrador.»; sin botones.
- **Anuncio para lectores de pantalla** (región de estado del panel): «Hola. Puedo acompañarte a tu mostrador.».
- **Pantalla frontal del robot:** Hola. ¿Te acompaño?.
- **Pantalla trasera del robot:** Asistente de guía · Airport HRI Lab.
- **Operador:** turno 0. Solo lo ven el operador y el investigador.

### ST-25 · C09 · Primera aclaración

- **Grupo:** Mago de Oz (C09). **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas · Mago de Oz (C09): petición oral, respuesta escrita.
- **Cómo se llega:** Petición ambigua: el operador presenta «¿A qué mostrador quieres ir?».
- **Inspección:** `?view=inspect&state=ST-25`
- **Robot:** estado `interact`; aspecto `help`. **Intento:** `open`, errores 0.
- **Panel del pasajero** (`wizard_reply`): título «¿A qué mostrador quieres ir?»; sin botones.
- **Anuncio para lectores de pantalla** (región de estado del panel): «¿A qué mostrador quieres ir?».
- **Pantalla frontal del robot:** ¿A qué mostrador quieres ir?.
- **Pantalla trasera del robot:** Atendiendo · Un momento.
- **Operador:** turno 1, última clasificación `ambiguous`, respuesta presentada `clarify_which`. Solo lo ven el operador y el investigador.

### ST-26 · C09 · Segunda aclaración

- **Grupo:** Mago de Oz (C09). **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas · Mago de Oz (C09): petición oral, respuesta escrita.
- **Cómo se llega:** Sigue ambigua: «Dime la letra de tu mostrador».
- **Inspección:** `?view=inspect&state=ST-26`
- **Robot:** estado `interact`; aspecto `help`. **Intento:** `open`, errores 0.
- **Panel del pasajero** (`wizard_reply`): título «Dime la letra de tu mostrador»; sin botones.
- **Anuncio para lectores de pantalla** (región de estado del panel): «Dime la letra de tu mostrador».
- **Pantalla frontal del robot:** Dime la letra de tu mostrador.
- **Pantalla trasera del robot:** Atendiendo · Un momento.
- **Operador:** turno 2, última clasificación `ambiguous`, respuesta presentada `clarify_letter`. Solo lo ven el operador y el investigador.

### ST-27 · C09 · Salida en pantalla (no es una aclaración)

- **Grupo:** Mago de Oz (C09). **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas · Mago de Oz (C09): petición oral, respuesta escrita.
- **Cómo se llega:** Tras dos aclaraciones sigue sin concretar: «Puedes elegir tu mostrador en la pantalla» y la lista de mostradores. Se registra aparte de las aclaraciones.
- **Inspección:** `?view=inspect&state=ST-27`
- **Robot:** estado `interact`; aspecto `help`. **Intento:** `open`, errores 0.
- **Panel del pasajero** (`choose`): título «Puedes elegir tu mostrador en la pantalla»; botones: «Mostrador A», «Mostrador B».
- **Anuncio para lectores de pantalla** (región de estado del panel): «Puedes elegir tu mostrador en la pantalla».
- **Pantalla frontal del robot:** Puedes elegir tu mostrador en la pantalla · botones: «Mostrador A», «Mostrador B».
- **Pantalla trasera del robot:** Atendiendo · Un momento.
- **Operador:** turno 3, última clasificación `ambiguous`, respuesta presentada `offer_screen_choice`. Solo lo ven el operador y el investigador.

### ST-28 · C09 · Destino fuera del catálogo

- **Grupo:** Mago de Oz (C09). **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas · Mago de Oz (C09): petición oral, respuesta escrita.
- **Cómo se llega:** Pide un destino que no está en la prueba: «En esta prueba puedo acompañarte al mostrador A o al B. ¿A cuál quieres ir?».
- **Inspección:** `?view=inspect&state=ST-28`
- **Robot:** estado `interact`; aspecto `help`. **Intento:** `open`, errores 0.
- **Panel del pasajero** (`wizard_reply`): título «En esta prueba puedo acompañarte al mostrador A o al B. ¿A cuál quieres ir?»; sin botones.
- **Anuncio para lectores de pantalla** (región de estado del panel): «En esta prueba puedo acompañarte al mostrador A o al B. ¿A cuál quieres ir?».
- **Pantalla frontal del robot:** En esta prueba puedo acompañarte al mostrador A o al B. ¿A cuál quieres ir?.
- **Pantalla trasera del robot:** Atendiendo · Un momento.
- **Operador:** turno 1, última clasificación `out_of_catalogue`, respuesta presentada `out_of_catalogue`. Solo lo ven el operador y el investigador.

### ST-29 · C09 · Confirmación tramitada (mostrador A)

- **Grupo:** Mago de Oz (C09). **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas · Mago de Oz (C09): petición oral, respuesta escrita.
- **Cómo se llega:** Petición clara de A: el operador tramita A y aparece la confirmación existente; «Guíame» es del participante.
- **Inspección:** `?view=inspect&state=ST-29`
- **Robot:** estado `interact`; aspecto `help`. **Intento:** `open`, errores 0.
- **Panel del pasajero** (`confirm`): título «¿Te acompaño a este mostrador?»; texto: «Mostrador A»; botones: «Guíame» (principal), «Cambiar».
- **Anuncio para lectores de pantalla** (región de estado del panel): «¿Te acompaño a este mostrador? Mostrador A».
- **Pantalla frontal del robot:** ¿Te acompaño a este mostrador? · **A** · Mostrador A · pulsa «Guíame».
- **Pantalla trasera del robot:** Atendiendo · Un momento.
- **Operador:** turno 1, última clasificación `clear_A`. Solo lo ven el operador y el investigador.

### ST-30 · C09 · Petición clara de B (discrepancia registrada)

- **Grupo:** Mago de Oz (C09). **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas · Mago de Oz (C09): petición oral, respuesta escrita.
- **Cómo se llega:** Pide B con claridad: se tramita B sin corregirla hacia A; la discrepancia con la tarea queda en los datos.
- **Inspección:** `?view=inspect&state=ST-30`
- **Robot:** estado `interact`; aspecto `help`. **Intento:** `open`, errores 0.
- **Panel del pasajero** (`confirm`): título «¿Te acompaño a este mostrador?»; texto: «Mostrador B»; botones: «Guíame» (principal), «Cambiar».
- **Anuncio para lectores de pantalla** (región de estado del panel): «¿Te acompaño a este mostrador? Mostrador B».
- **Pantalla frontal del robot:** ¿Te acompaño a este mostrador? · **B** · Mostrador B · pulsa «Guíame».
- **Pantalla trasera del robot:** Atendiendo · Un momento.
- **Operador:** turno 1, última clasificación `clear_B`. Solo lo ven el operador y el investigador.

### ST-31 · C09 · Explicación final

- **Grupo:** Mago de Oz (C09). **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas · Mago de Oz (C09): petición oral, respuesta escrita.
- **Cómo se llega:** Cerrado el intento, el operador muestra la explicación final prevista en C09.
- **Inspección:** `?view=inspect&state=ST-31`
- **Robot:** estado `arrived`; aspecto `arrived`. **Intento:** `closed` (`success_independent`), errores 0.
- **Panel del pasajero** (`success`): título «Has llegado ✓»; texto: «Mostrador A»; sin botones.
- **Anuncio para lectores de pantalla** (región de estado del panel): «Has llegado ✓ Mostrador A».
- **Pantalla frontal del robot:** Has llegado ✓ · Mostrador A.
- **Pantalla trasera del robot:** Has llegado ✓ · Mostrador A.
- **Explicación final** (C09, propuesta pendiente de aprobación): «Gracias por participar». En esta prueba, una persona del equipo escuchaba tus peticiones y seleccionaba las respuestas escritas y el destino del robot. El robot no reconocía tu voz automáticamente. Puedes hacer preguntas y, si prefieres que no utilicemos tus datos, comunicárselo ahora a quien modera.
- **Operador:** turno 1, última clasificación `clear_A`. Solo lo ven el operador y el investigador.

### ST-32 · C09 · Petición ajena a la tarea

- **Grupo:** Mago de Oz (C09). **Escenario y condiciones:** A/B · seguimiento fijo · colisiones desactivadas · Mago de Oz (C09): petición oral, respuesta escrita.
- **Cómo se llega:** Pide algo que no es un mostrador: «Puedo ayudarte a llegar a un mostrador. ¿A qué mostrador quieres ir?». No es un error del participante.
- **Inspección:** `?view=inspect&state=ST-32`
- **Robot:** estado `interact`; aspecto `help`. **Intento:** `open`, errores 0.
- **Panel del pasajero** (`wizard_reply`): título «Puedo ayudarte a llegar a un mostrador. ¿A qué mostrador quieres ir?»; sin botones.
- **Anuncio para lectores de pantalla** (región de estado del panel): «Puedo ayudarte a llegar a un mostrador. ¿A qué mostrador quieres ir?».
- **Pantalla frontal del robot:** Puedo ayudarte a llegar a un mostrador. ¿A qué mostrador quieres ir?.
- **Pantalla trasera del robot:** Atendiendo · Un momento.
- **Operador:** turno 1, última clasificación `off_task`, respuesta presentada `redirect_to_task`. Solo lo ven el operador y el investigador.

## Estados del robot sin depender del color

Cada aspecto del robot se distingue por su texto, no solo por el color de la banda o de la pantalla (WCAG 1.4.1, revisión acotada del bloque 8). La prueba del catálogo comprueba que los pares de títulos no se repiten entre aspectos.

| Aspecto | Título frontal | Título trasero | Fichas |
|---|---|---|---|
| `idle` | Hola. ¿Te acompaño? | Asistente de guía | ST-01, ST-02, ST-20, ST-21, ST-22, ST-24 |
| `help` | ¿A qué mostrador vas? | Atendiendo | ST-03, ST-04, ST-05, ST-06, ST-25, ST-26, ST-27, ST-28, ST-29, ST-30, ST-32 |
| `guiding` | Vamos al Mostrador A | Sígueme | ST-07, ST-08, ST-09, ST-18 |
| `paused` | Me he detenido | Parado | ST-10 |
| `help + ruta paused` | ¿A qué mostrador vas? | Parado | ST-11 |
| `blocked` | Hay alguien delante | Parado | ST-12 |
| `follow_wait` | Te espero aquí | Te espero aquí | ST-13, ST-14, ST-15 |
| `waiting` | Mostrador A · Te espero aquí | Mostrador A · Te espero aquí | ST-16, ST-19 |
| `arrived` | Has llegado ✓ | Has llegado ✓ | ST-17, ST-31 |
