# Nota T4-OBS-3 · rótulos elevados de bloque sin texto (escenario de facturación)

Para: Claude Desktop (memoria y presentación) y quien use las capturas de facturación. **Nota informativa: no cambia la memoria original ni el simulador.**

## Qué ocurre

Los dos rótulos elevados de bloque, colgados sobre el pasillo frente a los mostradores **796–799** (isla R3) y **840–843** (isla R4), **no muestran su texto**. Solo se ve el marco oscuro.

Causa, medida sobre la geometría: las dos caras con textura del rótulo están en el plano medio del marco, dentro de su caja de 0,04 m de grosor:
- bloque 796–799: caras en z = 14,850 m; marco de 14,830 a 14,870 m;
- bloque 840–843: caras en z = 43,650 m; marco de 43,630 a 43,670 m.

El marco es opaco, así que tapa el texto por los dos lados. Código: `src/scene/Checkin.tsx`, `BlockSignage`, línea 70. Se ve igual en el componente real dibujado con WebGL y en Blender: [render WebGL](../renders/webgl/t4_facturacion_ck-a.jpg), [render Cycles](../renders/cycles/t4_facturacion_ck-a_cycles.jpg) y lámina [T4-007](sheets/T4-007.pdf). Medidas completas en [OBSERVATIONS.md](OBSERVATIONS.md).

## Qué versiones afecta

- **Sí:** el escenario de facturación desde que existe (commit `d63cb71`, 2026-12-03, decisión D-028) hasta la versión final `7976663` (etiqueta `final-2026-12-11`, `appVersion` 0.4.0-b9). La geometría del rótulo no ha cambiado desde `d63cb71`.
- **No:** el escenario A/B, que no tiene mobiliario de facturación.
- **No:** la versión `8a91a40` que usa la memoria para sus casos, que no tiene ningún mobiliario de facturación.
  - *Precisión de la fase D (2026-12-12):* en `8a91a40` solo existen las vistas de pasajero e investigador. Las vistas de inspección (C01), operador (C09) y reproducción (C10) no existen en `8a91a40`: se añadieron en los bloques 8, 9 y 10 (`c3346df`, `58df637`, `16f146e`) y están en la versión final `7976663`. Se comprueba con `git show 8a91a40:src/main.tsx` y con el commit que añadió cada vista ([docs/ARCHITECTURE.md §14](../../ARCHITECTURE.md#14-correspondencia-de-los-casos-c01c10)). *Corregido en D6: antes decía «solo existen en `7976663`».*
  - Por eso, las capturas de esas tres vistas no pueden proceder de `8a91a40`.

## Qué sí se ve

En la misma versión y el mismo escenario el participante dispone de:
- el **panel de salidas** a la entrada del pasillo de AC-2, con vuelo, compañía, mostradores e isla (ZM 2041 → 796–799 · Isla R3);
- las **tiras de números** sobre cada mostrador (796–799 en verde azulado, «Abierto»);
- los **rótulos de cabecera de isla** («Isla R3 · Mostradores 780–829»);
- la **marca del suelo** de la zona de espera, con «Mostradores 796–799»;
- las **pantallas y el banderín del robot**.

## Posible efecto en la orientación

**No hay datos de evaluación que lo midan.** Lo que se puede decir sin datos:
- Falta una de las señales redundantes previstas: la que identifica el bloque desde el pasillo, a media distancia, antes de llegar a las tiras de números.
- **Con el robot guiando**, el robot lleva a la entrada de la cola; la señal que falta no interviene en el recorrido.
- **Buscando sin ayuda**, la persona depende del panel, de los rótulos de isla y de las tiras de números. Puede tener que acercarse más para confirmar el bloque.

No conviene atribuir a este defecto ningún resultado de usabilidad.

## Capturas afectadas

Paquete `medios-7976663-facturacion` (identificación visual, no medida):
- **F03** y **F06:** al fondo, bajo el panel de salidas, se ve un rectángulo oscuro sin texto. Está donde debería verse de lejos el rótulo del bloque 796–799.
- **F00:** los rótulos aparecen como pequeños paneles oscuros sobre los pasillos.
- **F07 y F08:** el rótulo queda fuera del encuadre.

## Recomendación para la memoria y la presentación (sin modificar la memoria original ahora)

1. No describir los rótulos elevados de bloque como legibles. Si se habla de la señalización de facturación, citar el panel de salidas, las tiras de números, los rótulos de isla y la marca del suelo.
2. Si se usan F03 o F06, que el pie de figura no atribuya texto al rectángulo oscuro.
3. Si se menciona como limitación conocida de la versión final, usar el identificador T4-OBS-3 y remitir a `docs/technical/t4/OBSERVATIONS.md`. Es un defecto visual documentado y no corregido, porque la versión entregada no se modifica.
