// Cierre (04-composicion.md): el logo entra una sola vez, la primera vez que se llega.
import { gsap } from "gsap";

const NOMBRE_EN = 0.15;
const leerToken = (nombre: string) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(nombre));
const reducido = window.matchMedia("(prefers-reduced-motion: reduce)");

/** Oculta el logo y devuelve la función que lo hace entrar. */
export function prepararLogo(panel: HTMLElement): () => void {
  const parte = (nombre: string) => panel.querySelector(`.logo__${nombre}`);
  const [simbolo, nombre] = [parte("simbolo"), parte("nombre")];
  if (reducido.matches || !simbolo || !nombre) return () => undefined;
  gsap.set([simbolo, nombre], { opacity: 0 });
  let entro = false;
  return () => {
    if (entro) return;
    entro = true;
    const comun = { duration: leerToken("--d-entrada") / 1000, ease: "iscaOut", clearProps: "transform,opacity" };
    gsap
      .timeline()
      .fromTo(simbolo, { opacity: 0, scale: 0.92, transformOrigin: "50% 50%" }, { opacity: 1, scale: 1, ...comun }, 0)
      .fromTo(nombre, { opacity: 0, y: leerToken("--s-4") }, { opacity: 1, y: 0, ...comun }, NOMBRE_EN);
  };
}
