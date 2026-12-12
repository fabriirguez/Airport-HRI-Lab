# Renders

Ninguno altera la forma ni las dimensiones del modelo. Su reproducibilidad es visual: pueden variar entre equipos (ver [../TOOLS.md](../TOOLS.md) §4).

| Carpeta | Motor | Uso |
|---|---|---|
| [webgl/](webgl/) | three.js con los ajustes de la vista de robot de la aplicación: ACES, sRGB, luces y cámaras de `RobotConceptsApp.tsx` | Fieles al simulador: por estado (frente y espalda) y vistas 3/4 |
| [cycles/](cycles/) | Blender 5.3.1 Cycles (CPU, 128 muestras, eliminación de ruido) sobre los GLB exportados | Presentación |
| [app/](app/) | Captura de la aplicación real (`?view=robot-concepts&board=B`), compilada desde `src/` idéntico a `7976663` | Evidencia de correspondencia |
