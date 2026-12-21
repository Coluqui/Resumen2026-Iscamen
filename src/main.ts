// Arranque: estilos, contenido tipado y registro de plugins y curvas de GSAP.
import "./estilos/base.css";
import "./estilos/capitulo.css";
import "./estilos/variantes.css";

import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { Draggable } from "gsap/Draggable";
import { Flip } from "gsap/Flip";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import { Observer } from "gsap/Observer";
import { SplitText } from "gsap/SplitText";

import datos from "../contenido/contenido.json";
import { ajustarCapitulo, renderizarCapitulo } from "./capitulo";
import { registrarCurvas } from "./curvas";
import sprite from "./iconos/sprite.svg?raw";
import type { Capitulo } from "./tipos";
import { cargarFuentes } from "./titulo-cuadro";
import { validarContenido } from "./validar-contenido";

gsap.registerPlugin(Draggable, InertiaPlugin, Observer, MorphSVGPlugin, SplitText, CustomEase, Flip);

export const contenido = validarContenido(datos);

registrarCurvas();

/** Espera entre el último resize y el recálculo del layout. */
const ESPERA_RESIZE_MS = 150;

function conEspera(funcion: () => void, ms: number): () => void {
  let temporizador = 0;
  return () => {
    clearTimeout(temporizador);
    temporizador = window.setTimeout(funcion, ms);
  };
}

async function arrancar(): Promise<void> {
  const app = document.querySelector<HTMLElement>("#app");
  const lobesia = contenido.capitulos.find((capitulo) => capitulo.id === "lobesia");
  if (!app || !lobesia) return;

  // El sprite va en línea para que <use> y los estilos de las capas funcionen.
  document.body.insertAdjacentHTML("afterbegin", sprite);

  // Etapa 1: se fuerza la variante M1 (solo la imagen principal). En la etapa 5 se usa
  // la variante que dice contenido.json.
  const capitulo: Capitulo = { ...lobesia, variante: "M1", medios: lobesia.medios.slice(0, 1) };
  const panel = renderizarCapitulo(capitulo, 1);
  app.append(panel);

  const debug = new URLSearchParams(location.search).get("debug") === "1" ? await import("./debug") : null;
  debug?.dibujarDebug(panel);

  const ajustar = () => {
    ajustarCapitulo(panel);
    debug?.actualizarDebug(panel);
  };

  await cargarFuentes(panel.querySelectorAll<HTMLElement>(".rotulo, .disparador, .titulo__texto, .cifra__valor, .bajada, .nota"));
  ajustar();
  window.addEventListener("resize", conEspera(ajustar, ESPERA_RESIZE_MS));
  // Si una fuente termina de cargar más tarde, las medidas cambian.
  document.fonts.addEventListener("loadingdone", ajustar);
}

void arrancar();
