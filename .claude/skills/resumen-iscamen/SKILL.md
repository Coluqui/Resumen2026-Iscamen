---
name: resumen-iscamen
description: Sistema de diseño, motion y reglas del Resumen ISCAMEN 2026 (landing mobile first de paneles horizontales, con descubrimiento por tap y parallax horizontal). Usar al diseñar, programar, animar u optimizar medios de esta landing.
---

# Resumen ISCAMEN 2026

Esta skill es la que manda en el proyecto. Las reglas completas están en el repo:

1. `CLAUDE.md`: reglas para trabajar y checklist.
2. `docs/PRD.md`: qué es el producto y para qué.
3. `design-system/`: fundamentos, iconografía, tono, composición, motion, medios, onboarding y `tokens.css`.
4. `contenido/contenido.json`: todo el texto, las cifras y los medios.

Antes de cualquier tarea, leé `CLAUDE.md` y el archivo del design system que corresponda.

## Stack de skills (ya instalado en `.claude/skills/`)
| Momento | Skill |
|---|---|
| Maquetar o diseñar | `frontend-design`, después `impeccable` |
| Navegación, parallax, morph y coreografías | `gsap-core`, `gsap-timeline`, `gsap-plugins`, `gsap-performance` |
| Microinteracciones | `animate` |
| Revisar el motion | `review-animations` |
| Auditoría final | `improve-animations` + `web-design-guidelines` |
| Imágenes y video | `image-optimization`, `ffmpeg` |

Todas trabajan **dentro** del sistema ISCAMEN, nunca por encima de él. Si alguna contradice el design system, gana el design system.

Para actualizarlas: `node scripts/instalar-skills.mjs`.
