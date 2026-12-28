// Arranque: estilos, contenido tipado, registro de plugins y curvas de GSAP, y armado de
// la escena (mancha global, pista de paneles, indicador y navegación).
import "./estilos/base.css";
import "./estilos/capitulo.css";
import "./estilos/variantes.css";
import "./estilos/navegacion.css";
import "./estilos/onboarding.css";
import "./estilos/especiales.css";
import "./estilos/intro.css";

import { gsap } from "gsap";
import { CustomEase } from "gsap/CustomEase";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";
import { Observer } from "gsap/Observer";

import datos from "../contenido/contenido.json";
import { ajustarCapitulo, renderizarCapitulo, textoTitulo } from "./capitulo";
import { prepararLogo } from "./cierre";
import { iniciarCompartir } from "./compartir";
import { formatearCifra } from "./contador";
import { registrarCurvas } from "./curvas";
import { iniciarDescubrimiento } from "./descubrimiento";
import sprite from "./iconos/sprite.svg?raw";
import { crearIndicador } from "./indicador";
import { iniciarIntro } from "./intro";
import { anchoBase, configurarMancha, crearMancha, trazadoMancha } from "./manchas";
import { cargarFotos, medirFotos } from "./medios";
import { indiceDesdeURL, iniciarNavegacion, type Navegacion } from "./navegacion";
import { crearIcono, iniciarOnboarding, type Onboarding } from "./onboarding";
import { iniciarPresionado } from "./presionar";
import { olvidarCapas } from "./parallax";
import type { Capitulo } from "./tipos";
import { leerDuracion } from "./tokens";
import { cargarFuentes } from "./titulo-cuadro";
import { mostrarToque } from "./toque";
import { actualizarVideos } from "./video";
import { validarContenido } from "./validar-contenido";

gsap.registerPlugin(Draggable, InertiaPlugin, Observer, MorphSVGPlugin, CustomEase);

export const contenido = validarContenido(datos);

registrarCurvas();

const REDUCIDO = window.matchMedia("(prefers-reduced-motion: reduce)");

/** Espera entre el último resize y el recálculo del layout. */
const ESPERA_RESIZE_MS = 150;
/** Cuánto espera la intro, como máximo, a que llegue la foto de la portada. */
const ESPERA_FOTO_MS = 1500;

function conEspera(funcion: () => void, ms: number): () => void {
  let temporizador = 0;
  return () => {
    clearTimeout(temporizador);
    temporizador = window.setTimeout(funcion, ms);
  };
}

/** La respuesta de "Adiviná" se muestra como la cifra de cualquier otro capítulo. */
function conCifra(capitulo: Capitulo): Capitulo {
  if (!capitulo.slider) return capitulo;
  const { respuesta: valor, aConfirmar } = capitulo.slider;
  return { ...capitulo, cifra: { valor, prefijo: "", sufijo: "", aConfirmar } };
}

function nombreDe(capitulo: Capitulo): string {
  return capitulo.rotulo ?? textoTitulo(capitulo) ?? "";
}

/** Lo que se lee en voz alta al descubrir: el título, la cifra y la bajada. */
function resumenDe(capitulo: Capitulo): string {
  const cifra = capitulo.cifra && capitulo.titulo?.cifraEn === undefined && formatearCifra(capitulo.cifra);
  const datos = capitulo.datos?.map((dato) => `${formatearCifra(dato)} ${dato.etiqueta}`).join(", ");
  return [textoTitulo(capitulo), cifra, capitulo.bajada, datos].filter(Boolean).join(". ");
}

function boton(clase: string, texto: string, alTocar: () => void): HTMLButtonElement {
  const elemento = Object.assign(document.createElement("button"), { type: "button", className: clase });
  // En escritorio se ve la flecha; el texto queda para lectores (navegacion.css).
  const etiqueta = Object.assign(document.createElement("span"), { className: "nav-accesible__texto", textContent: texto });
  elemento.append(crearIcono("ic-flecha", "24"), etiqueta);
  elemento.addEventListener("click", alTocar);
  return elemento;
}

async function arrancar(): Promise<void> {
  const app = document.querySelector<HTMLElement>("#app");
  if (!app) return;
  app.classList.add("escena");

  // El sprite va en línea para que <use> y los estilos de las capas funcionen.
  document.body.insertAdjacentHTML("afterbegin", sprite);

  const capitulos = contenido.capitulos.map(conCifra);
  const total = capitulos.length;

  // La pantalla de carga, solo al entrar por la portada: un enlace a un capítulo va directo.
  const intro = indiceDesdeURL(total) === 0 ? iniciarIntro(app) : null;

  const mancha = crearMancha();
  const pista = Object.assign(document.createElement("div"), { className: "pista" });
  const paneles = capitulos.map((capitulo, i) => renderizarCapitulo(capitulo, i, contenido.navegacion));
  pista.append(...paneles);

  const indicador = crearIndicador(total);
  const anuncio = Object.assign(document.createElement("p"), { className: "solo-lector" });
  anuncio.setAttribute("aria-live", "polite");

  // Para teclado y lectores de pantalla: botones reales, visibles al recibir foco.
  const textos = contenido.navegacion;
  const anterior = boton("nav-accesible nav-accesible--anterior", textos.anterior, () => navegacion?.retroceder());
  const siguiente = boton("nav-accesible nav-accesible--siguiente", textos.siguiente, () => navegacion?.avanzar());

  app.append(mancha.capa, anterior, siguiente, pista, indicador.elemento, anuncio);

  const debug = new URLSearchParams(location.search).get("debug") === "1" ? await import("./debug") : null;
  for (const panel of paneles) debug?.dibujarDebug(panel);
  debug?.iniciarFps(app);

  /** Mide todos los paneles (aunque no estén montados) y devuelve las anclas de la mancha. */
  const medir = () => {
    descubrimiento.completar();
    app.toggleAttribute("data-midiendo", true);
    const anclas = paneles.map(ajustarCapitulo);
    const contenidoPanel = paneles[0].querySelector<HTMLElement>(".capitulo__contenido") ?? paneles[0];
    const anchoMancha = anchoBase(contenidoPanel);
    configurarMancha(mancha, anchoMancha);
    for (const panel of paneles) {
      olvidarCapas(panel);
      medirFotos(panel);
      debug?.actualizarDebug(panel);
    }
    indicador.medir();
    app.toggleAttribute("data-midiendo", false);
    return { anclas, anchoMancha };
  };

  const trazados = capitulos.map((capitulo, i) => trazadoMancha(i, capitulo.columna));
  // Se arma antes que la navegación, que necesita saber qué está velado; solo la llama al tocar.
  let navegacion: Navegacion | undefined;
  let onboarding: Onboarding | undefined;
  const descubrimiento = iniciarDescubrimiento({
    paneles,
    capitulos,
    trazados,
    abrirMancha: (indice) => navegacion?.abrirMancha(indice),
    completarMancha: () => navegacion?.completarMancha(),
    alDescubrir: (indice) => {
      onboarding?.alDescubrir();
      const dijiste = capitulos[indice].slider && paneles[indice].querySelector(".adivina__valor")?.textContent;
      anuncio.textContent = [dijiste, resumenDe(capitulos[indice])].filter(Boolean).join(". ");
      actualizarVideos(paneles, indice);
    },
    alSumarFoto: ({ numero, total: fotos, alt }) => {
      anuncio.textContent = textos.anuncioFoto.replace("{n}", String(numero)).replace("{total}", String(fotos)).replace("{alt}", alt);
    },
  });

  const cierre = paneles[total - 1];
  const entrarLogo = prepararLogo(cierre);
  iniciarPresionado(cierre.querySelectorAll<HTMLElement>(".redondo"));
  const botonCompartir = cierre.querySelector<HTMLButtonElement>(".compartir");
  const datosCompartir = capitulos[total - 1].compartir;
  if (botonCompartir && datosCompartir) {
    iniciarCompartir(botonCompartir, datosCompartir, contenido.meta, (texto) => (anuncio.textContent = texto));
  }

  // Volver al inicio: un fundido corto. Rebobinar todos los capítulos sería un parpadeo.
  let volviendo = false;
  cierre.querySelector(".volver")?.addEventListener("click", () => {
    if (volviendo) return;
    volviendo = true;
    const comun = { duration: leerDuracion("--d-salida"), ease: "iscaOut" };
    gsap
      .timeline({ onComplete: () => void (volviendo = false) })
      .to(app, { opacity: 0, ...comun })
      .call(() => {
        navegacion?.irA(0, { instantaneo: true });
        // El cierre queda inerte: el foco pasa a la portada.
        paneles[0].tabIndex = -1;
        paneles[0].focus({ preventScroll: true });
      })
      .to(app, { opacity: 1, ...comun, duration: leerDuracion("--d-entrada"), clearProps: "opacity" });
  });

  const fuentes = cargarFuentes(app.querySelectorAll<HTMLElement>(".rotulo, .antetitulo, .disparador, .titulo__texto, .cifra__valor, .trivia__opcion, .bajada, .nota, .adivina__valor"));

  // Mientras se ve el logo se cargan las fuentes; con el logo quieto, se mide todo.
  await Promise.all([fuentes, intro?.mostrada]);

  // En los extremos la flecha se apaga, pero sigue enfocable para no perder el foco.
  const marcarExtremos = (indice: number) => {
    anterior.setAttribute("aria-disabled", String(indice === 0));
    siguiente.setAttribute("aria-disabled", String(indice === total - 1));
  };

  navegacion = iniciarNavegacion({
    pista,
    paneles,
    mancha,
    indicador,
    trazados,
    velado: descubrimiento.velado,
    ...medir(),
    alCambiar: (indice) => {
      void cargarFotos(paneles, indice);
      marcarExtremos(indice);
      onboarding?.alCambiar();
      anuncio.textContent = textos.anuncio
        .replace("{n}", String(indice + 1))
        .replace("{total}", String(total))
        .replace("{nombre}", nombreDe(capitulos[indice]));
    },
    alLlegar: (indice) => {
      onboarding?.alLlegar(indice);
      if (indice === total - 1) entrarLogo();
      actualizarVideos(paneles, indice);
    },
    alTocar: (indice, punto) => {
      if (punto) mostrarToque(app, punto.x, punto.y, REDUCIDO.matches);
      return descubrimiento.tocar(indice);
    },
  });
  marcarExtremos(navegacion.actual());
  const foto = cargarFotos(paneles, navegacion.actual());
  if (navegacion.actual() === total - 1) entrarLogo();
  actualizarVideos(paneles, navegacion.actual());

  if (intro) {
    // Con mala señal no se queda esperando la foto.
    await Promise.race([foto, new Promise((seguir) => setTimeout(seguir, ESPERA_FOTO_MS))]);
    intro.salir(mancha.svg.getBoundingClientRect());
  }

  onboarding = iniciarOnboarding({
    escena: app,
    paneles,
    mancha: mancha.svg,
    navegacion,
    indicador,
    textos: contenido.onboarding,
    // Los capítulos de dato: sin portada, interactivo ni cierre.
    cantidad: capitulos.filter((capitulo) => !capitulo.tipo).length,
  });

  const reajustar = () => {
    navegacion?.reconstruir(medir());
    // Al girar o agrandar la pantalla puede aparecer una secundaria que antes no entraba.
    if (navegacion) void cargarFotos(paneles, navegacion.actual());
  };
  window.addEventListener("resize", conEspera(reajustar, ESPERA_RESIZE_MS));
  // Si una fuente termina de cargar más tarde, las medidas cambian.
  document.fonts.addEventListener("loadingdone", reajustar);
}

void arrancar();
