# Textos para revisión: Resumen ISCAMEN 2026

Los textos de la interfaz y los puntos abiertos, para aprobar sin abrir el JSON.
Cada cifra sale de `docs/DATOS-2026.md`. ⚠ = dato con duda abierta (`aConfirmar: true`).

Las cifras se muestran con el formato final (punto de miles, coma decimal y unidad con espacio). En el JSON se guardan como número.

---

## Textos de cada placa
Están en [`PLACAS.md`](PLACAS.md), con sus fotos y un renglón para pedir cambios. Se genera desde `contenido.json`, así que siempre coincide con lo publicado (última actualización: 23/12/2026).

---

## Textos de interfaz (etapa 5, para revisar)
| Dónde | Texto |
|---|---|
| Adiviná: valor del slider | {n} millones |
| Adiviná: instrucción | Mové la barra y soltá para ver la respuesta. |
| Adiviná: botón para teclado y lectores | Ver la respuesta |
| Adiviná: al revelar | Vos dijiste {n} millones |
| Opciones (Biocontenedores): instrucción | Elegí una opción. |
| Opciones (Biocontenedores): si no acierta | No es esa. ¡Probá con otra! |
| Cierre: botón | Compartir |
| Cierre: confirmaciones | ¡Gracias! · ¡Copiado! · No se copió |
| Onboarding: portada | TOCÁ PARA EMPEZAR · y deslizá para volver (escritorio: HACÉ CLIC PARA EMPEZAR · o usá las flechas) |
| Onboarding: capítulo 1 | TOCÁ LA PANTALLA (escritorio: HACÉ CLIC EN LA PANTALLA) |
| Onboarding: próximas visitas | TOCÁ PARA AVANZAR (escritorio: HACÉ CLIC PARA AVANZAR) |
| Secuencia de fotos (lector de pantalla) | Ver la foto siguiente · Foto {n} de {total}. {alt} |

---

## Pendientes ⚠
1. ~~**Mosca estéril:** período de los 1.316.139.924 exportados.~~ Confirmado por Franco el 22/12/2026: son solo de 2026.
2. ~~**Logos del cierre.**~~ Definido por Franco el 22/12/2026: ISCAMEN y Gobierno de Mendoza.
3. **Fotos (etapa 6):** revisar los textos alternativos. Sin usar en la carpeta: `Biocontenedores 1.jpg` (se ven menores y no hay autorización de imagen), `Exportación.jpg` y `Exportación 2.jpg` (Adiviná va sin fotos).
4. **Explicaciones para validar con cada área** (sugeridas en la Revisión C; no salen de DATOS): qué es la Técnica del Insecto Estéril y por qué el mosquito macho estéril no pica (02 y 03), qué es la crisopa (08), qué son los Biocontenedores (09) y para qué sirve el Laboratorio de Cannabis y Cáñamo (06).
5. **Adulto frío:** cómo se relaciona con las cifras de mosca estéril. Afecta a los capítulos 04 y 05.
6. **Dominio final:** la imagen para compartir necesita la dirección completa. Se carga en `contenido.json` (`meta.sitio`, por ejemplo `https://ejemplo.com/`) y se recompila.
7. **Fotos que faltan:** Bioplanta Santa Rosa (04) y Adulto frío (05) tienen el lugar reservado.
8. **Cifras del documento del 23/12/2026 para confirmar:** "Más de 2.392" intervenciones (12) es raro con un número exacto; las 130.000 hectáreas de Bioplanta (04) son la misma cifra que las de Lobesia (01).

## Para decidir
- ~~**Íconos y formas de la mancha.**~~ Franco confirmó el 22/12/2026 que los actuales son los definitivos.
- **Largo de la bajada:** las bajadas se acortaron para entrar en 2 líneas, tomando como referencia unos 24 caracteres por línea en 3 columnas y 32 en columna completa. Es una estimación: se confirma en la Etapa 1 con la tipografía real.
- **Propuesta para el sistema:** marcar conectores en el título ("DE", "EN", "Y"), que 01-fundamentos.md trata aparte (28 px, verde claro, filete) y hoy quedan dentro de una línea que se escala.
- **Capítulo 14:** el título "CAPACITADOS" usa masculino genérico. La opción neutra que propuso la revisión es "PERSONAS / EN MAQUINARIA".
- **Propuesta para el sistema:** sumar a cada capítulo un campo `apoyo` (una lista de 1 a 3 cifras chicas con su etiqueta). Así entrarían los datos que hoy quedan afuera (17 talleres, 47 trampas previstas, etc.) sin alargar la bajada. La lista `datos` de Barreras sanitarias (pedida el 22/12/2026) ya resuelve el caso sin fotos; falta decidir si se usa también en capítulos con fotos.

### Propuestas de la auditoría (etapa 7, sin aplicar)
- **Propuesta para el sistema:** celular acostado. En 844 × 390 el contenido no entra. Un aviso breve para girar el teléfono lo resuelve sin rediseñar cada capítulo.
- **Propuesta para el sistema:** servir Rubik desde el propio sitio en lugar de Google Fonts. Una conexión externa menos.
- **Texto:** en Cannabis, la pregunta "¿Qué inauguramos este año?", la bajada "Lo inauguramos en 2026." y la nota "Hito 2026" dicen lo mismo. Falta la función del laboratorio.
