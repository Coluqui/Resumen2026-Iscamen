// Panel de capítulo: esqueleto fijo de 04-composicion.md y reglas de ajuste.
// Estados velado → descubierto → secuencia: en la etapa 1 se renderiza solo "descubierto".
import { crearMancha, posicionarMancha } from "./manchas";
import type { Capitulo, Cifra, Medio, Ratio } from "./tipos";
import { ajustarCifra, ajustarTitulo } from "./titulo-cuadro";

export type EstadoCapitulo = "velado" | "descubierto" | "secuencia";

/**
 * Reglas de ajuste de 04-composicion.md, en orden. Se aplican de a una, solo mientras el
 * contenido no entre en el panel.
 */
const AJUSTES = ["imagen-1-1", "sin-secundaria", "bajada-chica", "ritmo-compacto", "imagen-al-resto"] as const;

const formatoCifra = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 2 });

const RATIO_CSS: Record<Ratio, string> = {
  "4:5": "var(--ratio-principal)",
  "1:1": "var(--ratio-secundaria)",
  "3:4": "var(--ratio-galeria)",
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
    icono.setAttribute("aria-hidden", "true");
    icono.setAttribute("focusable", "false");
    const uso = document.createElementNS("http://www.w3.org/2000/svg", "use");
    uso.setAttribute("href", `#${capitulo.icono}`);
    icono.append(uso);
    rotulo.append(icono);
  }
  const texto = [capitulo.numero, capitulo.rotulo].filter(Boolean).join(" · ");
  rotulo.append(elemento("span", "rotulo__texto", texto));
  return rotulo;
}

function crearTitulo(capitulo: Capitulo, id: string): HTMLElement {
  const titulo = elemento("h2", "titulo");
  titulo.id = id;
  // Las líneas son bloques: sin esto, el lector de pantalla las lee pegadas.
  if (capitulo.titulo) titulo.setAttribute("aria-label", capitulo.titulo.lineas.join(" "));
  capitulo.titulo?.lineas.forEach((texto, i) => {
    const protagonista = i === capitulo.titulo?.protagonista;
    const linea = elemento("span", `titulo__linea${protagonista ? " titulo__linea--protagonista" : ""}`);
    linea.append(elemento("span", "titulo__texto", texto));
    titulo.append(linea);
  });
  return titulo;
}

function crearCifra(cifra: Cifra): HTMLElement {
  const contenedor = elemento("p", "cifra");
  const dato = elemento("data", "cifra__valor", `${cifra.prefijo}${formatoCifra.format(cifra.valor)}${cifra.sufijo}`);
  dato.value = String(cifra.valor);
  contenedor.append(dato);
  return contenedor;
}

/** Placeholder de la etapa 1: un marco con la proporción del medio, hasta tener las fotos. */
function crearMedio(medio: Medio, rol: "principal" | "secundaria"): HTMLElement {
  const marco = elemento("div", `medio medio--${rol} medio--placeholder`);
  marco.setAttribute("role", "img");
  marco.setAttribute("aria-label", medio.alt);
  marco.style.setProperty("--medio-ratio", RATIO_CSS[medio.ratio]);
  marco.dataset.archivo = medio.archivo;
  return marco;
}

export function renderizarCapitulo(capitulo: Capitulo, indice: number): HTMLElement {
  const panel = elemento("section", "capitulo");
  panel.id = `capitulo-${indice}`;
  panel.dataset.id = capitulo.id;
  panel.dataset.columna = capitulo.columna;
  panel.dataset.variante = capitulo.variante;
  panel.dataset.estado = "descubierto" satisfies EstadoCapitulo;
  panel.dataset.ajuste = "";

  const fondo = elemento("div", "capitulo__fondo");
  fondo.append(crearMancha(capitulo.id));

  const contenido = elemento("div", "capitulo__contenido");
  if (capitulo.rotulo) contenido.append(crearRotulo(capitulo));
  if (capitulo.disparador) contenido.append(elemento("p", "disparador", capitulo.disparador));
  if (capitulo.titulo) {
    const idTitulo = `${panel.id}-titulo`;
    contenido.append(crearTitulo(capitulo, idTitulo));
    panel.setAttribute("aria-labelledby", idTitulo);
  }
  if (capitulo.cifra) contenido.append(crearCifra(capitulo.cifra));
  contenido.append(elemento("p", "bajada", capitulo.bajada));

  if (capitulo.medios.length > 0) {
    const medios = elemento("div", "medios");
    const [principal, ...secundarias] = capitulo.medios;
    medios.append(crearMedio(principal, "principal"));
    for (const medio of secundarias) medios.append(crearMedio(medio, "secundaria"));
    contenido.append(medios);
  }
  if (capitulo.nota) contenido.append(elemento("p", "nota", capitulo.nota));

  panel.append(fondo, contenido);
  return panel;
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
 * Calcula el cuadro invisible, la cifra y las reglas de ajuste, y ubica la mancha.
 * Se llama después de cargar las fuentes y en cada resize.
 */
export function ajustarCapitulo(panel: HTMLElement): void {
  panel.dataset.ajuste = "";
  panel.style.removeProperty("--medio-lado");

  const contenido = panel.querySelector<HTMLElement>(".capitulo__contenido");
  const titulo = panel.querySelector<HTMLElement>(".titulo");
  const cifra = panel.querySelector<HTMLElement>(".cifra__valor");
  const principal = panel.querySelector<HTMLElement>(".medio--principal");
  if (!contenido) return;

  // El ancho de la columna maestra: lo da la grilla en cualquier bloque de la columna.
  const ancho = (titulo ?? contenido).getBoundingClientRect().width;
  if (titulo) ajustarTitulo(titulo, ancho);
  if (cifra) ajustarCifra(cifra, ancho);

  for (const ajuste of AJUSTES) {
    const sobra = desborde(contenido);
    if (sobra === 0) break;
    if (ajuste === "imagen-al-resto") {
      if (!principal) break;
      const lado = Math.floor(principal.getBoundingClientRect().height - sobra);
      panel.style.setProperty("--medio-lado", `${lado}px`);
    }
    agregarAjuste(panel, ajuste);
  }

  const mancha = panel.querySelector<SVGSVGElement>(".mancha");
  if (mancha) {
    // Franja libre de texto: entre el final de la bajada y el principio de la nota.
    const marco = panel.getBoundingClientRect();
    const bajada = panel.querySelector(".bajada")?.getBoundingClientRect();
    const nota = panel.querySelector(".nota")?.getBoundingClientRect();
    const franja = bajada && nota ? { arriba: bajada.bottom - marco.top, abajo: nota.top - marco.top } : undefined;
    posicionarMancha(mancha, panel, principal ?? contenido, panel.dataset.columna as Capitulo["columna"], franja);
  }
}
