# 04. Composición: siempre una estructura

Todos los capítulos usan **el mismo esqueleto**. Lo único que cambia es la variante de medios. Así el resumen se siente como una sola pieza, aunque haya capítulos con más imágenes.

## Esqueleto de capítulo (orden fijo)
```
[01] Rótulo          → "01 · LOBESIA BOTRANA"  (más ícono de 48 px)
[02] Disparador      → pregunta o protagonista, visible desde que el capítulo está velado
──── tap: descubrir ────
[03] Título          → cuadro invisible
[04] Cifra           → contador (si el capítulo tiene dato)
[05] Bajada          → Rubik Medium, 2 líneas como máximo
[06] Medios          → según la variante (M0 a M4)
[07] Nota            → fuente del dato o epígrafe
```
Detrás de todo, en la capa de fondo, está **la mancha** del capítulo.

## Regla de ancho compartido (el "match")
Cada capítulo define una **columna maestra**: el título, la cifra, la bajada y la imagen principal **miden exactamente lo mismo de ancho** y arrancan en el mismo borde.
- La columna maestra ocupa 4 columnas (todo el ancho útil) o 3 columnas, alineada a la izquierda o a la derecha. La alineación se alterna entre capítulos para dar ritmo.
- El título se escala para llenar ese ancho (cuadro invisible).
- La cifra también se escala a ese ancho como máximo.
- La bajada y el cuerpo usan ese ancho como medida de línea.
- La imagen principal tiene ese ancho y una proporción fija.

Esto es lo que hace que los textos, las bajadas y las imágenes "matcheen".

## Proporciones de imagen permitidas
Solo **4:5** (principal), **1:1** (secundaria) y **3:4** (galería). Nada horizontal, salvo el mapa y las pantallas bajas (ver las reglas de ajuste). Las fotos llevan las esquinas redondeadas (`--radio-foto`, 8 px; pedido de Franco).

## Variantes de medios
| Variante | Medios | Disposición |
|---|---|---|
| **M0** | Ninguno | Cifra gigante y la mancha más grande. Se usa en el interactivo, en Carpocapsa y grafolita (con un segundo párrafo debajo de la bajada, campo `apoyo`, con el mismo estilo y el dato en verde y negrita, y la mancha al costado) y en el cierre (sin mancha) |
| **M1** | 1 imagen | Imagen 4:5 en la columna maestra |
| **M2** | 2 imágenes | Principal 4:5 en la columna maestra, más una secundaria 1:1 de 2 columnas, superpuesta 48 px del lado opuesto (con más profundidad en el parallax) |
| **M3** | 3 imágenes | Principal 4:5, más dos secundarias de 2 columnas superpuestas del lado opuesto, una arriba y otra abajo: juntas completan el alto de la principal. La de abajo se corre 48 px hacia el costado. No van debajo porque el capítulo no tiene scroll |
| **M4** | Secuencia de 2 a 6 (la que se usa siempre que hay más de una foto; pedido de Franco, 23/12/2026) | Collage apilado de tarjetas de 3 columnas (3:4 o 1:1), o 3:2 a todo el ancho si la escena no entra en un cuadrado (Sitio libre, Mercados y Barreras): ahí la nota le deja lugar al contador. Van levemente rotadas (±3°) y desplazadas. Al descubrir aparece la primera; cada tap suma la siguiente encima. Después de la última, el tap avanza de capítulo. Un contador chico indica la posición ("2/5") |
| **MV** | Video | Un video corto en loop y sin sonido, sobre su primer cuadro. 16:9 a todo el ancho y sin recortar en Visitas a Bioplanta, para que se vea todo el grupo |

Las variantes se pueden combinar con un ícono de 96 px o con el mapa, siempre dentro de la columna maestra.

## Cada capítulo es un panel
- Los capítulos son paneles de `100vw × 100svh`, uno al lado del otro. **Todo el capítulo entra en pantalla, sin scroll vertical.**
- **Zona reservada:** arriba, 56 px más el safe area para la barra de progreso; abajo, 48 px más el safe area para el indicador de capítulos.
- **Pantallas bajas** (menos de 2,1 veces su ancho de alto): el disparador no queda como antetítulo. Al descubrir se funde, y su lugar es para la foto (o la mancha, si no hay). En Adiviná se queda: es la etiqueta del slider.
- Si el contenido no entra en un celular chico (por ejemplo, 360 × 640), se ajusta en este orden y solo hasta que entre: (1) la imagen principal baja de 4:5 a 1:1; (2) la bajada pasa a 16/24; (3) cada paso del ritmo vertical baja un escalón de la escala (24 → 12, 32 → 16, 16 → 8, 12 → 8); (4) la foto cede alto pero conserva el ancho de la columna maestra: queda apaisada, que se ve más que un cuadrado chico (en la portada se achica entera); (5) si queda más baja que la mitad de la columna, las secundarias se ocultan. Antes del paso 4, si la foto quedaría más baja que el 60 % de la columna, la bajada pasa a 15/22 y la cifra a `--t-cifra-ajuste`. En escritorio, la columna se angosta con el alto de la ventana (`--ancho-max`). Nunca se reduce el cuerpo por debajo de 15 px.
- La mancha nunca pasa por debajo de texto en negro: queda dentro de la franja entre la bajada y la nota, y se achica si hace falta.

## Ritmo dentro del panel
Rótulo → disparador 24 · disparador → título 32 · título → cifra 16 · cifra → bajada 24 · bajada → medios 32 · medios → nota 12.

Los bloques se distribuyen verticalmente de forma pareja dentro del panel: si sobra espacio, va entre la bajada y los medios. Excepción: en Mercados, la foto y la nota suben hasta quedar a 32 de la bajada, y lo que sobra va abajo (pedido de Franco, 30/12/2026).

## Cifra dentro del título
Con `titulo.cifraEn`, la cifra es un renglón más del cuadro invisible, en verde y al mismo ancho (hoy, Agroecología: LIBERANDO / 472.000 / CRISOPAS). Cuenta de 0 al valor final, como siempre, y no se repite abajo.

## Lista de datos
Para un capítulo con varias cifras (campo `datos` del JSON; hoy, solo Barreras sanitarias). Va en el lugar de los medios o, si hay foto, entre la bajada y la foto (en Barreras): una fila por dato, con la cifra en Bebas verde (`--t-dato`) y la etiqueta en Rubik de 15 px, en una sola línea. Arriba de una foto funciona como segunda cifra: `--t-dato-destacado` (40 px) y la etiqueta con el tamaño y el peso de la bajada. Sin unidades, una etiqueta larga sigue abajo como un párrafo. El interlineado es fijo (`--s-3`) e igual en todos los capítulos; el alto que sobra queda debajo. Si los datos tienen unidades ("42.000 kg"), las etiquetas se alinean en una columna; si no, cada etiqueta va pegada a su número (`--s-2`). La mancha queda al costado, en la columna libre, nunca debajo del texto. Si no entra, se achican las cifras (`--t-dato-ajuste`) y se junta el espacio.

## Portada y cierre
- **Portada:** el título "NUESTRO 2026" en cuadro invisible, con "NUESTRO" como protagonista y "2026" en verde claro. En pantallas bajas (menos de 2,1 veces su ancho de alto), "2026" no llena el ancho: tiene la misma altura que "NUESTRO", y el lugar que deja es para la foto. Debajo, la mancha principal y la indicación "TOCÁ PARA EMPEZAR" con una flecha hacia la derecha (ver `07-onboarding.md`). Entre la foto, la indicación y el indicador de capítulos hay el mismo aire: 32 px, o 24 en pantallas bajas; si falta lugar, se achica la foto y no el aire. Arriba del título, en el lugar del rótulo, va el antetítulo "Resumen/Wrapped" en Rubik Light (campo `antetitulo`). Sin logo: lo muestra la intro (pedido de Franco, 28/12/2026).
- **Cierre:** cuatro bloques centrados, con el mismo aire entre ellos. La frase y la bajada comparten una columna más angosta (`--cierre-columna`). Frase de cierre en cuadro invisible, con "MENDOZA" en verde claro; bajada; logos y botones. Los logos van centrados y en el orden vertical del Manual (p. 7): ISCAMEN en verde y, a la derecha, Gobierno de Mendoza con sus colores (`--logo-cierre` y `--logo-mendoza`: con anchos distintos para que pesen parecido). No hay mancha: al llegar, se achica hasta desaparecer. Los botones son tres círculos de 40 px (`--boton-redondo`, con área de toque de 48 px) con relieve neumórfico (pedido de Franco: superficie blanca y sombra suave, tokens `--relieve-*`; al presionar se invierten los colores: fondo verde e ícono blanco; con el mouse, ya al pasar por encima), centrados y solo con ícono en verde: Compartir, Reiniciar (flecha circular: con un fundido corto borra lo guardado y arranca todo de nuevo desde la intro; pedido de Franco, 28/12/2026) y Conocé más (abre la web de ISCAMEN). El nombre aparece debajo al pasar el mouse o con el foco del teclado; en el celular, solo la confirmación de Compartir.

## Lugar reservado para una foto
Un medio con `"archivo": ""` guarda el lugar de una foto que todavía no está: un marco gris muy claro, con el punteado de la mancha y el ícono del capítulo. No muestra textos y los lectores de pantalla lo saltean. Para completarlo: poner el nombre del archivo, el `alt` y, si hace falta, el `foco`, y correr `node scripts/optimizar-medios.mjs`.

## "+" en lugar de "Más de"
Los números aproximados llevan un "+" pegado adelante ("+36.000"), en la cifra, en las listas y en las bajadas (pedido de Franco, 23/12/2026).

## Opciones para elegir (hoy, Biocontenedores)
Campo `trivia` del JSON: 3 o 4 números, y uno solo es la cifra del capítulo. Velado, el orden es pregunta, opciones (dos columnas, a todo el ancho, con el mismo relieve que los botones del cierre) y mancha. Hay un solo intento: acierte o no, después sigue la composición de siempre. **Las opciones incorrectas son parte del juego, no datos.**
