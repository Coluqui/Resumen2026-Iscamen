// Secuencia de M4 (04-composicion.md): un collage de tarjetas apiladas. Al descubrir se ve
// la primera; cada tap en la mitad derecha suma la siguiente. El contador ("2/3") es un
// botón real, para avanzar también con teclado o lector de pantalla.
import { gsap } from "gsap";

/** Giro y corrimiento de cada tarjeta. La primera va derecha: es la que respeta la columna. */
const POSES = [
  { rotation: 0, xPercent: 0, yPercent: 0 },
  { rotation: 3, xPercent: 3, yPercent: 1 },
  { rotation: -3, xPercent: -2, yPercent: -1 },
  { rotation: 2, xPercent: 2, yPercent: 2 },
  { rotation: -2, xPercent: -3, yPercent: 1 },
  { rotation: 3, xPercent: 1, yPercent: -2 },
];
/** De cuánto más girada y más grande llega cada tarjeta. */
const LLEGADA = { giro: 3, escala: 1.04 };

const leerToken = (nombre: string) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(nombre));

const tarjetas = (panel: HTMLElement) => [...panel.querySelectorAll<HTMLElement>(".medio--tarjeta")];
const pendientes = (panel: HTMLElement) => tarjetas(panel).filter((tarjeta) => tarjeta.hasAttribute("data-pendiente"));

export const quedanTarjetas = (panel: HTMLElement) => pendientes(panel).length > 0;

function actualizar(panel: HTMLElement): void {
  const total = tarjetas(panel).length;
  const vistas = total - pendientes(panel).length;
  const contador = panel.querySelector<HTMLElement>(".secuencia");
  const numero = contador?.querySelector(".secuencia__numero");
  if (!contador || !numero) return;
  numero.textContent = `${vistas}/${total}`;
  contador.setAttribute("aria-disabled", String(vistas === total));
}

export function prepararTarjetas(panel: HTMLElement): void {
  tarjetas(panel).forEach((tarjeta, i) => {
    gsap.set(tarjeta, POSES[i % POSES.length]);
    tarjeta.toggleAttribute("data-pendiente", i > 0);
  });
  actualizar(panel);
}

const enCurso = new WeakMap<HTMLElement, gsap.core.Timeline>();

export const completarTarjeta = (panel: HTMLElement) => void enCurso.get(panel)?.progress(1);

/** Suma la tarjeta siguiente y devuelve cuál fue (para anunciarla). */
export function sumarTarjeta(panel: HTMLElement): { numero: number; total: number; alt: string } | null {
  const [siguiente] = pendientes(panel);
  if (!siguiente) return null;
  completarTarjeta(panel);
  siguiente.removeAttribute("data-pendiente");
  actualizar(panel);

  const total = tarjetas(panel).length;
  const numero = total - pendientes(panel).length;
  const pose = POSES[(numero - 1) % POSES.length];
  const tl = gsap
    .timeline({ defaults: { duration: leerToken("--d-entrada") / 1000, ease: "iscaOut" } })
    .fromTo(siguiente, { x: leerToken("--s-5"), rotation: pose.rotation + LLEGADA.giro, scale: LLEGADA.escala }, { x: 0, rotation: pose.rotation, scale: 1 }, 0)
    .fromTo(siguiente, { opacity: 0 }, { opacity: 1, duration: leerToken("--d-micro") / 1000, clearProps: "opacity" }, 0);
  enCurso.set(panel, tl);
  return { numero, total, alt: siguiente.querySelector("img")?.alt ?? siguiente.getAttribute("aria-label") ?? "" };
}

/** Con movimiento reducido se ven todas de entrada: el tap solo navega (05-motion.md §8). */
export function mostrarTodas(panel: HTMLElement): void {
  for (const tarjeta of pendientes(panel)) tarjeta.removeAttribute("data-pendiente");
  actualizar(panel);
}
