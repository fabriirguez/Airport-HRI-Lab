# Renders

Ninguno altera la forma ni las dimensiones del modelo. Su reproducibilidad es visual: pueden variar entre equipos (ver [../TOOLS.md](../TOOLS.md) §4).

| Carpeta | Motor | Uso |
|---|---|---|
| [webgl/](webgl/) | three.js con los ajustes de la aplicación. Robot: ACES, sRGB, luces y cámaras de `RobotConceptsApp.tsx`. Terminal (`t4_*`): componente `<Terminal>` real con la cámara del pasajero (ojo a 1,60 m, fov 70°) y una vista oblicua con y sin cubierta | Fieles al simulador |
| [cycles/](cycles/) | Blender 5.3.1 Cycles (CPU, eliminación de ruido) sobre los GLB exportados: robot a 128 muestras; terminal (`t4_*`) a 64 muestras, con las mismas cámaras que WebGL | Presentación |
| [app/](app/) | Capturas de la aplicación real compilada desde `src/` idéntico a `7976663`: ficha del robot (`?view=robot-concepts&board=B`) y vista del pasajero tras «Empezar» en A/B y facturación (`app_passenger_*`) | Evidencia de correspondencia |
