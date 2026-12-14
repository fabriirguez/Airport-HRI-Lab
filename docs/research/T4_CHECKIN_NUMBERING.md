# Numbering of the T4 check-in counters · what can be substantiated

Access date of all sources: **2026-12-03**. Method: web search and reading, with no downloads into the repository and no personal identity in the requests. Research carried out by a Claude Code agent and reviewed by the engineer; the photographs **were not inspected on screen** (see §4).

Status: **record for D-028**, corrected after Work's review of `d63cb71`. Conclusion: Aena publishes the counter assignment **per airline** (e.g., Iberia 870–899), but **does not publish which numbers are on each physical island**. The jumps between tens and the range ↔ island correspondence used by the sector are **didactic decisions** where evidence is lacking.

## 1. Official sources (Aena)

### 1.1 «Zona de salidas»
- URL: <https://www.aena.es/es/adolfo-suarez-madrid-barajas/servicios-del-aeropuerto/categorias-y-terminales/zona-de-salidas.html>
- States (literal): «Los mostradores de facturación están situados en los siguientes puntos: Terminal T1, planta 1; Terminal T2, planta 2; Terminal T4, planta 2». Refers to the maps: https://www.aena.es/es/map.html?ca=MAD
- Does not state: numbering ranges, islands or physical position.

### 1.2 «Planos del aeropuerto» / Aena Maps
- URL: https://www.aena.es/es/map.html?ca=MAD
- Interactive map (Mapbox/CARTO/OSM) and promotion of the Aena Maps app. There is no downloadable PDF or PNG of floor 2 of T4 and no text with counter numbers. Sheet «2642_0441_3» (T-15) is pending consultation and cannot be found on aena.es. The geometric base used by the sector is the check-in plan «Facturación – Planta 2 – Terminal 4» from the Aena/Exterior Plus catalog, p. 14 (T-12), checked against the CRTM scheme (T-02).
- Does not state: anything about islands or ranges.

### 1.3 «Aerolíneas» directory
- URL: https://www.aena.es/es/adolfo-suarez-madrid-barajas/aerolineas-y-destinos/aerolineas.html
- States: 95 airlines, filter by terminal and destination, link to each airline page. Literal notice: «La información proviene de la programación actual de las aerolíneas y puede estar sujeta a cambios».
- Does not state: counter numbers (only on the airline pages).

### 1.4 Airline pages · ASSIGNMENT PUBLISHED PER AIRLINE
All under `https://www.aena.es/es/madrid-barajas-adolfo-suarez/aerolineas/<slug>.html`. Each page has a «Facturación» entry with the phrase «Terminal T4, planta 2[, salidas]: mostradores N-M» and, below it, location tags of the type «Mostradores 730-739 y 750-759». Aena does not explain what that tag designates.

| Airline (slug) | «Facturación» text (literal) | Location tags |
|---|---|---|
| Iberia (`iberia`) | «Terminal T4, planta 2: mostradores 780-799 (business), 810-829 (América excepto EE. UU., Oriente Medio y Dakar), 840-859 (Europa y África), 870-899 (EE. UU., Japón y Reino Unido)»; «mostradores 904-909 (PMR y equipajes especiales)» | «760-766 y 780-789» and successive ones up to «880-889 y 900-909»; self check-in machines next to 819, 850-859 and 870-879, 889, 909, 789, «zona Puente Aéreo» |
| Air Nostrum (`air-nostrum`) | Identical to Iberia | Identical to Iberia |
| Iberia Express (`iberia-express`) | Same scheme; 904-909 PRM | «760-766 y 780-789», «790-799 y 810-819», «820-829 y 840-849», «850-859 y 870-879», «880-889 y 900-909» |
| Emirates (`emirates`) | «Terminal T4, planta 2, salidas: mostradores 720-729.» | «Mostradores 720-729» |
| Vueling (`vueling`) | «Terminal T4, planta 2: mostradores 735-736.» | «Mostradores 730-739 y 750-759» |
| Finnair (`finnair`) | «mostradores 730-733» | «Mostradores 730-739 y 750-759» |
| Royal Air Maroc (`royal-air-maroc`) | «mostradores 730-736.» | «Mostradores 730-739 y 750-759» |
| Aer Lingus (`aer-lingus`) | «mostradores 763-765» | «760-766 y 780-789» |
| British Airways (`british-airways`) | «mostradores 900-903.» | «880-889 y 900-909» |
| Qatar Airways (`qatar-airways`) | «Mostradores 910-919» | 880-889, 900-909, 910-919, 930-935 |
| Cathay Pacific (`cathay-pacific`) | «mostradores 914-919.» | «910-919 y 930-935» |
| American Airlines (`american-airlines`) | «mostradores 930-949» | «910-919 y 930-935»; «940-949 y 960-969» |
| LATAM (`latam`) | «mostradores: 940-949» | «960-969» also cited |
| Avianca (`avianca`) | «mostradores 960-969.» | — |
| El Al (`el-al`) | «mostradores 986-989.» | «970-979 y 980-989» |
| Air China (`air-china`) | **T1**, floor 1: 319-324 (control: not T4) | — |

- Taken together, Aena publishes **ranges per airline**: for example, for Iberia 780-799, 810-829, 840-859 and **870-899** (plus 904-909), and for other airlines ranges such as 720-729, 730-736, 763-765, 900-903, 910-919, 930-949, 960-969 or 986-989. The location tags group tens («730-739 y 750-759»); from reading them one infers that the tens 740, 770, 800, 830, 860, 890, 920 and 950 are missing, but **Aena does not state those jumps**: it is a reading of the tags. The pages do not mention 990-993 (Puente Aéreo).
- Aena does not state: any T4S number; any number ↔ island ↔ position correspondence; any north/south orientation of the blocks. The pages are dynamic: the values are those in force as of 2026-12-03.

### 1.5 «Información y puntos de encuentro»
- URL: <https://www.aena.es/es/adolfo-suarez-madrid-barajas/servicios-del-aeropuerto/categorias-y-terminales/informacion-y-puntos-de-encuentro.html>
- States: locations on T4 floor 2 called «Zona de facturación 820», «Zona de facturación 930» and «Mostradores de facturación 900». Aena uses «zona de facturación + número» as a location label.
- Does not state: the boundaries of those zones or their position on the plan.

### 1.6 Aena press releases (building facts)
- «La Terminal T4 ... cumple 20 años» (2026-02-03): https://www.aena.es/doc/detalleprensa/260203-mad-20-aniversario-terminal-t4.pdf · <https://www.aena.es/es/prensa/la-terminal-t4-del-aeropuerto-adolfo-suarez-madrid-barajas-cumple-20---anos.html>
  - States (literal): «Concebida por los arquitectos Antonio Lamela y Richard Rogers»; «paredes acristaladas y más de 550 lucernarios en T4 y 250 en T4S»; «su característico degradado de colores, del azul en el norte a rojo en el sur, sirven también de guía al pasajero». Footer: «Esta información puede ser utilizada en parte o en su integridad sin necesidad de citar fuentes».
  - Does not state: number of counters, islands, bamboo, dimensions of the hall.
- «Actuaciones para mejorar la experiencia del pasajero» (2022-03-10): https://www.aena.es/doc/detalleprensa/220310-mad-actuacion-terminales.pdf — deals with T1; nothing about T4 counters.

## 2. Secondary sources
### 2.1 Iberia.com — «Madrid Airport: arrivals and departures»
- URL: https://www.iberia.com/es/fly-with-iberia/madrid-airport/arrivals-and-departures/
- States (literal, English version): «There are 174 check-in counters, two for special-baggage check-in (766 and 936)»; «The check-in counters are divided into 10 islands, with 20 simultaneous check-in positions on each side»; «The central counters are the ones set aside for Iberia (780-910)»; Business «780-799»; machines «between desks 850 and 859»; Puente Aéreo counters on the same floor 2; structure «coloured in tones that range from bright blue to red, marking the cardinal points North (blue) and South (red). The central part is yellow».
- Does not state: which numbers are on each island or the orientation of the numbering. «10 islands × 20 positions per side» does not match «174 counters»: the sentence is ambiguous.

### 2.2 Iberia.com — FAQ «Iberia at Madrid airport»
- URL: https://www.iberia.com/es/faqs/madrid-airport/
- States: Business «Desks 784 to 795 ... 3 self-service kiosks next to desk 789»; «Desks 780 to 783» Iberia Club; accessibility «Desks 904 and 905»; information points «at the front of the islands».
- Does not state: numbers per island or a plan.

### 2.3 aeropuertomadrid-barajas.com (unofficial)
- URL: https://www.aeropuertomadrid-barajas.com/checkin-barajas.htm
- States: blocks «720-729 730-739, 760-766, 750-759, 780-784, 820-829, 840-849, 850-859, 870-874, 880-889, 900-909, 910-919-930-935, 940-948, 970-979, 980-989»; Puente Aéreo «990-993» «al fondo a la izquierda».
- Does not state: source or date; some ranges differ from the current Aena pages. Only an indication of the block scheme.

### 2.4 Wikipedia
- en: https://en.wikipedia.org/wiki/Madrid–Barajas_Airport — T4 «designed by Antonio Lamela, Richard Rogers and Luis Vidal», «glass panes instead of walls and numerous skylights». Does not state counters or islands.
- es: https://es.wikipedia.org/wiki/Aeropuerto_Adolfo_Suárez_Madrid-Barajas — T4 «cuenta con 6 plantas». Does not state numbering.

### 2.5 Architecture sources (form and materials)
- RSHP: https://rshp.com/projects/transport/terminal-4-barajas-airport/ — «wave-shaped roof, supported on central 'trees' and punctuated by rooflights»; «the heavily insulated roof is clad in laminated strips of Chinese bamboo, the repeating bands accentuating the smooth, seamless nature of the roof's undulating form»; «from the tree trunks where four inclined branches prop a pair of double-S modules»; «finely graduated colour spectrum»; «light-filled 'canyons'»; «An 18-by-9-metre structural grid».
- Estudio Lamela: https://www.lamela.com/projects/t4-terminal-madrid-barajas-airport/ — «174 check-in counters»; «three lineal modules (Check-in spine, Processing spine, Pier)».
- MOSO (bamboo ceiling): https://www.moso-bamboo.com/bamboo-inspiration/madrid-international-airport/ — «100 mm wide planks of multi-layer MOSO Bamboo veneer», «curved wave design» over «variously coloured steel 'tree trunks'».
- Dezeen (2025-01-12): https://www.dezeen.com/2025/01/12/rshp-estudio-lamela-madrid-barajas-airport-21st-century-architecture/ — «forking steel columns with concrete bases below»; «blue for north, red for south and yellow for the central section».
- El Español: https://elespanol.com/madrid/sociedad/sabias-puedes-orientar-colores-t4-aeropuerto-madrid-adolfo-suarez-barajas/713179000_0.html — blue columns to the north, yellow in the center, red to the south.

## 3. Island ↔ range correspondence: what can be substantiated
- **Substantiated (Aena):** T4 check-in is on floor 2; Aena publishes ranges per airline between 720 and 989 (Iberia 780-799, 810-829, 840-859, 870-899 and 904-909); it groups tens in location tags («730-739 y 750-759», …); it uses «Zona de facturación 820/930» and «Mostradores de facturación 900» for information points.
- **Substantiated (secondary, Iberia/Lamela):** 174 counters; «10 islands»; special-baggage counters 766 and 936; Iberia occupies the «central» ones (780-910).
- **Not substantiated by any public source consulted:** which numbers correspond to each physical island, or the position of each island on the plan; the jumps between tens as a physical fact; where the 720 block lies relative to 989. **It cannot be verified.** The sector's islands carry in-house labels (R2–R5 in the simulator's v2 plan) and are not attributed to any pending sheet.
- **Inference (simulation assumption if used):** Aena's paired tags match Iberia's «10 islands»; the natural reading is that each island has two faces with a block of ≈10 positions each and that the omitted tens separate islands or faces. The sum of positions of the 19 published blocks is 183, not 174: the inference does not add up exactly.

## 4. Public photographic references (URL, license)
Warning: the agent could not open the images (download denied by the sandbox), so **there are no visual observations verified by photo**; they are listed as substantiated references to be opened in the browser. None is downloaded or incorporated into the repository. Commons categories: https://commons.wikimedia.org/wiki/Category:Aeropuerto_de_Madrid-Barajas_T4 · https://commons.wikimedia.org/wiki/Category:Interior_de_Aeropuerto_de_Madrid-Barajas_T4

| Ref. | File (Commons page) | Author · date · license | What to check |
|---|---|---|---|
| F1 | https://commons.wikimedia.org/wiki/File:T4_Aeropuerto_de_Madrid_-_facturaci%C3%B3n.jpg | Iberia Airlines (Flickr) · 2008 · CC BY 2.0 · panorama 2835×592 | sequence of islands and overhead signage with ranges; period of the waves; pillar color |
| F2 | https://commons.wikimedia.org/wiki/File:T4_Aeropuerto_de_Madrid_-_facturaci%C3%B3n_(5656781291).jpg | Iberia Airlines (Flickr) · 2007 · CC BY 2.0 | counter/person height; counter front; numeric sign per position; queue separators; kiosks |
| F3 | https://commons.wikimedia.org/wiki/File:Barajas_interior6.jpg | Air252342 · 2006 · GFDL / CC BY-SA | section: floor 2 check-in above floors 1 and 0, light canyons |
| F4 | https://commons.wikimedia.org/wiki/File:Barajas_interior7.jpg | Air252342 · 2006 · GFDL / CC BY-SA | access threshold to the hall, curtain wall |
| F5 | https://commons.wikimedia.org/wiki/File:Terminal_4_of_Madrid_Barajas_ready_for_presentation_of_the_new_Iberia_image_(10983333613).jpg | Curimedia (Flickr) · 2013 · CC BY 2.0 | wide-angle view of the hall (corporate event: non-permanent furniture) |
| F6 | https://commons.wikimedia.org/wiki/File:Ayuda_virtual..._(9355426410).jpg | Daniel Lobo (Flickr) · 2013 · CC BY 2.0 · 4000×3000 | self-service kiosk and signage |
| F7 | https://commons.wikimedia.org/wiki/File:24_de_marzo_2020-Aeropuerto_Adolfo_Suarez_Madrid-01.jpg (series -02…-05) | Nemo · 2020 · CC BY-SA 4.0 · 7561×5043 | empty hall: numeric signs and signage without occlusion; floor texture |
| F8 | https://commons.wikimedia.org/wiki/File:17-12-14-Flughafen-Madrid-Barajas-RalfR-DSCF0948.jpg (series) | Ralf Roletschek · 2017 · **GFDL 1.2 only** | check whether it is floor 2; less convenient license |
| F9 | https://commons.wikimedia.org/wiki/File:Large_ceiling_(Unsplash).jpg | Felipe Dolce (Unsplash) · 2016 · CC0 · 5184×3456 | wave and bamboo slats in ultra-wide angle; «trees» |
| F10 | https://commons.wikimedia.org/wiki/File:Techo_Aeropuerto_de_Madrid-Barajas.jpg | IrvingYP · 2017 · CC BY-SA 4.0 | skylight between waves; direction of the slats |
| F11 | https://commons.wikimedia.org/wiki/File:Interesting_ceilings...._(3398454681).jpg | Roger Price (Flickr) · 2009 · CC BY 2.0 | tone of the bamboo under natural light |
| F12 | https://commons.wikimedia.org/wiki/File:Aeropuerto_Barajas_T4.jpg | losmininos (Flickr) · 2006 · CC BY-SA 2.0 | early interior, original furniture and signage |

### Design observations substantiated by text
- Undulating roof («wave-shaped», «double-S modules») with skylights between the waves (RSHP); more than 550 skylights in T4 (Aena); bamboo slats **100 mm** wide (MOSO), repeated bands that accentuate the undulation (RSHP).
- Structure: central «trees» with a trunk and **four inclined branches** (RSHP); forked steel columns with a concrete base (Dezeen); **18 × 9 m** grid (RSHP).
- Color: **blue (north) → yellow (center) → red (south)** gradient in the structure (Aena, Iberia, Dezeen, El Español).
- Islands: 10 islands, 174 counters (Iberia, Lamela); wide special-baggage counters 766 and 936; kiosks next to 789, 819, 850-859, 870-879, 889, 909 (Aena/Iberia); information points at «zona 820», «zona 930» and «mostradores 900» (Aena).
- Floor, exact bamboo color, counter height, tile size: **no textual source**; treated as estimates.

## 5. Decision for the simulator (D-028)
1. The sector numbering is a **didactic decision** where evidence is lacking: blocks of ten, two faces per island, ten-number jumps between faces (740, 770, 800, 830, 860, 890, 920, read from Aena's tags) and ranges 720–769 (R2), 780–829 (R3), 840–889 (R4), 900–949 (R5), with 20 positions per face at 1.8 m (estimate, not a dimension). Aena only publishes ranges per airline (e.g., Iberia 870–899); neither the jumps nor the range–island correspondence are substantiated facts.
2. Airlines and flights are **fictitious** (ZM «Aerovías Meridiano», ZK «Línea Cantábrica»); no real logos or names are reproduced.
3. The demo blocks are CK-A = 796–799 (west face of R3, shared by flights ZM 2041 and ZM 2043) and CK-B = 840–843 (west face of R4); the individual position for the example task is 785.
4. Pending for the team: open F1, F2 and F7 and transcribe the legible signs; decide whether to request the floor 2 plan from Aena; prefer CC BY / CC BY-SA / CC0 (not F8) if any photo is cited in the academic report.
