# 05. Motion: descubrimiento con parallax horizontal

**Idea:** el usuario no "mira" el resumen, lo **descubre**. Los capítulos están uno al lado del otro, como paneles horizontales. Cada uno llega velado; al tocar, todo aparece de forma fluida y en orden de lectura. Al pasar de un capítulo a otro, las capas se mueven a distinta velocidad: eso es el **parallax horizontal**.

Un solo protagonista por momento. Nunca se anima nada sin motivo.

## 1. Navegación
| Gesto | Capítulo velado | Capítulo descubierto |
|---|---|---|
| **Tap** en cualquier lugar (o en el disparador) | Lo descubre | Avanza, desde cualquier lado de la pantalla |
| **Swipe horizontal** | Solo vuelve. Hacia adelante resiste y regresa | igual |
| **Teclado** (escritorio) | Enter, espacio o →: descubre · ←: vuelve | →: avanza · ←: vuelve |
| **Rueda o trackpad** (escritorio) | Solo vuelve (GSAP Observer), un capítulo por gesto | igual |

- **Un tap es un tap:** el dedo se puede correr hasta 10 px. El slider, Compartir y los enlaces hacen lo suyo y no avanzan. (Tap para avanzar y swipe para volver: pedido de Franco del 22/12/2026.)
- **Las flechas de pantalla y → hacen lo mismo que el tap:** primero descubren y después avanzan. Si pasaran de largo, las fotos no se verían nunca.
- **Interrumpible:** un tap durante una coreografía la completa al instante (`tl.progress(1)`). Un swipe durante una transición la redirige. Nunca se bloquea el input.
- **No hay scroll vertical.** Cada capítulo entra completo en `100svh`.
- **Estado en la URL** (`#capitulo-3`): al recargar o compartir se abre en ese capítulo, y el botón Atrás del navegador vuelve al capítulo anterior.
- En los bordes (portada y cierre), el arrastre resiste con un rebote.

## 2. Estados de un capítulo
| Estado | Qué se ve |
|---|---|
| **Velado** | La mancha (chica), el rótulo y el disparador. El resto queda oculto, pero reserva su lugar (sin saltos de layout) |
| **Descubierto** | Todo el contenido |
| **Secuencia** (solo M4) | Descubierto, con imágenes pendientes: cada tap revela la siguiente imagen, antes de avanzar de capítulo |

El descubrimiento ocurre una sola vez. Si el usuario vuelve a un capítulo, este ya está descubierto.

**Indicación de tap:** "Tocá para descubrir" aparece solo en el capítulo 1 y se va después del primer uso.

## 3. Coreografía del descubrimiento (timeline GSAP, ~1,4 s en total)
| t (ms) | Elemento | Animación | Curva |
|---|---|---|---|
| 0 | Disparador | Sube y queda arriba como antetítulo (Flip). En pantallas bajas se funde en 150 ms (ver `04-composicion.md`) | `iscaOut` |
| 0 | Mancha | Crece y se transforma (MorphSVG) hasta su forma final, 700 ms | `iscaInOut` |
| 150 | Título: protagonista | Entra primero, 400 ms | `iscaOut` |
| 250 | Título: resto | Una línea a la vez, con stagger de 80 ms | `iscaOut` |
| 450 | Cifra | Contador de 0 al valor final en 1.200 ms | `iscaOut` |
| 600 | Bajada | Sube 12 px con opacidad, 400 ms | `iscaOut` |
| 750 | Imagen principal | Se revela con una máscara (`clip-path`) que se abre desde la forma de la mancha, 600 ms; la foto escala de 1.08 a 1 | `iscaOut` |
| 900 | Imágenes secundarias | Igual, con stagger de 120 ms | `iscaOut` |
| 1100 | Nota e íconos | El contorno se dibuja y los puntos entran | `iscaOut` |

Las entradas de texto e imagen llegan **desde la derecha** (desplazamiento x de 16–24 px), siguiendo la dirección de avance.

## 4. Parallax horizontal
La navegación es una **timeline maestra** cuya posición mapea el recorrido entre capítulos. El tap la anima hasta el capítulo siguiente, y el swipe para volver la controla directamente (Draggable sobre un proxy, con Inertia y snap a cada capítulo). Así, arrastrar y tocar producen exactamente el mismo movimiento.

Factores de velocidad respecto del desplazamiento del panel:
| Capa | Elemento | Factor | Efecto |
|---|---|---|---|
| 0, fondo | La mancha | 0,5× | Se queda atrás y "conecta" los capítulos |
| 1 | Foto dentro de su marco | 0,85× (la foto se desplaza ±8 % dentro del marco) | Efecto ventana |
| 1b | Imágenes secundarias | 1,15× | Se adelantan y dan profundidad |
| 2 | Texto | 1× | Va con el panel, para leerse cómodo |
| 3, acentos | Íconos y puntos | 1,3× | El primer plano más rápido |

- **Transición por tap:** 700 ms con `iscaInOut`.
- **Transición por swipe:** sigue al dedo 1:1; al soltar, Inertia completa con snap (la duración depende de la velocidad, entre 300 y 700 ms).
- **Umbral del swipe:** el 20 % del ancho o una velocidad mayor a 500 px/s.
- **Solo `transform` (x).** Cada capa con parallax lleva `will-change: transform` únicamente durante la transición.

## 5. Continuidad entre capítulos
- La mancha del capítulo N se transforma en la del capítulo N+1 durante la transición, con un morph ligado al progreso de la timeline maestra (también al arrastrar).
- La columna maestra alterna izquierda y derecha, y la mancha migra hacia el lado opuesto: sostiene el ritmo y la dirección.
- No hay cortes ni fundidos genéricos.

## 6. Curvas y duraciones (`tokens.css`)
| Token CSS | CustomEase en GSAP | Valor | Uso |
|---|---|---|---|
| `--ease-out` | `iscaOut` | `cubic-bezier(0.22, 1, 0.36, 1)` | Entradas y toda la interfaz |
| `--ease-in` | `iscaIn` | `cubic-bezier(0.64, 0, 0.78, 0)` | Solo salidas narrativas |
| `--ease-in-out` | `iscaInOut` | `cubic-bezier(0.65, 0, 0.35, 1)` | La mancha y la navegación por tap |
| `--d-micro` | — | 180 ms | Microinteracciones |
| `--d-entrada` | — | 400 ms | Textos y bloques |
| `--d-transicion` | — | 700 ms | La mancha y el cambio de capítulo |
| `--stagger` | — | 80 ms | Líneas y palabras |

Las duraciones se leen siempre con `leerDuracion()` de `src/tokens.ts`: el build acorta `700ms` a `.7s`, y leerlas sin mirar la unidad deja las animaciones en cero. Por eso, el motion se prueba también en la versión compilada.

## 7. Microinteracciones (criterio de Emil Kowalski)
| Elemento | Comportamiento |
|---|---|
| Feedback de tap | Un círculo verde claro muy sutil se expande desde el punto del toque (de 0.6 a 1, con opacidad de 0.25 a 0, en 300 ms). Así el usuario sabe que el tap se registró |
| Disparador del capítulo 1 | No se mueve. El tap lo enseña el velo, con el dedo que toca dos veces sobre la mancha (ver `07-onboarding.md`, paso 3) |
| Indicador de capítulos | Abajo, segmentos de 3 px: el activo en verde claro y el resto en negro al 15 %. Se actualiza en vivo durante el arrastre |
| Botones del cierre | Los colores se invierten al pasar el mouse (en `--d-micro`) y al presionar, con 0.97 (entra al instante, dura 220 ms como mínimo y se va en `--d-micro`), y el nombre aparece en `--d-micro` con el mouse o el foco |
| Botón Compartir | al compartir, el ícono confirma con un check que se dibuja en 250 ms |
| Slider "Adiviná" | Mientras se arrastra el slider, el swipe de capítulo se desactiva. Al soltar, una vibración de 8 ms (`navigator.vibrate`, solo Android) y se revela la cifra real con contador |
| Opciones (Biocontenedores) | Hay un solo intento. Al acertar, la elegida pasa a verde, las demás se funden (`--d-salida`) y a los 350 ms la placa se descubre sola. Si no era, la elegida pasa a rojo y se mueve 4 px a los costados (`--d-micro`), la correcta se marca en verde y a los 1,6 s la placa se descubre igual. En los dos casos, el número correcto viaja hasta el lugar de la cifra (`--d-transicion`, ease-in-out), mientras corre la coreografía de siempre. Un tap afuera hace latir las opciones una vez; el siguiente avanza: el juego nunca obliga |
| Hover | Solo dentro de `@media (hover: hover) and (pointer: fine)` |

Reglas: nunca animar desde `scale(0)` (salvo el círculo de la intro, §10), nada de ease-in en la interfaz y microinteracciones de 250 ms o menos.

## 8. Movimiento reducido (`prefers-reduced-motion: reduce`)
- Sin parallax ni morph. El cambio de capítulo es un fundido de 150 ms y los capítulos se muestran ya descubiertos (el tap solo navega). Los dos juegos siguen: la respuesta aparece de una (si no acertó, después de los 1,6 s para leer cuál era).
- Los contadores muestran la cifra final.
- Los videos se reemplazan por su poster.

## 9. Rendimiento
- Objetivo de 60 fps durante el arrastre en un Android de gama media. Probar en un dispositivo real.
- En el DOM se mantienen montados solo el capítulo actual y sus dos vecinos; el resto queda con `content-visibility: hidden`.
- Los filtros SVG (granulado) son estáticos y nunca se animan.
- El contenedor de capítulos usa `touch-action: none` y los gestos los maneja GSAP. Excepción: el slider usa su propio `touch-action`.

## 10. Intro: la pantalla de carga (pedido de Franco, 28/12/2026)
Sale cada vez que se entra por la portada. Un enlace directo a un capítulo va sin intro.

| t (ms) | Qué pasa |
|---|---|
| 0 | El verde se completa desde el centro hasta los bordes, en un solo movimiento (900 ms, `iscaInOut`) |
| 750 | El logo vertical en blanco, sin bajada (`--logo-intro`), cae desde quien mira hacia el verde, como un zoom muy alto: siempre centrado, empieza a 4 veces su tamaño, choca y rebota tres veces (1,4, 1,1 y 1,03) hasta quedar en el suyo. El primer choque sacude las hojas |
| 2800 | El logo se va y el verde se achica hasta el lugar de la mancha (`--d-transicion`), mientras entra la portada |

- El logo lleva `will-change: transform`, se dibuja al doble y se muestra a la mitad: el navegador no lo repinta en cada cuadro.
- Las fuentes y la foto de la portada se cargan mientras tanto. Si tardan, el logo queda quieto hasta que estén (la foto se espera 1,5 s como máximo).
- Un toque o una tecla la adelantan, y no pasan a la portada.
- **Movimiento reducido:** la pantalla verde con el logo quieto, y un fundido.
