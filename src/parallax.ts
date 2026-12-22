// Parallax horizontal (05-motion.md §4): cada capa se mueve a su propio factor respecto
// del desplazamiento del panel. Los factores salen de tokens.css (--px-*), que en
// movimiento reducido valen 1 (sin parallax).
//
// El texto va a 1×: es el panel mismo. Las demás capas se corren DENTRO del panel lo
// que les falta o les sobra respecto de 1×. Solo transform: x.
import { gsap } from "gsap";

export type CapaParallax = "mancha" | "foto-marco" | "secundaria" | "texto" | "acentos";

export interface Factores {
  mancha: number;
  fotoMarco: number;
  /** Cuánto puede correrse la foto dentro de su marco, como fracción del ancho del marco. */
  fotoRecorrido: number;
  secundaria: number;
  texto: number;
  acentos: number;
}

export function leerFactores(): Factores {
  const estilo = getComputedStyle(document.documentElement);
  const leer = (nombre: string) => parseFloat(estilo.getPropertyValue(nombre));
  return {
    mancha: leer("--px-mancha"),
    fotoMarco: leer("--px-foto-marco"),
    fotoRecorrido: leer("--px-foto-recorrido"),
    secundaria: leer("--px-secundaria"),
    texto: leer("--px-texto"),
    acentos: leer("--px-acentos"),
  };
}

/** Setters rápidos por elemento: se arman una vez por panel y se reusan en cada cuadro. */
interface CapasPanel {
  panel: (x: number) => void;
  fotos: { set: (x: number) => void; ancho: number }[];
  secundarias: ((x: number) => void)[];
  acentos: ((x: number) => void)[];
}

const cache = new WeakMap<HTMLElement, CapasPanel>();

const setterX = (elemento: Element) => gsap.quickSetter(elemento, "x", "px") as (x: number) => void;

function capas(panel: HTMLElement): CapasPanel {
  let resultado = cache.get(panel);
  if (!resultado) {
    resultado = {
      panel: setterX(panel),
      fotos: [...panel.querySelectorAll<HTMLElement>('[data-capa="foto-marco"]')].map((foto) => ({
        set: setterX(foto),
        // El ancho del marco (el padre), no el de la foto, que es más ancha.
        ancho: foto.parentElement?.getBoundingClientRect().width ?? 0,
      })),
      secundarias: [...panel.querySelectorAll('[data-capa="secundaria"]')].map(setterX),
      acentos: [...panel.querySelectorAll('[data-capa="acentos"]')].map(setterX),
    };
    cache.set(panel, resultado);
  }
  return resultado;
}

/** Olvida las medidas guardadas (después de un resize o de reajustar el panel). */
export function olvidarCapas(panel: HTMLElement): void {
  cache.delete(panel);
}

/**
 * Ubica un panel y sus capas. `desplazamiento` es dónde está el panel respecto de su
 * posición de reposo, en px (0 = centrado en pantalla; +ancho = el siguiente).
 */
export function aplicarParallax(panel: HTMLElement, desplazamiento: number, factores: Factores): void {
  const c = capas(panel);
  const d = desplazamiento;
  c.panel(d * factores.texto);

  // Foto en su marco: va a --px-foto-marco, pero nunca se sale de ±--px-foto-recorrido
  // del marco (la foto es así de más ancha de cada lado, ver .medio__foto).
  for (const foto of c.fotos) {
    const limite = foto.ancho * factores.fotoRecorrido;
    foto.set(gsap.utils.clamp(-limite, limite, (factores.fotoMarco - factores.texto) * d));
  }
  for (const set of c.secundarias) set((factores.secundaria - factores.texto) * d);
  for (const set of c.acentos) set((factores.acentos - factores.texto) * d);
}
