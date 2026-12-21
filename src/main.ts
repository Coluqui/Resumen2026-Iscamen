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
import { validarContenido } from "./validar-contenido";

gsap.registerPlugin(Draggable, InertiaPlugin, Observer, MorphSVGPlugin, SplitText, CustomEase, Flip);

export const contenido = validarContenido(datos);

/**
 * Crea los CustomEase de 05-motion.md leyendo las curvas de tokens.css,
 * para que la única fuente de los valores siga siendo el archivo de tokens.
 */
function registrarCurvas(): void {
  const estilos = getComputedStyle(document.documentElement);
  const curvas = { iscaOut: "--ease-out", iscaIn: "--ease-in", iscaInOut: "--ease-in-out" } as const;

  for (const [nombre, token] of Object.entries(curvas)) {
    const valor = estilos.getPropertyValue(token).trim();
    const puntos = valor.match(/cubic-bezier\(([^)]+)\)/)?.[1].split(",").map(Number);
    if (puntos?.length !== 4 || puntos.some(Number.isNaN)) {
      throw new Error(`No pude leer la curva ${token} de tokens.css (valor: "${valor}")`);
    }
    const [x1, y1, x2, y2] = puntos;
    CustomEase.create(nombre, `M0,0 C${x1},${y1} ${x2},${y2} 1,1`);
  }
}

registrarCurvas();

// Prueba de vida de la etapa 0: el título de la portada en Rubik. Se reemplaza en la etapa 1.
const app = document.querySelector<HTMLElement>("#app");
const portada = contenido.capitulos.find((capitulo) => capitulo.tipo === "portada");
if (app && portada?.titulo) {
  const titulo = document.createElement("h1");
  titulo.className = "prueba-de-vida";
  titulo.textContent = portada.titulo.lineas.join(" ");
  app.append(titulo);
}
