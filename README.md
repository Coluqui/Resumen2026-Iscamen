# Resumen ISCAMEN 2026

Landing mobile first que resume el año de ISCAMEN, con paneles horizontales, descubrimiento por tap y parallax horizontal.

## Qué hay en esta carpeta
```
CLAUDE.md                  reglas para Claude Code (las lee solo al abrir el proyecto)
docs/PRD.md                definición del producto
docs/DATOS-2026.md         datos del año: fuente de verdad de las cifras
docs/PROMPTS.md            prompts por etapa, con roles, revisiones y correcciones
design-system/             fundamentos, íconos, tono, composición, motion, medios, onboarding y tokens.css
contenido/contenido.json   todos los textos, cifras y medios (se editan acá, no en el código)
.claude/skills/            las 12 skills del stack, ya instaladas, más la del proyecto
skills-lock.json           versiones exactas de cada skill
scripts/instalar-skills.mjs   solo para actualizar las skills
scripts/optimizar-medios.mjs  optimiza las fotos y los videos de la carpeta local
public/media/              acá se generan los medios optimizados
.env.example               ruta a la carpeta local de originales
```

## Cómo arrancar
1. Descomprimí esta carpeta donde vayas a tener el proyecto y abrila con Claude Code.
2. Copiá `.env.example` como `.env` y poné la ruta real de la carpeta de fotos.
3. Las skills ya vienen en `.claude/skills/`: no hay que instalar nada. Si Claude Code estaba abierto, reinicialo.
4. Seguí `docs/PROMPTS.md` en orden: Prompt de sesión → Tarea 0 → Revisión 0 → Tarea C (contenido) → Revisión C → Tarea 1 → …

Para comprobar que las skills cargaron, escribí `/skills` en Claude Code: tienen que aparecer las 13 (las 12 del stack más `resumen-iscamen`).

## Ramas
- `main`: la versión estable, la que se publica. No se trabaja directo acá.
- `desarrollo`: donde se juntan y se prueban los cambios.
- Una rama por cambio, que sale de `desarrollo` (por ejemplo, `cambio/textos-cierre`). Cuando está aprobado se une a `desarrollo`, y de ahí a `main`.

## Publicar
`npm run build` deja en `dist/` todo lo que va al servidor. Funciona en la raíz de un dominio o en una carpeta. Con el dominio definitivo, completar antes `meta.sitio` en `contenido.json`.

## Medios
- Los nombres de los archivos de la carpeta local tienen que coincidir con los de `contenido.json` (por ejemplo, `01-lobesia-01.jpg`).
- Para generarlos optimizados, corré `node scripts/optimizar-medios.mjs`. Los originales no se tocan.
