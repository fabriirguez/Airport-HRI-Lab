# Translation brief: Spanish → English (phase E, decision of Fabricio, 2026-12-12)

The repository Airport HRI Lab (an academic HRI simulator: passenger–service robot interaction in Madrid-Barajas T4, Terminal 4, check-in area) becomes English. The Spanish originals are already preserved in `docs/history/es/<same path>`: **do not touch that folder**.

## What you do
Translate the assigned Markdown files **in place** into clear, precise, professional technical English (American spelling). Faithful translation: same content, same structure, nothing added, nothing removed, nothing summarized, no "improvements" of the content. If the original is wrong, translate it as it is (it is a historical record).

## What never changes (the checker enforces it)
- **Structure.** Same headings (same count, order and level), same lists (same number of items), same tables (same rows and columns), same fenced code blocks.
- **Link and image targets** (the path inside `(...)`, including `#anchors`, which are remapped later by a script). Translate only the visible link text.
- **Inline code spans** between backticks: identifiers, commands, paths, event names, UI strings in backticks. Never translate or edit anything inside backticks.
- **Fenced code blocks:** keep them verbatim, except Spanish comments in shell snippets (`# …`), which you translate. **Mermaid blocks (` ```mermaid `) in docs/ARCHITECTURE.md are NOT translated** (they are re-embedded from source files).
- **IDs and versions:** D-005, C01…C10, R1…R15, F01…F29, R01…R04, S-02, T-12, A-05, M-7, F1-4, ROB-001, T4-004, ARQ-05, OBS-1, T4-OBS-3, commit hashes, tags, dates (ISO stays ISO; «12 de diciembre de 2026» → «12 December 2026»).
- **File names**: never rename files.
- **HTML comments** like `<!-- ARQ-05 -->` stay as they are.

## Numbers
Use English notation: decimal point (`0,5 m` → `0.5 m`), thousands with a comma (`94 308` → `94,308`). Keep units and values exactly.

## Spanish text that STAYS Spanish
- **UI strings of the simulator** (the frozen app is in Spanish): keep them in «…» exactly as written, and add the English gloss in parentheses the FIRST time each appears in a document: «Pedir ayuda» ("Ask for help"), «Guíame» ("Guide me"), «Detener» ("Stop"), «Reanudar» ("Resume"), «Cambiar» ("Change"), «Cambiar destino» ("Change destination"), «Elegir otro mostrador» ("Choose another counter"), «Empezar» ("Start"), «Marcar ayuda» ("Mark help"), «Marcar abandono» ("Mark abandonment"), «Reiniciar intento» ("Restart attempt"), «Te espero aquí» ("I'll wait for you here"), «Pantalla del robot» ("Robot screen"), «Tarea finalizada» ("Task finished"). Other UI texts in «…»: keep + gloss.
- **Titles of cited works and literal quotations** from sources stay in their original language (add a translation in brackets only if the original document already explains it).
- Robot design names «Compañero» and «Faro» stay (proper names).
- Spanish names of files, folders, URL parameters and JSON values stay.

## Glossary (use consistently)
supuesto de simulación → simulation assumption (SUPUESTO DE SIMULACIÓN → SIMULATION ASSUMPTION) · intento → attempt · sesión → session · pasajero → passenger · participante → participant · investigador → researcher · moderador → moderator · operador → operator · panel del pasajero → passenger panel · pantalla del robot → robot screen · tarjeta de tarea → task card · mostrador → counter · facturación → check-in · isla → island · cinta(s) de fila → queue belt(s) · fila (de cintas) → barrier row · poste → post · quiosco → kiosk · vidrio → glass · paño → pane · montante → mullion · cubierta → roof · pilar → pillar · banderín → pennant · asidero → grip · mástil → mast · arco de llegada → arrival arc · zona de espera → wait zone · permanencia → dwell · desenlace → outcome · seguimiento adaptativo → adaptive following · guiado fijo → fixed guiding · colisiones activadas/desactivadas → collisions on/off · Mago de Oz → Wizard of Oz · lámina → sheet · plano (dibujo) → drawing · planta (vista) → plan (plan view) · alzado → elevation · sección → section · cota → dimension · cajetín → title block · escala gráfica → scale bar · despiece → exploded view · maqueta → model · fase → phase · bloque → block · informe → report · decisión → decision · estado de una decisión: propuesta → proposed, aceptada → accepted, abierta → open, registro → record, aplicada → applied · pendiente → pending · cubierto (cobertura) → covered · no aplica → not applicable · memoria (académica) → academic report · trabajo final de la asignatura → final project of the course · ficha (de técnica) → technique sheet · caso → case · técnica → technique · fuente → source · registro de fuentes → source register · verificada/secundaria/pendiente → verified/secondary/pending · Implementado → Implemented · Parcial → Partial · Pospuesto → Postponed · Fuera del simulador → Outside the simulator · Sin funciones específicas → No specific functions · revisión humana → human review · auditoría → audit · validación → validation · regresión → regression · manifiesto → manifest · determinismo → determinism · release privada → private release.

Case names: C01 Evaluación heurística → Heuristic evaluation · C02 Recorrido cognitivo → Cognitive walkthrough · C03 Inspección de estándares → Standards inspection · C04 Entrevista → Interview · C05 Cuestionarios (SUS) → Questionnaires (SUS) · C06 Test con medidas de rendimiento → Performance test · C07 Pensamiento en voz alta → Think-aloud · C08 Co-descubrimiento → Co-discovery · C09 Mago de Oz → Wizard of Oz · C10 Test retrospectivo → Retrospective test.

Fixed phrases some tools look for (use EXACTLY): «Estado al cierre» → "Status at closure" · «**Parcial**» → "**Partial**" · «Fuera del simulador» → "Outside the simulator" · «Sin funciones específicas para parejas» → "No specific functions for pairs" · «### 5.1 Especificación inicial» → "### 5.1 Initial specification" · «### 5.2 Implementación efectiva» → "### 5.2 Effective implementation" · «**ARQ-OBS-1 · …»: keep the prefix `**ARQ-OBS-1` and every table row of that section with its first two cells unchanged, including the marker `(C09)`.

## Check your work
Run, from `/Users/fabriirguez/Projects/Airport-HRI-Lab-publish`:
`node --no-warnings tools/docs/i18n/check-translation.ts <your files>`
Every file must print `OK` (no structural failure; at most 3 Spanish function words left outside «…» and code). Review the "numbers to review" list: it must be empty or explained only by number notation you can justify. Fix and re-run until OK.

## Rules
- Edit ONLY your assigned files. Never touch `docs/history/`, `src/`, `tests/`, other documents or any tool.
- Do not run git commands that change state (no add, commit, checkout, stash, reset) and do not run generators.
- Final report (≤ 200 words): files done, checker result per file, and any judgment call worth reviewing (ambiguous terms, quotes left in Spanish).
