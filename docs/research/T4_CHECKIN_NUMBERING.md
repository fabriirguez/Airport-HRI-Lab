# Numeración de los mostradores de facturación de la T4 · qué se puede acreditar

Fecha de acceso de todas las fuentes: **2026-12-03**. Método: búsqueda y lectura web, sin descargas al repositorio y sin identidad personal en las peticiones. Investigación realizada por un agente de Claude Code y revisada por el ingeniero; las fotografías **no se inspeccionaron en pantalla** (ver §4).

Estado: **registro para D-028**, corregido tras la revisión de Work sobre `d63cb71`. Conclusión: Aena publica la asignación de mostradores **por compañía** (p. ej. Iberia 870–899), pero **no publica qué números están en cada isla física**. Los saltos entre decenas y la correspondencia rango ↔ isla que usa el sector son **decisiones didácticas** allí donde falta evidencia.

## 1. Fuentes oficiales (Aena)

### 1.1 «Zona de salidas»
- URL: https://www.aena.es/es/adolfo-suarez-madrid-barajas/servicios-del-aeropuerto/categorias-y-terminales/zona-de-salidas.html
- Afirma (literal): «Los mostradores de facturación están situados en los siguientes puntos: Terminal T1, planta 1; Terminal T2, planta 2; Terminal T4, planta 2». Remite a los planos: https://www.aena.es/es/map.html?ca=MAD
- No afirma: rangos de numeración, islas ni posición física.

### 1.2 «Planos del aeropuerto» / Aena Maps
- URL: https://www.aena.es/es/map.html?ca=MAD
- Mapa interactivo (Mapbox/CARTO/OSM) y promoción de la app Aena Maps. No hay PDF ni PNG descargable de la planta 2 de la T4 ni texto con números de mostradores. La lámina «2642_0441_3» (T-15) está pendiente de consulta y no se localiza en aena.es. La base geométrica utilizada por el sector es el plano de facturación «Facturación – Planta 2 – Terminal 4» del catálogo Aena/Exterior Plus, p. 14 (T-12), contrastado con el esquema del CRTM (T-02).
- No afirma: nada sobre islas ni rangos.

### 1.3 Directorio «Aerolíneas»
- URL: https://www.aena.es/es/adolfo-suarez-madrid-barajas/aerolineas-y-destinos/aerolineas.html
- Afirma: 95 aerolíneas, filtro por terminal y destino, enlace a cada ficha. Aviso literal: «La información proviene de la programación actual de las aerolíneas y puede estar sujeta a cambios».
- No afirma: números de mostradores (solo en las fichas).

### 1.4 Fichas por compañía · ASIGNACIÓN PUBLICADA POR COMPAÑÍA
Todas bajo `https://www.aena.es/es/madrid-barajas-adolfo-suarez/aerolineas/<slug>.html`. Cada ficha tiene una entrada «Facturación» con la frase «Terminal T4, planta 2[, salidas]: mostradores N-M» y, debajo, etiquetas de localización del tipo «Mostradores 730-739 y 750-759». Aena no explica qué designa esa etiqueta.

| Compañía (slug) | Texto «Facturación» (literal) | Etiquetas de localización |
|---|---|---|
| Iberia (`iberia`) | «Terminal T4, planta 2: mostradores 780-799 (business), 810-829 (América excepto EE. UU., Oriente Medio y Dakar), 840-859 (Europa y África), 870-899 (EE. UU., Japón y Reino Unido)»; «mostradores 904-909 (PMR y equipajes especiales)» | «760-766 y 780-789» y sucesivas hasta «880-889 y 900-909»; máquinas de auto check-in junto al 819, 850-859 y 870-879, 889, 909, 789, «zona Puente Aéreo» |
| Air Nostrum (`air-nostrum`) | Idéntico a Iberia | Idéntico a Iberia |
| Iberia Express (`iberia-express`) | Mismo esquema; 904-909 PMR | «760-766 y 780-789», «790-799 y 810-819», «820-829 y 840-849», «850-859 y 870-879», «880-889 y 900-909» |
| Emirates (`emirates`) | «Terminal T4, planta 2, salidas: mostradores 720-729.» | «Mostradores 720-729» |
| Vueling (`vueling`) | «Terminal T4, planta 2: mostradores 735-736.» | «Mostradores 730-739 y 750-759» |
| Finnair (`finnair`) | «mostradores 730-733» | «Mostradores 730-739 y 750-759» |
| Royal Air Maroc (`royal-air-maroc`) | «mostradores 730-736.» | «Mostradores 730-739 y 750-759» |
| Aer Lingus (`aer-lingus`) | «mostradores 763-765» | «760-766 y 780-789» |
| British Airways (`british-airways`) | «mostradores 900-903.» | «880-889 y 900-909» |
| Qatar Airways (`qatar-airways`) | «Mostradores 910-919» | 880-889, 900-909, 910-919, 930-935 |
| Cathay Pacific (`cathay-pacific`) | «mostradores 914-919.» | «910-919 y 930-935» |
| American Airlines (`american-airlines`) | «mostradores 930-949» | «910-919 y 930-935»; «940-949 y 960-969» |
| LATAM (`latam`) | «mostradores: 940-949» | «960-969» también citado |
| Avianca (`avianca`) | «mostradores 960-969.» | — |
| El Al (`el-al`) | «mostradores 986-989.» | «970-979 y 980-989» |
| Air China (`air-china`) | **T1**, planta 1: 319-324 (control: no es T4) | — |

- En conjunto, Aena publica **rangos por compañía**: por ejemplo, para Iberia 780-799, 810-829, 840-859 y **870-899** (más 904-909), y para otras compañías rangos como 720-729, 730-736, 763-765, 900-903, 910-919, 930-949, 960-969 o 986-989. Las etiquetas de localización agrupan decenas («730-739 y 750-759»); de su lectura se deduce que faltan las decenas 740, 770, 800, 830, 860, 890, 920 y 950, pero **Aena no afirma esos saltos**: es una lectura de las etiquetas. Las fichas no mencionan 990-993 (Puente Aéreo).
- Aena no afirma: ningún número de T4S; ninguna correspondencia número ↔ isla ↔ posición; ninguna orientación norte/sur de los bloques. Las fichas son dinámicas: los valores son los vigentes a 2026-12-03.

### 1.5 «Información y puntos de encuentro»
- URL: https://www.aena.es/es/adolfo-suarez-madrid-barajas/servicios-del-aeropuerto/categorias-y-terminales/informacion-y-puntos-de-encuentro.html
- Afirma: localizaciones en T4 planta 2 llamadas «Zona de facturación 820», «Zona de facturación 930» y «Mostradores de facturación 900». Aena usa «zona de facturación + número» como etiqueta de ubicación.
- No afirma: límites de esas zonas ni su posición en planta.

### 1.6 Notas de prensa de Aena (hechos de edificio)
- «La Terminal T4 ... cumple 20 años» (03-02-2026): https://www.aena.es/doc/detalleprensa/260203-mad-20-aniversario-terminal-t4.pdf · https://www.aena.es/es/prensa/la-terminal-t4-del-aeropuerto-adolfo-suarez-madrid-barajas-cumple-20---anos.html
  - Afirma (literal): «Concebida por los arquitectos Antonio Lamela y Richard Rogers»; «paredes acristaladas y más de 550 lucernarios en T4 y 250 en T4S»; «su característico degradado de colores, del azul en el norte a rojo en el sur, sirven también de guía al pasajero». Pie: «Esta información puede ser utilizada en parte o en su integridad sin necesidad de citar fuentes».
  - No afirma: número de mostradores, islas, bambú, dimensiones de la nave.
- «Actuaciones para mejorar la experiencia del pasajero» (10-03-2022): https://www.aena.es/doc/detalleprensa/220310-mad-actuacion-terminales.pdf — habla de T1; nada sobre mostradores de T4.

## 2. Fuentes secundarias
### 2.1 Iberia.com — «Madrid Airport: arrivals and departures»
- URL: https://www.iberia.com/es/fly-with-iberia/madrid-airport/arrivals-and-departures/
- Afirma (literal, versión en inglés): «There are 174 check-in counters, two for special-baggage check-in (766 and 936)»; «The check-in counters are divided into 10 islands, with 20 simultaneous check-in positions on each side»; «The central counters are the ones set aside for Iberia (780-910)»; Business «780-799»; máquinas «between desks 850 and 859»; mostradores del Puente Aéreo en la misma planta 2; estructura «coloured in tones that range from bright blue to red, marking the cardinal points North (blue) and South (red). The central part is yellow».
- No afirma: qué números hay en cada isla ni la orientación de la numeración. «10 islas × 20 posiciones por lado» no cuadra con «174 mostradores»: la frase es ambigua.

### 2.2 Iberia.com — FAQ «Iberia at Madrid airport»
- URL: https://www.iberia.com/es/faqs/madrid-airport/
- Afirma: Business «Desks 784 to 795 ... 3 self-service kiosks next to desk 789»; «Desks 780 to 783» Iberia Club; accesibilidad «Desks 904 and 905»; puntos de información «at the front of the islands».
- No afirma: números por isla ni plano.

### 2.3 aeropuertomadrid-barajas.com (no oficial)
- URL: https://www.aeropuertomadrid-barajas.com/checkin-barajas.htm
- Afirma: bloques «720-729 730-739, 760-766, 750-759, 780-784, 820-829, 840-849, 850-859, 870-874, 880-889, 900-909, 910-919-930-935, 940-948, 970-979, 980-989»; Puente Aéreo «990-993» «al fondo a la izquierda».
- No afirma: fuente ni fecha; algunos rangos difieren de las fichas de Aena vigentes. Solo indicio del esquema por bloques.

### 2.4 Wikipedia
- en: https://en.wikipedia.org/wiki/Madrid–Barajas_Airport — T4 «designed by Antonio Lamela, Richard Rogers and Luis Vidal», «glass panes instead of walls and numerous skylights». No afirma mostradores ni islas.
- es: https://es.wikipedia.org/wiki/Aeropuerto_Adolfo_Suárez_Madrid-Barajas — T4 «cuenta con 6 plantas». No afirma numeración.

### 2.5 Fuentes de arquitectura (forma y materiales)
- RSHP: https://rshp.com/projects/transport/terminal-4-barajas-airport/ — «wave-shaped roof, supported on central 'trees' and punctuated by rooflights»; «the heavily insulated roof is clad in laminated strips of Chinese bamboo, the repeating bands accentuating the smooth, seamless nature of the roof's undulating form»; «from the tree trunks where four inclined branches prop a pair of double-S modules»; «finely graduated colour spectrum»; «light-filled 'canyons'»; «An 18-by-9-metre structural grid».
- Estudio Lamela: https://www.lamela.com/projects/t4-terminal-madrid-barajas-airport/ — «174 check-in counters»; «three lineal modules (Check-in spine, Processing spine, Pier)».
- MOSO (techo de bambú): https://www.moso-bamboo.com/bamboo-inspiration/madrid-international-airport/ — «100 mm wide planks of multi-layer MOSO Bamboo veneer», «curved wave design» sobre «variously coloured steel 'tree trunks'».
- Dezeen (12-01-2025): https://www.dezeen.com/2025/01/12/rshp-estudio-lamela-madrid-barajas-airport-21st-century-architecture/ — «forking steel columns with concrete bases below»; «blue for north, red for south and yellow for the central section».
- El Español: https://elespanol.com/madrid/sociedad/sabias-puedes-orientar-colores-t4-aeropuerto-madrid-adolfo-suarez-barajas/713179000_0.html — columnas azules al norte, amarillas en el centro, rojas al sur.

## 3. Correspondencia isla ↔ rango: qué se puede acreditar
- **Acreditado (Aena):** la facturación de T4 está en planta 2; Aena publica rangos por compañía entre 720 y 989 (Iberia 780-799, 810-829, 840-859, 870-899 y 904-909); agrupa decenas en etiquetas de localización («730-739 y 750-759», …); usa «Zona de facturación 820/930» y «Mostradores de facturación 900» para puntos de información.
- **Acreditado (secundario, Iberia/Lamela):** 174 mostradores; «10 islas»; mostradores de equipaje especial 766 y 936; Iberia ocupa los «centrales» (780-910).
- **No acreditado por ninguna fuente pública consultada:** qué números corresponden a cada isla física ni la posición de cada isla en planta; los saltos entre decenas como hecho físico; dónde queda el bloque 720 respecto al 989. **No se puede verificar.** Las islas del sector llevan etiquetas propias (R2–R5 en el plano v2 del simulador) y no se atribuyen a ninguna lámina pendiente.
- **Inferencia (supuesto de simulación si se usa):** las etiquetas por pares de Aena coinciden con las «10 islas» de Iberia; la lectura natural es que cada isla tiene dos caras con un bloque de ≈10 posiciones cada una y que las decenas omitidas separan islas o caras. La suma de posiciones de los 19 bloques publicados es 183, no 174: la inferencia no cuadra exactamente.

## 4. Referencias fotográficas públicas (URL, licencia)
Advertencia: el agente no pudo abrir las imágenes (descarga denegada por el sandbox), así que **no hay observaciones visuales verificadas por foto**; se listan como referencias acreditadas para abrir en el navegador. No se descarga ni se incorpora ninguna al repositorio. Categorías de Commons: https://commons.wikimedia.org/wiki/Category:Aeropuerto_de_Madrid-Barajas_T4 · https://commons.wikimedia.org/wiki/Category:Interior_de_Aeropuerto_de_Madrid-Barajas_T4

| Ref. | Archivo (ficha en Commons) | Autor · fecha · licencia | Qué comprobar |
|---|---|---|---|
| F1 | https://commons.wikimedia.org/wiki/File:T4_Aeropuerto_de_Madrid_-_facturaci%C3%B3n.jpg | Iberia Airlines (Flickr) · 2008 · CC BY 2.0 · panorámica 2835×592 | secuencia de islas y cartelería elevada con rangos; periodo de las ondas; color de pilares |
| F2 | https://commons.wikimedia.org/wiki/File:T4_Aeropuerto_de_Madrid_-_facturaci%C3%B3n_(5656781291).jpg | Iberia Airlines (Flickr) · 2007 · CC BY 2.0 | altura mostrador/persona; frente del mostrador; rótulo numérico por puesto; separadores de cola; kioscos |
| F3 | https://commons.wikimedia.org/wiki/File:Barajas_interior6.jpg | Air252342 · 2006 · GFDL / CC BY-SA | sección: planta 2 facturación sobre planta 1 y 0, cañones de luz |
| F4 | https://commons.wikimedia.org/wiki/File:Barajas_interior7.jpg | Air252342 · 2006 · GFDL / CC BY-SA | umbral de acceso al vestíbulo, muro cortina |
| F5 | https://commons.wikimedia.org/wiki/File:Terminal_4_of_Madrid_Barajas_ready_for_presentation_of_the_new_Iberia_image_(10983333613).jpg | Curimedia (Flickr) · 2013 · CC BY 2.0 | gran angular del vestíbulo (acto corporativo: mobiliario no permanente) |
| F6 | https://commons.wikimedia.org/wiki/File:Ayuda_virtual..._(9355426410).jpg | Daniel Lobo (Flickr) · 2013 · CC BY 2.0 · 4000×3000 | kiosco de autoservicio y señalética |
| F7 | https://commons.wikimedia.org/wiki/File:24_de_marzo_2020-Aeropuerto_Adolfo_Suarez_Madrid-01.jpg (serie -02…-05) | Nemo · 2020 · CC BY-SA 4.0 · 7561×5043 | vestíbulo vacío: rótulos numéricos y cartelería sin oclusión; textura del suelo |
| F8 | https://commons.wikimedia.org/wiki/File:17-12-14-Flughafen-Madrid-Barajas-RalfR-DSCF0948.jpg (serie) | Ralf Roletschek · 2017 · **GFDL 1.2 only** | comprobar si es planta 2; licencia menos cómoda |
| F9 | https://commons.wikimedia.org/wiki/File:Large_ceiling_(Unsplash).jpg | Felipe Dolce (Unsplash) · 2016 · CC0 · 5184×3456 | onda y lamas de bambú en ultra gran angular; «árboles» |
| F10 | https://commons.wikimedia.org/wiki/File:Techo_Aeropuerto_de_Madrid-Barajas.jpg | IrvingYP · 2017 · CC BY-SA 4.0 | lucernario entre ondas; dirección de las lamas |
| F11 | https://commons.wikimedia.org/wiki/File:Interesting_ceilings...._(3398454681).jpg | Roger Price (Flickr) · 2009 · CC BY 2.0 | tono del bambú bajo luz natural |
| F12 | https://commons.wikimedia.org/wiki/File:Aeropuerto_Barajas_T4.jpg | losmininos (Flickr) · 2006 · CC BY-SA 2.0 | interior temprano, mobiliario y señalética originales |

### Observaciones de diseño acreditadas por texto
- Cubierta ondulada («wave-shaped», «double-S modules») con lucernarios entre ondas (RSHP); más de 550 lucernarios en T4 (Aena); lamas de bambú de **100 mm** (MOSO), bandas repetidas que acentúan la ondulación (RSHP).
- Estructura: «árboles» centrales con tronco y **cuatro ramas inclinadas** (RSHP); columnas de acero bifurcadas con base de hormigón (Dezeen); retícula **18 × 9 m** (RSHP).
- Color: gradiente **azul (norte) → amarillo (centro) → rojo (sur)** en la estructura (Aena, Iberia, Dezeen, El Español).
- Islas: 10 islas, 174 mostradores (Iberia, Lamela); mostradores anchos de equipaje especial 766 y 936; kioscos junto a 789, 819, 850-859, 870-879, 889, 909 (Aena/Iberia); puntos de información en «zona 820», «zona 930» y «mostradores 900» (Aena).
- Suelo, color exacto del bambú, altura de mostrador, tamaño de baldosa: **sin fuente textual**; se tratan como estimaciones.

## 5. Decisión para el simulador (D-028)
1. La numeración del sector es una **decisión didáctica** allí donde falta evidencia: bloques de diez, dos caras por isla, saltos de decena entre caras (740, 770, 800, 830, 860, 890, 920, leídos de las etiquetas de Aena) y rangos 720–769 (R2), 780–829 (R3), 840–889 (R4), 900–949 (R5), con 20 puestos por cara a 1,8 m (estimación, no cota). Aena solo publica rangos por compañía (p. ej. Iberia 870–899); ni los saltos ni la correspondencia rango–isla son hechos acreditados.
2. Las compañías y los vuelos son **ficticios** (ZM «Aerovías Meridiano», ZK «Línea Cantábrica»); no se reproducen logotipos ni nombres reales.
3. Los bloques de la demo son CK-A = 796–799 (cara oeste de R3, compartido por los vuelos ZM 2041 y ZM 2043) y CK-B = 840–843 (cara oeste de R4); el puesto individual de la tarea de ejemplo es el 785.
4. Pendientes para el equipo: abrir F1, F2 y F7 y transcribir los rótulos legibles; decidir si se solicita a Aena el plano de planta 2; preferir CC BY / CC BY-SA / CC0 (no F8) si alguna foto se cita en la memoria.
