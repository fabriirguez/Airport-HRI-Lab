# Estudio: referencias visuales y planos públicos de la T4 (Fase 0)

Fecha: 2026-12-01. Fuentes T-01…T-09 en `SOURCE_REGISTER.md`.

## 1. Qué existe públicamente
| Recurso | Resultado |
|---|---|
| Aena mapa interactivo (T-01) | Mapa Mapbox orientado a la app Aena Maps. **No hay PDF ni plantas descargables.** La geometría interior solo sería extraíble por inspección manual de la app. |
| CRTM plano zonal (T-02) | Único documento oficial localizado con **esquema de las tres plantas** de la T4: Planta Baja (Llegadas), Planta Primera (embarque H/J/K) y Planta Segunda (Salidas). Sin cotas interiores. Copia renderizada solo en local (`assets/reference-private/crtm_t4_plano_zonal_2020-04.png`, no publicada). |
| Aena "Conexión de vuelos" (T-03) | Confirma la organización vertical: P2 facturación/salidas, P1 puertas, P0 llegadas, –1 pasaportes (T4S), –2 APM. |
| Aena / Iberia (T-04) | Rangos de mostradores en P2: 810–829, 850–859, 870–884, 900–904; equipaje especial 766 y 936. |
| Prensa arquitectónica (T-05, T-06) | Descripción cualitativa fiable: tres módulos lineales paralelos separados por "cañones" de luz; cubierta ondulada en ala de gaviota; vigas curvas; pilares en Y (acero) sobre bases de hormigón; gradiente de color azul → amarillo → rojo (norte → sur) como orientación; techo de bambú; 3 plantas sobre rasante. |
| Structurae (T-07) | Extracto no verificado: Hall 4 72 m × 1.161 m; 470.261 m² brutos. Acceso directo bloqueado (403). |
| luis vidal + architects, PDF ampliación T4/T4S 2024 (T-08) | No descargado; posible fuente de plantas esquemáticas. |

## 2. Esquema métrico propuesto para la sección (SUPUESTO, D-004)
Sección de la Planta 2 (Salidas / facturación), módulo "facturación" de la T4:

```
            N (azul)                                   S (rojo)
  ┌──────────────────────────── 180 m ────────────────────────────┐
  │ fachada tierra (acceso desde viales / aparcamiento)            │
  │  ┌────┐  ┌────┐  ┌────┐  ┌────┐  ┌────┐  ┌────┐  ┌────┐        │
  │  │ 800│  │ 820│  │ 840│  │ 860│  │ 880│  │ 900│  │ 920│  islas │  72 m
  │  └────┘  └────┘  └────┘  └────┘  └────┘  └────┘  └────┘        │ (param.)
  │   i  zona comercial / espera   i        núcleo vertical  ▓▓    │
  │ ─────── pasillo principal (robot, pasajeros) ─────────────────► │
  │            acceso a control de seguridad ▓▓▓▓▓▓▓▓               │
  └────────────────────────────────────────────────────────────────┘
   Pilares en Y en retícula regular (paso a parametrizar; valor inicial 18 m
   longitudinal × 9 m transversal, SUPUESTO sin fuente; se ajustará con fotos)
```

Parámetros del floorplan (JSON en Fase 1): `length` 180 m, `width` 72 m (T-07, no verificado), `cellSize` 0,5 m, `columnGrid` {x: 18, z: 9} (supuesto), islas de facturación con mostradores numerados en los rangos de T-04, POIs: `info`, `security`, `elevator`, `shop`, `restroom`, `checkin_<n>`.

Lo que **no** se pretende reproducir: curvatura real de la cubierta (se aproxima con una onda paramétrica simple), cañones de luz exactos, mobiliario comercial real, marcas.

## 3. Referencias visuales (para el equipo, no redistribuidas)
- Dezeen 2025-01-12: fotografías de interior con pilares coloreados y techo de bambú.
- ArchDaily: plantas Nivel 0, secciones, croquis de cubierta.
- Metalocus "10 años T4" y Constructalia (cubierta de acero): detalles de módulos de cubierta.
- Fotografías propias del usuario, si las hay, se añadirían a `assets/reference-private/` (solo local) con nota de autoría.

## 4. Preguntas para el equipo de investigación
1. ¿Confirmáis Planta 2 (facturación) como escenario? Alternativa: Planta 1 (zona de embarque H/J/K) si el protocolo prioriza guiado a puertas.
2. ¿Podéis verificar la anchura de hall (72 m) en Structurae u otra fuente accesible?
3. ¿Hay fotografías propias de la T4 utilizables como referencia?
