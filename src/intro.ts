// Intro (05-motion.md §10): la pantalla de carga. Un círculo verde aparece en el centro con un
// rebote grande y llena la pantalla; el logo cae desde arriba, enorme, choca contra el fondo y
// rebota hasta quedar en su tamaño. Cuando la portada está lista, el verde se achica hasta quedar
// donde vive la mancha. Un toque o una tecla la adelantan.
import { gsap } from "gsap";

import logo from "./logos/iscamen-vertical.svg?raw";
import { leerDuracion } from "./tokens";

/** Guion, en segundos desde que arranca la página. */
const T = { tomaImpulso: 1.1, crecer: 1.24, retroceso: 1.62, vuelta: 1.8, caida: 1.72, fin: 3.6 };
const DURACION = { rebote: 1.1, impulso: 0.14, crecer: 0.38, retroceso: 0.18, caida: 1.4, onda: 0.7, hojas: 1.1 };
/** El círculo se junta antes de crecer y, al llenar la pantalla, retrocede hasta mostrar las esquinas. */
const FONDO = { impulso: 0.6, retroceso: 0.56 };
/** Cuántas veces su tamaño mide el logo cuando empieza a caer. */
const LOGO_GRANDE = 4.2;
/** Cuándo toca el fondo la curva bounce.out de GSAP, como fracción de su duración. */
const CHOQUES = [1 / 2.75, 2 / 2.75, 2.5 / 2.75];
/** Lo que se inclinan las hojas con el primer choque, en grados. */
const SACUDIDA = 16;
/** Con movimiento reducido no hay círculo: el logo quieto, el tiempo justo para leerlo. */
const QUIETA = 1.2;
/** Tamaño del círculo después del rebote, como fracción del lado corto de la pantalla. */
const CIRCULO = 0.34;
/** Al salir, el círculo termina adentro de la mancha, para que no asome. */
const DENTRO = 0.7;
/** De dónde nacen las hojas, en unidades del dibujo del logo. */
const TALLO = "533 638";

const reducido = window.matchMedia("(prefers-reduced-motion: reduce)");

export interface Intro {
  /** Se cumple cuando el logo ya se vio (o la persona la adelantó). */
  mostrada: Promise<void>;
  /** Devuelve la pantalla a la portada. `mancha` es el lugar donde termina el verde. */
  salir(mancha: DOMRect): void;
}

/** `escena` queda inerte mientras dura. */
export function iniciarIntro(escena: HTMLElement): Intro {
  const capa = document.createElement("div");
  capa.className = "intro";
  capa.setAttribute("aria-hidden", "true");
  capa.innerHTML = `<div class="intro__circulo"></div><div class="intro__onda"></div><div class="intro__onda"></div><div class="intro__logo">${logo}</div>`;
  const [circulo, ...resto] = [...capa.children] as HTMLElement[];
  const marca = resto[resto.length - 1];
  const ondas = resto.slice(0, -1);
  document.body.append(capa);
  escena.inert = true;

  const tl = gsap.timeline({ defaults: { ease: "iscaOut" } });
  const mostrada = new Promise<void>((listo) => tl.eventCallback("onComplete", () => listo()));

  if (reducido.matches) {
    tl.fromTo(marca, { opacity: 0 }, { opacity: 1, duration: leerDuracion("--d-entrada") }, 0).set({}, {}, QUIETA);
  } else {
    const chico = (CIRCULO * Math.min(innerWidth, innerHeight)) / circulo.offsetWidth;
    const choque = (i: number) => T.caida + CHOQUES[i] * DURACION.caida;
    tl.fromTo(circulo, { scale: 0 }, { scale: chico, duration: DURACION.rebote, ease: "elastic.out(1.5, 0.45)" }, 0)
      .to(circulo, { scale: chico * FONDO.impulso, duration: DURACION.impulso }, T.tomaImpulso)
      .to(circulo, { scale: 1, duration: DURACION.crecer, ease: "power2.in" }, T.crecer)
      .to(circulo, { scale: FONDO.retroceso, duration: DURACION.retroceso, ease: "power2.out" }, T.retroceso)
      .to(circulo, { scale: 1, duration: DURACION.retroceso, ease: "power2.in" }, T.vuelta)
      // El logo cae hacia el fondo: entra por arriba y la escala rebota como una pelota.
      .fromTo(marca, { scale: LOGO_GRANDE }, { scale: 1, duration: DURACION.caida, ease: "bounce.out" }, T.caida)
      .fromTo(
        marca,
        { y: -(innerHeight + marca.offsetHeight * LOGO_GRANDE) / 2 },
        { y: 0, duration: choque(0) - T.caida, ease: "power2.in" },
        T.caida,
      )
      // El choque: sacude las hojas y deja una onda en el fondo, más chica la segunda vez.
      .fromTo(
        marca.querySelectorAll(".logo__simbolo > :not(:last-child)"),
        { rotation: 0, svgOrigin: TALLO },
        { rotation: -SACUDIDA, duration: DURACION.impulso / 2 },
        choque(0),
      )
      .to(
        marca.querySelectorAll(".logo__simbolo > :not(:last-child)"),
        { rotation: 0, duration: DURACION.hojas, ease: "elastic.out(1, 0.3)" },
        choque(0) + DURACION.impulso / 2,
      );
    ondas.forEach((onda, i) => {
      tl.fromTo(onda, { scale: 0.3, opacity: 0.9 - i * 0.3 }, { scale: 1.4 - i * 0.4, opacity: 0, duration: DURACION.onda, immediateRender: false }, choque(i));
    });
    tl.set({}, {}, T.fin);
  }

  // Mientras dura, nada llega a la navegación: un toque o una tecla solo la adelantan.
  const corte = new AbortController();
  const escuchar = { capture: true, signal: corte.signal };
  const adelantar = () => tl.progress(1);
  capa.addEventListener("click", adelantar, escuchar);
  window.addEventListener("wheel", (evento) => evento.stopImmediatePropagation(), escuchar);
  window.addEventListener(
    "keydown",
    (evento) => {
      if (evento.ctrlKey || evento.metaKey || evento.altKey) return;
      evento.stopImmediatePropagation();
      adelantar();
    },
    escuchar,
  );

  return {
    mostrada,
    salir(mancha) {
      corte.abort();
      escena.inert = false;
      capa.classList.add("intro--saliendo");
      const salida = leerDuracion("--d-salida");
      const fin = gsap.timeline({ onComplete: () => capa.remove() });
      if (reducido.matches) {
        fin.to(capa, { opacity: 0, duration: leerDuracion("--d-entrada"), ease: "iscaOut" });
        return;
      }
      const achicar = leerDuracion("--d-transicion");
      fin
        .to(marca, { scale: 0.92, opacity: 0, duration: salida, ease: "iscaOut" }, 0)
        .to(
          circulo,
          {
            x: mancha.left + mancha.width / 2 - innerWidth / 2,
            y: mancha.top + mancha.height / 2 - innerHeight / 2,
            scale: (mancha.width * DENTRO) / circulo.offsetWidth,
            duration: achicar,
            ease: "iscaInOut",
          },
          salida / 2,
        )
        .to(circulo, { opacity: 0, duration: salida, ease: "iscaOut" }, achicar);
    },
  };
}
