// Indicador de capítulos (05-motion.md §7): segmentos de 3 px abajo. El activo es una
// barra verde claro que se desliza sobre los segmentos con la posición de la timeline
// maestra, así se actualiza en vivo durante el arrastre. Solo transform: x.
import { gsap } from "gsap";

export interface Indicador {
  elemento: HTMLElement;
  /** Vuelve a medir el paso entre segmentos (después de un resize). */
  medir(): void;
  /** `posicion` en capítulos: 2.5 = a mitad de camino entre el 3.º y el 4.º. */
  mover(posicion: number): void;
  /** Rebote del primer swipe completado (07-onboarding.md, paso 2). */
  festejar(): void;
}

/** 250 ms en total: ida y vuelta. */
const FESTEJO = { escala: 1.15, tramo: 0.125 };

export function crearIndicador(total: number): Indicador {
  const elemento = document.createElement("div");
  elemento.className = "indicador";
  // Decorativo: el cambio de capítulo se anuncia en la región viva (main.ts).
  elemento.setAttribute("aria-hidden", "true");
  elemento.style.setProperty("--indicador-total", String(total));

  for (let i = 0; i < total; i++) {
    elemento.append(Object.assign(document.createElement("span"), { className: "indicador__segmento" }));
  }
  const activo = Object.assign(document.createElement("span"), { className: "indicador__activo" });
  elemento.append(activo);

  const setX = gsap.quickSetter(activo, "x", "px") as (x: number) => void;
  let paso = 0;
  let ultima = 0;

  return {
    elemento,
    medir() {
      const [primero, segundo] = elemento.querySelectorAll(".indicador__segmento");
      paso = primero && segundo ? segundo.getBoundingClientRect().left - primero.getBoundingClientRect().left : 0;
      setX(ultima * paso);
    },
    mover(posicion) {
      ultima = gsap.utils.clamp(0, total - 1, posicion);
      setX(ultima * paso);
    },
    festejar() {
      gsap
        .timeline({ defaults: { duration: FESTEJO.tramo, ease: "iscaOut" } })
        .to(activo, { scale: FESTEJO.escala })
        .to(activo, { scale: 1 });
    },
  };
}
