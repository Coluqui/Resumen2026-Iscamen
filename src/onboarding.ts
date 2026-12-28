// Onboarding (design-system/07-onboarding.md): apenas entra la portada, un velo muy suave, un dedo
// que muestra los dos gestos, uno detrás del otro, y un cartelito que dice qué hacer y para qué. Primero toca y la portada se asoma al capítulo 1; después se desliza a la derecha, sobre un
// riel, y la trae de vuelta. Nada bloquea: todo se va con el primer contacto, y ese toque ya cuenta.
// En la portada queda un botón verde. En los capítulos, si alguien se queda quieto, una ayuda chica.
// En desarrollo sale siempre. ?onboarding=1 fuerza la primera visita y ?onboarding=0, las siguientes.
import { gsap } from "gsap";

import type { Indicador } from "./indicador";
import type { Navegacion } from "./navegacion";
import type { Onboarding as Textos, TextoPorDispositivo } from "./tipos";
import { leerDuracion, leerToken } from "./tokens";
import { crearCirculo } from "./toque";

export interface OpcionesOnboarding {
  escena: HTMLElement;
  paneles: HTMLElement[];
  /** El dibujo de la mancha (su ancla la mueve la timeline maestra). */
  mancha: SVGSVGElement;
  navegacion: Navegacion;
  indicador: Indicador;
  textos: Textos;
  /** Cantidad de capítulos que se anuncia a los lectores de pantalla. */
  cantidad: number;
}

export interface Onboarding {
  /** La navegación se decidió por otro capítulo. */
  alCambiar(): void;
  /** Terminó una transición. */
  alLlegar(indice: number): void;
  /** Se descubrió un capítulo. */
  alDescubrir(): void;
}

/** Guion de 07-onboarding.md, en segundos desde que la portada está lista. */
const GUION = {
  velo: 0.9,
  /** El botón de la portada, en las visitas siguientes. */
  boton: 1.2,
  /** Si el primer gesto no avanzó, cuánto espera el botón para aparecer. */
  reaparece: 0.6,
  /** Sin tocar nada durante este tiempo en un capítulo, aparece la ayuda. */
  quieto: 6,
};

/** Los dos gestos, en segundos desde que empieza cada vuelta: con tiempo para leer. Dos veces, sin loops infinitos. */
const GESTOS = {
  vueltas: 2,
  toque: 1,
  latido: 0.8,
  cambio: 3.2,
  deslizar: 4.3,
  arrastre: 1.2,
  salida: 6.6,
  dura: 7.1,
};

/** Con el toque, la portada avanza y espera; con el arrastre, vuelve junto con el dedo. */
const ASOMADA = { avance: 0.22, sobrepaso: 0.02, ida: 0.8, vuelta: GESTOS.arrastre, acomodo: 0.18 };

const CLAVE = "isca-onboarding";
const TECLAS = new Set(["ArrowLeft", "ArrowRight", "Home", "End", "Enter", " "]);

const reducido = window.matchMedia("(prefers-reduced-motion: reduce)");
const escritorio = window.matchMedia("(hover: hover) and (pointer: fine)");

const segunDispositivo = (texto: TextoPorDispositivo) => (escritorio.matches ? texto.escritorio : texto.mobile);

// Sin localStorage (modo privado, cookies bloqueadas) se asume primera visita.
function yaVino(): boolean {
  const forzado = new URLSearchParams(location.search).get("onboarding");
  if (forzado === "1") return false;
  if (forzado === "0") return true;
  if (import.meta.env.DEV) return false;
  try {
    return localStorage.getItem(CLAVE) === "visto";
  } catch {
    return false;
  }
}

function recordarVisita(): void {
  try {
    localStorage.setItem(CLAVE, "visto");
  } catch {
    // No se puede guardar: la próxima vez vuelve a ver los gestos.
  }
}

export function crearIcono(id: string, tamano: "24" | "48" | "96"): SVGSVGElement {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  svg.setAttribute("class", `icono icono--${tamano}`);
  svg.setAttribute("aria-hidden", "true");
  svg.setAttribute("focusable", "false");
  const uso = document.createElementNS("http://www.w3.org/2000/svg", "use");
  uso.setAttribute("href", `#${id}`);
  svg.append(uso);
  return svg;
}

function caja(clase: string, ...hijos: Element[]): HTMLElement {
  const elemento = document.createElement("div");
  elemento.className = clase;
  elemento.append(...hijos);
  return elemento;
}

export function iniciarOnboarding(opciones: OpcionesOnboarding): Onboarding {
  const { escena, paneles, mancha, navegacion, indicador, textos, cantidad } = opciones;
  const entrada = navegacion.actual();
  const enPortada = entrada === 0;
  const conocido = yaVino();

  // ---------- Elementos ----------

  const flecha = crearIcono("ic-flecha", "24");
  const rotulo = document.createElement("span");
  const linea = caja("indicacion__rotulo", rotulo, flecha);
  const indicacion = caja("indicacion", linea);
  // Los lectores escuchan la versión pensada para ellos, no el rótulo visual.
  indicacion.setAttribute("aria-hidden", "true");

  const lector = caja("solo-lector");
  lector.setAttribute("aria-live", "polite");
  escena.append(indicacion, lector);

  // ---------- Indicación ----------

  function mostrar(texto: TextoPorDispositivo, clase: "indicacion--boton" | "indicacion--chica"): void {
    rotulo.textContent = segunDispositivo(texto);
    indicacion.className = `indicacion ${clase}`;
    gsap.to(indicacion, { opacity: 1, duration: leerDuracion("--d-entrada"), ease: "iscaOut", overwrite: true });
  }

  function ocultar(): void {
    gsap.to(indicacion, { opacity: 0, duration: leerDuracion("--d-salida"), ease: "iscaOut", overwrite: true });
  }

  // ---------- Los dos gestos, con el velo ----------

  let velo: HTMLElement | null = null;
  let tlGestos: gsap.core.Timeline | null = null;

  /** Un gesto del cartelito: qué hacer y, debajo, para qué. */
  function renglon(texto: TextoPorDispositivo, para: TextoPorDispositivo): HTMLElement {
    const partes = [
      ["texto", segunDispositivo(texto)],
      ["para", segunDispositivo(para)],
    ].map(([clase, contenido]) => {
      const parte = caja(`ensenanza__${clase}`);
      parte.textContent = contenido;
      return parte;
    });
    return caja("ensenanza__renglon", ...partes);
  }

  function armarVelo(...antes: Element[]): { tocar: HTMLElement; volver: HTMLElement } {
    const tocar = renglon(textos.tocar, textos.tocarSub);
    const volver = renglon(textos.volver, textos.volverSub);
    velo = caja("ensenanza", caja("ensenanza__fondo"), ...antes, caja("ensenanza__tarjeta", tocar, volver));
    velo.classList.toggle("ensenanza--capitulo", !enPortada);
    velo.setAttribute("aria-hidden", "true");
    escena.append(velo);
    return { tocar, volver };
  }

  /** Movimiento reducido: el cartelito con los dos gestos escritos, quieto, hasta el primer contacto. */
  function mostrarTarjetaFija(): void {
    armarVelo();
    velo?.classList.add("ensenanza--fija");
  }

  function mostrarGestos(): void {
    const dedo = caja("ensenanza__dedo", crearIcono("ic-gesto-deslizar", "96"));
    const gesto = caja("ensenanza__gesto");
    const toque = crearCirculo(gesto, 0, 0);
    gesto.append(dedo);
    const linea = caja("ensenanza__linea");
    const punta = crearIcono("ic-flecha", "24");
    const riel = caja("ensenanza__riel", linea, punta);
    const { tocar, volver } = armarVelo(riel, gesto);

    const entrada = leerDuracion("--d-entrada");
    const salida = leerDuracion("--d-salida");
    const micro = leerDuracion("--d-micro");
    const tramo = leerToken("--s-7");
    const pausa = GESTOS.deslizar - GESTOS.toque - micro - ASOMADA.ida;
    gsap.set([tocar, volver, dedo, riel], { opacity: 0 });
    tlGestos = gsap
      .timeline({ defaults: { ease: "iscaOut" }, onComplete: terminarGestos })
      .fromTo(velo, { opacity: 0 }, { opacity: 1, duration: entrada }, 0);
    for (let i = 0; i < GESTOS.vueltas; i++) {
      const t = i * GESTOS.dura;
      const aparece = { opacity: 1, duration: entrada };
      const desaparece = { opacity: 0, duration: salida };
      const segundo = t + GESTOS.cambio + salida;
      tlGestos
        // Tocar: avanza.
        .set(gesto, { x: 0 }, t)
        .to([tocar, dedo], aparece, t)
        .to(dedo, { scale: 0.88, duration: micro }, t + GESTOS.toque)
        .to(dedo, { scale: 1, duration: micro }, t + GESTOS.toque + micro)
        .fromTo(toque, { scale: 0.35, opacity: 0.9 }, { scale: 1, opacity: 0, duration: GESTOS.latido, immediateRender: false }, t + GESTOS.toque + micro)
        .call(() => enPortada && navegacion.asomar({ ...ASOMADA, pausa }), undefined, t + GESTOS.toque + micro)
        // Deslizar a la derecha: vuelve. El riel muestra el recorrido antes de que el dedo se mueva.
        .to([tocar, dedo], desaparece, t + GESTOS.cambio)
        .set(gesto, { x: -tramo }, segundo)
        .set(linea, { scaleX: 0 }, segundo)
        .to([volver, dedo, riel], aparece, segundo)
        .set(toque, { scale: 0.45, opacity: 0.9 }, t + GESTOS.deslizar)
        .to(gesto, { x: tramo, duration: GESTOS.arrastre, ease: "iscaInOut" }, t + GESTOS.deslizar)
        .to(linea, { scaleX: 1, duration: GESTOS.arrastre, ease: "iscaInOut" }, t + GESTOS.deslizar)
        .to(toque, { opacity: 0, duration: GESTOS.latido / 2, ease: "none" }, t + GESTOS.deslizar + GESTOS.arrastre)
        .to([volver, dedo, riel], desaparece, t + GESTOS.salida);
    }
    // Aire al final, para que la última vuelta no se corte.
    tlGestos.set({}, {}, GESTOS.vueltas * GESTOS.dura - salida);
  }

  function quitarVelo(): void {
    tlGestos?.kill();
    if (!velo) return;
    const saliente = velo;
    velo = null;
    gsap.to(saliente, { opacity: 0, duration: leerDuracion("--d-salida"), ease: "iscaOut", overwrite: true, onComplete: () => saliente.remove() });
  }

  /** Nadie tocó: se va el velo y queda el botón (o, en un capítulo, la ayuda). */
  function terminarGestos(): void {
    quitarVelo();
    if (enPortada) mostrarBoton();
    else mostrar(textos.avanzarCorto, "indicacion--chica");
  }

  /** La portada siempre dice cómo empezar. */
  function mostrarBoton(): void {
    if (navegacion.actual() === 0) mostrar(textos.avanzar, "indicacion--boton");
  }

  function entradaPortada(): void {
    const panel = paneles[0];
    const entrada = leerDuracion("--d-entrada");
    const desde = { x: leerToken("--s-5"), opacity: 0 };
    const hasta = { x: 0, opacity: 1, duration: entrada, ease: "iscaOut", clearProps: "transform,opacity" };
    gsap
      .timeline()
      .fromTo(
        mancha,
        { scale: 0.92, opacity: 0, transformOrigin: "50% 50%" },
        { scale: 1, opacity: 1, duration: leerDuracion("--d-transicion"), ease: "iscaOut", clearProps: "transform,opacity" },
        0,
      )
      .fromTo(panel.querySelectorAll(".titulo__linea"), desde, { ...hasta, stagger: leerDuracion("--stagger") }, 0.2)
      .fromTo(panel.querySelectorAll(".bajada"), desde, hasta, 0.5)
      .fromTo(panel.querySelectorAll(".medios"), desde, hasta, 0.6);
  }

  /** Todo lo que está programado; se corta entero con la primera interacción. */
  const guion = gsap.timeline();

  function programar(): void {
    // En el cierre no hay nada más adelante.
    if (entrada === paneles.length - 1) return;
    if (enPortada && !reducido.matches) entradaPortada();
    if (!conocido) guion.call(reducido.matches ? mostrarTarjetaFija : mostrarGestos, undefined, reducido.matches ? 0.01 : GUION.velo);
    else if (enPortada) guion.call(mostrarBoton, undefined, GUION.boton);
    else esperarQuieto(entrada);
  }

  // ---------- La ayuda, si alguien se queda quieto ----------

  let espera: gsap.core.Tween | null = null;

  /** En los juegos sin responder no va: ahí hay que elegir, y tocar no avanza. */
  function esperarQuieto(indice: number): void {
    espera?.kill();
    const panel = paneles[indice];
    const juego = panel.dataset.estado === "velado" && !panel.querySelector(".disparador__boton");
    if (indice === 0 || indice === paneles.length - 1 || juego) return;
    espera = gsap.delayedCall(GUION.quieto, () => mostrar(textos.avanzarCorto, "indicacion--chica"));
  }

  // ---------- El primer gesto es del usuario ----------

  const corte = new AbortController();
  let interactuo = false;

  /** La asomada la corta la propia navegación, que la toma desde donde está. */
  function interactuar(): void {
    if (interactuo) return;
    interactuo = true;
    corte.abort();
    guion.kill();
    quitarVelo();
    // Si deslizó hacia adelante, el botón le dice qué hacer.
    if (enPortada) gsap.delayedCall(GUION.reaparece, mostrarBoton);
  }

  const escuchar = { capture: true, passive: true, signal: corte.signal };
  window.addEventListener("pointerdown", interactuar, escuchar);
  window.addEventListener("wheel", interactuar, escuchar);
  window.addEventListener("keydown", (evento) => TECLAS.has(evento.key) && interactuar(), escuchar);

  let sabeAvanzar = conocido;

  // ---------- Arranque ----------

  programar();
  // La región viva tiene que existir vacía antes de recibir el texto, o no se anuncia.
  gsap.delayedCall(0.1, () => {
    lector.textContent = textos.lector.replace("{n}", String(cantidad));
  });

  return {
    alCambiar() {
      interactuar(); // cubre también Atrás y los botones
      espera?.kill();
      ocultar();
    },
    alLlegar(indice) {
      if (indice === 0) mostrarBoton();
      else esperarQuieto(indice);
      if (indice === entrada) return;
      recordarVisita();
      if (indice > 0 && !sabeAvanzar) {
        sabeAvanzar = true;
        if (!reducido.matches) indicador.festejar();
      }
    },
    alDescubrir() {
      recordarVisita();
      ocultar();
      esperarQuieto(navegacion.actual());
    },
  };
}
