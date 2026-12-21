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
import { registrarCurvas } from "./curvas";
import { validarContenido } from "./validar-contenido";

gsap.registerPlugin(Draggable, InertiaPlugin, Observer, MorphSVGPlugin, SplitText, CustomEase, Flip);

export const contenido = validarContenido(datos);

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
