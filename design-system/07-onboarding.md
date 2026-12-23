# 07. Onboarding: aprender a tocar sin tutorial

**Objetivo:** que en los primeros 5 segundos la persona entienda que se **toca** la pantalla, en cualquier lugar, para descubrir y avanzar. **Deslizar** solo sirve para volver. Además, que vea el parallax funcionando desde el primer movimiento.

**Principios**
- Nada de pantallas de tutorial, modales ni pasos de "Siguiente". La única capa es el velo transparente de los pasos 3 y 4: deja ver el capítulo, no bloquea ningún toque y se va con el primer contacto.
- Se enseña **mostrando**: la interfaz hace el gesto sola una vez y después se lo deja al usuario.
- Apenas la persona interactúa, la indicación desaparece. El primer gesto real tiene que sentirse como un logro.

## Paso 1: la portada se asoma (enseña el tap y muestra el parallax)
| t (ms) | Qué pasa |
|---|---|
| 0–1200 | Entrada de la portada: la mancha y el título "RESUMEN 2026" en cuadro invisible |
| 1400 | Entra el **ícono de gesto** (un dedo de 96 px, sobre el título) en 300 ms y toca, con un círculo verde claro que se expande |
| 1880 | **Asomada:** la portada responde al toque. La timeline maestra avanza sola hasta el 14 % del camino hacia el capítulo 1 (600 ms, `iscaInOut`), con todas las capas a su velocidad de parallax: la mancha se queda atrás, la foto se desplaza en su marco y asoma el borde del capítulo 1 |
| 2480 | Vuelve a la portada con un rebote suave (500 ms, `iscaOut` con un 4 % de sobrepaso) |
| 1600 | Aparece la indicación de texto: rótulo **"TOCÁ PARA EMPEZAR"** (Bebas Neue, 18 px) y debajo "para volver, deslizá a la derecha" (Rubik, 15 px), en la zona inferior y sobre el indicador de capítulos |

- Si en **4 segundos** no hay interacción, la asomada se repite **una sola vez más**. Después, la indicación queda quieta (sin loops infinitos).
- La flecha del rótulo tiene un desplazamiento sutil de 4 px cada 3 segundos, solo mientras no haya interacción.

## Paso 2: el primer gesto es del usuario
- **Al primer toque:** el ícono de gesto y la indicación se van en 150 ms y la portada avanza, con parallax. Este es el momento "ah, mirá".
- **Primer avance completado:** el indicador de capítulos se llena con un pequeño rebote (de 1 a 1.15 y vuelta, 250 ms).
- **Si desliza hacia adelante:** la portada resiste y regresa, y la indicación de texto sigue ahí para decir qué hacer.

## Paso 3: enseñar a descubrir (capítulo 1)
- El capítulo 1 llega velado. A los 600 ms de llegar aparece un **velo blanco transparente** (`--velo-opacidad`) sobre todo el capítulo, menos la pregunta, que queda a pleno.
- En el centro del ancho, debajo de la pregunta y **no sobre la mancha** (se puede tocar en cualquier lugar), el **ícono de gesto grande** (96 px) toca dos veces, con un círculo verde claro que se expande, y queda quieto. Debajo, **"TOCÁ LA PANTALLA"** (Bebas Neue, `--t-ensenanza`).
- El velo no recibe toques: el primer tap descubre el capítulo y el velo se va en 150 ms. No vuelve a aparecer para enseñar el tap.
- Si la persona desliza sin descubrir, el velo se va y la indicación queda, más chica, debajo del indicador de capítulos.

## Paso 4: enseñar a volver (capítulo 2)
Pedido de Franco, 23/12/2026.
- Una sola vez, a los 600 ms de llegar al capítulo que sigue: el mismo velo, y el **ícono de gesto** se desliza dos veces de izquierda a derecha (800 ms, `iscaInOut`) con el círculo verde claro. Debajo, **"DESLIZÁ PARA VOLVER"**.
- No bloquea nada: cualquier toque quita el velo, y si es un tap, además descubre el capítulo.
- Si la persona ya volvió por su cuenta, no aparece. Tampoco en las visitas siguientes ni en el cierre.
- Con movimiento reducido, va solo el texto, chico y quieto, debajo del indicador.

## Visitas siguientes
- Se guarda `isca-onboarding = visto` en localStorage recién cuando la persona descubre un capítulo (con movimiento reducido, cuando pasa de capítulo). Si se va antes, la próxima vez lo ve completo. (Envuelto en try/catch; si falla, se asume primera visita).
- **Visitas siguientes:** sin asomada ni ícono de gesto. Solo el rótulo "TOCÁ PARA AVANZAR" durante 2 segundos.
- Si se entra con un `#capitulo-n` en la URL (por ejemplo, desde un enlace compartido): sin asomada. En la primera visita, el velo del tap aparece en ese capítulo; si no hay nada para descubrir, aparece la indicación de avanzar, más chica y debajo del indicador de capítulos, para no tocar la nota. En el cierre no aparece ninguna.
- Para probar: en desarrollo (`npm run dev`) sale siempre completo. En cualquier entorno, `?onboarding=1` muestra la primera visita y `?onboarding=0`, las siguientes.

## Escritorio
El texto cambia a **"HACÉ CLIC PARA EMPEZAR"**, con "o usá las flechas" debajo, y aparecen las flechas ← → como botones visibles en los bordes del escenario.

## Movimiento reducido
Sin asomada, sin ícono animado y sin latidos. La indicación de texto queda fija, con una flecha estática.

## Accesibilidad
- Las indicaciones son texto real con `aria-live="polite"`. Su versión para lectores de pantalla dice: "Resumen en {n} capítulos. Tocá para descubrir y avanzar, y deslizá hacia la derecha para volver. También podés usar las flechas."
- El ícono de gesto lleva `aria-hidden="true"`.
- La asomada nunca mueve el foco del teclado.

## Textos (en `contenido.json`, clave `onboarding`)
| Clave | Mobile | Escritorio |
|---|---|---|
| `avanzar` | TOCÁ PARA EMPEZAR | HACÉ CLIC PARA EMPEZAR |
| `avanzarSub` | para volver, deslizá a la derecha | o usá las flechas |
| `avanzarCorto` | TOCÁ PARA AVANZAR | HACÉ CLIC PARA AVANZAR |
| `descubrir` | TOCÁ LA PANTALLA | HACÉ CLIC EN LA PANTALLA |
| `volver` | DESLIZÁ PARA VOLVER | ARRASTRÁ PARA VOLVER |
| `lector` | Resumen en {n} capítulos. Tocá para descubrir y avanzar, y deslizá hacia la derecha para volver. También podés usar las flechas. | igual |

## Cómo lo medimos
- Porcentaje de visitas que hacen el primer tap en los primeros 8 segundos (meta: 80 % o más).
- Porcentaje de visitas que descubren el capítulo 1 con un tap (meta: 60 % o más).
