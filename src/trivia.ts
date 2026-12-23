// Juego de opciones (05-motion.md §7): tres o cuatro números y uno solo es el dato. El que no es
// se apaga y se puede seguir probando; al acertar, los demás desaparecen y el número elegido
// viaja hasta el lugar de la cifra (coreografia.ts). Las opciones son botones reales.
import { gsap } from "gsap";

import { formatearCifra, partirCifra } from "./contador";
import type { Cifra, Trivia } from "./tipos";
import { leerDuracion, leerToken } from "./tokens";

const VIBRACION_MS = 8;
/** Lo que se ve la opción correcta, ya en verde, antes de descubrir. */
const FESTEJO = 0.35;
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
    boton.append(nodo("span", "trivia__numero", formatearCifra({ ...partirCifra(cifra).cifra, valor })));
    opciones.append(boton);
  }
  const ayuda = nodo("p", "trivia__ayuda", trivia.textos.instruccion);
  ayuda.setAttribute("aria-live", "polite");
  bloque.append(opciones, ayuda);
  return bloque;
}

/** El número elegido, mientras viaja hacia la cifra. */
export const opcionCorrecta = (panel: HTMLElement) => panel.querySelector<HTMLElement>(".trivia__opcion[data-correcta]");

export function iniciarTrivia(panel: HTMLElement, trivia: Trivia, respuesta: number, alAcertar: () => void): { invitar(): boolean } {
  const opciones = [...panel.querySelectorAll<HTMLButtonElement>(".trivia__opcion")];
  const ayuda = panel.querySelector<HTMLElement>(".trivia__ayuda");
  let resuelto = false;
  let invito = false;

  function fallar(boton: HTMLButtonElement): void {
    boton.setAttribute("aria-disabled", "true");
    if (ayuda) ayuda.textContent = trivia.textos.error;
    if (reducido.matches) return;
    const corrido = leerToken("--s-1");
    gsap.fromTo(boton, { x: 0 }, { keyframes: { x: [0, -corrido, corrido, 0] }, duration: leerDuracion("--d-micro"), ease: "iscaOut", clearProps: "transform" });
  }

  function acertar(boton: HTMLButtonElement): void {
    resuelto = true;
    gsap.killTweensOf(opciones);
    gsap.set(opciones, { clearProps: "transform" });
    boton.dataset.correcta = "";
    // Las opciones se van: el foco pasa al panel, así las flechas y Enter siguen navegando.
    if (panel.contains(document.activeElement)) {
      panel.tabIndex = -1;
      panel.focus({ preventScroll: true });
    }
    if (reducido.matches) {
      alAcertar();
      return;
    }
    gsap.to([...opciones.filter((opcion) => opcion !== boton), ayuda], { opacity: 0, duration: leerDuracion("--d-salida"), ease: "iscaOut" });
    gsap.delayedCall(FESTEJO, alAcertar);
  }

  for (const boton of opciones) {
    boton.addEventListener("click", () => {
      if (resuelto || boton.getAttribute("aria-disabled") === "true") return;
      navigator.vibrate?.(VIBRACION_MS);
      if (Number(boton.dataset.valor) === respuesta) acertar(boton);
      else fallar(boton);
    });
  }

  return {
    invitar() {
      // Ya acertó y se está por descubrir: el tap no navega.
      if (resuelto) return true;
      if (invito || reducido.matches) return false;
      invito = true;
      gsap.to(opciones, { scale: INVITACION.escala, duration: INVITACION.tramo, stagger: INVITACION.stagger, ease: "iscaOut", yoyo: true, repeat: 1, clearProps: "transform" });
      return true;
    },
  };
}
