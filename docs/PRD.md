# PRD: Resumen ISCAMEN 2026

**Responsable de diseño:** Franco Colucci
**Estado:** definición (v0.1, 21/12/2026)
**Formato:** landing web mobile first, de una sola página

---

## 1. Qué es
Un **resumen del año** de ISCAMEN (Instituto de Sanidad y Calidad Agropecuaria Mendoza) en una landing interactiva para abrir desde el celular. Cuenta lo que hizo el Instituto en 2026, con datos, imágenes y algún video. El usuario lo va **descubriendo** a medida que baja y toca.

No es un "wrapped" ni copia ese formato. Es un resumen institucional con identidad propia: fondo blanco, el color dentro de "la mancha", Bebas Neue, Rubik y estilo grabado.

## 2. Objetivos
| Objetivo | Cómo lo medimos |
|---|---|
| Que la gente entienda en pocos minutos qué hace ISCAMEN y cuánto trabajó en el año | Llegada al cierre (meta: 50 % o más de las visitas) |
| Que la gente entienda la navegación sin explicaciones | Primer swipe o tap en los primeros 8 s (meta: 80 % o más) y descubrimiento del capítulo 1 por tap (meta: 60 % o más) |
| Que se comparta | Toques en "Compartir" y visitas con referencia de WhatsApp o Instagram |
| Reforzar la imagen institucional con una pieza de calidad | Repercusión en redes y prensa |
| Que cargue rápido con datos móviles | Primera pantalla visible en menos de 2,5 s en 4G (LCP) |

## 3. Público
- **Principal:** ciudadanía de Mendoza que llega desde redes (Instagram, Facebook, WhatsApp).
- **Secundario:** productores, transportistas y viajeros que cruzan barreras sanitarias, medios de comunicación y Gobierno de Mendoza.
- **Contexto de uso:** celular, vertical, con una mano, muchas veces sin sonido y con datos móviles.

## 4. Experiencia
Los capítulos son **paneles horizontales a pantalla completa**. No hay scroll vertical: se avanza con **tap** en cualquier lugar de la pantalla y se vuelve con **swipe horizontal**.

1. **Portada:** el título "Resumen 2026" en cuadro invisible, la mancha en movimiento y la invitación "Tocá para empezar".
2. **Capítulos (de 5 a 7):** un tema por capítulo. Cada uno llega **velado** (un rótulo y una pregunta o palabra protagonista). El **primer tap lo descubre**: aparecen el título, la cifra, la bajada y las imágenes, de forma fluida. Los taps siguientes avanzan. Para volver, se desliza.
3. **Parallax horizontal:** al pasar de capítulo, las capas se mueven a distinta velocidad (mancha, fotos, texto y acentos). Al deslizar, el parallax sigue al dedo, y la mancha de un capítulo se transforma en la del siguiente.
4. **Cierre:** frase de cierre, logo ISCAMEN animado, botón Compartir y enlace a la web institucional.

El swipe siempre sirve para volver, aunque el capítulo esté velado.

**Onboarding integrado** (ver `design-system/07-onboarding.md`): no hay pantallas de tutorial. La portada se "asoma" sola al capítulo siguiente, mostrando el parallax y un dedo que toca. Al primer tap del usuario, la indicación desaparece y la portada avanza. En el capítulo 1 se enseña el tap para descubrir, una sola vez.

## 5. Capítulos
Los datos del año y la estructura de capítulos propuesta (8 capítulos, más el interactivo, la portada y el cierre) están en **`docs/DATOS-2026.md`**, que es la fuente de verdad de todas las cifras.

Programas con datos: Lobesia botrana, insectos estériles (mosca y mosquito), trampas inteligentes con IA, carpocapsa y grafolita, control biológico urbano, Biocontenedores, capacitaciones (educativas, maquinaria y huerto), envases vacíos y el Laboratorio de Cannabis y Cáñamo.

El contenido vive en `contenido/contenido.json`. Para cambiar textos o cifras no hace falta tocar el código.

## 6. Requisitos funcionales
**Debe (v1)**
- Intro que funciona como pantalla de carga: el verde llena la pantalla, se revela el logo y pasa sola a la portada (ver `design-system/05-motion.md` §10).
- Navegación horizontal entre capítulos: tap para avanzar y swipe para volver, con parallax horizontal (GSAP Draggable + Inertia).
- Descubrimiento por tap en cada capítulo (el primer tap descubre y los siguientes navegan).
- Teclado (← →, Enter) y rueda o trackpad en escritorio (GSAP Observer).
- Capítulo actual en la URL (`#capitulo-n`), con soporte para el botón Atrás.
- Onboarding al inicio, sobre la portada: los dos gestos animados (tocar para avanzar y deslizar para volver) con un velo muy suave; se ve en todas las visitas que entran por la portada, y hay una versión corta para quienes vuelven directo a un capítulo.
- Estructura de sección fija con variantes según la cantidad de medios (ver `design-system/04-composicion.md`).
- Contadores animados para las cifras.
- Imágenes optimizadas (AVIF/WebP con respaldo JPG) y responsivas.
- Botón Compartir (Web Share API, con copiar enlace como respaldo).
- Indicador de capítulos (segmentos abajo) que se actualiza en vivo durante el arrastre.
- Cada capítulo entra completo en la pantalla, sin scroll vertical, desde 360 × 640.
- Accesible: `prefers-reduced-motion`, contraste AA, navegable con teclado, textos alternativos y botones reales.
- Metadatos para compartir (Open Graph con una imagen de 1200 × 630).

**Debería**
- Capítulo interactivo "Adiviná el dato", con slider y revelación.
- Videos cortos en loop, silenciados y con poster.
- Placa de 1080 × 1920 descargable para historias de Instagram.

**Fuera de alcance (v1)**
- Contenido personalizado por usuario, login y CMS.
- Versión de escritorio diseñada aparte: en escritorio se ve la versión mobile centrada (máximo 480 px de ancho), con fondo blanco.

## 7. Requisitos no funcionales
| Ítem | Meta |
|---|---|
| Peso de la carga inicial | Menos de 1 MB hasta la portada; el resto se carga en diferido |
| Rendimiento | LCP menor a 2,5 s, CLS menor a 0,05, animaciones a 60 fps en un Android de gama media |
| Compatibilidad | iOS Safari 16+, Chrome Android 110+ |
| Hosting | Sitio estático (una carpeta `dist/`). Dónde se publica: [A DEFINIR] |
| Medios originales | En una carpeta local de la PC de Franco, fuera del repo (ver `design-system/06-medios.md`) |

## 8. Stack
- **Vite + TypeScript**, sin framework (es una sola página, y así queda más liviana).
- **GSAP**, con Draggable, Inertia, Observer, MorphSVG, SplitText, CustomEase y Flip. No se suman otras librerías de animación ni de carrusel.
- **Sharp** para las imágenes y **FFmpeg** para los videos, con el script `scripts/optimizar-medios.mjs`.
- Fuentes: Rubik y Bebas Neue (Google Fonts).

## 9. Riesgos
| Riesgo | Mitigación |
|---|---|
| Un parallax pesado puede trabar los celulares de gama baja | Solo `transform`, solo el capítulo actual y sus vecinos montados, y prueba en un Android real |
| El swipe horizontal choca con el gesto "atrás" de iOS y Android desde el borde | Ignorar los arrastres que empiezan en los primeros 20 px de cada borde |
| El usuario no entiende que tiene que tocar | Onboarding al inicio: el dedo toca y desliza sobre la portada, que responde a cada gesto |
| Contenido que no entra en celulares chicos | Reglas de ajuste del panel (ver `04-composicion.md`) |
| Las cifras pueden llegar tarde | Contenido separado del código en `contenido.json` |
| Imágenes muy pesadas | Script de optimización obligatorio y presupuesto de peso por sección |
| Licencia web de Bebas Pro | Resuelto el 22/12/2026: Franco aprobó Bebas Neue, que es de uso libre |

## 10. Pendientes
- [ ] Pendientes de confirmación de `docs/DATOS-2026.md` (período de la mosca estéril, programa de mosquito, unidades de agroecología, barreras sanitarias)
- [ ] Aprobación de la estructura de capítulos propuesta
- [ ] Selección final de fotos y videos (tratados en Photoshop)
- [ ] Dominio y hosting
- [ ] Textos finales
- [x] Logos que van al cierre: ISCAMEN y Gobierno de Mendoza
