// Descubrimiento (05-motion.md §1 a §3): qué capítulos están velados, qué hace el tap y la
// coreografía en curso. El primer tap descubre, el que cae durante la coreografía la
// completa y los siguientes navegan. Lo descubierto queda descubierto. En M4, después de
// descubrir, los taps suman fotos antes de navegar. Los juegos no se descubren con un tap: se
// responden con el slider (adivina.ts) o eligiendo una opción (trivia.ts).
import { animarDiferencia, iniciarAdivina } from "./adivina";
import { estaVelado, quitarVelo, sinPregunta } from "./capitulo";
import { crearCoreografia } from "./coreografia";
import { completarTarjeta, mostrarTodas, quedanTarjetas, sumarTarjeta } from "./secuencia";
import type { Capitulo } from "./tipos";
import { iniciarTrivia } from "./trivia";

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

export interface Descubrimiento {
  velado(indice: number): boolean;
  /** Devuelve true si el tap se usó acá, y entonces no navega. */
  tocar(indice: number): boolean;
  /** Termina ya las coreografías en curso (antes de volver a medir). */
  completar(): void;
}

const reducido = window.matchMedia("(prefers-reduced-motion: reduce)");

export function iniciarDescubrimiento(opciones: OpcionesDescubrimiento): Descubrimiento {
  const { paneles, capitulos, trazados, abrirMancha, completarMancha, alDescubrir, alSumarFoto } = opciones;
  const enCurso = new Map<number, gsap.core.Timeline>();
  /** `invitar` muestra cómo se juega. Devuelve true si el tap se usó ahí. */
  const juegos = new Map<number, { invitar(): boolean }>();

  const velado = (indice: number) => estaVelado(paneles[indice]);

  function descubrir(indice: number): void {
    const panel = paneles[indice];
    quitarVelo(panel, reducido.matches);
    // La pregunta desaparece: si tenía el foco, pasa al panel.
    if (sinPregunta(panel) && panel.contains(document.activeElement)) {
      panel.tabIndex = -1;
      panel.focus({ preventScroll: true });
    }
    if (reducido.matches) {
      // Sin coreografía: el dato aparece ya en su lugar (solo pasa en los juegos).
      if (capitulos[indice].slider) animarDiferencia(panel).progress(1);
      mostrarTodas(panel);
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
      if (capitulos[i].slider || capitulos[i].trivia) return;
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
    const { slider, trivia, cifra } = capitulos[i];
    if (slider) juegos.set(i, iniciarAdivina(panel, slider, () => descubrir(i)));
    if (trivia && cifra) juegos.set(i, iniciarTrivia(panel, trivia, cifra.valor, () => descubrir(i)));
  });

  function sumarFoto(indice: number): boolean {
    const panel = paneles[indice];
    const foto = sumarTarjeta(panel);
    if (!foto) return false;
    if (!quedanTarjetas(panel)) panel.dataset.estado = "descubierto";
    alSumarFoto(foto);
    return true;
  }

  function tocar(indice: number): boolean {
    if (velado(indice)) {
      // Los juegos: el primer tap muestra qué hay que tocar; el siguiente navega (nunca obliga).
      const juego = juegos.get(indice);
      if (juego) return juego.invitar();
      descubrir(indice);
      return true;
    }
    if (enCurso.has(indice)) {
      completar();
      return true;
    }
    return paneles[indice].dataset.estado === "secuencia" && sumarFoto(indice);
  }

  return { velado, tocar, completar };
}
