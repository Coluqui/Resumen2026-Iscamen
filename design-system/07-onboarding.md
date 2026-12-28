# 07. Onboarding: aprender a tocar sin tutorial

**Objetivo:** que en los primeros 5 segundos la persona entienda que se **toca** la pantalla, en cualquier lugar, para descubrir y avanzar. **Deslizar** solo sirve para volver. Además, que vea el parallax funcionando desde el primer movimiento.

**Principios**
- **Los gestos se enseñan al inicio** (pedido de Franco, 23/12/2026): los dos, uno detrás del otro, apenas entra la portada.
- **Lo ve gente grande** (pedido de Franco, 28/12/2026): palabras simples, qué hacer y para qué, y tiempo para leer. Claro no es gigante: el cartelito es compacto y no tapa la portada.
- Nada de pantallas de tutorial, modales ni pasos de "Siguiente". La única capa es un velo blanco muy suave (`--velo-opacidad`, 45 %): deja ver la portada y no bloquea ningún toque.
- Se enseña **mostrando**: la portada responde a cada gesto del dedo.
- Con el primer contacto se va todo en 150 ms, y ese toque ya cuenta: si es un tap, avanza.

## Los dos gestos
La portada entra (mancha, título, bajada y foto). A los 900 ms aparece el velo, con el **dedo** (`--ensenanza-dedo`, 72 px, sobre el título) y abajo, en el lugar del botón, un **cartelito** blanco y compacto: qué hacer (Bebas Neue en verde, `--t-ensenanza`) y para qué (Rubik, 16 px).

| t (ms) desde el velo | Qué pasa |
|---|---|
| 0 | Entran el dedo y **"TOCÁ LA PANTALLA / para avanzar"** |
| 1000 | El dedo toca, con un círculo verde claro que se expande. La portada avanza al 22 % (800 ms) y se queda asomada al capítulo 1 |
| 3200 | El cartelito cambia a **"DESLIZÁ EL DEDO / hacia la derecha, para volver"**, y aparece una flecha que marca el recorrido |
| 4300 | El dedo se desliza a la derecha (1200 ms, `iscaInOut`), la línea se dibuja con él y la portada vuelve |
| 6600 | Se van el dedo y el cartelito |

- Se muestra **dos veces** (cada vuelta dura 7,1 s) y termina: sin loops infinitos.
- Si nadie tocó, se va el velo y queda un **botón verde**: "TOCÁ PARA EMPEZAR →". Es una señal visual: el toque funciona en toda la pantalla. También aparece si desliza hacia adelante y al volver a la portada.
- **Si se queda quieto 6 segundos** en un capítulo, aparece "TOCÁ PARA AVANZAR →" debajo del indicador. No sale en los juegos sin responder ni en el cierre.
- **Primer avance completado:** el indicador de capítulos se llena con un pequeño rebote (de 1 a 1.15 y vuelta, 250 ms).

## Visitas siguientes
- Se guarda `isca-onboarding = visto` en localStorage cuando la persona cambia de capítulo o descubre uno. Si se va antes, la próxima vez lo ve completo. (Envuelto en try/catch; si falla, se asume primera visita.)
- **Visitas siguientes:** sin velo ni dedo. Queda el botón verde de la portada y, en los capítulos, la ayuda si se queda quieto.
- Si en la primera visita se entra con un `#capitulo-n` en la URL, los dos gestos se muestran en ese capítulo, sin la asomada. En el cierre no aparece nada.
- Para probar: en desarrollo (`npm run dev`) sale siempre completo. En cualquier entorno, `?onboarding=1` muestra la primera visita y `?onboarding=0`, las siguientes.

## Escritorio
Los textos cambian a **"HACÉ CLIC"** y **"ARRASTRÁ"**, el botón dice "HACÉ CLIC PARA EMPEZAR", y aparecen las flechas ← → como botones visibles en los bordes del escenario.

## Movimiento reducido
Sin dedo y sin asomada. El cartelito muestra los dos gestos escritos, uno debajo del otro, quieto hasta el primer contacto.

## Accesibilidad
- Las indicaciones son texto real con `aria-live="polite"`. Su versión para lectores de pantalla dice: "Resumen en {n} capítulos. Tocá para descubrir y avanzar, y deslizá hacia la derecha para volver. También podés usar las flechas."
- El ícono de gesto lleva `aria-hidden="true"`.
- La asomada nunca mueve el foco del teclado.

## Textos (en `contenido.json`, clave `onboarding`)
| Clave | Mobile | Escritorio |
|---|---|---|
| `avanzar` | TOCÁ PARA EMPEZAR | HACÉ CLIC PARA EMPEZAR |
| `avanzarCorto` | TOCÁ PARA AVANZAR | HACÉ CLIC PARA AVANZAR |
| `tocar` / `tocarSub` | TOCÁ LA PANTALLA / para avanzar | HACÉ CLIC / para avanzar |
| `volver` / `volverSub` | DESLIZÁ EL DEDO / hacia la derecha, para volver | ARRASTRÁ / hacia la derecha, para volver |
| `lector` | Resumen en {n} capítulos. Tocá para descubrir y avanzar, y deslizá hacia la derecha para volver. También podés usar las flechas. | igual |

## Cómo lo medimos
- Porcentaje de visitas que hacen el primer tap en los primeros 8 segundos (meta: 80 % o más).
- Porcentaje de visitas que descubren el capítulo 1 con un tap (meta: 60 % o más).
