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
`{capitulo}-{tema}-{nn}.{ext}`, en minúsculas, sin espacios ni tildes.
```
01-lobesia-01.jpg
01-lobesia-02.jpg
02-barreras-01.jpg
02-barreras-video-01.mp4
```
El orden (`nn`) define el orden en la variante de medios (el `01` es siempre la imagen principal).

## Optimización: `node scripts/optimizar-medios.mjs`
Lee `RUTA_ORIGINALES` y escribe en `public/media/`:

**Imágenes**
- Anchos: 480, 828 y 1080 px. Formatos: AVIF (calidad 55), WebP (calidad 72) y JPG (calidad 78, progresivo) de respaldo.
- Recorte a la proporción que pide `contenido.json` (4:5, 1:1 o 3:4), centrado o con el foco indicado.
- Además, un placeholder borroso de 24 px en base64 dentro de `public/media/manifest.json`, para el blur-up.
- Se eliminan los metadatos EXIF.

**Video**
- MP4 H.264 (CRF 27, `-preset veryfast`, `-movflags +faststart`) y WebM VP9, en 720 × 900 (4:5), a 30 fps y sin audio.
- 8 segundos como máximo. Además, un poster (el primer frame en AVIF y JPG).

## Presupuestos de peso
| Elemento | Máximo |
|---|---|
| Imagen principal (828 px, AVIF) | 150 KB |
| Imagen secundaria o de galería | 80 KB |
| Video por clip | 2,5 MB |
| Carga inicial (HTML, CSS, JS, fuentes y portada) | 1 MB |

## Carga
- Las imágenes de la portada se cargan con `fetchpriority="high"` y sin lazy loading.
- El resto lleva `decoding="async"` y se carga por vecindad: al entrar a un capítulo, se precargan los medios del siguiente y del anterior.
- Se usa siempre `<picture>` con AVIF → WebP → JPG, `width` y `height` explícitos (sin CLS) y `alt` descriptivo (sale de `contenido.json`).
- Los videos van con `muted playsinline loop preload="none"` y poster. Se reproducen solo cuando están en pantalla y se pausan al salir.
