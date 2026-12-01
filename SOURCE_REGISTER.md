# SOURCE_REGISTER — Registro de fuentes

Estados: **V** verificada directamente (contenido leído por Claude Code en la fecha indicada) · **S** secundaria (prensa o terceros; útil pero no oficial) · **P** pendiente (no localizada o no accesible; requiere acción) · **C** candidata bibliográfica (pendiente de verificación de DOI/páginas por el equipo de investigación).

Todas las fechas de acceso: 2026-12-01 salvo indicación.

## A. Sistema de referencia: robots de Incheon (2026)

| ID | Estado | Fuente | Qué afirma (útil para el proyecto) | Qué NO afirma |
|---|---|---|---|---|
| S-01 | **P** | Comunicado oficial IIAC, 2026-05-18, airport.kr: «인천공항, 세계 공항 최초 자율주행 셀프체크인 로봇 도입… 여객에게 다가가는 능동형 공항 서비스 제공». Localizado por ChatGPT con fotografías adjuntas. | Fuente primaria del despliegue. | **Acción:** el equipo de investigación debe aportar la URL exacta y los nombres de los archivos adjuntos (fotos). Claude Code no la localizó con búsqueda `site:airport.kr` (el tablón de prensa usa URLs codificadas). |
| S-02 | **V** | Choi Youngchan, "Incheon Airport Introduces World's First Autonomous Self Check-In Robots…", The Asia Business Daily (asiae.co.kr), 2026-05-18. https://view.asiae.co.kr/en/article/2026051811105138352 | 31 robots de 3 tipos (self check-in, guía/patrulla, docente). Robot guía/patrulla: IA generativa (LLM), conversación por voz, servicio en 4 idiomas (KO/EN/ZH/JA) e interpretación en 6 (+FR/ES), acompañamiento a destino, foto AR/IA; en emergencia cambia a modo patrulla y retransmite en directo al centro de control. Red privada 5G; plataforma de control integrada basada en gemelo digital. Cita de Kim Beomho (Acting President & CEO). | Fabricante, modelo, dimensiones, sensores, velocidad. |
| S-02k | **S** | Versión coreana del mismo medio, https://view.asiae.co.kr/article/2026051811105138352 | Idem S-02. | Idem. |
| S-03 | **V** | Park Jun-cheol, "World's first autonomous self check-in robot at Incheon Airport", The Kyunghyang Shinmun, 2026-05-19. https://www.khan.co.kr/en/article/202605191021017/ | 10 robots self check-in (5 por terminal; T2: Korean Air, Asiana, Jin Air), **19 robots guía/patrulla (9 en T1, 10 en T2)**, 2 docentes (Torre de control de plataforma nº 2 y Centro de transporte T1). Coste por unidad: 136 M KRW (check-in), 95 M KRW (guía/patrulla y docente). | Fabricante, modelo, dimensiones, sensores. |
| S-04 | **S** | Agregado de prensa coreana (fnnews, viva100, enewstoday, seoul.co.kr, 2026-05-18) | Consistente con S-02/S-03. El robot "sucede" al AirStar (2018). | Nada adicional verificable. |
| S-05 | **V** | Park Jun-cheol, "Where did the iconic Incheon Airport robot 'AIRSTAR' go", The Kyunghyang Shinmun, 2026-01-09. https://www.khan.co.kr/en/article/202601091548487/ | AirStar: introducido 2018, 14 unidades, retirado/desechado en 2025 tras expirar el contrato de soporte; hardware de Pureun Technology, software de LG CNS (según el artículo). Plan de 19 robots de patrulla y guía desde abril de 2026, 1.85 mil M KRW. | No describe el robot de 2026. **Conflicto:** otras fuentes de 2017 atribuyen AirStar a LG Electronics (S-06); anotar y no resolver sin fuente oficial. |
| S-06 | **S** | LG Electronics, spec sheet CLOi GuideBot (2022). https://www.lg.com/us/business/download/resources/CT41000281/LG_SPEC-SHEET_CLOi%20Guidebot_052231_LR[20220602_103654].pdf (no descargado; datos vía resumen de búsqueda) | Producto comercial de la misma categoría (robot guía 2ª gen.): 51 × 150 × 51 cm, 80 kg, LiDAR/ToF/bumper/magnético, 4 idiomas. | **No es el robot de Incheon 2026.** Solo sirve como referencia de *categoría* para dimensionar el arquetipo (ver D-005). Pendiente de descarga y lectura directa. |
| S-07 | **V** | IIAC, comunicado "사족보행로봇 특별전시 개최", 2024-12-19 (airport.kr, tablón de prensa). | Anuncia la intención de introducir ~30 robots (guía, patrulla, docente, self check-in) en 2025/2026. Formato del tablón: adjuntos .hwp y .jpg. | Nada sobre el robot final. Útil para localizar S-01 (mismo tablón). |

## B. Entorno: Terminal 4 Madrid-Barajas

| ID | Estado | Fuente | Qué afirma | Qué NO afirma |
|---|---|---|---|---|
| T-01 | **V** | Aena, mapa interactivo MAD. https://www.aena.es/es/map.html?ca=MAD | Mapa Mapbox (datos CARTO/OSM) y promoción de la app Aena Maps. | **No ofrece planos PDF ni plantas descargables.** Para extraer geometría habría que usar la app o capturas; ver D-004. |
| T-02 | **V** | CRTM, "Plano zonal Metro Aeropuerto T4" (abril 2020). https://transparencia.crtm.es/media/dtymlkik/plano_zonal_metro_aeropuerto_t4.pdf (copia renderizada en `assets/reference/crtm_t4_plano_zonal_2020-04.png`) | Esquema de plantas de la T4: **Planta Baja (Llegadas)** con zona comercial, Metro, Cercanías, EMT 200, Exprés Aeropuerto, bus tránsito; **Planta Primera** con zonas de embarque H (rojo), J (amarillo), K (azul) y zona comercial; **Planta Segunda (Salidas)** con zona comercial y puntos de información Aena. Plano de accesos con escala 1/8.000 (150 m ≈ 7,7 min a pie). | Sin cotas interiores, sin mostradores numerados, sin escala en el esquema de plantas. |
| T-03 | **V** | Aena, "Conexión de vuelos" MAD. https://www.aena.es/es/adolfo-suarez-madrid-barajas/servicios-del-aeropuerto/conexion-de-vuelos.html | Organización por plantas: Planta 2 salidas/facturación; Planta 1 puertas (H/J/K en T4); Planta 0 llegadas; Planta –1 control de pasaportes (T4S); Planta –2 APM T4↔T4S. | Tiempos/distancias del APM. |
| T-04 | **S** | Aena, "Zona de salidas" MAD; Iberia FAQ MAD (vía resúmenes de búsqueda) | Mostradores de facturación en Planta 2; rangos numerados citados: Iberia 810–829 (internacional), 850–859 (nacional), 870–884 (EE. UU.), 900–904; mostradores de equipaje especial 766 y 936. | Posición geométrica de los mostradores. Pendiente de lectura directa. |
| T-05 | **V** | Dezeen, "RSHP and Estudio Lamela's Madrid-Barajas airport", 2025-01-12. https://www.dezeen.com/2025/01/12/rshp-estudio-lamela-madrid-barajas-airport-21st-century-architecture/ | Terminal principal ~500.000 m²; satélite ~300.000 m² a ~2 km; tres secciones lineales separadas por "cañones" de lucernarios; cubierta en ala de gaviota extruida con vigas curvas y pilares en Y con base de hormigón; techo de bambú; estructura coloreada azul (norte) → amarillo (centro) → rojo (sur) como orientación; 3 sótanos + 3 plantas acristaladas; apertura 2006; Stirling Prize 2006. | Dimensiones de módulo/vanos. |
| T-06 | **V** | ArchDaily, "Madrid-Barajas Airport Terminal 4 / Estudio Lamela & RSHP". https://www.archdaily.com/805964/… | Imágenes de planta (Nivel 0), secciones, croquis de cubierta y lucernarios, bambú MOSO, cubierta Kalzip. | Cifras dimensionales fiables (la página indica "1100000 m²" como área total sin desglose; no usar como dato). |
| T-07 | **P** | Structurae, "Madrid-Barajas Airport Terminal 4". https://structurae.net/structures/madrid-barajas-airport-terminal-4 | Según el extracto de búsqueda: Hall 4 ancho 72 m, longitud 1.161 m; superficie bruta 470.261 m². | **HTTP 403 en acceso directo.** Datos sin verificar; usar solo como orden de magnitud hasta que el equipo los confirme. |
| T-08 | **P** | luis vidal + architects, "T4/T4S Expansion" (PDF 2024). https://luisvidal.com/wp-content/uploads/T4T4S-EXPANSION_JS-2024.pdf | Posible fuente de plantas esquemáticas recientes. | No descargado. |
| T-09 | **S** | Archello, Metalocus (10 años T4), ArcelorMittal Constructalia (cubierta) | Fotografías y descripción de la cubierta modular. | Pendiente de lectura si se necesitan cotas. |

## C. Recursos 3D y bibliotecas (ver `docs/research/ASSETS_3D.md`)

| ID | Estado | Fuente | Afirma | Nota |
|---|---|---|---|---|
| A-01 | **V** | Kenney, Furniture Kit (140 assets, CC0, 2018-10-20). https://kenney.nl/assets/furniture-kit | Mobiliario low-poly CC0. | Formatos (GLB/OBJ/FBX) por confirmar al descargar. |
| A-02 | **V** | Quaternius, packs: Ultimate Furniture, Furniture, Ultimate Modular Men/Women, Background Posed Humans, Animated Robot. https://quaternius.com/ | Mobiliario y personajes low-poly. | Licencia CC0 declarada por el autor en cada pack; **confirmar en la página de cada pack antes de usar**. |
| A-03 | **V** | Poly Haven, modelos CC0 (API `api.polyhaven.com/assets?t=models`). | Sillas, sofás, mesas, plantas, "WetFloorSign_01", etc. CC0. | Alta densidad poligonal; usar con LOD o solo para hero props. |
| A-04 | **V** | Sketchfab API, búsqueda "airport" descargable. | Mayoría CC-BY; p. ej. "Waiting Chair" (creative_beast, CC-BY, 28.6k caras), "Donetsk Int'l Airport Terminal" (mschroyer, CC-BY). Sin modelos de robot guía aeroportuario relevantes. | CC-BY exige atribución visible en la app y en `assets/MANIFEST.md`. |
| A-05 | **V** | npm (versiones al 2026-12-01): react 19.3.1, vite 8.4.0, typescript 7.0.2, three 0.187.0, @react-three/fiber 9.8.2, @react-three/drei 10.7.9, zustand 5.1.0, vitest 5.1.2, @playwright/test 1.65.1, three-pathfinding 1.3.0, @recast-navigation/three 0.44.0, yuka 0.7.8, i18next 27.2.10, papaparse 5.7.1. | Disponibilidad y versiones. | Compatibilidad entre majors se valida en Fase 1 (D-002). |

## D. Bibliografía candidata (HRI / usabilidad) — a verificar por el equipo de investigación

| ID | Estado | Referencia candidata | Uso previsto |
|---|---|---|---|
| B-01 | **C** | Joosse, M., & Evers, V. (2017). *A Guide Robot at the Airport: First Impressions.* Companion of HRI '17, Vienna. (Proyecto SPENCER, Schiphol/KLM; robot construido por BlueBotics). https://research.utwente.nl/en/publications/a-guide-robot-at-the-airport-first-impressions/ | Antecedente directo de robot guía en aeropuerto; variables de comportamiento (velocidad, distancia a grupos). |
| B-02 | **C** | Joosse, M. et al. *How a Guide Robot Should Behave at an Airport – Insights Based on Observing Passengers.* (CTIT report, Univ. Twente). https://core.ac.uk/works/146374891 | Diseño de comportamiento de guiado. |
| B-03 | **C** | Triebel, R. et al. (2015). *SPENCER: A Socially Aware Service Robot for Passenger Guidance and Help in Busy Airports.* FSR 2015. https://vision.rwth-aachen.de/media/papers/spencer_fsr2015.pdf | Arquitectura de robot guía en aeropuerto. |
| B-04 | **C** | Bartneck, C., Kulić, D., Croft, E., & Zoghbi, S. (2009). Godspeed Questionnaire Series. *Int. J. of Social Robotics*, 1(1). | Instrumento de percepción (antropomorfismo, animacidad, simpatía, inteligencia percibida, seguridad percibida). |
| B-05 | **C** | Carpinella, C. M., Wyman, A. B., Perez, M. A., & Stroessner, S. J. (2017). RoSAS: Robotic Social Attributes Scale. HRI '17. | Calidez, competencia, incomodidad (18 ítems). |
| B-06 | **C** | Brooke, J. (1996). SUS: A "quick and dirty" usability scale. | Usabilidad global de la interfaz del robot. |
| B-07 | **C** | Hart, S. G., & Staveland, L. E. (1988). NASA-TLX. | Carga de trabajo percibida en tareas de guiado. |
| B-08 | **C** | HRI Scale Database (GMU). https://hriscaledatabase.psychology.gmu.edu/ | Localizar escalas adicionales (confianza, aceptación). |

Nota: los IDs B-* no deben citarse en documentos académicos hasta que ChatGPT/usuario confirmen DOI, año, páginas y pertinencia. Claude Code no ha leído los textos completos.
