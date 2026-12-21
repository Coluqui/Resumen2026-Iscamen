// La mancha (01-fundamentos.md): forma orgánica de color detrás del contenido, con
// relleno, punteado, sombra desplazada y granulado estático. Etapa 1: una sola forma,
// estática y en su estado final (descubierto). El morph entre capítulos llega en la etapa 2.
import type { Columna } from "./tipos";

const SVG = "http://www.w3.org/2000/svg";

interface Forma {
  /** Trazado en el sistema de coordenadas de `caja`. */
  d: string;
  caja: { ancho: number; alto: number };
  /** Ancho de la mancha como fracción del ancho del panel (01-fundamentos: de 0,6 a 1,1). */
  ancho: number;
  /**
   * Dónde arranca la mancha, como fracción del ancho de la imagen principal, medido desde
   * el borde de la columna maestra hacia el lado libre. Así se asoma por la columna vacía.
   */
  inicio: number;
}

// Una forma por capítulo (de 4 a 6 en total, etapa 5). Por ahora solo la de Lobesia.
const FORMAS: Record<string, Forma> = {
  lobesia: {
    d: "M214 18C296 12 374 58 388 140c14 80-26 112-18 170 8 58-58 92-132 84-70-8-92-40-148-34-56 6-86-44-78-104 8-58 48-72 44-132-4-62 66-100 158-106z",
    caja: { ancho: 400, alto: 400 },
    ancho: 0.85,
    inicio: 0.45,
  },
};

/** Parámetros del ruido del granulado. No son medidas de layout: definen la textura. */
const GRANO = { frecuencia: "0.9", octavas: "2", semilla: "7" };

const forma = (idCapitulo: string): Forma => FORMAS[idCapitulo] ?? FORMAS.lobesia;

function nodo<K extends keyof SVGElementTagNameMap>(etiqueta: K, atributos: Record<string, string> = {}): SVGElementTagNameMap[K] {
  const elemento = document.createElementNS(SVG, etiqueta);
  for (const [clave, valor] of Object.entries(atributos)) elemento.setAttribute(clave, valor);
  return elemento;
}

export function crearMancha(idCapitulo: string): SVGSVGElement {
  const { d, caja } = forma(idCapitulo);
  const idPunteado = `mancha-punteado-${idCapitulo}`;
  const idGrano = `mancha-grano-${idCapitulo}`;

  const svg = nodo("svg", {
    class: "mancha",
    viewBox: `0 0 ${caja.ancho} ${caja.alto}`,
    overflow: "visible",
    "aria-hidden": "true",
    focusable: "false",
  });
  svg.dataset.forma = idCapitulo in FORMAS ? idCapitulo : "lobesia";

  const defs = nodo("defs");
  const patron = nodo("pattern", { id: idPunteado, patternUnits: "userSpaceOnUse" });
  patron.append(nodo("circle", { class: "mancha__punto" }));

  // El ruido se genera una sola vez, en escala de grises, y se recorta a la forma.
  const filtro = nodo("filter", { id: idGrano, x: "0", y: "0", width: "100%", height: "100%" });
  filtro.append(
    nodo("feTurbulence", {
      type: "fractalNoise",
      baseFrequency: GRANO.frecuencia,
      numOctaves: GRANO.octavas,
      seed: GRANO.semilla,
      stitchTiles: "stitch",
    }),
    nodo("feColorMatrix", { type: "saturate", values: "0" }),
    nodo("feComposite", { in2: "SourceGraphic", operator: "in" }),
  );
  defs.append(patron, filtro);

  const grupo = nodo("g", { class: "mancha__forma" });
  grupo.append(
    nodo("path", { class: "mancha__sombra", d }),
    nodo("path", { class: "mancha__color", d }),
    nodo("path", { class: "mancha__punteado", d, fill: `url(#${idPunteado})` }),
    nodo("path", { class: "mancha__grano", d, filter: `url(#${idGrano})` }),
  );
  svg.append(defs, grupo);
  return svg;
}

const token = (estilo: CSSStyleDeclaration, nombre: string) => parseFloat(estilo.getPropertyValue(nombre));

/**
 * Ubica la mancha detrás de la imagen principal, asomándose por el lado libre de la
 * columna maestra, y pasa las medidas de textura (en px de pantalla, desde tokens.css)
 * a unidades del viewBox.
 *
 * `franja` (en px, relativa al panel) es el alto libre de texto alrededor del ancla: la
 * mancha nunca pasa por debajo de un texto en negro (contraste AA), así que se achica y
 * se corre para quedar dentro de esa franja.
 */
export function posicionarMancha(
  svg: SVGSVGElement,
  panel: HTMLElement,
  ancla: HTMLElement,
  columna: Columna,
  franja?: { arriba: number; abajo: number },
): void {
  const datos = FORMAS[svg.dataset.forma ?? "lobesia"];
  const contenido = panel.querySelector<HTMLElement>(".capitulo__contenido") ?? panel;
  const marco = panel.getBoundingClientRect();
  const caja = ancla.getBoundingClientRect();

  const proporcion = datos.caja.alto / datos.caja.ancho;
  const altoLibre = franja ? franja.abajo - franja.arriba : Infinity;
  const ancho = Math.min(contenido.getBoundingClientRect().width * datos.ancho, altoLibre / proporcion);
  const alto = ancho * proporcion;
  const izquierdaAncla = caja.left - marco.left;

  let izquierda: number;
  if (columna === "3-izquierda") izquierda = izquierdaAncla + caja.width * datos.inicio;
  else if (columna === "3-derecha") izquierda = izquierdaAncla + caja.width * (1 - datos.inicio) - ancho;
  else izquierda = izquierdaAncla + (caja.width - ancho) / 2;

  svg.style.width = `${ancho}px`;
  svg.style.height = `${alto}px`;
  svg.style.left = `${izquierda}px`;
  const centrada = caja.top - marco.top + (caja.height - alto) / 2;
  svg.style.top = `${franja ? Math.min(Math.max(centrada, franja.arriba), franja.abajo - alto) : centrada}px`;
  // En 3-derecha la forma se espeja (dentro del SVG, para dejar libre el transform del
  // elemento al parallax) y mira hacia el lado libre.
  const espejada = columna === "3-derecha";
  svg.querySelector(".mancha__forma")?.setAttribute("transform", espejada ? `translate(${datos.caja.ancho} 0) scale(-1 1)` : "");

  const estilo = getComputedStyle(panel);
  const escala = datos.caja.ancho / ancho; // px de pantalla → unidades del viewBox
  const paso = token(estilo, "--punteado-tamano") * escala;
  const patron = svg.querySelector("pattern");
  const punto = svg.querySelector(".mancha__punto");
  patron?.setAttribute("width", String(paso));
  patron?.setAttribute("height", String(paso));
  punto?.setAttribute("cx", String(paso / 2));
  punto?.setAttribute("cy", String(paso / 2));
  punto?.setAttribute("r", String(token(estilo, "--punteado-radio") * escala));

  // Dentro del grupo espejado, x va al revés: se compensa para que la sombra caiga siempre abajo a la derecha.
  const sombraX = token(estilo, "--mancha-sombra-x") * escala * (espejada ? -1 : 1);
  const sombraY = token(estilo, "--mancha-sombra-y") * escala;
  svg.querySelector(".mancha__sombra")?.setAttribute("transform", `translate(${sombraX} ${sombraY})`);
}
