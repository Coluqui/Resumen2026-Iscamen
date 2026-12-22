// "Adiviná el dato" (05-motion.md §7): un slider accesible sobre una barra propia. Al soltar
// (o con Enter, o con el botón para lectores) se revela la cifra real, y la misma barra
// muestra la diferencia entre lo que dijo la persona y el dato.
//
// El <input type="range"> real está encima, transparente: aporta teclado, foco y lectores.
// Draggable no arrastra desde un input, así que el swipe queda desactivado sobre el slider.
import { gsap } from "gsap";

import type { Slider } from "./tipos";

const formato = new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 });
const VIBRACION_MS = 8;
/** Cuánto se corre el pulgar para mostrar que se puede mover, en px, y cada tramo en segundos. */
const INVITACION = { recorrido: 14, tramo: 0.2 };
const DIFERENCIA = 0.6;

const reducido = window.matchMedia("(prefers-reduced-motion: reduce)");

function nodo<K extends keyof HTMLElementTagNameMap>(etiqueta: K, clase: string, texto = ""): HTMLElementTagNameMap[K] {
  const elemento = document.createElement(etiqueta);
  elemento.className = clase;
  elemento.textContent = texto;
  return elemento;
}

const conNumero = (texto: string, valor: number, divisor: number) => texto.replace("{n}", formato.format(valor / divisor));

export function crearAdivina(slider: Slider, id: string): HTMLElement {
  const { min, max, paso, divisor, textos } = slider;
  const bloque = nodo("div", "adivina");
  const valor = nodo("p", "adivina__valor", conNumero(textos.valor, min, divisor));
  // El slider ya dice su valor: acá sería una repetición.
  valor.setAttribute("aria-hidden", "true");

  const barra = nodo("div", "adivina__barra");
  const riel = nodo("div", "adivina__riel");
  riel.append(nodo("span", "adivina__tramo"), nodo("span", "adivina__marca adivina__marca--real"), nodo("span", "adivina__marca adivina__marca--propia"));

  const entrada = nodo("input", "adivina__entrada");
  Object.assign(entrada, { type: "range", id, min: String(min), max: String(max), step: String(paso) });
  entrada.value = String(min);
  entrada.setAttribute("aria-valuetext", valor.textContent ?? "");
  entrada.setAttribute("aria-describedby", `${id}-ayuda`);
  barra.append(riel, entrada);

  const ayuda = nodo("p", "adivina__ayuda", textos.instruccion);
  ayuda.id = `${id}-ayuda`;
  const ver = nodo("button", "adivina__ver", textos.ver);
  ver.type = "button";
  bloque.append(valor, barra, ayuda, ver);
  return bloque;
}

export interface Adivina {
  /** El pulgar se mueve solo un momento. Devuelve false si ya invitó una vez. */
  invitar(): boolean;
}

export function iniciarAdivina(panel: HTMLElement, slider: Slider, alRevelar: () => void): Adivina {
  const buscar = <E extends HTMLElement>(selector: string) => panel.querySelector<E>(selector) as E;
  const entrada = buscar<HTMLInputElement>(".adivina__entrada");
  const valor = buscar(".adivina__valor");
  const propia = buscar(".adivina__marca--propia");
  const { min, max, divisor, textos } = slider;
  let conPuntero = false;
  let revelado = false;
  let invito = false;

  function mostrarValor(): void {
    const n = Number(entrada.value);
    const texto = conNumero(textos.valor, n, divisor);
    valor.textContent = texto;
    entrada.setAttribute("aria-valuetext", texto);
    gsap.set(propia, { xPercent: ((n - min) / (max - min)) * 100 });
  }

  function revelar(): void {
    if (revelado) return;
    revelado = true;
    const n = Number(entrada.value);
    panel.dataset.estimacion = String((n - min) / (max - min));
    panel.dataset.real = String((slider.respuesta - min) / (max - min));
    valor.textContent = conNumero(textos.dijiste, n, divisor);
    valor.removeAttribute("aria-hidden");
    // El foco vuelve al panel, así las flechas del teclado navegan de nuevo.
    if (panel.contains(document.activeElement)) {
      panel.tabIndex = -1;
      panel.focus({ preventScroll: true });
    }
    // Ya respondió: con el teclado tampoco se puede cambiar lo que dijo.
    entrada.disabled = true;
    alRevelar();
  }

  entrada.addEventListener("pointerdown", () => {
    conPuntero = true;
    gsap.killTweensOf(propia, "x");
    gsap.set(propia, { x: 0 });
  });
  entrada.addEventListener("input", mostrarValor);
  // Con el dedo o el mouse, "change" llega al soltar. Con teclado llega en cada paso: ahí se
  // confirma con Enter.
  entrada.addEventListener("change", () => {
    if (!conPuntero) return;
    conPuntero = false;
    navigator.vibrate?.(VIBRACION_MS);
    revelar();
  });
  entrada.addEventListener("keydown", (evento) => {
    conPuntero = false;
    if (evento.key !== "Enter") return;
    evento.preventDefault();
    revelar();
  });
  buscar(".adivina__ver").addEventListener("click", revelar);
  mostrarValor();

  return {
    invitar() {
      if (invito || revelado || reducido.matches) return false;
      invito = true;
      const tramo = { duration: INVITACION.tramo };
      gsap
        .timeline()
        .to(propia, { x: INVITACION.recorrido, ease: "iscaOut", ...tramo })
        .to(propia, { x: 0, ease: "iscaInOut", ...tramo });
      return true;
    },
  };
}

/** La barra crece desde la estimación hasta el dato real. */
export function animarDiferencia(panel: HTMLElement): gsap.core.Timeline {
  const estimacion = Number(panel.dataset.estimacion ?? 0);
  const real = Number(panel.dataset.real ?? 0);
  const comun = { duration: DIFERENCIA, ease: "iscaOut" };
  return gsap
    .timeline()
    .fromTo(
      panel.querySelector(".adivina__tramo"),
      { xPercent: estimacion * 100, scaleX: 0, transformOrigin: "0 50%" },
      { xPercent: Math.min(estimacion, real) * 100, scaleX: Math.abs(real - estimacion), ...comun },
      0,
    )
    .fromTo(panel.querySelector(".adivina__marca--real"), { xPercent: estimacion * 100, opacity: 0 }, { xPercent: real * 100, opacity: 1, ...comun }, 0);
}
