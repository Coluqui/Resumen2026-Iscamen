// Cuadro invisible (01-fundamentos.md): cada línea del título se escala para que su TINTA
// (no su caja tipográfica) mida exactamente el ancho de la columna maestra, y cada línea
// ocupa una caja de la altura de mayúscula. La cifra usa el mismo cálculo, con su tamaño
// del token como máximo.
//
// Se mide con canvas (measureText) porque da los bordes reales de los glifos: así el
// borde izquierdo de la "H" cae justo sobre el borde de la columna, sin el aire del
// side bearing que dejaría el DOM.

/** Tamaño al que se mide; después se escala en proporción. */
const REFERENCIA = 100;

interface Metricas {
  /** Ancho de tinta a REFERENCIA px. */
  tinta: number;
  /** Cuánto se va la tinta a la izquierda del origen (positivo = hacia la izquierda). */
  izquierda: number;
  /** Ascenso y descenso de la fuente (los mismos que usa el layout). */
  ascenso: number;
  descenso: number;
  /** Altura de mayúscula. */
  mayuscula: number;
  /** Cuánto sube la tinta por encima de la mayúscula (tildes, Ñ). */
  sobre: number;
  /** Cuánto baja la tinta de la línea base (la cola de la Q). */
  bajo: number;
}

let lienzo: CanvasRenderingContext2D | null = null;

const sinComillas = (texto: string) => texto.trim().replace(/^["']|["']$/g, "");

/**
 * Peso con el que el navegador va a dibujar de verdad. Los elementos de título usan
 * `font-synthesis: none`, así que si la familia no tiene el peso pedido se usa el más
 * cercano que sí tenga. Hay que medir con ese mismo peso, porque canvas sí sintetiza.
 */
function pesoReal(familias: string, pedido: number): number {
  for (const nombre of familias.split(",").map(sinComillas)) {
    const pesos: number[] = [];
    for (const cara of document.fonts) {
      if (cara.status !== "loaded" || sinComillas(cara.family) !== nombre) continue;
      const [desde, hasta = desde] = cara.weight.split(" ").map(Number);
      if (pedido >= desde && pedido <= hasta) return pedido;
      pesos.push(desde, hasta);
    }
    if (pesos.length > 0) {
      return pesos.reduce((mejor, peso) => (Math.abs(peso - pedido) < Math.abs(mejor - pedido) ? peso : mejor));
    }
  }
  return pedido;
}

function medir(texto: string, elemento: HTMLElement): Metricas {
  lienzo ??= document.createElement("canvas").getContext("2d");
  if (!lienzo) throw new Error("titulo-cuadro.ts: el navegador no tiene canvas 2D");

  const estilo = getComputedStyle(elemento);
  const peso = pesoReal(estilo.fontFamily, Number(estilo.fontWeight));
  lienzo.font = `${estilo.fontStyle} ${peso} ${REFERENCIA}px ${estilo.fontFamily}`;

  const linea = lienzo.measureText(texto);
  const mayuscula = lienzo.measureText("H");
  return {
    tinta: linea.actualBoundingBoxLeft + linea.actualBoundingBoxRight,
    izquierda: linea.actualBoundingBoxLeft,
    ascenso: linea.fontBoundingBoxAscent,
    descenso: linea.fontBoundingBoxDescent,
    mayuscula: mayuscula.actualBoundingBoxAscent,
    sobre: Math.max(0, linea.actualBoundingBoxAscent - mayuscula.actualBoundingBoxAscent),
    bajo: Math.max(0, linea.actualBoundingBoxDescent),
  };
}

/**
 * Ajusta las líneas del título al ancho dado. Cada `.titulo__linea` contiene un
 * `.titulo__texto`. La separación entre líneas (0,08 em de la protagonista) la pone el CSS
 * con `row-gap`, por eso el contenedor toma el tamaño de la protagonista. Si entre dos líneas
 * hay una tilde, una Ñ o la cola de una Q, se agranda lo justo para que no se pisen, y en
 * todo el título por igual: el interlineado siempre es parejo.
 *
 * Con `parejo`, ninguna línea es más alta que la protagonista, aunque no llegue a llenar el ancho.
 */
export function ajustarTitulo(contenedor: HTMLElement, ancho: number, parejo = false): void {
  const lineas = [...contenedor.querySelectorAll<HTMLElement>(".titulo__linea")];
  let tamanoProtagonista = 0;
  /** Lo que baja la tinta de la línea anterior, y el lugar que piden las tildes, en px. */
  let bajoAnterior: number | null = null;
  let invasion = 0;
  contenedor.style.rowGap = "";

  const protagonista = contenedor.querySelector<HTMLElement>(".titulo__linea--protagonista .titulo__texto");
  let tope = Infinity;
  if (parejo && protagonista?.textContent) tope = (REFERENCIA * ancho) / medir(protagonista.textContent, protagonista).tinta;

  for (const linea of lineas) {
    const texto = linea.querySelector<HTMLElement>(".titulo__texto");
    if (!texto?.textContent) continue;

    const m = medir(texto.textContent, texto);
    // Todas las líneas usan la misma fuente: a igual tamaño, igual altura de mayúscula.
    const tamano = Math.min((REFERENCIA * ancho) / m.tinta, tope);
    const k = tamano / REFERENCIA;

    // La caja de la línea mide la altura de mayúscula.
    linea.style.height = `${m.mayuscula * k}px`;
    // Con line-height = ascenso + descenso, la línea base queda a `ascenso` del borde de
    // arriba; el margen la baja hasta el borde inferior de la caja de mayúscula.
    texto.style.fontSize = `${tamano}px`;
    texto.style.lineHeight = `${(m.ascenso + m.descenso) * k}px`;
    texto.style.marginTop = `${(m.mayuscula - m.ascenso) * k}px`;
    // Corre el texto para que la tinta, y no el origen del glifo, toque el borde.
    texto.style.marginLeft = `${m.izquierda * k}px`;

    if (bajoAnterior !== null) invasion = Math.max(invasion, bajoAnterior + m.sobre * k);
    bajoAnterior = m.bajo * k;

    if (linea.classList.contains("titulo__linea--protagonista")) tamanoProtagonista = tamano;
  }

  if (tamanoProtagonista === 0) return;
  contenedor.style.fontSize = `${tamanoProtagonista}px`;
  const estilo = getComputedStyle(contenedor);
  const separacion = parseFloat(estilo.rowGap);
  const aire = parseFloat(estilo.getPropertyValue("--titulo-aire-tilde")) * tamanoProtagonista;
  if (invasion + aire > separacion) contenedor.style.rowGap = `${invasion + aire}px`;
}

/**
 * La cifra arranca en el tamaño de --t-cifra y se achica solo si su tinta supera el ancho
 * de la columna maestra ("como máximo", 04-composicion.md).
 */
export function ajustarCifra(cifra: HTMLElement, ancho: number): void {
  cifra.style.fontSize = "";
  cifra.style.marginLeft = "";
  const base = parseFloat(getComputedStyle(cifra).fontSize);
  const m = medir(cifra.textContent ?? "", cifra);
  const tintaBase = (m.tinta * base) / REFERENCIA;
  const tamano = Math.min(base, (base * ancho) / tintaBase);
  cifra.style.fontSize = `${tamano}px`;
  cifra.style.marginLeft = `${(m.izquierda * tamano) / REFERENCIA}px`;
}

/** Con mala señal no se deja la pantalla en blanco: se arranca y, al llegar, main.ts vuelve a medir. */
const ESPERA_FUENTES_MS = 2500;

/**
 * Pide al navegador las caras que usan estos elementos y espera a que estén. Sin esto,
 * `document.fonts.ready` puede resolverse antes de que el layout llegue a pedirlas.
 */
export async function cargarFuentes(elementos: Iterable<HTMLElement>): Promise<void> {
  const pedidos = [...elementos].map((elemento) => {
    const estilo = getComputedStyle(elemento);
    return document.fonts.load(`${estilo.fontStyle} ${estilo.fontWeight} 1em ${estilo.fontFamily}`, elemento.textContent ?? "");
  });
  const listas = Promise.allSettled(pedidos).then(() => document.fonts.ready);
  await Promise.race([listas, new Promise((seguir) => setTimeout(seguir, ESPERA_FUENTES_MS))]);
}
