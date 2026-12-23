// Juego de opciones (05-motion.md §7): tres o cuatro números y uno solo es el dato. Hay un solo
// intento: si no era, la elegida queda en rojo y la correcta en verde. Después los demás
// desaparecen y el número correcto viaja hasta el lugar de la cifra (coreografia.ts). Las opciones son botones reales.
import { gsap } from "gsap";

import { formatearCifra } from "./contador";
import type { Cifra, Trivia } from "./tipos";
import { leerDuracion, leerToken } from "./tokens";

const VIBRACION_MS = 8;
/** Lo que se ve la opción correcta, ya en verde, antes de descubrir. */
const FESTEJO = 0.35;
/** Lo que se ven la elegida en rojo y la correcta en verde, para llegar a leerlo. */
const LECTURA = 1.6;
const INVITACION = { escala: 1.04, tramo: 0.18, stagger: 0.06 };

const reducido = window.matchMedia("(prefers-reduced-motion: reduce)");

function nodo<K extends keyof HTMLElementTagNameMap>(etiqueta: K, clase: string, texto = ""): HTMLElementTagNameMap[K] {
  const elemento = document.createElement(etiqueta);
  elemento.className = clase;
  elemento.textContent = texto;
  return elemento;
}

export function crearTrivia(trivia: Trivia, cifra: Cifra, idPregunta: string): HTMLElement {
  const bloque = nodo("div", "trivia");
  bloque.setAttribute("role", "group");
  bloque.setAttribute("aria-labelledby", idPregunta);
  const opciones = nodo("div", "trivia__opciones");
  for (const valor of trivia.opciones) {
    const boton = nodo("button", "trivia__opcion");
    boton.type = "button";
    boton.dataset.valor = String(valor);
    boton.append(nodo("span", "trivia__numero", formatearCifra({ ...cifra, valor })));
    opciones.append(boton);
  }
  const ayuda = nodo("p", "trivia__ayuda", trivia.textos.instruccion);
  ayuda.setAttribute("aria-live", "polite");
  bloque.append(opciones, ayuda);
  return bloque;
}

/** El número correcto, mientras viaja hacia la cifra. */
export const opcionCorrecta = (panel: HTMLElement) => panel.querySelector<HTMLElement>(".trivia__opcion[data-correcta]");

export function iniciarTrivia(panel: HTMLElement, trivia: Trivia, respuesta: number, alResponder: () => void): { invitar(): boolean } {
  const opciones = [...panel.querySelectorAll<HTMLButtonElement>(".trivia__opcion")];
  const ayuda = panel.querySelector<HTMLElement>(".trivia__ayuda");
  let resuelto = false;
  let invito = false;

  /** Un solo intento: se marca la correcta (y en rojo la elegida, si no era) y la placa sigue sola. */
  function responder(elegida: HTMLButtonElement, correcta: HTMLButtonElement): void {
    const acerto = elegida === correcta;
    resuelto = true;
    gsap.killTweensOf(opciones);
    gsap.set(opciones, { clearProps: "transform" });
    for (const opcion of opciones) opcion.setAttribute("aria-disabled", "true");
    correcta.dataset.correcta = "";
    if (!acerto) {
      elegida.dataset.incorrecta = "";
      if (ayuda) ayuda.textContent = trivia.textos.error.replace("{n}", correcta.textContent ?? "");
    }
    // Las opciones se van: el foco pasa al panel, así las flechas y Enter siguen navegando.
    if (panel.contains(document.activeElement)) {
      panel.tabIndex = -1;
      panel.focus({ preventScroll: true });
    }
    // Con movimiento reducido, el error igual se queda el tiempo de leerlo.
    if (reducido.matches) {
      if (acerto) alResponder();
      else gsap.delayedCall(LECTURA, alResponder);
      return;
    }
    if (!acerto) {
      const corrido = leerToken("--s-1");
      gsap.fromTo(elegida, { x: 0 }, { keyframes: { x: [0, -corrido, corrido, 0] }, duration: leerDuracion("--d-micro"), ease: "iscaOut", clearProps: "transform" });
    }
    const espera = acerto ? FESTEJO : LECTURA;
    const salida = leerDuracion("--d-salida");
    gsap.to([...opciones.filter((opcion) => opcion !== correcta), ayuda], { opacity: 0, duration: salida, delay: acerto ? 0 : espera - salida, ease: "iscaOut" });
    gsap.delayedCall(espera, alResponder);
  }

  for (const boton of opciones) {
    boton.addEventListener("click", () => {
      const correcta = opciones.find((opcion) => Number(opcion.dataset.valor) === respuesta);
      if (resuelto || !correcta) return;
      navigator.vibrate?.(VIBRACION_MS);
      responder(boton, correcta);
    });
  }

  return {
    invitar() {
      // Ya respondió y se está por descubrir: el tap no navega.
      if (resuelto) return true;
      if (invito || reducido.matches) return false;
      invito = true;
      gsap.to(opciones, { scale: INVITACION.escala, duration: INVITACION.tramo, stagger: INVITACION.stagger, ease: "iscaOut", yoyo: true, repeat: 1, clearProps: "transform" });
      return true;
    },
  };
}
