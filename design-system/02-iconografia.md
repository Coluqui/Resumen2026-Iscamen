# 02. Iconografía

## Construcción
- **Grilla:** 48 × 48, área viva de 40 px.
- **Trazo:** 2,5 px, con extremos y uniones redondeados y radio 2 en las esquinas.
- **Capas** (grupos SVG con clase):
  - `.ic-contorno`: negro, con `stroke="currentColor"`.
  - `.ic-mancha`: forma de color (verde o verde claro) con punteado, desplazada 3 px abajo y a la derecha, detrás del contorno.
  - `.ic-puntos`: 2–3 puntos satélite y un anillo chico, como en los íconos del manual.

## Tamaños
| Tamaño | Uso | Capas |
|---|---|---|
| 24 px | Interfaz: compartir, más información, cerrar, flechas, sonido | Solo contorno |
| 48 px | Junto a cifras y rótulos | Las tres capas |
| 96 px | Ilustrativo, dentro de un capítulo | Las tres capas |

**Negativo:** contorno blanco sobre la mancha verde.

## Set inicial
plaga · polilla (Lobesia) · mosca de los frutos · hoja de vid · fruto · trampa · lupa · camión · barrera sanitaria · laboratorio · dron · envase vacío · persona técnica · capacitación · mapa de Mendoza · calendario · compartir · flecha · **gesto deslizar** (dedo con estela punteada) · **gesto tocar** (dedo con círculo de toque)

Los dos íconos de gesto son para el onboarding: van en 48 px, con la estela o el círculo como capas aparte para animarlas.

## Entrega en código
- Sprite en `src/iconos/sprite.svg` con `<symbol id="ic-nombre">`, y se usa con `<svg><use href="#ic-nombre"/></svg>`.
- Las capas quedan separadas para animarlas en el descubrimiento: el contorno se dibuja con `stroke-dashoffset` en 300 ms, la mancha aparece con un pop (de 0.92 a 1) en 200 ms y los puntos entran con stagger de 60 ms.
- Los íconos decorativos llevan `aria-hidden="true"`.

Los íconos de `src/iconos/sprite.svg` son los definitivos (aprobados por Franco Colucci el 22/12/2026). Si se suma uno, va con esta misma grilla.
