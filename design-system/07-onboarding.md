# 07. Onboarding: aprender a tocar sin tutorial

**Objetivo:** que en los primeros 5 segundos la persona entienda que se **toca** la pantalla, en cualquier lugar, para descubrir y avanzar. **Deslizar** solo sirve para volver. Además, que vea el parallax funcionando desde el primer movimiento.

**Principios**
- **Todo se enseña al inicio** (pedido de Franco, 23/12/2026): los dos gestos, uno detrás del otro, apenas entra la portada. En los capítulos no vuelve a aparecer nada.
- Nada de pantallas de tutorial, modales ni pasos de "Siguiente". La única capa es un velo blanco muy suave (`--velo-opacidad`, 45 %): deja ver la portada y no bloquea ningún toque.
- Se enseña **mostrando**: la portada responde a cada gesto del dedo.
- Con el primer contacto se va todo en 150 ms, y ese toque ya cuenta: si es un tap, avanza.

## Los dos gestos
La portada entra (mancha, título, bajada y foto). A los 900 ms aparece el velo, con el **ícono de gesto** (un dedo de 96 px, sobre el título) y el texto del gesto abajo (Bebas Neue, `--t-ensenanza`).

| t (ms) desde el velo | Qué pasa |
|---|---|
| 0 | Entran el dedo y **"TOCÁ PARA AVANZAR"** |
| 450 | El dedo toca, con un círculo verde claro que se expande. La portada responde: avanza al 14 % (600 ms, `iscaInOut`), con el parallax real, y se queda asomada al capítulo 1 |
| 1900 | El texto cambia a **"DESLIZÁ PARA VOLVER"** y el dedo pasa a la izquierda |
| 2400 | El dedo se desliza a la derecha (800 ms, `iscaOut`) y la portada vuelve con él |
| 3700 | Se van el dedo y el texto |

- Se muestra **dos veces** (cada vuelta dura 4,2 s) y termina: sin loops infinitos.
- Si nadie tocó, se va el velo y queda el texto quieto: "TOCÁ PARA EMPEZAR →" y debajo "para volver, deslizá a la derecha".
- Si desliza hacia adelante, la portada resiste y regresa, y ese mismo texto le dice qué hacer.
- **Primer avance completado:** el indicador de capítulos se llena con un pequeño rebote (de 1 a 1.15 y vuelta, 250 ms).

## Visitas siguientes
- Se guarda `isca-onboarding = visto` en localStorage cuando la persona cambia de capítulo o descubre uno. Si se va antes, la próxima vez lo ve completo. (Envuelto en try/catch; si falla, se asume primera visita.)
- **En la portada se muestran siempre los dos gestos**, también en las visitas siguientes (pedido de Franco, 28/12/2026).
- **La versión corta** queda para quien ya vino y entra directo a un capítulo: sin velo ni dedo, solo el rótulo "TOCÁ PARA AVANZAR" durante 2 segundos.
- Si en la primera visita se entra con un `#capitulo-n` en la URL, los dos gestos se muestran en ese capítulo, sin la asomada. En el cierre no aparece nada.
- Para probar: en desarrollo (`npm run dev`) sale siempre completo. En cualquier entorno, `?onboarding=1` muestra la primera visita y `?onboarding=0`, las siguientes.

## Escritorio
Los textos cambian a **"HACÉ CLIC PARA AVANZAR"** y **"ARRASTRÁ PARA VOLVER"**. El texto quieto dice "HACÉ CLIC PARA EMPEZAR", con "o usá las flechas" debajo, y aparecen las flechas ← → como botones visibles en los bordes del escenario.

## Movimiento reducido
Sin velo, sin dedo y sin asomada. El texto quieto nombra los dos gestos desde el principio.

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
| `volver` | DESLIZÁ PARA VOLVER | ARRASTRÁ PARA VOLVER |
| `lector` | Resumen en {n} capítulos. Tocá para descubrir y avanzar, y deslizá hacia la derecha para volver. También podés usar las flechas. | igual |

## Cómo lo medimos
- Porcentaje de visitas que hacen el primer tap en los primeros 8 segundos (meta: 80 % o más).
- Porcentaje de visitas que descubren el capítulo 1 con un tap (meta: 60 % o más).
