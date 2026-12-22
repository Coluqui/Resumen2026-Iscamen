# Prompts de producción: Resumen ISCAMEN 2026

Prompts para copiar y pegar en Claude Code, en orden. Cada etapa tiene tres partes:

1. **Tarea**: la hace un rol especialista.
2. **Revisión**: la hace **otro rol**, en un **subagente con contexto limpio**, para que el trabajo no se califique a sí mismo.
3. **Corrección**: se aplican los hallazgos y se vuelve a revisar hasta que el resultado sea APROBADO.

**Reglas de uso**
- Una etapa por sesión. Entre etapas, usá `/clear` y empezá con el **Prompt de sesión**.
- No pases a la etapa siguiente sin que la revisión diga **APROBADO** y sin que vos lo hayas visto en el celular.
- Si algo no te convence, decilo con tus palabras antes de pedir la corrección: tu criterio manda sobre el del revisor.

---

## Prompt de sesión (pegalo al empezar cada sesión)

```
Vamos a trabajar en el Resumen ISCAMEN 2026. Antes de hacer nada:
1. Leé CLAUDE.md, docs/PRD.md, docs/DATOS-2026.md y design-system/README.md.
2. Revisá el estado actual del código (git log -10 y la estructura de src/).
3. Respondeme en 5 líneas como máximo: en qué etapa estamos, qué está hecho y qué falta.
No escribas código hasta que te pase la tarea.
```

---

## Etapa 0: Base del proyecto

### Tarea 0
```
ROL: Sos ingeniero/a frontend senior especializado/a en tooling con Vite + TypeScript para sitios estáticos de alto rendimiento. Tu prioridad es una base limpia, sin dependencias de más y fácil de mantener por un diseñador.

SKILLS: ninguna en particular; seguí CLAUDE.md.

CONTEXTO: CLAUDE.md (sección Stack), design-system/tokens.css y design-system/06-medios.md.

TAREA:
1. Inicializá Vite + TypeScript (vanilla) en esta carpeta SIN pisar los archivos existentes (CLAUDE.md, docs/, design-system/, contenido/, scripts/, .claude/, skills-lock.json).
2. Instalá gsap, y como dependencias de desarrollo sharp y dotenv. Nada más.
3. Creá la estructura de src/ indicada en CLAUDE.md, con archivos vacíos o stubs tipados.
4. src/estilos/base.css: importá design-system/tokens.css, hacé un reset mínimo, cargá Rubik (Google Fonts, pesos 400/500/600/700, display=swap) y dejá preparado el kit de Adobe Fonts para Bebas Pro con un comentario TODO para la URL del kit.
5. main.ts: cargá contenido/contenido.json tipado (definí los tipos en src/tipos.ts a partir del JSON) y registrá los plugins de GSAP que vamos a usar (Draggable, InertiaPlugin, Observer, MorphSVGPlugin, SplitText, CustomEase, Flip), y los CustomEase iscaOut, iscaIn e iscaInOut con los valores de 05-motion.md.
6. Agregá a package.json los scripts "dev", "build", "preview" y "medios" (node scripts/optimizar-medios.mjs).
7. index.html: lang="es-AR", viewport con viewport-fit=cover, theme-color blanco y meta description desde el contenido.
8. Inicializá git y hacé el primer commit.

ENTREGABLE: el proyecto corriendo con `npm run dev`, que muestre una página en blanco con el título de la portada en Rubik, como prueba de vida.

NO HAGAS: diseño, componentes ni animaciones. No instales otras librerías.

AL TERMINAR: listá los archivos creados y los comandos para probar, y frená.
```

### Revisión 0
```
Lanzá un subagente revisor con contexto limpio y este encargo:

ROL: Sos revisor/a de configuración de proyectos frontend. Tu trabajo es detectar problemas de base que después salen caros.

REVISÁ:
- Que no se haya pisado ni borrado ningún archivo de docs/, design-system/, contenido/, scripts/ ni .claude/.
- Dependencias: solo gsap (dep) y sharp + dotenv (dev). Nada sobrante.
- Que tokens.css se importe y que no haya valores hardcodeados.
- Que los tipos de contenido.json cubran todos los campos (incluidos aConfirmar, slider, onboarding y logos).
- Que los plugins de GSAP estén registrados y los CustomEase coincidan exactamente con 05-motion.md.
- Que `npm run build` funcione sin errores ni warnings de TypeScript.
- Que .gitignore excluya .env y node_modules.

FORMATO DE RESPUESTA:
Una tabla con Severidad (Bloqueante / Importante / Menor) | Archivo:línea | Problema | Corrección concreta.
Al final, un veredicto: APROBADO o CAMBIOS NECESARIOS.
No corrijas nada vos: solo informá.
```

---

## Etapa C: Contenido real

### Tarea C
```
ROL: Sos editor/a de contenidos de comunicación pública institucional, con experiencia en datos de organismos agropecuarios. Escribís para que se entienda en una lectura desde el celular, en voseo, y sos obsesivo/a con la exactitud: un número mal puesto en una pieza oficial es un error grave.

SKILLS: ninguna en particular; seguí CLAUDE.md.

CONTEXTO: docs/DATOS-2026.md (fuente de verdad, leelo completo), design-system/03-tono.md, 04-composicion.md (variantes) y el contenido/contenido.json actual.

TAREA:
1. Reestructurá contenido/contenido.json según la tabla "Estructura de capítulos (PROPUESTA)" de DATOS-2026.md: ids, orden, números, rótulos, íconos, variantes y la alternancia de columnas (3-izquierda / 3-derecha).
2. Cargá en cada capítulo la cifra protagonista EXACTA (valor numérico, prefijo y sufijo) y los datos de apoyo. Los datos con ⚠ llevan "aConfirmar": true.
3. Escribí para cada capítulo:
   - Disparador: una pregunta que genere curiosidad, de 12 palabras como máximo.
   - Título en cuadro invisible: de 2 a 3 líneas, eligiendo la palabra protagonista según el mensaje.
   - Bajada: 2 líneas como máximo, que explique el dato.
   - Nota: la fuente o el período del dato.
   Usá voseo y primera persona del plural en los logros ("protegimos", "liberamos").
4. Capítulo "adivina": configurá el slider (min, max, paso y respuesta) para que la estimación sea jugable y la respuesta sea 1.316.139.924. Proponé una escala que tenga sentido (por ejemplo, en millones) y explicala.
5. El capítulo de Barreras sanitarias se saca (no hay datos). El de Cannabis va sin cifra, como hito.
6. Dejá los nombres de archivo de medios según la convención de 06-medios.md (por ejemplo, 03-vigilancia-01.jpg) y las variantes según la tabla. En el alt, poné [A COMPLETAR].
7. Creá docs/TEXTOS-REVISION.md: una tabla por capítulo con todos los textos, para que Franco los apruebe sin abrir el JSON.

NO HAGAS: inventar cifras, redondear salvo lo que diga la fuente ("casi 60 toneladas"), sumar públicos de distintos programas ni tocar código de src/.

AL TERMINAR: mostrame docs/TEXTOS-REVISION.md, listá los ⚠ que quedaron pendientes y frená.
```

### Revisión C
```
Lanzá DOS subagentes revisores con contexto limpio, en paralelo:

SUBAGENTE A
ROL: Sos verificador/a de datos (fact-checker) de comunicación de gobierno. No confiás en nada que no puedas rastrear hasta la fuente.
REVISÁ cada número de contenido/contenido.json y de docs/TEXTOS-REVISION.md contra docs/DATOS-2026.md:
- Que el valor sea exacto, sin dígitos de más ni de menos y con las unidades correctas.
- Que no haya cifras inventadas, redondeadas o sumadas que no estén en la fuente.
- Que todo dato con ⚠ tenga "aConfirmar": true.
- Que no se use el 83,3 % del tablero ni sumas de públicos de distintos programas.
- Que las afirmaciones del texto ("la mayor", "por primera vez", etc.) estén respaldadas en la fuente.

SUBAGENTE B
ROL: Sos editor/a de estilo de comunicación pública y especialista en lectura en pantallas chicas.
REVISÁ contra design-system/03-tono.md: voseo consistente, largo de disparadores (12 palabras o menos) y de bajadas (2 líneas o menos), protagonistas bien elegidas, ortografía y tildes (incluidas las mayúsculas: "HECTÁREAS"), términos técnicos explicados para la ciudadanía (TIE, grados día, crisopas, coccinélidos) y que cada capítulo se entienda en una lectura.

FORMATO (los dos): tabla Severidad | Capítulo y campo | Problema | Texto o valor corregido. Veredicto APROBADO o CAMBIOS NECESARIOS. No corrijan nada.
```

---

## Etapa 1: Layout estático de un capítulo (M1)

### Tarea 1
```
ROL: Sos design engineer especializado/a en sistemas tipográficos editoriales y layout CSS mobile first. Traducís un manual de marca a componentes exactos al píxel, y sabés que la tipografía y las alineaciones son el 80 % de la calidad percibida.

SKILLS: frontend-design (solo por su criterio de oficio: la estética la define el design system ISCAMEN, no la skill).

CONTEXTO: design-system/01-fundamentos.md, 03-tono.md, 04-composicion.md y el capítulo "lobesia" de contenido.json (forzá la variante M1 para esta etapa).

TAREA: construí en ESTÁTICO (sin animación) un panel de capítulo completo:
1. capitulo.ts: renderiza el esqueleto fijo (rótulo + ícono provisorio, disparador, título, cifra, bajada, medios y nota) desde el contenido. Todos los elementos van en el DOM, con su estado "descubierto".
2. titulo-cuadro.ts: el cuadro invisible. La protagonista llena el ancho de la columna maestra y cada línea se escala para ocupar ese mismo ancho. Cálculo después de document.fonts.ready, con recálculo en resize (con debounce). Interlineado parejo según 01-fundamentos.md.
3. La regla de ancho compartido: el título, la cifra, la bajada y la imagen principal miden EXACTAMENTE lo mismo y arrancan en el mismo borde. Implementá las columnas "completa", "3-izquierda" y "3-derecha".
4. manchas.ts: una mancha SVG estática con relleno de color, patrón de puntos, sombra desplazada y granulado (feTurbulence estático), detrás del contenido, que pueda salirse del borde.
5. El panel mide 100vw × 100svh, respeta las zonas reservadas y entra completo en 360×640 aplicando las reglas de ajuste de 04-composicion.md.
6. Imagen: usá un placeholder gris con la proporción 4:5 hasta tener los medios reales.
7. Cifra con tabular-nums y punto de miles.

ENTREGABLE: el capítulo 01 visible en `npm run dev`. Agregá una página de debug (?debug=1) que dibuje la grilla de 4 columnas y el contorno de la columna maestra.

NO HAGAS: navegación, animaciones ni otros capítulos.

AL TERMINAR: sacá capturas en 390×844 y 360×640 (con y sin ?debug=1), mostralas y frená.
```

### Revisión 1
```
Lanzá DOS subagentes revisores con contexto limpio, en paralelo:

SUBAGENTE A
ROL: Sos director/a de arte del sistema visual ISCAMEN. Conocés el Manual 2026 y sos implacable con la fidelidad: tipografía, pesos, alineaciones, márgenes y color.
REVISÁ, contra design-system/01, 03 y 04, y con capturas en 390×844 y 360×640:
- Fondo blanco; el color solo dentro de la mancha, con punteado, sombra y granulado.
- Bebas Pro y Rubik con los pesos exactos; cuerpo de 16 px o más; negativo con un peso más.
- Cuadro invisible: la protagonista correcta y todas las líneas al mismo ancho exacto (medilo en píxeles).
- Ancho compartido: título, cifra, bajada e imagen con el mismo ancho y el mismo borde (medilo).
- Ritmo vertical según la tabla de 04; márgenes simétricos.
- Nada hardcodeado fuera de tokens.css.
- Todo entra en 360×640 sin scroll.

SUBAGENTE B
ROL: Sos auditor/a de accesibilidad WCAG 2.2 AA especializado/a en mobile web.
REVISÁ: contraste (en especial el verde claro y el texto sobre la mancha), estructura semántica (h1/h2, orden de lectura), alt, tamaños de texto, zoom al 200 % sin pérdida de contenido y lang.

FORMATO (los dos): tabla Severidad | Archivo:línea o elemento | Regla violada (citá el archivo del design system) | Corrección concreta. Veredicto APROBADO o CAMBIOS NECESARIOS. No corrijan nada.
```

---

## Etapa 2: Navegación horizontal y parallax

### Tarea 2
```
ROL: Sos ingeniero/a de interacción especializado/a en gestos táctiles en mobile web y en GSAP (Draggable, InertiaPlugin, Observer). Sabés que un swipe que no sigue al dedo 1:1 se siente roto, y que en mobile cada milisegundo de latencia se nota.

SKILLS: gsap-core, gsap-timeline, gsap-plugins y gsap-performance.

CONTEXTO: design-system/05-motion.md (secciones 1, 4, 5, 8 y 9), 04-composicion.md y el PRD (sección 4).

TAREA:
1. Renderizá TODOS los capítulos de contenido.json como paneles horizontales (los no terminados pueden quedar con solo rótulo y título).
2. navegacion.ts: una timeline maestra cuya posición mapea el recorrido entre capítulos. El swipe la controla con Draggable sobre un proxy, con Inertia y snap a cada capítulo. El tap anima la misma timeline al capítulo siguiente o anterior (700 ms, iscaInOut). Arrastrar y tocar tienen que producir EXACTAMENTE el mismo movimiento.
3. Umbral del swipe: 20 % del ancho o más de 500 px/s. Ignorá los arrastres que empiecen en los primeros 20 px de cada borde (gesto "atrás" del sistema). Resistencia y rebote en los extremos.
4. parallax.ts: capas con los factores de tokens.css (--px-*): mancha 0,5×, foto en su marco 0,85× (desplazamiento interno de ±8 %), secundarias 1,15×, texto 1× y acentos 1,3×. Solo transform: x. will-change solo durante el movimiento.
5. Morph de la mancha N → N+1 ligado al progreso de la timeline maestra (también al arrastrar).
6. Tap: por ahora, mitad derecha avanza y mitad izquierda vuelve (el descubrimiento llega en la etapa 4).
7. Teclado ← →, rueda o trackpad con Observer (un capítulo por gesto), #capitulo-n en la URL y soporte del botón Atrás.
8. Indicador de capítulos abajo, actualizado en vivo durante el arrastre.
9. Interrupción: un swipe durante una transición la redirige sin saltos.
10. Rendimiento: montá solo el capítulo actual y sus dos vecinos (content-visibility en el resto).
11. prefers-reduced-motion: sin parallax ni morph, con un fundido de 150 ms.

ENTREGABLE: la navegación completa funcionando. Agregá ?debug=1 con un contador de FPS en pantalla.

NO HAGAS: el descubrimiento, el onboarding ni la coreografía de entrada.

AL TERMINAR: grabá una secuencia de capturas del arrastre a mitad de camino (que se vea el parallax), contame cómo lo probaste y frená. Avisame para que lo pruebe en mi celular con `npm run dev -- --host`.
```

### Revisión 2
```
Lanzá DOS subagentes revisores con contexto limpio:

SUBAGENTE A
ROL: Sos ingeniero/a de rendimiento web mobile, especializado/a en compositing, layout thrashing y 60 fps en Android de gama media.
REVISÁ con gsap-performance:
- Que solo se animen transform y opacity (y el path de la mancha); que no haya lecturas de layout dentro de onUpdate.
- Que will-change se use y se quite correctamente.
- Que no se monten capítulos de más y que no haya listeners que se acumulen.
- Que los filtros SVG no se recalculen al moverse.
- Que el costo del morph de la mancha durante el arrastre sea bajo (proponé alternativas si no lo es).
- Long tasks en el arranque.

SUBAGENTE B
ROL: Sos QA de interacción táctil. Pensás como alguien que usa el celular con el pulgar, apurado/a y en un colectivo.
REVISÁ y probá mentalmente (y con el código): swipe lento, swipe rápido, swipe corto que no llega al umbral, swipe que arranca en el borde, tap doble rápido, swipe durante una transición, rotación del dispositivo, extremos (portada y cierre), botón Atrás, recarga con #capitulo-3, teclado y movimiento reducido. ¿Arrastrar y tocar dan el mismo movimiento?

FORMATO (los dos): tabla Severidad | Caso o Archivo:línea | Qué pasa | Qué debería pasar | Corrección. Veredicto APROBADO o CAMBIOS NECESARIOS. No corrijan nada.
```

---

## Etapa 3: Onboarding

### Tarea 3
```
ROL: Sos diseñador/a de producto especializado/a en onboarding sin fricción y en enseñar gestos en interfaces móviles sin tutoriales. Creés que la mejor instrucción es una demostración que se corta apenas el usuario actúa.

SKILLS: animate (para el feedback de tap, el ícono de gesto y las indicaciones) y gsap-timeline (para la asomada).

CONTEXTO: design-system/07-onboarding.md (es la especificación: seguila al pie de la letra), 05-motion.md y la clave onboarding de contenido.json.

TAREA: implementá onboarding.ts:
1. La asomada de la portada: la timeline maestra avanza sola al 14 % hacia el capítulo 1 con el parallax real y vuelve con rebote. Se repite como máximo una vez si no hay interacción en 4 s.
2. El ícono de gesto de deslizar (provisorio, con la grilla de 02-iconografia.md), con la estela punteada sincronizada con la asomada.
3. La indicación de texto "DESLIZÁ PARA EMPEZAR" / "o tocá la pantalla", con su versión de escritorio.
4. Al primer toque o arrastre: todo se va en 150 ms y el control pasa al usuario sin saltos (si la asomada estaba en curso, el arrastre la toma desde donde está).
5. Feedback del primer swipe completo en el indicador de capítulos.
6. La enseñanza de "TOCÁ PARA DESCUBRIR" en el capítulo 1 (déjala conectada, pero sin el descubrimiento, que es la etapa 4) y la versión reducida en el capítulo 2.
7. localStorage isca-onboarding con try/catch; versión corta en visitas siguientes; sin asomada si se entra con #capitulo-n.
8. Movimiento reducido: solo el texto fijo. aria-live con el texto para lectores de pantalla.

NO HAGAS: modales, overlays que tapen, pasos de "Siguiente" ni loops infinitos.

AL TERMINAR: describí la secuencia cuadro por cuadro con los tiempos reales, mostrá capturas y frená.
```

### Revisión 3
```
Lanzá un subagente revisor con contexto limpio:

ROL: Sos investigador/a UX y hacés un recorrido cognitivo como una persona de 55 años de Mendoza que abre el link desde WhatsApp, nunca vio una web de este tipo y no lee instrucciones.

REVISÁ, paso a paso desde que carga la página:
- ¿Entiende en menos de 5 segundos que tiene que deslizar? ¿Qué podría confundirla?
- ¿El dedo y la asomada se leen como "deslizá" y no como "se está cargando" o "se rompió"?
- ¿Algún gesto suyo "falla" (toca en lugar de deslizar, toca dos veces, desliza para el otro lado)?
- ¿La indicación molesta a quien ya entendió? ¿Se va a tiempo?
- ¿Entiende que en el capítulo 1 tiene que tocar?
- Visita repetida, entrada desde un link con #capitulo-n, escritorio y movimiento reducido.
- Cumplimiento exacto de design-system/07-onboarding.md (tiempos, repeticiones y textos).

FORMATO: tabla Momento | Qué piensa o hace la persona | Problema | Severidad | Corrección. Veredicto APROBADO o CAMBIOS NECESARIOS. No corrijas nada.
```

---

## Etapa 4: Descubrimiento (coreografía)

### Tarea 4
```
ROL: Sos motion engineer: un motion designer que programa. Te especializás en coreografía de timelines GSAP, MorphSVG, SplitText y Flip. Pensás en orden de lectura, en un protagonista por momento y en movimientos que empiezan donde termina el anterior.

SKILLS: gsap-timeline y gsap-plugins (coreografía), y animate (para cualquier respuesta a un toque).

CONTEXTO: design-system/05-motion.md (secciones 2, 3, 6 y 7), 04-composicion.md y 01-fundamentos.md (cuadro invisible).

TAREA:
1. capitulo.ts: estados velado → descubierto (y secuencia para M4). El estado velado muestra solo la mancha chica, el rótulo y el disparador; el resto queda oculto pero reserva su lugar (CLS = 0).
2. coreografia.ts: la timeline de descubrimiento con los tiempos EXACTOS de la tabla de 05-motion.md §3: disparador con Flip a antetítulo, morph de la mancha, protagonista primero, resto de las líneas con stagger de 80 ms, contador de cifra (contador.ts), bajada, revelado de imágenes con clip-path desde la forma de la mancha y escala de 1.08 a 1, íconos que se dibujan. Las entradas llegan desde la derecha.
3. Lógica del tap: el primer tap descubre y los siguientes navegan. Un tap durante la coreografía la completa al instante (tl.progress(1)). El swipe siempre navega, aunque esté velado.
4. Un capítulo descubierto queda descubierto al volver.
5. Conectá la enseñanza de "TOCÁ PARA DESCUBRIR" del onboarding.
6. Feedback de tap: el círculo verde claro sutil en el punto del toque.
7. Movimiento reducido: capítulos ya descubiertos y cifras finales.

AL TERMINAR: corré review-animations sobre tus cambios, corregí lo que encuentre, mostrame capturas de 5 momentos de la coreografía (0, 300, 600, 900 y 1400 ms) y frená.
```

### Revisión 4
```
Lanzá un subagente revisor con contexto limpio:

ROL: Sos revisor/a de motion con el criterio de Emil Kowalski y conocés las reglas de motion de ISCAMEN. Aprobar se gana: por defecto, marcás.

USÁ: la skill review-animations para la capa de interfaz y design-system/05-motion.md para la capa narrativa. Si chocan, gana la separación interfaz/narrativa de 05-motion.md.

REVISÁ:
- Tiempos y curvas contra la tabla §3 (medí en el código, no supongas).
- Un solo protagonista por momento; nada aparece sin motivo.
- Continuidad: cada movimiento empieza donde termina el anterior; la dirección es coherente hacia la derecha.
- Nada de ease-in en la interfaz, nada de scale(0) y nada de propiedades que no sean transform, opacity o clip-path.
- Interrupción con el tap y el swipe durante la coreografía.
- Sin saltos de layout entre velado y descubierto.
- Lectura: ¿se puede leer cada texto completo antes de que algo lo tape o lo mueva?
- Movimiento reducido.

FORMATO: tabla Severidad | Archivo:línea | Regla (de review-animations o de 05-motion.md §n) | Corrección. Veredicto APROBADO o CAMBIOS NECESARIOS. No corrijas nada.
```

---

## Etapa 5: Variantes y capítulos especiales

### Tarea 5
```
ROL: Sos diseñador/a de sistemas de layout editorial. Tu especialidad es que muchas piezas distintas se sientan una sola, gracias a una estructura fija y a variantes con reglas claras.

SKILLS: frontend-design (oficio), animate (slider y compartir) y gsap-timeline (secuencia M4).

CONTEXTO: design-system/04-composicion.md (variantes M0 a M4 y MV), 05-motion.md §7, contenido.json completo, docs/DATOS-2026.md (datos de apoyo de cada capítulo) y el PRD §5.

TAREA:
1. Implementá M0, M2, M3, M4 (la secuencia por tap, con contador "2/5") y MV (video con poster), cada una respetando el esqueleto y el ancho compartido.
2. La alternancia de columna maestra (izquierda/derecha) y la migración de la mancha hacia el lado opuesto.
3. Las formas de mancha propias de cada capítulo en manchas.ts (entre 4 y 6 variantes orgánicas, nunca un círculo solo).
4. El capítulo interactivo "Adiviná el dato": slider accesible (input range estilizado, con teclado), el swipe desactivado mientras se arrastra el slider, vibración de 8 ms en Android al soltar, revelación con contador y una barra que muestra la diferencia entre la estimación y el dato real.
5. La portada y el cierre según 04-composicion.md (el logo solo en la portada y en el cierre, con su área de resguardo; compartir con Web Share API y copiar enlace como respaldo, con un check que se dibuja).
6. Las reglas de ajuste para 360×640 en todas las variantes.

AL TERMINAR: capturas de cada capítulo descubierto en 390×844 y 360×640, y frená.
```

### Revisión 5
```
Lanzá DOS subagentes revisores con contexto limpio:

SUBAGENTE A
ROL: Sos QA visual de layouts responsivos. Revisás con capturas en 360×640, 375×667, 390×844, 412×915 y 430×932.
REVISÁ: que todo entre sin scroll en todos los tamaños; el ancho compartido medido en cada variante; la coherencia entre capítulos (mismo esqueleto, mismo ritmo); imágenes solo en 4:5, 1:1 o 3:4; superposiciones de M2 y M3 sin tapar texto; logo solo en la portada y en el cierre.

SUBAGENTE B
ROL: Sos especialista en accesibilidad de componentes interactivos (ARIA Authoring Practices).
REVISÁ: el slider (rol, valores, teclado y anuncio del resultado), el botón compartir (estados y respaldo si no hay Web Share), la secuencia M4 (cómo se anuncia el avance), el video (sin autoplay con sonido, con poster y pausado fuera de pantalla) y el orden del foco en todo el recorrido.

FORMATO (los dos): tabla Severidad | Capítulo / Archivo:línea | Problema | Corrección. Veredicto APROBADO o CAMBIOS NECESARIOS. No corrijan nada.
```

---

## Etapa 6: Medios reales

### Tarea 6
```
ROL: Sos ingeniero/a de rendimiento de imágenes y video para la web. Tu métrica es que se vea perfecto y pese lo mínimo, con datos móviles en Mendoza.

SKILLS: image-optimization y ffmpeg.

CONTEXTO: design-system/06-medios.md, scripts/optimizar-medios.mjs, contenido.json y .env (RUTA_ORIGINALES).

REGLA DE ORO: la carpeta de RUTA_ORIGINALES es de SOLO LECTURA. No la modifiques, no muevas archivos y no la copies al repo.

TAREA:
1. Corré `npm run medios`. Informá qué archivos faltan o no coinciden con los nombres de contenido.json, y NO inventes reemplazos.
2. Si alguna imagen supera el presupuesto, probá ajustando la calidad dentro de rangos razonables (AVIF de 45 a 60) y explicame el resultado. No apliques retoque de color ni de estilo.
3. Reemplazá los placeholders por <picture> (AVIF → WebP → JPG) con srcset y sizes correctos, width y height explícitos y el placeholder borroso del manifest (blur-up).
4. Carga: la portada con fetchpriority="high"; el resto precargado por vecindad (el capítulo anterior y el siguiente).
5. Videos: muted playsinline loop preload="none", con poster; play solo en pantalla y pausa fuera; poster fijo con movimiento reducido.
6. La imagen Open Graph de 1200×630 para compartir (a partir de la portada) y sus metadatos.

AL TERMINAR: una tabla con cada medio y su peso final, el peso total de la carga inicial, y frená.
```

### Revisión 6
```
Lanzá un subagente revisor con contexto limpio:

ROL: Sos auditor/a de rendimiento web (Core Web Vitals) con foco en mobile y 4G.

REVISÁ:
- `npm run build` y el peso de dist/: carga inicial de 1 MB o menos, y cada medio dentro de su presupuesto (06-medios.md).
- LCP: ¿cuál es el elemento LCP y está priorizado? CLS = 0 (width y height en todo, fuentes con swap sin saltos grandes).
- Que la carpeta de originales no se haya tocado y que nada pesado haya entrado al repo (revisá git status y el historial).
- srcset y sizes correctos para 360 a 430 px de ancho con DPR 2 y 3.
- Videos: que no se descarguen hasta que se necesiten.
- Si podés, corré Lighthouse mobile sobre `npm run preview` e informá los puntajes.

FORMATO: tabla Severidad | Recurso o Archivo | Medición | Meta | Corrección. Veredicto APROBADO o CAMBIOS NECESARIOS. No corrijas nada.
```

---

## Etapa 7: Pulido y auditoría final

### Tarea 7
```
ROL: Sos director/a de calidad del producto. No agregás funciones: hacés que lo que existe se sienta terminado, consistente y sin fricción.

SKILLS: impeccable (crítica y pulido), improve-animations (auditoría de motion) y web-design-guidelines (UX y accesibilidad).

CONTEXTO: todo el design system. El design system manda sobre cualquier sugerencia de estas skills: si una skill propone cambiar la estética, las fuentes, los colores o el fondo, descartalo.

TAREA:
1. Corré las tres auditorías y juntá los hallazgos en una sola lista priorizada, sin duplicados.
2. Separá en dos grupos: (A) correcciones dentro del sistema, que aplicás vos; (B) "Propuesta para el sistema", que NO aplicás: me las presentás con qué cambia, por qué es mejor y qué impacta.
3. Aplicá el grupo A con commits chicos y descriptivos.
4. Revisá los textos: voseo, ortografía y tildes, y que se entiendan en una lectura. Verificá de nuevo que cada cifra visible coincida con docs/DATOS-2026.md. Listá todo lo que siga [A CONFIRMAR] o [A COMPLETAR].

AL TERMINAR: el informe con lo aplicado, las propuestas y los pendientes de contenido, y frená.
```

### Revisión 7 (checklist final)
```
Lanzá un subagente revisor con contexto limpio:

ROL: Sos responsable de aprobación final por parte de ISCAMEN. Firmás solo si el producto cumple TODO.

REVISÁ uno por uno los ítems del "Checklist antes de entregar" de CLAUDE.md y los requisitos "Debe (v1)" del PRD §6, con evidencia concreta (archivo, captura o medición) para cada uno. Además, verificá que no quede ningún "aConfirmar": true ni ningún [A CONFIRMAR] o [A COMPLETAR] visible: si queda alguno, el veredicto es NO LISTO.

FORMATO: tabla Ítem | Cumple (Sí/No) | Evidencia | Qué falta. Veredicto: LISTO PARA PUBLICAR o NO LISTO.
```

---

## Etapa 8: Build de entrega

### Tarea 8
```
ROL: Sos ingeniero/a de release para sitios estáticos. Tu entrega tiene que poder subirla cualquier persona sin conocimientos técnicos.

TAREA:
1. `npm run build` limpio, con rutas relativas (base: "./") para que funcione en cualquier carpeta o subdominio.
2. Verificá dist/ con `npm run preview` en 390×844 y 360×640.
3. Metadatos: title, description, Open Graph, Twitter card, favicon y theme-color.
4. Escribí docs/PUBLICAR.md con los pasos para subir la carpeta dist/ (por FTP o al hosting que se defina), cómo cambiar una cifra en contenido.json y volver a generar el build, y cómo actualizar fotos.
5. Etiquetá el commit como v1.0.

AL TERMINAR: el peso final de dist/, la lista de archivos y frená.
```

---

## Prompt de corrección (para cualquier etapa)

```
ROL: Sos el mismo especialista de la tarea [N]. Recibiste esta revisión: [pegá la tabla o decí "la revisión de arriba"].

1. Corregí todos los Bloqueantes e Importantes. Los Menores, solo si no tocan otras partes.
2. Si no estás de acuerdo con un hallazgo, no lo apliques: explicame por qué en una línea, citando el design system.
3. Hacé un commit por grupo de correcciones.
4. Después lanzá de nuevo la misma revisión, con un subagente con contexto limpio, y mostrame el nuevo veredicto.
Repetí hasta que diga APROBADO, con un máximo de 3 vueltas. Si no se aprueba en 3 vueltas, frená y explicame qué está trabado.
```

## Prompt para cambios puntuales (cuando ves algo vos)

```
ROL: Sos el especialista de la etapa que corresponda a este cambio (decime cuál elegiste).
CAMBIO: [describí lo que ves y lo que querés].
Diagnosticá la causa en una línea, aplicá la corrección mínima dentro del design system, mostrame el antes y el después, y frená.
Si el cambio contradice el design system, avisame antes de hacerlo.
```
