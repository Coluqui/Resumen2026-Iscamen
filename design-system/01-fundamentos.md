# 01. Fundamentos

## Color
| Token | HEX | Uso |
|---|---|---|
| `--c-verde` | #0E6A3A | La mancha principal, cifras y énfasis |
| `--c-verde-claro` | #8BBF45 | Acentos, chips, conectores e indicador de progreso. Y una sola palabra del título en la portada y en el cierre. Nunca texto chico sobre blanco |
| `--c-negro` | #1E1E1E | Títulos, cuerpo, contornos e íconos |
| `--c-error` | #C62828 | Excepción: solo la respuesta incorrecta del juego de opciones, con texto blanco (pedido de Franco, 23/12/2026) |
| `--c-blanco` | #FFFFFF | **Fondo, siempre** |

- El color **nunca va plano**: lleva punteado, sombra desplazada (4–6 px) y granulado suave.
- **Prohibido:** pantalla dividida, color a pantalla completa y fondo granulado invasivo. Única excepción: la intro, en verde pleno mientras se ve el logo (pedido de Franco, 28/12/2026; ver `05-motion.md` §10).
- Los colores del Gobierno de Mendoza (azul, celeste y dorado) solo aparecen dentro de su logo.

## La mancha
Es el recurso protagonista. Una forma orgánica de color que vive detrás del contenido.
- Se dibuja como un **SVG `<path>`** con relleno de color, un patrón de puntos (`<pattern>`), sombra desplazada y granulado (filtro `feTurbulence` aplicado una sola vez y estático).
- Hay **una mancha por capítulo**, con una forma propia (de 4 a 6 variantes definidas en `src/manchas.ts`). Entre capítulos, una se transforma en la siguiente.
- También puede tomar la forma de círculos o formas irregulares. Nunca encierra todo en un único círculo.
- Ocupa entre el 60 % y el 110 % del ancho de la pantalla y puede salirse del borde.

## Tipografía
| Rol | Token | Fuente / peso | Tamaño / interlineado |
|---|---|---|---|
| Cifra héroe | `--t-cifra` | Bebas Neue | `clamp(88px, 30vw, 160px)` / 0.85 |
| Título protagonista | `--t-titulo-xl` | Bebas Neue | se calcula para llenar la columna maestra |
| Título secundario | `--t-titulo` | Bebas Neue | se calcula según la protagonista |
| Rótulo de capítulo | `--t-rotulo` | Bebas Neue | 18 px, tracking +0.08em, mayúsculas |
| Conector ("DE", "Y") | `--t-conector` | Bebas Neue | 28 px, verde claro, filete arriba |
| Bajada | `--t-bajada` | Rubik Medium | 18 / 26 |
| Antetítulo de la portada | `--t-bajada` | Rubik Light | 18 / 26 (solo ahí) |
| Cuerpo | `--t-cuerpo` | Rubik Regular | 15 / 22 (piso) |
| Fuente del dato / epígrafe | `--t-nota` | Rubik Regular | 14 / 20 (única excepción) |

- **Bebas Neue** reemplaza a Bebas Pro por decisión de Franco Colucci (22/12/2026). Es de uso libre y tiene un solo peso: la jerarquía de los títulos la dan el tamaño y el color.
- Para resaltar en el cuerpo, se pasa a Rubik SemiBold o Bold.
- **Texto en negativo** (blanco sobre la mancha): un peso más.
- Las cifras van con `font-variant-numeric: tabular-nums` y punto de miles (130.000).

## Cuadro invisible
1. Se elige la palabra protagonista según el mensaje.
2. La protagonista ocupa **el ancho completo de la columna maestra** (ver `04-composicion.md`).
3. Cada una de las otras líneas se escala para ocupar ese mismo ancho.
4. El tamaño se calcula con JS después de `document.fonts.ready` y se recalcula en `resize` (con debounce).
5. El interlineado es parejo: la caja mide la altura de mayúscula y hay 0,08 em de separación. Si una tilde, una Ñ o la cola de una Q tocaría otra línea, la separación crece lo justo (0,05 em de aire) y en todas las líneas del título por igual.

## Espaciado
Escala de 4/8: `--s-1` 4 · `--s-2` 8 · `--s-3` 12 · `--s-4` 16 · `--s-5` 24 · `--s-6` 32 · `--s-7` 48 · `--s-8` 64 · `--s-9` 96 · `--s-10` 128.

## Grilla (mobile, referencia de 390 px)
- 4 columnas, margen lateral de 24 px y medianil de 12 px.
- En escritorio, el contenido queda centrado con un máximo de 480 px de ancho, sobre fondo blanco.
- Zonas seguras: `env(safe-area-inset-*)`.
