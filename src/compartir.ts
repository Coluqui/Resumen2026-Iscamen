// Compartir: Web Share API, y copiar el enlace como respaldo. Al terminar bien, el ícono
// confirma con un check que se dibuja (05-motion.md §7).
import { gsap } from "gsap";

import type { Compartir, Meta } from "./tipos";

const CHECK = 0.25;
/** Cuánto queda la confirmación antes de volver al estado inicial, en segundos. */
const ESPERA = 2.5;

type Resultado = "compartido" | "copiado" | "cancelado" | "error";

async function compartir(datos: ShareData): Promise<Resultado> {
  if (navigator.share) {
    try {
      await navigator.share(datos);
      return "compartido";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "cancelado";
      // Si la hoja del sistema falla, queda copiar el enlace.
    }
  }
  try {
    await navigator.clipboard.writeText(`${datos.text} ${datos.url}`);
    return "copiado";
  } catch {
    return "error";
  }
}

export function iniciarCompartir(boton: HTMLButtonElement, datos: Compartir, meta: Meta, anunciar: (texto: string) => void): void {
  const texto = boton.querySelector<HTMLElement>(".redondo__texto");
  const icono = boton.querySelector(".compartir__icono");
  const check = boton.querySelector(".compartir__check");
  const trazo = boton.querySelector(".compartir__check path");
  if (!texto || !icono || !check || !trazo) return;
  // Siempre la portada: quien recibe el enlace empieza por el principio.
  const url = location.origin + location.pathname;
  let vuelta: gsap.core.Tween | null = null;

  function volver(): void {
    boton.toggleAttribute("data-confirma", false);
    if (texto) texto.textContent = datos.boton;
    gsap.set(check, { opacity: 0 });
    gsap.set(icono, { opacity: 1 });
  }

  boton.addEventListener("click", async () => {
    const resultado = await compartir({ title: meta.titulo, text: `${datos.texto} ${meta.hashtag}`, url });
    if (resultado === "cancelado") return;
    vuelta?.kill();
    const mensaje = datos[resultado];
    texto.textContent = mensaje;
    // En el celular no hay hover: la confirmación se muestra sola.
    boton.toggleAttribute("data-confirma", true);
    anunciar(mensaje);
    if (resultado !== "error") {
      const sinMovimiento = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      gsap.set(icono, { opacity: 0 });
      gsap.set(check, { opacity: 1 });
      gsap.fromTo(trazo, { strokeDasharray: 1, strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: sinMovimiento ? 0 : CHECK, ease: "iscaOut" });
    }
    vuelta = gsap.delayedCall(ESPERA, volver);
  });
}
