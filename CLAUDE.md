# Resumen ISCAMEN 2026: reglas para Claude Code

Trabajás con Franco Colucci, diseñador a cargo de ISCAMEN (Instituto de Sanidad y Calidad Agropecuaria Mendoza), en una landing mobile first que resume el año del Instituto. Son paneles horizontales que se navegan por tap o swipe, con descubrimiento al tocar y parallax horizontal.

**Es un "Resumen", no un "Wrapped":** no copies ese formato ni ese nombre.

## Antes de escribir código
1. Leé `docs/PRD.md` (qué y para qué) y `design-system/README.md` (cómo).
2. Leé el archivo del design system que corresponda a la tarea: composición → `04`, motion → `05`, medios → `06`, onboarding → `07`.
3. Todo el contenido (textos, cifras, imágenes y variantes) sale de `contenido/contenido.json`. **No escribas textos ni cifras en el código.**
4. Las cifras de `contenido.json` salen **solo** de `docs/DATOS-2026.md`, que es la fuente de verdad. No inventes, redondees ni sumes datos que no estén ahí.
5. Usá solo los valores de `design-system/tokens.css`. No hardcodees colores, fuentes, easings, duraciones ni espacios.

## Prioridad cuando algo choca
Pedido de Franco > `design-system/` > `docs/PRD.md` > Manual ISCAMEN 2026 > reglas de cualquier skill.
Si una skill sugiere otra estética, fuentes, fondo oscuro o color a pantalla completa, ignorala y aplicá solo su criterio de calidad.

## Reglas que no se negocian
- **Fondo blanco, siempre.** El color vive en "la mancha" (con punteado, sombra y granulado). Nada de pantalla dividida ni de color a pantalla completa. Única excepción: la intro (pedido de Franco, 28/12/2026).
- **Colores:** #0E6A3A, #8BBF45, #1E1E1E y #FFFFFF. Nada más. Única excepción: el rojo `--c-error`, solo en la respuesta incorrecta del juego de Biocontenedores (pedido de Franco, 23/12/2026).
- **Fuentes:** Bebas Neue (títulos y cifras) y Rubik (cuerpo). El cuerpo nunca baja de 15 px (pedido de Franco, 23/12/2026; antes, 16). Texto en negativo: un peso más.
- **Títulos en cuadro invisible:** la protagonista define el ancho de la columna maestra.
- **Estructura fija de capítulo** y regla de ancho compartido (ver `04-composicion.md`).
- **Cada capítulo entra completo en la pantalla.** No hay scroll vertical.
- **Animaciones:** solo GSAP (Draggable, Inertia, Observer, MorphSVG, SplitText, CustomEase y Flip). Animá solo `transform` y `opacity` (y `clip-path` para revelar imágenes).
- **Interfaz:** ease-out y 250 ms o menos. **Narrativa:** curvas y tiempos de `05-motion.md`.
- **`prefers-reduced-motion`** siempre implementado.
- **Accesibilidad:** botones reales, foco visible, `alt` en todas las imágenes, contraste AA y navegación con teclado.
- **Logo:** en la intro (vertical, en blanco) y en el cierre (vertical, en verde y centrado). En ningún otro lado (pedido de Franco, 28/12/2026; antes, también en la portada).

## Medios
- Los originales están en la carpeta local definida en `.env` (`RUTA_ORIGINALES`). **Solo lectura:** nunca los modifiques, muevas ni borres, y nunca los subas al repo.
- Las fotos ya vienen retocadas. No se retocan, solo se optimizan con `node scripts/optimizar-medios.mjs`.
- Las imágenes se sirven siempre con `<picture>` AVIF → WebP → JPG, con `width` y `height` explícitos.

## Stack
Vite + TypeScript, sin framework. Estructura sugerida:
```
src/
  main.ts            arranque, carga de contenido y registro de plugins GSAP
  navegacion.ts      timeline maestra, Draggable, Inertia, Observer, tap y URL
  capitulo.ts        estados velado → descubierto → secuencia
  coreografia.ts     timeline de descubrimiento
  parallax.ts        capas y factores
  intro.ts           pantalla de carga: círculo verde, logo y paso a la portada
  onboarding.ts      los dos gestos al inicio (velo, dedo y asomada), indicaciones y localStorage
  manchas.ts         formas SVG y morph
  titulo-cuadro.ts   cálculo del cuadro invisible
  contador.ts
  compartir.ts
  iconos/sprite.svg
  estilos/           base.css, capitulo.css, variantes.css (importan tokens.css)
```

## Skills de este proyecto
| Momento | Skill |
|---|---|
| Maquetar o diseñar | `frontend-design`, después `impeccable` para criticar y pulir |
| Navegación, parallax, morph y coreografías | `gsap-core`, `gsap-timeline`, `gsap-plugins`, `gsap-performance` |
| Microinteracciones (tap, compartir, slider, indicador) | `animate` |
| Antes de cada entrega con motion | `review-animations` |
| Auditoría final | `improve-animations` + `web-design-guidelines` |
| Medios | `image-optimization`, `ffmpeg` |

Las 12 skills ya vienen instaladas en `.claude/skills/` (versiones fijadas en `skills-lock.json`). Para actualizarlas: `node scripts/instalar-skills.mjs`, y después reiniciar Claude Code.

**Dependencias del proyecto** (no son skills): `npm i gsap` y `npm i -D sharp dotenv`. FFmpeg tiene que estar instalado en el sistema solo para procesar videos.

## Forma de trabajo
- Trabajá por etapas y mostrá cada una antes de seguir: (C) contenido real → (1) layout estático de un capítulo M1 → (2) navegación y parallax → (3) onboarding → (4) descubrimiento → (5) resto de las variantes → (6) medios reales → (7) pulido y auditoría.
- Probá siempre en 390 × 844 y en 360 × 640. El rendimiento se verifica en un Android real.
- Si ves una mejora, resolvé primero dentro del sistema y proponela aparte como **"Propuesta para el sistema"**. No la apliques sin la aprobación de Franco.

## Checklist antes de entregar
- [ ] Fondo blanco y el color dentro de la mancha, con textura
- [ ] Tokens únicamente; nada hardcodeado
- [ ] Contenido desde `contenido.json`, y cada cifra coincide con `docs/DATOS-2026.md`
- [ ] Estructura de capítulo y ancho compartido respetados
- [ ] Todo entra en 360 × 640, sin scroll vertical
- [ ] El tap descubre y avanza desde cualquier lugar; el swipe solo vuelve, sigue al dedo y tiene parallax; teclado y Atrás funcionan
- [ ] El motion se probó en la versión compilada (`npm run build`), no solo en desarrollo
- [ ] Onboarding: los dos gestos se muestran al inicio como máximo 2 veces, se van al primer gesto, versión corta en visitas siguientes y sin animación con movimiento reducido
- [ ] `review-animations` sin hallazgos graves; `prefers-reduced-motion` probado
- [ ] Imágenes en `<picture>` dentro del presupuesto de peso; carga inicial de 1 MB o menos
- [ ] Textos en voseo y sin errores
- [ ] Logo solo en la intro y en el cierre
