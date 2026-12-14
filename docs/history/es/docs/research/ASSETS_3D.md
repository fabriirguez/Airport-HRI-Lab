# Estudio: modelos 3D reutilizables y licencias (Fase 0)

Fecha: 2026-12-01. IDs de fuente en `SOURCE_REGISTER.md` (sección C).

## 1. Conclusión
- **Robot:** no existe ningún modelo público del robot de Incheon 2026, ni se debe usar uno de otro fabricante como si lo fuera. Se construye un arquetipo procedural propio (D-011). Sketchfab no devuelve modelos de robot guía aeroportuario con licencia útil (A-04).
- **Terminal:** no hay un modelo público de la T4 con licencia verificable. La T4 se construye de forma esquemática y procedural (volúmenes, pilares en Y instanciados, islas de facturación) a partir del esquema métrico de `T4_REFERENCES.md`. Es coherente con el objetivo "representativo y esquemático".
- **Mobiliario y figurantes:** se pueden incorporar packs CC0 low-poly (Kenney, Quaternius) y hero props CC0 (Poly Haven) para asientos, plantas, papeleras, señal de suelo mojado y figuras humanas estáticas. Entrada en `assets/MANIFEST.md` obligatoria antes de usar.

## 2. Fuentes evaluadas

| Fuente | Licencia | Formato | Utilidad | Riesgos / notas |
|---|---|---|---|---|
| Kenney — Furniture Kit (A-01) | CC0 (declarada en la página) | Kenney distribuye GLB/glTF/OBJ/FBX en sus kits 3D; confirmar al descargar | Sillas, mesas, plantas, estanterías para zona comercial y salas de espera | Estilo "toy"; coherente si toda la escena es esquemática. Escala a verificar (unidad = 1 m). |
| Quaternius — Ultimate Furniture, Furniture, Background Posed Humans, Ultimate Modular Men/Women, Animated Robot (A-02) | El autor publica sus packs como CC0; **verificar en cada página de pack** | glTF/GLB, FBX, OBJ | Figuras humanas low-poly posadas (pasajeros de fondo), mobiliario. "Animated Robot" NO se usará como robot de referencia (es genérico/ficticio) | Confirmar licencia por pack; conservar el archivo LICENSE en `assets/downloads/<pack>/`. |
| Poly Haven — modelos (A-03) | CC0 | glTF, Blend, FBX con texturas PBR | Props de alta calidad: `Sofa_01`, `ArmChair_01`, `GreenChair_01`, `CoffeeTable_01`, `Shelf_01`, `WetFloorSign_01`, plantas (`Anthurium_botany_01`, `Calathea_orbifolia_01`) | Pesados (texturas 1k–8k); descargar resolución 1k y limitar a pocos objetos. |
| Sketchfab (A-04) | Mixta: CC-BY mayoritaria, algunos CC-BY-SA/NC, "Free Standard" (no redistribuible) | glTF descargable vía API con login | "Waiting Chair" (creative_beast, CC-BY, 28,6k caras) como asiento tipo aeropuerto; "Donetsk Int'l Airport Terminal" (mschroyer, CC-BY, 180k caras) solo como referencia visual | CC-BY exige atribución en la app (pantalla "Créditos") y en el manifiesto; evitar NC/SA y "Free Standard". Descarga requiere cuenta y token API. |
| CGTrader / SuperHive "Modular Airport Environment Pack" | Comercial | — | Descartado: coste y licencia no abierta | — |
| OpenStreetMap (datos de la T4 que usa el mapa de Aena, T-01) | ODbL | GeoJSON | Posible huella exterior de la T4 para ubicar la sección; no da planta interior | Atribución ODbL obligatoria si se usa. Opcional. |

## 3. Criterios de incorporación de assets
1. Licencia CC0 preferente; CC-BY aceptable con atribución; nada NC/SA/"Standard".
2. Peso: ≤ 20k triángulos por objeto decorativo; instancing para repetidos.
3. Escala y pivote normalizados a metros, pivote en la base, +Z hacia delante (misma convención que el robot).
4. Registro en `assets/MANIFEST.md` con URL, autor, licencia, fecha y hash del archivo.
5. Script `npm run assets:fetch` (Fase 1) descarga a `assets/downloads/` (ignorado por git) para no redistribuir binarios de terceros en el repo.

## 4. Plan de uso por fase
- Fase 1: todo procedural (suelo, pilares, islas, señalética como texturas generadas en canvas). Sin descargas.
- Fase 2: robot procedural.
- Fase 3+: asientos y plantas (Kenney/Poly Haven), figurantes estáticos (Quaternius) si el protocolo necesita "presencia de otros pasajeros" como variable.
