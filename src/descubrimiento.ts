// Descubrimiento (05-motion.md §1 a §3): qué capítulos están velados, qué hace el tap y la
// coreografía en curso. El primer tap descubre, el que cae durante la coreografía la
// completa y los siguientes navegan. Lo descubierto queda descubierto. En M4, después de
// descubrir, los taps en la mitad derecha suman fotos antes de navegar. "Adiviná" no se
// descubre con un tap: se responde con el slider (adivina.ts).
import { type Adivina, animarDiferencia, iniciarAdivina } from "./adivina";
import { estaVelado, quitarVelo, sinPregunta } from "./capitulo";
import { crearCoreografia } from "./coreografia";
import { completarTarjeta, mostrarTodas, quedanTarjetas, sumarTarjeta } from "./secuencia";
import type { Capitulo } from "./tipos";

export interface OpcionesDescubrimiento {
  paneles: HTMLElement[];
  capitulos: Capitulo[];
  trazados: string[];
  /** Hace crecer la mancha del capítulo, o la lleva de una a su estado final. */
  abrirMancha(indice: number): void;
  completarMancha(): void;
  /** Se llama en cuanto un capítulo se empieza a descubrir. */
  alDescubrir(indice: number): void;
  /** Se sumó una foto a la secuencia. */
  alSumarFoto(foto: { numero: number; total: number; alt: string }): void;
}

interface Punto {
  x: number;
  y: number;
}

export interface Descubrimiento {
  velado(indice: number): boolean;
  /** Devuelve true si el tap se usó acá, y entonces no navega. Sin punto, es el teclado. */
  tocar(indice: number, punto?: Punto): boolean;
  /** Termina ya las coreografías en curso (antes de volver a medir). */
  completar(): void;
}

const reducido = window.matchMedia("(prefers-reduced-motion: reduce)");

export function iniciarDescubrimiento(opciones: OpcionesDescubrimiento): Descubrimiento {
  const { paneles, capitulos, trazados, abrirMancha, completarMancha, alDescubrir, alSumarFoto } = opciones;
  const enCurso = new Map<number, gsap.core.Timeline>();
  const juegos = new Map<number, Adivina>();

  const velado = (indice: number) => estaVelado(paneles[indice]);

  function descubrir(indice: number): void {
    const panel = paneles[indice];
    quitarVelo(panel);
    // La pregunta desaparece: si tenía el foco, pasa al panel.
    if (sinPregunta(panel) && panel.contains(document.activeElement)) {
      panel.tabIndex = -1;
      panel.focus({ preventScroll: true });
    }
    if (reducido.matches) {
      // Sin coreografía: el dato y la diferencia aparecen ya en su lugar (solo pasa en Adiviná).
      animarDiferencia(panel).progress(1);
      abrirMancha(indice);
      alDescubrir(indice);
      return;
    }
    if (quedanTarjetas(panel)) panel.dataset.estado = "secuencia";
    const tl = crearCoreografia(paneles[indice], capitulos[indice], trazados[indice]);
    enCurso.set(indice, tl);
    tl.eventCallback("onComplete", () => enCurso.delete(indice));
    abrirMancha(indice);
    alDescubrir(indice);
  }

  function completar(): void {
    for (const tl of [...enCurso.values()]) tl.progress(1);
    paneles.forEach(completarTarjeta);
    completarMancha();
  }

  // Con movimiento reducido no hay velo (05-motion.md §8). También si se activa a mitad de camino.
  function descubrirTodo(): void {
    if (!reducido.matches) return;
    completar();
    paneles.forEach((panel, i) => {
      // El juego sigue: es del usuario, no una animación.
      if (capitulos[i].slider) return;
      quitarVelo(panel, true);
      mostrarTodas(panel);
    });
  }
  reducido.addEventListener("change", descubrirTodo);
  descubrirTodo();

  // Teclado y lectores activan el botón con un click sin puntero (detail 0). El tap con el
  // dedo o el mouse ya llega por la navegación.
  paneles.forEach((panel, i) => {
    panel.querySelector(".disparador__boton")?.addEventListener("click", (evento) => {
      if ((evento as MouseEvent).detail === 0) tocar(i);
    });
    panel.querySelector(".secuencia")?.addEventListener("click", (evento) => {
      if ((evento as MouseEvent).detail === 0) sumarFoto(i);
    });
    const { slider } = capitulos[i];
    if (slider) juegos.set(i, iniciarAdivina(panel, slider, () => descubrir(i)));
  });

  function sumarFoto(indice: number): boolean {
    const panel = paneles[indice];
    const foto = sumarTarjeta(panel);
    if (!foto) return false;
    if (!quedanTarjetas(panel)) panel.dataset.estado = "descubierto";
    alSumarFoto(foto);
    return true;
  }

  function tocar(indice: number, punto?: Punto): boolean {
    if (velado(indice)) {
      // Adiviná: el primer tap muestra qué hay que mover; el siguiente navega (nunca obliga).
      const juego = juegos.get(indice);
      if (juego) return juego.invitar();
      descubrir(indice);
      return true;
    }
    if (enCurso.has(indice)) {
      completar();
      return true;
    }
    if (paneles[indice].dataset.estado === "secuencia") {
      // El contador también suma, esté del lado que esté.
      const enContador = punto && document.elementFromPoint(punto.x, punto.y)?.closest(".secuencia");
      if (!punto || enContador || punto.x >= window.innerWidth / 2) return sumarFoto(indice);
    }
    return false;
  }

  return { velado, tocar, completar };
}
