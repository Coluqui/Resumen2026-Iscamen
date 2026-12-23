// La mancha (01-fundamentos.md): forma orgánica de color detrás del contenido, con
// relleno, punteado, sombra desplazada y granulado estático.
//
// Etapa 2: hay UNA sola mancha, en una capa fija detrás de los paneles. Cada capítulo
// define dónde iría su mancha (ancla) y qué forma tiene; la timeline maestra la lleva de
// una a otra con MorphSVG y la mueve con el parallax de la capa 0 (05-motion.md §4 y §5).
//
// La forma vive una sola vez en <defs> y las cuatro capas (sombra, color, punteado y
// grano) la usan con <use>: el morph cambia un solo `d` por cuadro.
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import type { Columna } from "./tipos";

const SVG = "http://www.w3.org/2000/svg";

/** Todas las formas comparten esta caja, así el morph trabaja en un mismo sistema. */
const CAJA = 400;

/** Ancho de la mancha como fracción del ancho del contenido (01-fundamentos: de 0,6 a 1,1). */
const ANCHO = 0.85;
/**
 * Dónde arranca la mancha, como fracción del ancho de la imagen principal, medido desde
 * el borde de la columna maestra hacia el lado libre. Así se asoma por la columna vacía.
 */
const INICIO = 0.45;

// Una forma por capítulo, de 4 a 6 en total (01-fundamentos). La primera es la de Lobesia,
// aprobada en la etapa 1. Franco confirmó las seis como definitivas.
const FORMAS = [
  "M214 18C296 12 374 58 388 140c14 80-26 112-18 170 8 58-58 92-132 84-70-8-92-40-148-34-56 6-86-44-78-104 8-58 48-72 44-132-4-62 66-100 158-106z",
  "M389 206C388 250 345 314 303 339C262 364 175 371 137 355C100 339 94 281 77 244C60 206 22 164 35 129C49 94 113 44 158 34C204 25 270 42 308 70C347 99 390 161 389 206z",
  "M367 208C366 246 341 265 313 289C284 314 234 347 197 355C161 362 121 362 92 334C64 306 22 226 26 184C30 143 84 113 114 85C144 56 174 18 208 14C242 10 292 29 319 61C345 94 368 170 367 208z",
  "M387 213C393 252 350 313 307 330C264 346 175 333 130 311C84 288 37 234 36 195C34 156 81 94 121 78C161 61 232 71 277 94C321 116 382 173 387 213z",
  "M344 214C347 245 326 275 303 296C280 317 231 335 205 338C180 341 170 325 151 313C131 300 103 294 88 265C73 236 61 172 63 139C66 107 73 89 103 69C134 49 215 13 245 19C275 25 268 74 284 106C301 139 341 182 344 214z",
  "M363 223C364 267 330 300 298 320C265 340 207 355 168 346C129 336 83 293 64 262C45 231 34 195 55 158C76 121 152 54 191 38C230 22 260 30 289 61C317 92 361 180 363 223z",
];

/**
 * Forma de la mancha de un capítulo velado: chica y orgánica, igual para todos (nunca un
 * círculo solo). Al descubrir se transforma en la del capítulo.
 */
export const FORMA_VELADA = "M212 30C286 26 316 92 348 150C382 212 376 300 306 340C244 376 184 338 122 326C58 312 20 252 38 184C52 128 100 118 126 86C152 54 160 33 212 30z";
/** Ancho de la mancha velada, como fracción del ancho base. */
const ANCHO_VELADA = 0.5;

/** Granulado: tamaño de la tesela de ruido, en px de pantalla, y semilla fija. */
const GRANO = { tesela: 128, semilla: 7 };

/** Dónde va la mancha de un capítulo, en px relativos al panel en reposo. */
export interface AnclaMancha {
  x: number;
  y: number;
  /** Ancho en px. La escala se calcula contra el ancho base de la mancha. */
  ancho: number;
}

export interface Mancha {
  /** Capa 0 del parallax (se mueve con --px-mancha). */
  capa: HTMLElement;
  /** Lleva la mancha de un ancla a otra (x, y, scale). */
  ancla: HTMLElement;
  svg: SVGSVGElement;
  /** El único trazado: lo transforma el morph. */
  forma: SVGPathElement;
}

function nodo<K extends keyof SVGElementTagNameMap>(etiqueta: K, atributos: Record<string, string> = {}): SVGElementTagNameMap[K] {
  const elemento = document.createElementNS(SVG, etiqueta);
  for (const [clave, valor] of Object.entries(atributos)) elemento.setAttribute(clave, valor);
  return elemento;
}

/**
 * Tesela de ruido gris generada una sola vez. Reemplaza al feTurbulence de la etapa 1:
 * un filtro sobre una forma que se transforma se recalcula en cada cuadro, y 05-motion §9
 * pide que el granulado sea estático. Una imagen en un <pattern> no se recalcula.
 */
function teselaGrano(): string {
  const lado = GRANO.tesela;
  const lienzo = Object.assign(document.createElement("canvas"), { width: lado, height: lado });
  const contexto = lienzo.getContext("2d");
  if (!contexto) return "";
  const imagen = contexto.createImageData(lado, lado);
  // Generador determinista (mulberry32): el grano es siempre el mismo.
  let s = GRANO.semilla;
  const azar = () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = 0; i < imagen.data.length; i += 4) {
    const gris = Math.round(azar() * 255);
    imagen.data[i] = imagen.data[i + 1] = imagen.data[i + 2] = gris;
    imagen.data[i + 3] = Math.round((0.3 + azar() * 0.4) * 255);
  }
  contexto.putImageData(imagen, 0, 0);
  return lienzo.toDataURL("image/png");
}

/** Crea la mancha global. Va en una capa fija detrás de los paneles. */
export function crearMancha(): Mancha {
  const capa = document.createElement("div");
  capa.className = "mancha-capa";
  capa.dataset.capa = "mancha";
  capa.setAttribute("aria-hidden", "true");

  const ancla = document.createElement("div");
  ancla.className = "mancha-ancla";

  const svg = nodo("svg", { class: "mancha", viewBox: `0 0 ${CAJA} ${CAJA}`, overflow: "visible", focusable: "false" });
  const defs = nodo("defs");
  const forma = nodo("path", { id: "mancha-forma", d: FORMAS[0] });

  const punteado = nodo("pattern", { id: "mancha-punteado", patternUnits: "userSpaceOnUse" });
  punteado.append(nodo("circle", { class: "mancha__punto" }));

  const grano = nodo("pattern", { id: "mancha-grano", patternUnits: "userSpaceOnUse" });
  grano.append(nodo("image", { href: teselaGrano(), preserveAspectRatio: "none" }));

  defs.append(forma, punteado, grano);
  svg.append(
    defs,
    nodo("use", { class: "mancha__sombra", href: "#mancha-forma" }),
    nodo("use", { class: "mancha__color", href: "#mancha-forma" }),
    nodo("use", { class: "mancha__punteado", href: "#mancha-forma", fill: "url(#mancha-punteado)" }),
    nodo("use", { class: "mancha__grano", href: "#mancha-forma", fill: "url(#mancha-grano)" }),
  );

  ancla.append(svg);
  capa.append(ancla);
  return { capa, ancla, svg, forma };
}

const espejos = new Map<string, string>();

/** Espeja un trazado en x dentro de la caja (para la columna 3-derecha). */
function espejar(d: string): string {
  let espejado = espejos.get(d);
  if (!espejado) {
    const crudo = MorphSVGPlugin.stringToRawPath(d);
    for (const segmento of crudo) {
      for (let i = 0; i < segmento.length; i += 2) segmento[i] = CAJA - segmento[i];
    }
    espejado = MorphSVGPlugin.rawPathToString(crudo);
    espejos.set(d, espejado);
  }
  return espejado;
}

/**
 * Forma del capítulo `indice`. En 3-derecha se espeja y mira hacia el lado libre. Se
 * espeja el trazado (y no el elemento) para que el morph entre capítulos sea continuo.
 */
export function trazadoMancha(indice: number, columna: Columna): string {
  // Lobesia (índice 1) conserva su forma de la etapa 1.
  const d = FORMAS[(indice - 1 + FORMAS.length) % FORMAS.length];
  return columna === "3-derecha" ? espejar(d) : d;
}

/**
 * Dónde va la mancha del capítulo: detrás de la imagen principal, asomándose por el lado
 * libre de la columna maestra. Todo en px relativos al panel.
 *
 * `franja` es el alto libre de texto alrededor del ancla: la mancha nunca pasa por debajo
 * de un texto en negro (contraste AA), así que se achica y se corre para quedar adentro.
 */
export function medirAncla(
  panel: HTMLElement,
  ancla: HTMLElement,
  columna: Columna,
  franja?: { arriba: number; abajo: number },
): AnclaMancha {
  const contenido = panel.querySelector<HTMLElement>(".capitulo__contenido") ?? panel;
  const marco = panel.getBoundingClientRect();
  const caja = ancla.getBoundingClientRect();

  const altoLibre = franja ? franja.abajo - franja.arriba : Infinity;
  const ancho = Math.min(anchoBase(contenido), altoLibre);
  const alto = ancho; // la caja es cuadrada
  const izquierdaAncla = caja.left - marco.left;

  let x: number;
  // En la portada la foto es más angosta que la columna: la mancha se asoma por la derecha.
  if (columna === "3-izquierda" || (columna === "completa" && ancla !== contenido)) x = izquierdaAncla + caja.width * INICIO;
  else if (columna === "3-derecha") x = izquierdaAncla + caja.width * (1 - INICIO) - ancho;
  else x = izquierdaAncla + (caja.width - ancho) / 2;

  const centrada = caja.top - marco.top + (caja.height - alto) / 2;
  const y = franja ? Math.min(Math.max(centrada, franja.arriba), franja.abajo - alto) : centrada;
  return { x, y, ancho };
}

/** La mancha velada va donde después crece la final. `limite` es el borde de abajo del área útil. */
export function medirAnclaVelada(final: AnclaMancha, contenido: HTMLElement, limite: number): AnclaMancha {
  const ancho = anchoBase(contenido) * ANCHO_VELADA;
  const caja = contenido.getBoundingClientRect();
  const estilo = getComputedStyle(contenido);
  // En escritorio la columna va centrada: los topes se miden desde el borde del panel.
  const inicio = caja.left - (contenido.parentElement?.getBoundingClientRect().left ?? 0);
  const izquierda = inicio + parseFloat(estilo.paddingLeft);
  const derecha = inicio + caja.width - parseFloat(estilo.paddingRight) - ancho;
  return {
    // Siempre entera en pantalla: es lo que invita a tocar.
    x: Math.min(Math.max(final.x + (final.ancho - ancho) / 2, izquierda), derecha),
    y: Math.min(final.y + (final.ancho - ancho) / 2, limite - ancho),
    ancho,
  };
}

/** Ancho de la mancha sin restricciones de franja: es la medida base del SVG. */
export function anchoBase(contenido: HTMLElement): number {
  return contenido.getBoundingClientRect().width * ANCHO;
}

const token = (estilo: CSSStyleDeclaration, nombre: string) => parseFloat(estilo.getPropertyValue(nombre));

/**
 * Fija el tamaño base del SVG y pasa las medidas de textura (en px de pantalla, desde
 * tokens.css) a unidades del viewBox. Se llama al arrancar y en cada resize, nunca
 * durante una transición: el movimiento es solo transform.
 */
export function configurarMancha(mancha: Mancha, base: number): void {
  const { svg } = mancha;
  svg.style.width = `${base}px`;
  svg.style.height = `${base}px`;

  const estilo = getComputedStyle(svg);
  const escala = CAJA / base; // px de pantalla → unidades del viewBox
  const paso = token(estilo, "--punteado-tamano") * escala;
  const punteado = svg.querySelector("#mancha-punteado");
  const punto = svg.querySelector(".mancha__punto");
  punteado?.setAttribute("width", String(paso));
  punteado?.setAttribute("height", String(paso));
  punto?.setAttribute("cx", String(paso / 2));
  punto?.setAttribute("cy", String(paso / 2));
  punto?.setAttribute("r", String(token(estilo, "--punteado-radio") * escala));

  const tesela = String(GRANO.tesela * escala);
  const grano = svg.querySelector("#mancha-grano");
  const imagen = grano?.querySelector("image");
  for (const elemento of [grano, imagen]) {
    elemento?.setAttribute("width", tesela);
    elemento?.setAttribute("height", tesela);
  }

  const sombraX = token(estilo, "--mancha-sombra-x") * escala;
  const sombraY = token(estilo, "--mancha-sombra-y") * escala;
  svg.querySelector(".mancha__sombra")?.setAttribute("transform", `translate(${sombraX} ${sombraY})`);
}
