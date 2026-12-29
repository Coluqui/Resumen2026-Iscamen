# 06. Medios: imágenes y video

## Dónde están los originales
Los originales están en **una carpeta local de la PC de Franco, fuera del repo**. La ruta se define en `.env`:
```
RUTA_ORIGINALES=C:/Users/Franco/Documents/ISCAMEN/Resumen 2026/medios
```
(Es un ejemplo: poné la ruta real. En Windows, usá barras `/`.)

- Code **lee** esa carpeta, pero **nunca la modifica, mueve ni borra**.
- Los originales **no se suben al repo**.
- Las fotos llegan **ya tratadas** en Photoshop (estilo grabado con desaturación mínima). Acá no se retocan, solo se optimizan.

## Nombres de archivo
Los originales conservan el nombre que tienen en la carpeta (por ejemplo, `Lobesia 2.jpg`), y así se anotan en `contenido.json`. El script arma el nombre de salida, en minúsculas, sin espacios ni tildes: `{numero}-{id}-{nn}` (por ejemplo, `01-lobesia-01-828.avif`).

El orden en `medios` define el orden en la variante (la primera es siempre la imagen principal), aunque no coincida con el número del original.

## Optimización: `node scripts/optimizar-medios.mjs`
Lee `RUTA_ORIGINALES` y escribe en `public/media/`:

**Imágenes**
- Anchos: 480, 828 y 1080 px, sin agrandar nunca: si el original da menos, el mayor es el del recorte. Formatos: AVIF (calidad 55, o menos solo si la foto se pasa de peso), WebP (calidad 72) y JPG (calidad 78, progresivo) de respaldo.
- Recorte a la proporción que pide `contenido.json` (4:5, 1:1, 3:4 o 3:2), centrado o con el foco indicado: una palabra ("centro", "arriba"…) o un punto `[x, y]` de 0 a 1. La principal y las tarjetas suman el ancho que recorre el parallax.
- Además, un placeholder borroso de 24 px en base64 dentro de `contenido/medios.json`, junto con las medidas,, para el blur-up.
- En una secuencia (M4), todas las fotos llevan el mismo `ratio`: comparten el marco.
- Dos excepciones por foto: `"completa": true` la muestra entera, sin recortar ni parallax interno (Lobesia 3, para que se vean las cabezas; Cannabis 1, para no cortar a nadie; la nota de prensa de Bioplanta y el afiche de Huerto), y `"recorte": [x, y, ancho, alto]`, de 0 a 1, usa solo esa parte (Crisopas 2, sin menores).
- Se eliminan los metadatos EXIF.
- Si cambia un foco o un ratio, hay que correrlo con `--forzar`: vacía `public/media/` y rehace todo.

**Video**
- MP4 H.264 con `+faststart`, 960 px de ancho, 24 fps y sin audio. Hace de gif, con mucho menos peso.
- `"tramo": [desde, hasta]`, en segundos, elige la parte que se muestra. Va de ida y vuelta, así el loop no tiene corte. 6 segundos como máximo.
- El primer cuadro se optimiza como una foto más (AVIF, WebP y JPG) y queda debajo del video.
- Necesita FFmpeg: el del sistema, o la ruta que diga `FFMPEG` en `.env`.

## Presupuestos de peso
| Elemento | Máximo |
|---|---|
| Imagen principal (828 px, AVIF) | 150 KB |
| Imagen secundaria o de galería | 80 KB |
| Video por clip | 2,5 MB |
| Carga inicial (HTML, CSS, JS, fuentes y portada) | 1 MB |

## Carga
- Las imágenes de la portada se cargan con `fetchpriority="high"` y sin lazy loading.
- El resto lleva `decoding="async"` y se carga por vecindad: al entrar a un capítulo se cargan sus fotos y, cuando están, las del siguiente y el anterior. Las que no se muestran (secundarias ocultas en pantallas bajas) no se bajan.
- Se usa siempre `<picture>` con AVIF → WebP → JPG, `width` y `height` explícitos (sin CLS) y `alt` descriptivo (sale de `contenido.json`).
- Los videos van con `muted playsinline loop preload="none"`, sobre su primer cuadro. Se reproducen solo cuando están en pantalla y se pausan al salir.
