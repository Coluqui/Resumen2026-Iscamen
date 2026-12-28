// Panel de capítulo: esqueleto fijo de 04-composicion.md y reglas de ajuste.
// Estados: velado (rótulo, disparador y mancha chica; el resto reserva su lugar) → descubierto.
// En M4, después viene la secuencia de fotos (secuencia.ts).
//
// Las capas con parallax se marcan con data-capa (ver parallax.ts). La mancha ya no vive
// en el panel: es una sola, global (manchas.ts), y el panel solo dice dónde va la suya.
import { gsap } from "gsap";

import { crearAdivina } from "./adivina";
import { formatearCifra } from "./contador";
import logoIscamenVertical from "./logos/iscamen-vertical.svg?raw";
import logoMendoza from "./logos/mendoza-vertical.svg?raw";
import { type AnclaMancha, medirAncla, medirAnclaVelada } from "./manchas";
import { crearFoto } from "./medios";
import { prepararTarjetas } from "./secuencia";
import type { Capitulo, Cifra, DatoLista, Medio, Ratio, TextosNavegacion } from "./tipos";
import { ajustarCifra, ajustarTitulo } from "./titulo-cuadro";
import { crearTrivia } from "./trivia";
import { crearVideo } from "./video";

export type EstadoCapitulo = "velado" | "descubierto" | "secuencia";

/**
 * Reglas de ajuste de 04-composicion.md, en orden. Se aplican de a una, solo mientras el
 * contenido no entre en el panel. Las secundarias (M2 y M3) van superpuestas a la principal y no
 * suman alto, así que ocultarlas no hace lugar: se ocultan al final, si la principal quedó chica.
 */
const AJUSTES = ["imagen-1-1", "bajada-chica", "ritmo-compacto", "datos-chicos", "bajada-minima", "cifra-chica", "imagen-al-resto"] as const;
/** Estos dos son solo para las fotos: se aplican si la principal quedaría más baja que esta fracción de la columna. */
const SOLO_POR_LA_FOTO: readonly string[] = ["bajada-minima", "cifra-chica"];
const MINIMO_FOTO = 0.6;

/**
 * Pantalla baja: menos de estas veces su ancho de alto. Ahí la pregunta se va al descubrir y su
 * lugar es para la foto (o la mancha, si no hay). Depende de la pantalla y no del capítulo, así todos se comportan igual.
 */
const PANTALLA_BAJA = 2.1;
/** Si la principal es más baja que esta fracción de la columna, no aguanta secundarias encima. */
const MINIMO_CON_SECUNDARIAS = 0.5;
/**
 * Alto mínimo para la mancha en los capítulos sin fotos, como fracción del ancho. Si no llega, en
 * Adiviná se compacta el ritmo.
 */
const MINIMO_MANCHA = 0.35;
/** Lo que se reserva para la mancha velada debajo de las opciones, como fracción de su tamaño. */
const MINIMO_MANCHA_TRIVIA = 0.5;

/** Dónde va la mancha del capítulo en cada estado. */
export interface AnclasCapitulo {
  final: AnclaMancha;
  velada: AnclaMancha;
}

const RATIO_CSS: Record<Ratio, string> = {
  "4:5": "var(--ratio-principal)",
  "1:1": "var(--ratio-secundaria)",
  "3:4": "var(--ratio-galeria)",
  "3:2": "var(--ratio-apaisada)",
  "16:9": "var(--ratio-video)",
};

function elemento<K extends keyof HTMLElementTagNameMap>(etiqueta: K, clase: string, texto?: string): HTMLElementTagNameMap[K] {
  const nodo = document.createElement(etiqueta);
  nodo.className = clase;
  if (texto !== undefined) nodo.textContent = texto;
  return nodo;
}

function crearRotulo(capitulo: Capitulo): HTMLElement {
  const rotulo = elemento("p", "rotulo");
  if (capitulo.icono) {
    const icono = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    icono.setAttribute("class", "rotulo__icono icono icono--48");
    icono.dataset.capa = "acentos";
    icono.setAttribute("aria-hidden", "true");
    icono.setAttribute("focusable", "false");
    // Se copian los trazos del sprite (y no un <use>) para poder animarlos por separado.
    const simbolo = document.getElementById(capitulo.icono);
    if (simbolo) {
      icono.setAttribute("viewBox", simbolo.getAttribute("viewBox") ?? "");
      icono.append(...[...simbolo.children].map((hijo) => hijo.cloneNode(true)));
      // Con largo 1, todos los trazos se dibujan igual (coreografia.ts).
      for (const trazo of icono.querySelectorAll(".ic-contorno *")) trazo.setAttribute("pathLength", "1");
    }
    rotulo.append(icono);
  }
  const texto = [capitulo.numero, capitulo.rotulo].filter(Boolean).join(" · ");
  rotulo.append(elemento("span", "rotulo__texto", texto));
  return rotulo;
}

/** Logos por el nombre que usa contenido.json. En línea: el de ISCAMEN toma el verde del token; el de Mendoza trae sus colores. */
const LOGOS: Record<string, string> = { "iscamen-vertical": logoIscamenVertical, "mendoza-vertical": logoMendoza };

function crearLogos(nombres: string[]): HTMLElement {
  const logos = elemento("div", "logo logo--cierre");
  logos.innerHTML = nombres.map((nombre) => LOGOS[nombre] ?? "").join("");
  return logos;
}

/** La pregunta es un botón real: con teclado o lector de pantalla, descubre el capítulo. */
function crearDisparador(texto: string): HTMLElement {
  const disparador = elemento("p", "disparador");
  const boton = elemento("button", "disparador__boton", texto);
  // Para el dedo es parte de la pantalla: el tap y el arrastre los maneja la navegación.
  boton.dataset.clickable = "false";
  boton.type = "button";
  boton.setAttribute("aria-expanded", "false");
  // Para Draggable no cuenta como botón: se puede empezar un swipe desde acá.
  boton.dataset.clickable = "false";
  disparador.append(boton);
  return disparador;
}

/** En el interactivo, la pregunta es la etiqueta del slider: se responde moviéndolo. */
function crearPregunta(texto: string, idSlider: string): HTMLElement {
  const disparador = elemento("p", "disparador");
  const etiqueta = elemento("label", "disparador__pregunta", texto);
  etiqueta.htmlFor = idSlider;
  disparador.append(etiqueta);
  return disparador;
}

/** Con opciones para elegir, la pregunta es solo texto: se responde con los botones de abajo. */
function crearPreguntaTrivia(texto: string, id: string): HTMLElement {
  const disparador = elemento("p", "disparador");
  const pregunta = elemento("span", "disparador__texto", texto);
  pregunta.id = id;
  disparador.append(pregunta);
  return disparador;
}

function crearIconoUI(id: string, clase: string): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", `icono icono--24 ${clase}`);
  svg.setAttribute("viewBox", "0 0 24 24");
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const simbolo = document.getElementById(id);
  if (simbolo) svg.append(...[...simbolo.children].map((hijo) => hijo.cloneNode(true)));
  for (const trazo of svg.querySelectorAll("path")) trazo.setAttribute("pathLength", "1");
  return svg;
}

/** Contador de la secuencia ("1/3"). Como el disparador, no frena un swipe que empiece ahí. */
function crearContadorFotos(textos: TextosNavegacion): HTMLElement {
  const boton = elemento("button", "secuencia");
  boton.dataset.clickable = "false";
  boton.type = "button";
  boton.dataset.clickable = "false";
  const numero = elemento("span", "secuencia__numero");
  boton.append(elemento("span", "solo-lector", `${textos.foto}: `), numero);
  return boton;
}

/** Botón redondo, solo con su ícono: el nombre se ve al pasar el mouse o con el foco, y siempre lo dice el lector. */
function redondo<E extends HTMLElement>(control: E, icono: Element, texto: string): E {
  control.classList.add("redondo");
  control.append(icono, elemento("span", "redondo__texto", texto));
  return control;
}

function crearAcciones(capitulo: Capitulo): HTMLElement {
  const acciones = elemento("div", "acciones");
  if (capitulo.compartir) {
    const boton = elemento("button", "compartir");
    boton.type = "button";
    const iconos = elemento("span", "compartir__iconos");
    iconos.append(crearIconoUI("ic-compartir", "compartir__icono"), crearIconoUI("ic-check", "compartir__check"));
    acciones.append(redondo(boton, iconos, capitulo.compartir.boton));
  }
  if (capitulo.volver) {
    const boton = elemento("button", "volver");
    boton.type = "button";
    acciones.append(redondo(boton, crearIconoUI("ic-reiniciar", "volver__icono"), capitulo.volver));
  }
  if (capitulo.enlace) {
    const enlace = elemento("a", "enlace");
    Object.assign(enlace, { href: capitulo.enlace.url, target: "_blank", rel: "noopener" });
    acciones.append(redondo(enlace, crearIconoUI("ic-info", "enlace__icono"), capitulo.enlace.texto));
  }
  return acciones;
}

/** El título como se lee: si la cifra es uno de sus renglones, va incluida. */
export function textoTitulo({ titulo, cifra }: Capitulo): string | undefined {
  const lineas = [...(titulo?.lineas ?? [])];
  if (titulo?.cifraEn !== undefined && cifra) lineas.splice(titulo.cifraEn, 0, formatearCifra(cifra));
  return lineas.join(" ") || undefined;
}

function crearTitulo(capitulo: Capitulo, id: string): HTMLElement {
  const titulo = elemento(capitulo.tipo === "portada" ? "h1" : "h2", "titulo");
  titulo.id = id;
  // Las líneas son bloques: sin esto, el lector de pantalla las lee pegadas.
  if (capitulo.titulo) titulo.setAttribute("aria-label", textoTitulo(capitulo) ?? "");
  capitulo.titulo?.lineas.forEach((texto, i) => {
    const protagonista = i === capitulo.titulo?.protagonista;
    const linea = elemento("span", `titulo__linea${protagonista ? " titulo__linea--protagonista" : ""}`);
    if (i === capitulo.titulo?.destacada) linea.classList.add("titulo__linea--destacada");
    linea.append(elemento("span", "titulo__texto", texto));
    titulo.append(linea);
  });
  const lugar = capitulo.titulo?.cifraEn;
  if (lugar !== undefined && capitulo.cifra) {
    const linea = elemento("span", "titulo__linea titulo__linea--cifra");
    linea.append(crearValor(capitulo.cifra, "titulo__texto cifra__valor"));
    titulo.insertBefore(linea, titulo.children[lugar] ?? null);
  }
  return titulo;
}

function crearValor(cifra: Cifra, clase: string): HTMLElement {
  const dato = elemento("data", clase, formatearCifra(cifra));
  dato.value = String(cifra.valor);
  return dato;
}

function crearCifra(cifra: Cifra): HTMLElement {
  const contenedor = elemento("p", "cifra");
  contenedor.append(crearValor(cifra, "cifra__valor"));
  return contenedor;
}

/** El segundo párrafo. Lo que está entre ** (el dato) va en verde y negrita. */
function crearApoyo(texto: string): HTMLElement {
  const parrafo = elemento("p", "apoyo");
  texto.split("**").forEach((parte, i) => parrafo.append(i % 2 ? elemento("strong", "apoyo__dato", parte) : parte));
  return parrafo;
}

/** Los datos de apoyo, en el lugar de las fotos o, si hay foto, entre la bajada y la foto. */
function crearDatos(datos: DatoLista[]): HTMLElement {
  // Con unidades ("42.000 kg"), las etiquetas se alinean en una columna. Sin unidades los números son
  // cortos y de largos muy distintos: cada etiqueta va pegada al suyo y se lee como una frase.
  const conUnidades = datos.some((dato) => dato.sufijo !== "");
  const lista = elemento("ul", `datos${conUnidades ? "" : " datos--frases"}`);
  // Safari deja de anunciar la lista si no tiene viñetas.
  lista.setAttribute("role", "list");
  for (const dato of datos) {
    const fila = elemento("li", "datos__fila");
    fila.append(elemento("span", "datos__cifra", formatearCifra(dato)), " ", elemento("span", "datos__etiqueta", dato.etiqueta));
    lista.append(fila);
  }
  return lista;
}

/** El lugar de una foto que todavía no está: un marco neutro con el ícono del capítulo. */
function crearReservado(marco: HTMLElement, icono?: string): HTMLElement {
  marco.classList.add("medio--reservado");
  marco.setAttribute("aria-hidden", "true");
  const simbolo = icono && document.getElementById(icono);
  if (simbolo) {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "medio__reserva icono");
    svg.setAttribute("viewBox", simbolo.getAttribute("viewBox") ?? "");
    svg.append(...[...simbolo.children].map((hijo) => hijo.cloneNode(true)));
    marco.append(svg);
  }
  return marco;
}

/**
 * Un marco con la proporción del medio y, adentro, la foto, más ancha que el marco para que se
 * vea el desplazamiento interno del parallax. Si falta optimizar la foto, un rayado con su nombre.
 */
function crearMedio(medio: Medio, rol: "principal" | "secundaria" | "tarjeta", icono?: string): HTMLElement {
  const marco = elemento("div", `medio medio--${rol}`);
  marco.style.setProperty("--medio-ratio", RATIO_CSS[medio.ratio]);
  // Una escena ancha no pasa a cuadrada en pantallas chicas: perdería los costados.
  marco.toggleAttribute("data-ancha", medio.ratio === "3:2" || medio.ratio === "16:9");
  // La principal se queda con el panel y su foto se desplaza adentro; la secundaria se adelanta entera.
  if (rol === "secundaria") marco.dataset.capa = "secundaria";
  if (!medio.archivo) return crearReservado(marco, icono);
  const foto = elemento("div", "medio__foto");
  const real = crearFoto(medio.archivo, medio.alt);
  if (real) {
    foto.style.backgroundImage = `url("${real.placeholder}")`;
    foto.append(real.imagen);
    // El video va sobre su primer cuadro, que es una foto como las demás: se ve hasta que arranca.
    if (real.video) foto.append(crearVideo(real.video));
    // Si el marco es más bajo que la foto (1:1 en pantallas chicas), se conserva el foco.
    if (medio.completa) {
      marco.classList.add("medio--completa");
      marco.style.setProperty("--foto-ratio", String(real.ratio));
    } else if (Array.isArray(medio.foco)) marco.style.setProperty("--foco-y", `${medio.foco[1] * 100}%`);
  } else {
    marco.classList.add("medio--placeholder");
    marco.setAttribute("role", "img");
    marco.setAttribute("aria-label", medio.alt);
    foto.textContent = medio.archivo;
  }
  // La completa no tiene de dónde correrse: se queda con su marco.
  if (rol !== "secundaria" && !medio.completa) foto.dataset.capa = "foto-marco";
  marco.append(foto);
  return marco;
}

export function renderizarCapitulo(capitulo: Capitulo, indice: number, textos: TextosNavegacion): HTMLElement {
  const panel = elemento("section", "capitulo");
  // No se llama "capitulo-n" a propósito: si el id coincidiera con el #capitulo-n de la URL,
  // el navegador haría scroll hasta el panel y rompería el layout de transforms.
  panel.id = `panel-${indice}`;
  panel.dataset.indice = String(indice);
  panel.dataset.id = capitulo.id;
  panel.dataset.columna = capitulo.columna;
  panel.dataset.variante = capitulo.variante;
  if (capitulo.tipo) panel.dataset.tipo = capitulo.tipo;
  panel.dataset.estado = (capitulo.disparador ? "velado" : "descubierto") satisfies EstadoCapitulo;
  panel.dataset.ajuste = "";

  const contenido = elemento("div", "capitulo__contenido");
  if (capitulo.rotulo) contenido.append(crearRotulo(capitulo));
  if (capitulo.antetitulo) contenido.append(elemento("p", "antetitulo", capitulo.antetitulo));
  if (capitulo.slider) {
    const idSlider = `${panel.id}-slider`;
    contenido.append(crearPregunta(capitulo.disparador ?? "", idSlider), crearAdivina(capitulo.slider, idSlider));
  } else if (capitulo.trivia && capitulo.cifra) {
    const idPregunta = `${panel.id}-pregunta`;
    contenido.append(crearPreguntaTrivia(capitulo.disparador ?? "", idPregunta), crearTrivia(capitulo.trivia, capitulo.cifra, idPregunta));
  } else if (capitulo.disparador) contenido.append(crearDisparador(capitulo.disparador));
  if (capitulo.titulo) {
    const idTitulo = `${panel.id}-titulo`;
    contenido.append(crearTitulo(capitulo, idTitulo));
    panel.setAttribute("aria-labelledby", idTitulo);
  }
  if (capitulo.cifra && capitulo.titulo?.cifraEn === undefined) contenido.append(crearCifra(capitulo.cifra));
  // Después de una barra se puede cortar el renglón.
  contenido.append(elemento("p", "bajada", capitulo.bajada.replaceAll("/", "/\u200b")));
  if (capitulo.apoyo) contenido.append(crearApoyo(capitulo.apoyo));
  if (capitulo.datos) contenido.append(crearDatos(capitulo.datos));

  if (capitulo.medios.length > 0) {
    const medios = elemento("div", "medios");
    const [principal, ...resto] = capitulo.medios;
    const enSecuencia = capitulo.variante === "M4";
    medios.append(crearMedio(principal, "principal", capitulo.icono));
    for (const medio of resto) medios.append(crearMedio(medio, enSecuencia ? "tarjeta" : "secundaria", capitulo.icono));
    if (enSecuencia) medios.firstElementChild?.classList.add("medio--tarjeta");
    contenido.append(medios);
    if (enSecuencia && resto.length > 0) contenido.append(crearContadorFotos(textos));
  }
  if (capitulo.nota) contenido.append(elemento("p", "nota", capitulo.nota));
  if (capitulo.tipo === "cierre") {
    if (capitulo.logos) contenido.append(crearLogos(capitulo.logos));
    contenido.append(crearAcciones(capitulo));
  }

  panel.append(contenido);
  if (capitulo.variante === "M4") prepararTarjetas(panel);
  return panel;
}

export const estaVelado = (panel: HTMLElement) => panel.dataset.estado === "velado";

/** Lo que el velo corre de su lugar definitivo. */
export const corridosPorElVelo = (panel: HTMLElement) => [...panel.querySelectorAll<HTMLElement>(".disparador, .rotulo__texto")];

/** En pantallas bajas, la pregunta no queda como antetítulo. */
export const sinPregunta = (panel: HTMLElement) => (panel.dataset.ajuste ?? "").split(" ").includes("sin-pregunta");

function limpiarVelo(panel: HTMLElement): void {
  const corridos = corridosPorElVelo(panel);
  if (corridos.length > 0) gsap.set(corridos, { clearProps: "transform" });
}

/** Pasa a "descubierto". Con `directo`, el disparador va a su lugar sin animarse. */
export function quitarVelo(panel: HTMLElement, directo = false): void {
  panel.dataset.estado = "descubierto" satisfies EstadoCapitulo;
  panel.querySelector(".disparador__boton")?.setAttribute("aria-expanded", "true");
  if (directo) limpiarVelo(panel);
}

/**
 * Velado, el disparador se ve más grande y centrado entre el rótulo y la mancha, y el rótulo
 * se alinea a su borde (el ícono todavía no está). Es solo un
 * transform sobre su lugar definitivo (la técnica FLIP): así no hay saltos de layout ni
 * cambian los cortes de línea cuando sube. Una pregunta larga crece menos, para no pisar la mancha.
 *
 * Con opciones para elegir, el orden es pregunta, opciones y mancha: devuelve dónde queda la mancha.
 */
function ubicarDisparadorVelado(panel: HTMLElement, contenido: HTMLElement, marco: DOMRect, velada: AnclaMancha, fondo: number): AnclaMancha {
  const disparador = panel.querySelector<HTMLElement>(".disparador");
  const boton = disparador?.firstElementChild;
  // En el interactivo la pregunta no se mueve: abajo está el slider.
  if (!disparador || !boton || panel.dataset.tipo === "interactivo") return velada;
  const estilo = getComputedStyle(contenido);
  const derecha = contenido.getBoundingClientRect().right - parseFloat(estilo.paddingRight);
  const util = derecha - contenido.getBoundingClientRect().left - parseFloat(estilo.paddingLeft);

  const rango = document.createRange();
  rango.selectNodeContents(boton);
  const texto = rango.getBoundingClientRect();
  const caja = disparador.getBoundingClientRect();
  const deseada = parseFloat(estilo.getPropertyValue("--t-disparador-velado")) / parseFloat(getComputedStyle(disparador).fontSize);
  const arriba = panel.querySelector(".rotulo")?.getBoundingClientRect().bottom ?? caja.top;
  const trivia = panel.querySelector<HTMLElement>(".trivia");
  const aire = parseFloat(estilo.getPropertyValue("--s-4"));
  const lugar = (trivia ? fondo - trivia.offsetHeight - velada.ancho * MINIMO_MANCHA_TRIVIA - aire : marco.top + velada.y) - arriba - 2 * aire;
  const escala = Math.max(1, Math.min(deseada, util / texto.width, lugar / caja.height));

  const libre = marco.top + velada.y - arriba - caja.height * escala;
  const x = trivia ? derecha - util - caja.left : Math.min(0, derecha - (caja.left + texto.width * escala));
  const rotulo = panel.querySelector(".rotulo__texto");
  if (rotulo) gsap.set(rotulo, { x: caja.left + x - rotulo.getBoundingClientRect().left });
  gsap.set(disparador, {
    transformOrigin: "0 0",
    scale: escala,
    x,
    y: trivia ? arriba + aire - caja.top : Math.max(0, arriba + libre / 2 - caja.top),
  });
  if (!trivia) return velada;

  const inicio = arriba + 2 * aire + caja.height * escala;
  trivia.style.top = `${inicio - contenido.getBoundingClientRect().top}px`;
  const debajo = inicio + trivia.offsetHeight + aire;
  const ancho = Math.max(0, Math.min(velada.ancho, fondo - debajo));
  return { x: velada.x + (velada.ancho - ancho) / 2, y: (debajo + fondo - ancho) / 2 - marco.top, ancho };
}

/** Cuántos px se pasa el contenido del área útil del panel (0 si entra). */
function desborde(contenido: HTMLElement): number {
  const ultimo = contenido.lastElementChild;
  if (!ultimo) return 0;
  const caja = contenido.getBoundingClientRect();
  const limite = caja.bottom - parseFloat(getComputedStyle(contenido).paddingBottom);
  return Math.max(0, ultimo.getBoundingClientRect().bottom - limite);
}

function agregarAjuste(panel: HTMLElement, ajuste: string): void {
  panel.dataset.ajuste = `${panel.dataset.ajuste ?? ""} ${ajuste}`.trim();
}

/**
 * Calcula el cuadro invisible, la cifra y las reglas de ajuste, y devuelve dónde va la
 * mancha del capítulo. Se llama después de cargar las fuentes y en cada resize.
 */
export function ajustarCapitulo(panel: HTMLElement): AnclasCapitulo {
  panel.dataset.ajuste = "";
  panel.style.removeProperty("--medio-lado");
  panel.style.removeProperty("--medio-alto");

  const contenido = panel.querySelector<HTMLElement>(".capitulo__contenido");
  const titulo = panel.querySelector<HTMLElement>(".titulo");
  // Dentro del título, la cifra es una línea más del cuadro invisible.
  const cifra = panel.querySelector<HTMLElement>(".cifra > .cifra__valor");
  const principal = panel.querySelector<HTMLElement>(".medio--principal");
  if (!contenido) throw new Error("capitulo.ts: el panel no tiene .capitulo__contenido");
  // Se mide todo en su lugar definitivo.
  limpiarVelo(panel);

  // El ancho de la columna maestra: lo da la grilla en cualquier bloque de la columna.
  const ancho = (titulo ?? panel.querySelector(".bajada") ?? contenido).getBoundingClientRect().width;
  const pantalla = contenido.getBoundingClientRect();
  const baja = pantalla.height < pantalla.width * PANTALLA_BAJA;
  // En la portada, "2026" llena el ancho y es muy alto: en pantallas bajas le deja ese lugar a la foto.
  if (titulo) ajustarTitulo(titulo, ancho, baja && panel.dataset.tipo === "portada");
  if (cifra) ajustarCifra(cifra, ancho);

  const datos = panel.querySelector<HTMLElement>(".datos");
  if (panel.dataset.tipo !== "interactivo" && panel.querySelector(".disparador") && baja) {
    agregarAjuste(panel, "sin-pregunta");
  }

  for (const ajuste of AJUSTES) {
    const sobra = desborde(contenido);
    if (sobra === 0) break;
    if (SOLO_POR_LA_FOTO.includes(ajuste)) {
      if (!principal || panel.dataset.tipo === "portada" || principal.getBoundingClientRect().height - sobra >= ancho * MINIMO_FOTO) continue;
    }
    if (ajuste === "imagen-al-resto") {
      if (!principal) break;
      // Nunca negativo: CSS lo descartaría y la imagen volvería a su tamaño completo, tapando la nota.
      const lado = Math.max(0, Math.floor(principal.getBoundingClientRect().height - sobra));
      // La portada achica la foto entera (pedido de Franco); los capítulos conservan el ancho.
      if (panel.dataset.tipo === "portada") panel.style.setProperty("--medio-lado", `${lado}px`);
      else {
        panel.style.setProperty("--medio-alto", `${lado}px`);
        agregarAjuste(panel, "foto-apaisada");
      }
    }
    agregarAjuste(panel, ajuste);
    if (ajuste === "cifra-chica" && cifra) ajustarCifra(cifra, ancho);
  }

  if (principal && principal.getBoundingClientRect().height < ancho * MINIMO_CON_SECUNDARIAS) agregarAjuste(panel, "sin-secundaria");

  if (panel.dataset.tipo === "interactivo") {
    const arriba = panel.querySelector(".bajada")?.getBoundingClientRect().bottom ?? 0;
    const abajo = panel.querySelector(".nota")?.getBoundingClientRect().top ?? Infinity;
    if (abajo - arriba < panel.getBoundingClientRect().width * MINIMO_MANCHA) agregarAjuste(panel, "ritmo-compacto");
  }

  // Franja libre de texto: entre el final de la bajada y el principio de la nota. Con imagen
  // y sin nota (la portada), hasta el final del área útil: debajo va la indicación.
  const marco = panel.getBoundingClientRect();
  const bajada = (principal && datos ? datos : panel.querySelector(".bajada"))?.getBoundingClientRect();
  const nota = panel.querySelector(".nota")?.getBoundingClientRect();
  const fondo = marco.bottom - parseFloat(getComputedStyle(contenido).paddingBottom);
  const logo = panel.querySelector(".capitulo__contenido > .logo--cierre")?.getBoundingClientRect();
  const limite = nota?.top ?? (principal ? fondo : undefined);
  const franja = bajada && limite !== undefined ? { arriba: bajada.bottom - marco.top, abajo: limite - marco.top } : undefined;
  const alLado = datos ?? panel.querySelector<HTMLElement>(".apoyo");
  const final = medirAncla(panel, principal ?? alLado ?? contenido, panel.dataset.columna as Capitulo["columna"], franja);
  // Al lado de una lista de datos o del apoyo, la mancha se queda en la columna libre: nunca debajo del texto.
  if (alLado && !principal) {
    const lista = alLado.getBoundingClientRect();
    const aire = parseFloat(getComputedStyle(contenido).getPropertyValue("--s-4"));
    final.x = panel.dataset.columna === "3-derecha" ? lista.left - marco.left - aire - final.ancho : lista.right - marco.left + aire;
    // Sin pisar la barra de progreso.
    final.y = Math.min(final.y, fondo - marco.top - final.ancho);
  }
  // En el cierre la mancha desaparece: se achica hasta perderse detrás del logo.
  if (logo) Object.assign(final, { x: logo.left + logo.width / 2 - marco.left, y: logo.top + logo.height / 2 - marco.top, ancho: 0 });
  const velada = medirAnclaVelada(final, contenido, fondo - marco.top);
  return { final, velada: estaVelado(panel) ? ubicarDisparadorVelado(panel, contenido, marco, velada, fondo) : velada };
}
