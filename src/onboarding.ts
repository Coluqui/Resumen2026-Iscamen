// Onboarding (design-system/07-onboarding.md): apenas entra la portada, un velo blanco muy suave y
// un dedo que muestra los dos gestos, uno detrás del otro. Primero toca y la portada se asoma al
// capítulo 1; después se desliza a la derecha y la trae de vuelta. El velo no bloquea nada: se va
// con el primer contacto, y ese toque ya cuenta.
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
  /** El rótulo corto de las visitas siguientes: cuándo entra y cuánto dura. */
  indicacion: 1.6,
  visitaCorta: 2,
  /** Si el primer gesto no avanzó, cuánto espera el texto para volver. */
  reaparece: 0.6,
};

/** Los dos gestos, en segundos desde que empieza cada vuelta. Se muestran dos veces: sin loops infinitos. */
const GESTOS = {
  vueltas: 2,
  toque: 0.45,
  latido: 0.6,
  cambio: 1.9,
  deslizar: 2.4,
  arrastre: 0.8,
  salida: 3.7,
  dura: 4.2,
};

/** Con el toque, la portada avanza al 14 % y espera; con el arrastre, vuelve junto con el dedo. */
const ASOMADA = { avance: 0.14, sobrepaso: 0.02, ida: 0.6, vuelta: GESTOS.arrastre, acomodo: 0.18 };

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

/** Como si fuera la primera visita. */
export function olvidarVisita(): void {
  try {
    localStorage.removeItem(CLAVE);
  } catch {
    // Sin localStorage no hay nada guardado.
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
  // En la portada los dos gestos se muestran siempre (pedido de Franco, 28/12/2026). La versión corta
  // queda para quien ya vino y entra directo a un capítulo.
  const conocido = yaVino() && !enPortada;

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

  // ---------- Los dos gestos, con el velo ----------

  let velo: HTMLElement | null = null;
  let tlGestos: gsap.core.Timeline | null = null;

  function mostrarGestos(): void {
    const renglon = (texto: string) => {
      const elemento = caja("ensenanza__texto");
      elemento.textContent = texto;
      return elemento;
    };
    const tocar = renglon(segunDispositivo(textos.avanzarCorto));
    const volver = renglon(segunDispositivo(textos.volver));
    const dedo = caja("ensenanza__dedo", crearIcono("ic-gesto-deslizar", "96"));
    const gesto = caja("ensenanza__gesto");
    const toque = crearCirculo(gesto, 0, 0);
    gesto.append(dedo);
    velo = caja(`ensenanza${enPortada ? "" : " ensenanza--capitulo"}`, caja("ensenanza__fondo"), gesto, tocar, volver);
    velo.setAttribute("aria-hidden", "true");
    escena.append(velo);

    const entrada = leerDuracion("--d-entrada");
    const salida = leerDuracion("--d-salida");
    const micro = leerDuracion("--d-micro");
    const tramo = leerToken("--s-8");
    const pausa = GESTOS.deslizar - GESTOS.toque - micro - ASOMADA.ida;
    gsap.set([tocar, volver, dedo], { opacity: 0 });
    tlGestos = gsap
      .timeline({ defaults: { ease: "iscaOut" }, onComplete: terminarGestos })
      .fromTo(velo, { opacity: 0 }, { opacity: 1, duration: entrada }, 0);
    for (let i = 0; i < GESTOS.vueltas; i++) {
      const t = i * GESTOS.dura;
      const aparece = { opacity: 1, duration: entrada };
      const desaparece = { opacity: 0, duration: salida };
      tlGestos
        // Tocar: avanza.
        .set(gesto, { x: 0 }, t)
        .to(tocar, aparece, t)
        .to(dedo, aparece, t)
        .to(dedo, { scale: 0.92, duration: micro }, t + GESTOS.toque)
        .to(dedo, { scale: 1, duration: micro }, t + GESTOS.toque + micro)
        .fromTo(toque, { scale: 0.6, opacity: 0.8 }, { scale: 1.4, opacity: 0, duration: GESTOS.latido, immediateRender: false }, t + GESTOS.toque + micro)
        .call(() => enPortada && navegacion.asomar({ ...ASOMADA, pausa }), undefined, t + GESTOS.toque + micro)
        // Deslizar a la derecha: vuelve.
        .to([tocar, dedo], desaparece, t + GESTOS.cambio)
        .set(gesto, { x: -tramo }, t + GESTOS.cambio + salida)
        .to([volver, dedo], aparece, t + GESTOS.cambio + salida)
        .set(toque, { scale: 0.8, opacity: 0.8 }, t + GESTOS.deslizar)
        .to(gesto, { x: tramo, duration: GESTOS.arrastre, ease: "iscaOut" }, t + GESTOS.deslizar)
        .to(toque, { opacity: 0, duration: GESTOS.arrastre / 2, ease: "none" }, t + GESTOS.deslizar + GESTOS.arrastre / 2)
        .to([volver, dedo], desaparece, t + GESTOS.salida);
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

  /** Nadie tocó: se va el velo y queda el texto quieto. */
  function terminarGestos(): void {
    quitarVelo();
    if (textoFijo) mostrar(textoFijo.texto, textoFijo.sub, textoFijo.clase);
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
      .fromTo(panel.querySelectorAll(".antetitulo, .titulo__linea"), desde, { ...hasta, stagger: leerDuracion("--stagger") }, 0.2)
      .fromTo(panel.querySelectorAll(".bajada"), desde, hasta, 0.5)
      .fromTo(panel.querySelectorAll(".medios"), desde, hasta, 0.6);
  }

  /** Todo lo que está programado; se corta entero con la primera interacción. */
  const guion = gsap.timeline();

  /** Lo que queda escrito después de los gestos, hasta que avance. */
  let textoFijo: { texto: string; sub: string; clase: string } | null = null;

  function programar(): void {
    // En el cierre no hay nada más adelante.
    if (entrada === paneles.length - 1) return;
    const texto = segunDispositivo(enPortada ? textos.avanzar : textos.avanzarCorto);
    const textoSub = enPortada ? segunDispositivo(textos.avanzarSub) : "";
    // Fuera de la portada solo hay lugar para una línea sin tapar contenido.
    const clase = enPortada ? "" : "indicacion--chica";
    if (enPortada || !conocido) textoFijo = { texto, sub: textoSub, clase };

    // Movimiento reducido: solo el texto fijo, con la flecha quieta.
    if (reducido.matches) {
      guion.call(() => mostrar(texto, textoSub, clase), undefined, 0.01);
      if (conocido) guion.call(ocultar, undefined, GUION.visitaCorta);
      return;
    }
    if (enPortada) entradaPortada();
    if (conocido) {
      guion.call(() => mostrar(texto, textoSub, clase), undefined, GUION.indicacion);
      guion.call(ocultar, undefined, GUION.indicacion + GUION.visitaCorta);
      return;
    }
    guion.call(mostrarGestos, undefined, GUION.velo);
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
    // Si deslizó hacia adelante, el texto le dice qué hacer. Si avanzó, alCambiar lo descarta.
    if (textoFijo) gsap.delayedCall(GUION.reaparece, () => textoFijo && mostrar(textoFijo.texto, textoFijo.sub, textoFijo.clase));
    else ocultar();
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
      textoFijo = null;
      interactuar(); // cubre también Atrás y los botones
      ocultar();
    },
    alLlegar(indice) {
      if (indice === entrada) return;
      recordarVisita();
      if (indice > 0 && !sabeAvanzar) {
        sabeAvanzar = true;
        if (!reducido.matches) indicador.festejar();
      }
    },
    alDescubrir() {
      textoFijo = null;
      recordarVisita();
      ocultar();
    },
  };
}
