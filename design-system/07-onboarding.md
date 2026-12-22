# 07. Onboarding: aprender a deslizar sin tutorial

**Objetivo:** que en los primeros 5 segundos la persona entienda dos gestos: **deslizar** para pasar de capítulo y **tocar** para descubrir. Además, que vea el parallax funcionando desde el primer movimiento.

**Principios**
- Nada de pantallas de tutorial, modales ni pasos de "Siguiente". La única capa es el velo transparente del paso 3: deja ver el capítulo, no bloquea ningún toque y se va con el primer contacto.
- Se enseña **mostrando**: la interfaz hace el gesto sola una vez y después se lo deja al usuario.
- Apenas la persona interactúa, la indicación desaparece. El primer gesto real tiene que sentirse como un logro.

## Paso 1: la portada se asoma (enseña el swipe y muestra el parallax)
| t (ms) | Qué pasa |
|---|---|
| 0–1200 | Entrada de la portada: la mancha y el título "RESUMEN 2026" en cuadro invisible |
| 1400 | **Asomada:** la timeline maestra avanza sola hasta el 14 % del camino hacia el capítulo 1 (600 ms, `iscaInOut`), con todas las capas a su velocidad de parallax: la mancha se queda atrás, la foto se desplaza en su marco y asoma el borde del capítulo 1 |
| 2000 | Vuelve a la portada con un rebote suave (500 ms, `iscaOut` con un 4 % de sobrepaso) |
| 1400 | Al mismo tiempo aparece el **ícono de gesto** (un dedo, del set de íconos) que recorre de derecha a izquierda con una estela punteada, sincronizado con la asomada |
| 1600 | Aparece la indicación de texto: rótulo **"DESLIZÁ PARA EMPEZAR"** (Bebas Neue, 18 px) y debajo "y tocá para ir descubriendo" (Rubik, 16 px), en la zona inferior y sobre el indicador de capítulos |

- Si en **4 segundos** no hay interacción, la asomada se repite **una sola vez más**. Después, la indicación queda quieta (sin loops infinitos).
- La flecha del rótulo tiene un desplazamiento sutil de 4 px cada 3 segundos, solo mientras no haya interacción.

## Paso 2: el primer gesto es del usuario
- **Al primer toque o arrastre:** la indicación y el ícono de gesto se van en 150 ms y el arrastre controla directamente la timeline maestra, con parallax 1:1. Este es el momento "ah, mirá".
- **Primer swipe completado:** el indicador de capítulos se llena con un pequeño rebote (de 1 a 1.15 y vuelta, 250 ms) y queda guardado que la persona ya aprendió a deslizar.
- **Si toca en lugar de deslizar:** también avanza (la misma transición con parallax), así que ningún gesto "falla".

## Paso 3: enseñar a descubrir (capítulo 1)
- El capítulo 1 llega velado. A los 600 ms de llegar aparece un **velo blanco transparente** (`--velo-opacidad`) sobre todo el capítulo, menos la pregunta, que queda a pleno.
- Sobre la mancha, el **ícono de gesto grande** (96 px) toca dos veces, con un círculo verde claro que se expande, y queda quieto. Debajo, **"TOCÁ PARA DESCUBRIR"** (Bebas Neue, `--t-ensenanza`).
- El velo no recibe toques: el primer tap descubre el capítulo y el velo se va en 150 ms. **No vuelve a aparecer en los capítulos siguientes.**
- Si la persona desliza sin descubrir, no pasa nada malo: en el capítulo 2 la indicación de tap aparece una última vez, más chica.

## Visitas siguientes
- Se guarda `isca-onboarding = visto` en localStorage recién cuando la persona descubre un capítulo (con movimiento reducido, cuando pasa de capítulo). Si se va antes, la próxima vez lo ve completo. (Envuelto en try/catch; si falla, se asume primera visita).
- **Visitas siguientes:** sin asomada ni ícono de gesto. Solo el rótulo "DESLIZÁ" durante 2 segundos.
- Si se entra con un `#capitulo-n` en la URL (por ejemplo, desde un enlace compartido): sin asomada. En la primera visita, el velo del tap aparece en ese capítulo; si no hay nada para descubrir, aparece la indicación de deslizar, más chica y debajo del indicador de capítulos, para no tocar la nota. En el cierre no aparece ninguna.
- Para probar: en desarrollo (`npm run dev`) sale siempre completo. En cualquier entorno, `?onboarding=1` muestra la primera visita y `?onboarding=0`, las siguientes.

## Escritorio
El texto cambia a **"USÁ LAS FLECHAS O DESLIZÁ"**, y aparecen las flechas ← → como botones visibles en los bordes del escenario.

## Movimiento reducido
Sin asomada, sin ícono animado y sin latidos. La indicación de texto queda fija, con una flecha estática.

## Accesibilidad
- Las indicaciones son texto real con `aria-live="polite"`. Su versión para lectores de pantalla dice: "Resumen en 8 capítulos. Deslizá o usá las flechas para avanzar."
- El ícono de gesto lleva `aria-hidden="true"`.
- La asomada nunca mueve el foco del teclado.

## Textos (en `contenido.json`, clave `onboarding`)
| Clave | Mobile | Escritorio |
|---|---|---|
| `deslizar` | DESLIZÁ PARA EMPEZAR | USÁ LAS FLECHAS O DESLIZÁ |
| `deslizarSub` | y tocá para ir descubriendo | y hacé clic para ir descubriendo |
| `descubrir` | TOCÁ PARA DESCUBRIR | HACÉ CLIC PARA DESCUBRIR |
| `lector` | Resumen en {n} capítulos. Deslizá o usá las flechas para avanzar. | igual |

## Cómo lo medimos
- Porcentaje de visitas que hacen el primer swipe o tap en los primeros 8 segundos (meta: 80 % o más).
- Porcentaje de visitas que descubren el capítulo 1 con un tap (meta: 60 % o más).
