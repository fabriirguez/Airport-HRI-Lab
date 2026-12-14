# Adenda a la Fase 0 — Integración documental y propuesta de modelado v0.2

Fecha: 2026-12-01 · Estado: entregado a Work para auditoría · Iteración limitada a documentación (sin geometría, sin instalación de herramientas, sin Fase 1).

## 1. Qué se ha incorporado
- Los cuatro originales académicos y el maestro v1 en `docs/academic/` (conservados sin cambios; el Excel además exportado a Markdown de solo lectura).
- `docs/TRACEABILITY.md`: casos C01–C10 ↔ técnicas ↔ R1–R15 ↔ criterios del roadmap ↔ fases; funciones pospuestas; correspondencia IDs académicos ↔ técnicos.
- `docs/ROADMAP.md` v0.2: Fase 1 = misión funcional A/B en P2 (C02, C06, C04), con prueba decisiva y cuatro desenlaces; Fases 2–3 = apoyos a C01/C03/C07/C08 y C09/C10; patrulla y sala de control pospuestas (Fase 4 opcional).
- `docs/research/MODELING_PIPELINE_PROPOSAL.md` v0.2 con los cinco ajustes de Work.
- Fuentes nuevas verificadas: **S-01** comunicado original de IIAC (URL, adjuntos, foto oficial del robot guía/patrulla), **S-10** presentación de Seo (IIAC) con diapositivas 11–12, **T-12** catálogo Aena/Exterior Plus p. 14. S-11 (ZDNet) registrada como pendiente.
- `ROBOT_SPECIFICATION.md` §2b ampliado con la foto oficial; `CLAUDE.md` con los roles del maestro; `PROJECT_SCOPE.md` v0.2; D-013 revisada, D-014 (escenario aprobado), D-015 (material de terceros, abierta), D-016 (contrato del intento).

## 2. Hallazgos que Work debe conocer
1. El "plano de facturación P2 alojado por Aena" es la página 14 de un **catálogo comercial de soportes publicitarios** (Exterior Plus) alojado en aena.es. Sirve para la posición relativa (islas, seguridad, accesos), **no** como plano de orientación ni fuente de cotas, y no es distribuible.
2. El comunicado original de Incheon está localizado y verificado; su adjunto 1 es la misma fotografía que publicó Hankyung. Permite morfología, no dimensiones.
3. Las tres fotos de prensa ya están en el historial de git (commit ebc55b5). Opciones en `assets/MANIFEST.md`; decisión D-015 pendiente de Fabricio. Todo material nuevo de terceros está en `assets/reference-private/` (ignorado).
4. El artículo de ZDNet Korea (R04/S-11) no se ha verificado sobre el texto; no se usa como fuente de fabricante.

## 3. Verificaciones ejecutadas
- Descarga y análisis del PDF de Aena (103 páginas, p. 14 identificada y renderizada), del PDF de IIAC (34 páginas, diapositivas 11–12 = pp. 20–21) y del adjunto 1 del comunicado (JPEG 6000×4002, hash distinto al de Hankyung solo por recompresión).
- Comprobación de que `assets/reference-private/` queda ignorado y de que los documentos patched contienen los nuevos IDs.

## 4. Pendiente de decisión (Fabricio / Work)
- Autorizar D-013 v0.2 y el inicio de la Fase 1.
- D-015 (historial git).
- D-007: texto libre del operador WoZ (sigue abierto).
- Fecha, duración y proyector de la defensa (afecta a resoluciones del benchmark).
