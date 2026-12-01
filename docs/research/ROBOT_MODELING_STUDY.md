# Estudio: modelado del robot — geometría procedural vs script de Blender (Fase 0)

Fecha: 2026-12-01. Decisión asociada: D-011. Supuestos físicos: D-005 / `ROBOT_SPECIFICATION.md` §3.

## 1. Pregunta
¿Podemos generar el modelo del robot sin assets externos, de forma reproducible y coherente con los parámetros que usa la simulación?

## 2. Opciones evaluadas
| Opción | Ventajas | Inconvenientes | Resultado |
|---|---|---|---|
| **A. Procedural en Three.js** (primitivas parametrizadas en código) | Un solo origen de verdad (`RobotParams`) para geometría, navegación y UI; cambios de altura/anchura instantáneos para estudios paramétricos; sin pipeline de assets; testeable en Node | Acabado visual limitado (sin esculpido ni texturas); requiere disciplina para no sobre-detallar | **Elegida como base** |
| **B. Script Python de Blender** (bpy, mismas primitivas, exporta glTF) | Permite bevels, subdivisión y materiales PBR mejores; exportación glTF estándar | Blender no está instalado en la máquina de desarrollo; duplica la lógica (riesgo de desincronización); pipeline de regeneración al cambiar parámetros | **Mantenida como opcional**, script escrito pero **no verificado** |
| C. Modelo de terceros (Sketchfab, etc.) | Rápido | Ningún modelo representa al robot real; licencias; invita a "fingir" fidelidad | Descartada |
| D. Modelado manual en Blender | Máxima calidad | Sin fuente dimensional publicada; no reproducible desde parámetros | Descartada en esta etapa |

## 3. Prototipo ejecutado (opción A)
Ubicación: `tools/robot-proto/` (Node 23, three 0.187).

- `robot-params.json`: parámetros del arquetipo (envolvente 0,55 × 1,40 × 0,55 m, pantalla 0,30 × 0,42 m centrada a 1,10 m, cabeza r = 0,16 m, colores).
- `robot-geometry.mjs`: `buildRobot(params)` → `THREE.Group` con base, parachoques, cuerpo troncocónico, pantalla + bisel, cabeza, anillo de estado, banda de sensor genérica y marcador de rumbo. Eje +Z = frente; pivote en el suelo.
- `build-robot.mjs`: construye, mide y exporta `robot-proto.glb` con `GLTFExporter` en Node (shim mínimo de `FileReader`).
- `robot-geometry.test.mjs`: 3 tests (envolvente ±2 cm y apoyo en y=0; la altura desplaza cabeza y pantalla; la pantalla mira a +Z y el marcador queda delante).

Resultados medidos (`npm run build` y `npm test` el 2026-12-01):

| Métrica | Valor |
|---|---|
| Bounding box (x, y, z) | 0,55 × 1,40 × 0,55 m |
| Mínimo Y | 0,000 m |
| Mallas | 9 |
| Triángulos | 3.068 |
| GLB | 94.936 bytes |
| Tests | 3/3 OK (Node test runner) |

Primera iteración detectó un error: el parachoques y el marcador de rumbo sobresalían de la envolvente (0,60 × 0,685 m); se corrigió para que todo quede dentro de la huella declarada, condición necesaria para que la huella de navegación (`RobotParams`) sea consistente con el modelo visual.

## 4. Script de Blender (opción B)
`tools/blender/robot_procedural.py`: misma construcción con `bpy` leyendo `robot-params.json`, exporta GLB con `export_yup=True`. Verificado solo con `python3 -m py_compile` e importación del módulo fuera de Blender (carga de parámetros y conversión de color). **Sin ejecutar en Blender**: requiere instalar Blender 4.x. Ejecución prevista:

```
blender --background --python tools/blender/robot_procedural.py -- --out tools/blender/out/robot.glb
```

## 5. Recomendación para Fase 2
1. Portar `buildRobot` a `src/scene/robot/ProceduralRobot.tsx` conservando los nombres de nodo (`base`, `screen`, `head`, `statusRing`) para animaciones de estado (color del anillo = estado FSM) y para proyectar la UI kiosco sobre `screen` (`drei/Html` o render-to-texture).
2. Mantener `tools/robot-proto` como banco de pruebas del modelo, con test de envolvente.
3. Cuando el equipo de investigación aporte observaciones de las fotografías oficiales (S-01), ajustar proporciones solo mediante parámetros y registrar el cambio en `ROBOT_SPECIFICATION.md` como "observación fotográfica", nunca como especificación.
4. Si se necesita mayor calidad visual para publicaciones, ejecutar el script de Blender y cargar el GLB como alternativa seleccionable, nunca sustituyendo los parámetros de simulación.
