# T4-P2 · fuentes y permisos

Qué se toma de cada fuente para la documentación de la terminal y con qué permiso. Los identificadores remiten a [SOURCE_REGISTER.md](../../../SOURCE_REGISTER.md); las decisiones, a [DECISIONS.md](../../../DECISIONS.md).

| Fuente | Qué se usa | Qué no se usa | Reproducción en estas láminas |
|---|---|---|---|
| **T-12** · Aena / Exterior Plus, catálogo «Soportes Aeropuerto Madrid Barajas», p. 14 | **Mediciones propias** en píxeles del ráster (islas R1–R10, muros del vestíbulo, fila de símbolos de pilar, banda de núcleos, accesos AC-1…AC-8, rótulo del control de seguridad), guardadas en [t12-p14-measurements.json](../../floorplans/comparison/t12-p14-measurements.json) | La imagen, los soportes publicitarios y cualquier rótulo o grafismo | **Ninguna.** T4-001 y T4-010 son dibujos propios hechos con números propios. El ráster sigue en `assets/reference-private/`, fuera de Git |
| **T-11** · Aena, aviso legal | Prohíbe reproducir o adaptar textos, diseños e imágenes de Aena sin autorización escrita | — | Por eso no se incorpora ninguna imagen ni plano de Aena |
| **T-14** · Dragados, ficha del proyecto | Edificio de facturación de 350 × 57 m: fija la escala de las mediciones (0,27149–0,27536 m/px, referencia 0,2716; D-021) | Número de mostradores y demás datos no usados en el modelo | Solo la cifra, citada |
| **T-13** · Lamela (2002), *Informes de la Construcción* 54(479) | Modulación estructural de 9 × 18 m y puntales cada 18 m: contraste de la escala (paso de pilares dibujados ≈ 2 × 18 m) y periodo de 18 m de la onda de cubierta | Geometría real de la cubierta (vigas en ala de gaviota de 72 m cada 9 m) y de la fachada (módulo de 9 m): **no se reproducen**; ver diferencias en [DIMENSIONS.md](DIMENSIONS.md) | Solo las cifras, citadas |
| **T-02** · CRTM, plano zonal Metro Aeropuerto T4 | Situación aproximada del punto de información (POI-INFO-1, procedencia «mixta») | — | Ninguna |
| Mediciones y escala propias · [t4-p2-scale.json](../../floorplans/comparison/t4-p2-scale.json), [t4-p2-checkin-routes.json](../../floorplans/t4-p2-checkin-routes.json) | Rangos de cada medida y longitudes de ruta de referencia (D-021, D-022) | — | Tablas de T4-001 y T4-010; comprobación de rutas en T4-009 |
| Código del simulador (`7976663`) | Toda la geometría dibujada y exportada, la configuración de facturación (numeración, aerolíneas y vuelos ficticios) y la navegación | — | Propio |

## Supuestos de simulación

Las alturas (islas, espinas, muros, fachada), la cubierta (13 ± 1,4 m), los árboles en Y, el color de los pilares, el mobiliario de facturación, la numeración de mostradores, las aerolíneas y los vuelos **no proceden de ninguna fuente**: son supuestos de simulación registrados en D-018, D-028 y D-029. [DIMENSIONS.md](DIMENSIONS.md) los marca con la clase «supuesto».

## Imágenes

Todas las imágenes de esta carpeta y de las láminas son propias: renders de la escena del simulador (WebGL), renders de Blender del modelo exportado y capturas de la aplicación. No hay fotografías ni planos de terceros.
