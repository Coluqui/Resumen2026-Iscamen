// Feedback de tap (05-motion.md §7): un círculo verde claro muy sutil en el punto del toque.
import { gsap } from "gsap";

const TOQUE = { escala: 0.6, opacidad: 0.25, duracion: 0.3 };

export function crearCirculo(escena: HTMLElement, x: number, y: number): HTMLElement {
  const circulo = document.createElement("div");
  circulo.className = "toque";
  circulo.setAttribute("aria-hidden", "true");
  circulo.style.left = `${x}px`;
  circulo.style.top = `${y}px`;
  escena.append(circulo);
  return circulo;
}

export function mostrarToque(escena: HTMLElement, x: number, y: number, sinMovimiento: boolean): void {
  const circulo = crearCirculo(escena, x, y);
  gsap
    .timeline({ onComplete: () => circulo.remove() })
    .fromTo(circulo, { scale: sinMovimiento ? 1 : TOQUE.escala }, { scale: 1, duration: TOQUE.duracion, ease: "iscaOut" }, 0)
    // La opacidad baja pareja: con iscaOut se apagaría antes de que se llegue a ver.
    .fromTo(circulo, { opacity: TOQUE.opacidad }, { opacity: 0, duration: TOQUE.duracion, ease: "none" }, 0);
}
