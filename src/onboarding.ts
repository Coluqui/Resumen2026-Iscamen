// Onboarding integrado (design-system/07-onboarding.md): un dedo toca la portada, que se asoma
// al capítulo 1 con el parallax real, y un rótulo nombra el gesto. Al avanzar todo se va. En el
// capítulo 1 se enseña a descubrir con un velo transparente: solo la pregunta queda a pleno y
// un dedo toca el centro de la pantalla. En el siguiente, con el mismo velo, un dedo se desliza
// a la derecha: así se vuelve.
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
  /** Se descubrió un capítulo: ya aprendió a tocar. */
  alDescubrir(): void;
}

/** Guion de 07-onboarding.md, en segundos desde que la portada está lista. */
const GUION = {
  asomada: 1.4,
  /** El dedo entra durante este tiempo y recién ahí toca. */
  dedo: 0.3,
  indicacion: 1.6,
  /** Sin interacción durante este tiempo después de la primera asomada, se repite una vez. */
  espera: 4,
  /** El rótulo corto de las visitas siguientes. */
  visitaCorta: 2,
  /** Desde que llega al capítulo hasta que se enseña a tocar. */
  tocar: 0.6,
  latido: 0.6,
  /** El dedo toca dos veces y queda quieto: sin loops infinitos. */
  toques: 2,
  entreToques: 0.7,
  /** Lo que tarda el dedo en deslizarse a la derecha. */
  deslizar: 0.8,
  flechaCada: 3,
};

/** La portada responde al toque del dedo: avanza al 14 % (600 ms) y vuelve pasándose un 4 % (500 ms entre la vuelta y el acomodo). */
const ASOMADA = { avance: 0.14, sobrepaso: 0.04, ida: 0.6, vuelta: 0.32, acomodo: 0.18 };
const DURACION_ASOMADA = ASOMADA.ida + ASOMADA.vuelta + ASOMADA.acomodo;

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
    // No se puede guardar: la próxima vez vuelve a ver la asomada.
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
  const enPortada = navegacion.actual() === 0;
  const conocido = yaVino();

  // ---------- Elementos ----------

  const flecha = crearIcono("ic-flecha", "24");
  const rotulo = document.createElement("span");
  const linea = caja("indicacion__rotulo", rotulo, flecha);
  const sub = caja("indicacion__sub");
  const indicacion = caja("indicacion", linea, sub);
  // Los lectores escuchan la versión pensada para ellos, no el rótulo visual.
  indicacion.setAttribute("aria-hidden", "true");

  const lector = caja("solo-lector");
  lector.setAttribute("aria-live", "polite");
  escena.append(indicacion, lector);

  // ---------- Indicación ----------

  function mostrar(texto: string, textoSub = "", clase = ""): void {
    rotulo.textContent = texto;
    sub.textContent = textoSub;
    indicacion.className = `indicacion ${clase}`;
    gsap.to(indicacion, { opacity: 1, duration: leerDuracion("--d-entrada"), ease: "iscaOut", overwrite: true });
  }

  function ocultar(): void {
    gsap.to(indicacion, { opacity: 0, duration: leerDuracion("--d-salida"), ease: "iscaOut", overwrite: true });
  }

  // ---------- Paso 1: la portada se asoma ----------

  let gesto: HTMLElement | null = null;
  let tlGesto: gsap.core.Timeline | null = null;

  /** El dedo toca y la portada responde: se asoma al capítulo siguiente. */
  function asomar(): void {
    if (!gesto) {
      gesto = caja("gesto", caja("gesto__dedo", crearIcono("ic-gesto-deslizar", "96")));
      crearCirculo(gesto, 0, 0);
      gesto.setAttribute("aria-hidden", "true");
      escena.append(gesto);
    }
    const dedo = gesto.querySelector(".gesto__dedo");
    const toque = gesto.querySelector(".toque");
    const micro = leerDuracion("--d-micro");
    tlGesto = gsap
      .timeline({ defaults: { ease: "iscaOut" } })
      .fromTo(dedo, { opacity: 0, y: leerToken("--s-5") }, { opacity: 1, y: 0, duration: GUION.dedo }, 0)
      .to(dedo, { scale: 0.92, duration: micro }, GUION.dedo)
      .call(() => navegacion.asomar(ASOMADA), undefined, GUION.dedo + micro)
      .fromTo(toque, { scale: 0.6, opacity: 0.8 }, { scale: 1.4, opacity: 0, duration: GUION.latido, immediateRender: false }, GUION.dedo + micro)
      .to(dedo, { scale: 1, duration: micro }, GUION.dedo + micro)
      .to(dedo, { opacity: 0, duration: micro }, GUION.dedo + micro + DURACION_ASOMADA);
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
    const entrada = navegacion.actual();
    // En el cierre no hay nada más adelante.
    if (entrada === paneles.length - 1) return;
    // Quien entra por el enlace a un capítulo velado aprende a tocar ahí mismo.
    if (!sabeTocar && paneles[entrada].querySelector(".disparador__boton")) {
      esperaTocar = gsap.delayedCall(GUION.indicacion, ensenarTocar, [entrada]);
      return;
    }

    const texto = segunDispositivo(conocido ? textos.avanzarCorto : textos.avanzar);
    // Fuera de la portada solo hay lugar para una línea sin tapar contenido.
    const clase = enPortada ? "" : "indicacion--chica";
    const textoSub = enPortada && !conocido ? segunDispositivo(textos.avanzarSub) : "";

    if (enPortada) textoInicial = { texto, sub: textoSub, clase };

    // Movimiento reducido: solo el texto fijo, con la flecha quieta.
    if (reducido.matches) {
      guion.call(() => mostrar(texto, textoSub, clase), undefined, 0.01);
      if (conocido) guion.call(ocultar, undefined, GUION.visitaCorta);
      return;
    }
    if (enPortada) entradaPortada();
    guion.call(() => mostrar(texto, textoSub, clase), undefined, GUION.indicacion);
    if (conocido) {
      guion.call(ocultar, undefined, GUION.indicacion + GUION.visitaCorta);
      return;
    }

    const finPrimera = GUION.asomada + GUION.dedo + DURACION_ASOMADA;
    const segunda = finPrimera + GUION.espera;
    if (enPortada) {
      guion.call(asomar, undefined, GUION.asomada);
      guion.call(asomar, undefined, segunda);
    }
    // La flecha se corre cada 3 s, y se queda quieta cuando termina la repetición: sin loops infinitos.
    const paso = { duration: leerDuracion("--d-entrada") / 2, ease: "iscaInOut" };
    for (let t = finPrimera; t < segunda + DURACION_ASOMADA; t += GUION.flechaCada) {
      guion.to(flecha, { x: leerToken("--s-1"), ...paso }, t).to(flecha, { x: 0, ...paso }, t + paso.duration);
    }
  }

  // ---------- Paso 2: el primer gesto es del usuario ----------

  const corte = new AbortController();
  let interactuo = false;

  /** El texto espera a que avance: si deslizó hacia adelante, sigue diciendo qué hacer. */
  let textoInicial: { texto: string; sub: string; clase: string } | null = null;

  /** La asomada la corta la propia navegación, que la toma desde donde está. */
  function interactuar(): void {
    if (interactuo) return;
    interactuo = true;
    corte.abort();
    guion.kill();
    tlGesto?.kill();
    if (textoInicial) gsap.delayedCall(GUION.tocar, () => textoInicial && mostrar(textoInicial.texto, textoInicial.sub, textoInicial.clase));
    else ocultar();
    if (gesto) {
      const saliente = gesto;
      gsap.to(saliente, { opacity: 0, duration: leerDuracion("--d-salida"), ease: "iscaOut", onComplete: () => saliente.remove() });
    }
    gsap.to(flecha, { x: 0, duration: leerDuracion("--d-salida"), ease: "iscaOut" });
  }

  const escuchar = { capture: true, passive: true, signal: corte.signal };
  window.addEventListener("pointerdown", interactuar, escuchar);
  window.addEventListener("wheel", interactuar, escuchar);
  window.addEventListener("keydown", (evento) => TECLAS.has(evento.key) && interactuar(), escuchar);

  // ---------- Paso 3: enseñar a tocar ----------

  let sabeAvanzar = conocido;
  // Con movimiento reducido los capítulos ya llegan descubiertos: no hay nada que enseñar.
  let sabeTocar = conocido || reducido.matches;
  let ensenando = false;
  let esperaTocar: gsap.core.Tween | null = null;
  let latido: gsap.core.Timeline | null = null;
  const ensenadoEn = new Set<number>();

  // El velo: transparente, deja ver lo de abajo, y un recorte deja la pregunta a pleno.
  let velo: HTMLElement | null = null;
  let corteVelo: AbortController | null = null;

  function quitarVelo(): void {
    if (!velo) return;
    const saliente = velo;
    velo = null;
    corteVelo?.abort();
    latido?.progress(1);
    gsap.to(saliente, { opacity: 0, duration: leerDuracion("--d-salida"), ease: "iscaOut", overwrite: true, onComplete: () => saliente.remove() });
  }

  function mostrarVelo(texto: string, disparador: Element, gestoVelo: "tocar" | "deslizar" = "tocar"): void {
    const aire = leerToken("--s-3");
    const { left, top, right, bottom } = disparador.getBoundingClientRect();
    const [x1, y1, x2, y2] = [left - aire, top - aire, right + aire, bottom + aire].map((n) => `${Math.round(n)}px`);
    const fondo = caja("ensenanza__fondo");
    fondo.style.clipPath = `polygon(evenodd, 0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${x1} ${y1}, ${x2} ${y1}, ${x2} ${y2}, ${x1} ${y2}, ${x1} ${y1})`;

    const dedo = caja("ensenanza__dedo", crearIcono("ic-gesto-deslizar", "96"));
    const rotuloVelo = caja("ensenanza__texto");
    rotuloVelo.textContent = texto;
    velo = caja("ensenanza", fondo, dedo, rotuloVelo);
    velo.setAttribute("aria-hidden", "true");
    escena.append(velo);

    // La yema cae en el centro del ancho, debajo de la pregunta y no sobre la mancha: se puede
    // tocar en cualquier lugar.
    const [x, y] = [window.innerWidth / 2, Math.max(bottom + leerToken("--s-8"), window.innerHeight / 2)];
    gsap.set(dedo, { left: x, top: y });
    const toque = crearCirculo(velo, x, y);
    dedo.before(toque);

    const entrada = leerDuracion("--d-entrada");
    const micro = leerDuracion("--d-micro");
    latido = gsap
      .timeline({ defaults: { ease: "iscaOut" } })
      .fromTo(velo, { opacity: 0 }, { opacity: 1, duration: entrada }, 0)
      .fromTo(dedo, { y: leerToken("--s-5") }, { y: 0, duration: entrada }, 0);
    for (let i = 0; i < GUION.toques; i++) {
      const t = entrada + i * (GUION.latido + GUION.entreToques);
      if (gestoVelo === "deslizar") {
        // El dedo apoya a la izquierda y arrastra a la derecha, con el círculo debajo.
        const tramo = leerToken("--s-8");
        latido
          .fromTo([dedo, toque], { x: -tramo }, { x: tramo, duration: GUION.deslizar, ease: "iscaInOut", immediateRender: i === 0 }, t)
          .fromTo(toque, { opacity: 0.8 }, { opacity: 0, duration: GUION.deslizar, ease: "iscaIn", immediateRender: false }, t);
        continue;
      }
      latido
        .to(dedo, { scale: 0.92, duration: micro }, t)
        .to(dedo, { scale: 1, duration: micro }, t + micro)
        .fromTo(toque, { scale: 0.6, opacity: 0.8 }, { scale: 1.4, opacity: 0, duration: GUION.latido, immediateRender: false }, t + micro);
    }

    // Se va con el primer contacto (tap o arrastre). Si no descubrió, queda la indicación chica. También se va si cambia la pantalla: el recorte quedaría corrido.
    corteVelo = new AbortController();
    const escucha = { capture: true, passive: true, signal: corteVelo.signal };
    const alContacto = () => {
      quitarVelo();
      gsap.delayedCall(GUION.tocar, () => ensenando && mostrar(texto, "", "indicacion--tocar indicacion--chica"));
    };
    window.addEventListener("pointerdown", alContacto, escucha);
    window.addEventListener("wheel", alContacto, escucha);
    window.addEventListener("resize", quitarVelo, escucha);
  }

  function ensenarTocar(indice: number): void {
    const texto = segunDispositivo(textos.descubrir);
    const primeraVez = ensenadoEn.size === 0;
    ensenando = true;
    ensenadoEn.add(indice);
    lector.textContent = texto;
    const disparador = paneles[indice].querySelector(".disparador__boton");
    if (primeraVez && disparador) mostrarVelo(texto, disparador);
    // Si siguió sin tocar, una última vez, más chica y sin velo.
    else mostrar(texto, "", "indicacion--tocar indicacion--chica");
  }

  // ---------- Paso 4: enseñar a volver ----------

  let sabeVolver = conocido;
  let anterior = navegacion.actual();

  function ensenarVolver(indice: number): void {
    sabeVolver = true;
    const texto = segunDispositivo(textos.volver);
    lector.textContent = texto;
    const disparador = paneles[indice].querySelector(".disparador__boton");
    if (disparador && !reducido.matches) mostrarVelo(texto, disparador, "deslizar");
    else mostrar(texto, "", "indicacion--tocar indicacion--chica");
  }

  // ---------- Arranque ----------

  programar();
  // La región viva tiene que existir vacía antes de recibir el texto, o no se anuncia.
  gsap.delayedCall(0.1, () => {
    lector.textContent = textos.lector.replace("{n}", String(cantidad));
  });

  return {
    alCambiar() {
      interactuar(); // cubre también Atrás y los botones
      textoInicial = null;
      ocultar();
      esperaTocar?.kill();
      quitarVelo();
      if (ensenando) {
        ensenando = false;
      }
    },
    alLlegar(indice) {
      // Pasar de capítulo no alcanza: recién se da por visto cuando también sabe tocar.
      if (sabeTocar) recordarVisita();
      if (indice > 0 && !sabeAvanzar) {
        sabeAvanzar = true;
        if (!reducido.matches) indicador.festejar();
      }
      if (!sabeTocar && (indice === 1 || indice === 2) && !ensenadoEn.has(indice)) {
        esperaTocar = gsap.delayedCall(GUION.tocar, ensenarTocar, [indice]);
      } else if (!sabeVolver && sabeTocar) {
        // Si ya volvió por su cuenta, no hace falta. En el cierre no hay lugar para el velo.
        if (indice < anterior) sabeVolver = true;
        else if (indice > 1 && indice < paneles.length - 1) esperaTocar = gsap.delayedCall(GUION.tocar, ensenarVolver, [indice]);
      }
      anterior = indice;
    },
    alDescubrir() {
      sabeTocar = true;
      recordarVisita();
      esperaTocar?.kill();
      quitarVelo();
      if (!ensenando) return;
      ensenando = false;
      ocultar();
    },
  };
}
