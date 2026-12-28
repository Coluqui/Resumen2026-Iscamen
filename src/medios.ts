// Fotos reales (06-medios.md): <picture> AVIF → WebP → JPG, con las medidas y el placeholder
// borroso de contenido/medios.json, que genera scripts/optimizar-medios.mjs.
//
// Se cargan por vecindad: el capítulo en pantalla primero y, cuando está listo, sus vecinos.
// Hasta entonces cada <source> guarda su srcset en data-srcset y se ve el placeholder.
import manifiesto from "../contenido/medios.json";

interface FotoOptimizada {
  tipo: string;
  base: string;
  anchos: number[];
  alto: number;
  placeholder: string;
  /** Si es un video: la foto es su primer cuadro. */
  video?: string;
}

const FOTOS = manifiesto as Record<string, FotoOptimizada | undefined>;
/** El manifiesto dice "/media/…": se busca desde donde esté publicado el sitio. */
const ruta = (base: string) => import.meta.env.BASE_URL + base.replace(/^\//, "");
const FORMATOS = [["avif", "image/avif"], ["webp", "image/webp"], ["jpg", "image/jpeg"]] as const;

/** La foto con su placeholder, o null si todavía no se optimizó. */
export function crearFoto(archivo: string, alt: string): { imagen: HTMLPictureElement; placeholder: string; ratio: number; video?: string } | null {
  const foto = FOTOS[archivo];
  if (!foto) return null;
  const imagen = document.createElement("picture");
  for (const [extension, tipo] of FORMATOS) {
    const fuente = Object.assign(document.createElement("source"), { type: tipo });
    fuente.dataset.srcset = foto.anchos.map((ancho) => `${ruta(foto.base)}-${ancho}.${extension} ${ancho}w`).join(", ");
    imagen.append(fuente);
  }
  const img = Object.assign(document.createElement("img"), {
    className: "medio__img",
    alt,
    width: foto.anchos[foto.anchos.length - 1],
    height: foto.alto,
    decoding: "async",
    draggable: false,
  });
  img.dataset.src = `${ruta(foto.base)}-${foto.anchos[0]}.jpg`;
  img.addEventListener("load", () => img.toggleAttribute("data-lista", true));
  imagen.append(img);
  return { imagen, placeholder: foto.placeholder, ratio: foto.anchos[foto.anchos.length - 1] / foto.alto, video: foto.video && ruta(foto.video) };
}

/** Anota el ancho real de cada foto (sizes). Las que no se muestran quedan en 0 y no se bajan. */
export function medirFotos(panel: HTMLElement): void {
  for (const img of panel.querySelectorAll<HTMLImageElement>(".medio__img")) {
    const ancho = Math.ceil(img.offsetWidth);
    img.dataset.ancho = String(ancho);
    for (const fuente of img.parentElement?.querySelectorAll("source") ?? []) fuente.sizes = `${ancho}px`;
  }
}

function cargar(panel: HTMLElement | undefined, urgente = false): Promise<unknown> {
  const esperas: Promise<unknown>[] = [];
  for (const img of panel?.querySelectorAll<HTMLImageElement>(".medio__img[data-src]") ?? []) {
    if (img.dataset.ancho === "0") continue;
    if (urgente) img.fetchPriority = "high";
    for (const fuente of img.parentElement?.querySelectorAll("source") ?? []) fuente.srcset = fuente.dataset.srcset ?? "";
    img.src = img.dataset.src ?? "";
    img.removeAttribute("data-src");
    esperas.push(new Promise((listo) => {
      img.addEventListener("load", listo, { once: true });
      img.addEventListener("error", listo, { once: true });
    }));
  }
  return Promise.all(esperas);
}

/** Devuelve cuándo llegaron las del capítulo actual. */
export function cargarFotos(paneles: HTMLElement[], actual: number): Promise<unknown> {
  const actuales = cargar(paneles[actual], true);
  void actuales.then(() => {
    void cargar(paneles[actual + 1]);
    void cargar(paneles[actual - 1]);
  });
  return actuales;
}
