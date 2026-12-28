// Intro (05-motion.md §10): la pantalla de carga. Un círculo verde aparece en el centro con un
// rebote grande y llena la pantalla; el logo cae desde quien mira hacia el verde, como un zoom muy
// alto, choca y rebota hasta quedar en su tamaño. Cuando la portada está lista, el verde se achica hasta quedar
// donde vive la mancha. Un toque o una tecla la adelantan.
import { gsap } from "gsap";

import logo from "./logos/iscamen-vertical.svg?raw";
import { leerDuracion } from "./tokens";

/** Guion, en segundos desde que arranca la página. */
const T = { tomaImpulso: 1.1, crecer: 1.24, retroceso: 1.62, vuelta: 1.8, caida: 1.9, fin: 3.8 };
const DURACION = { rebote: 1.1, impulso: 0.14, crecer: 0.38, retroceso: 0.18, caida: 0.42, hojas: 1.1 };
/** El círculo se junta antes de crecer y, al llenar la pantalla, retrocede hasta mostrar las esquinas. */
const FONDO = { impulso: 0.6, retroceso: 0.56 };
/**
 * La caída, mirada desde arriba. Las alturas van de 0 (el fondo) a 1 (el ojo de quien mira): la
 * primera es de donde cae y las demás, hasta dónde rebota. A la altura h, el logo se ve 1 / (1 - h)
 * veces su tamaño: 10 al empezar, y 1,8, 1,25 y 1,08 en los rebotes.
 */
const ALTURAS = [0.9, 0.45, 0.2, 0.07];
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
  capa.innerHTML = `<div class="intro__circulo"></div><div class="intro__logo">${logo}</div>`;
  const [circulo, marca] = [...capa.children] as HTMLElement[];
  document.body.append(capa);
  escena.inert = true;

  const tl = gsap.timeline({ defaults: { ease: "iscaOut" } });
  const mostrada = new Promise<void>((listo) => tl.eventCallback("onComplete", () => listo()));

  if (reducido.matches) {
    tl.fromTo(marca, { opacity: 0 }, { opacity: 1, duration: leerDuracion("--d-entrada") }, 0).set({}, {}, QUIETA);
  } else {
    const chico = (CIRCULO * Math.min(innerWidth, innerHeight)) / circulo.offsetWidth;
    const choque = T.caida + DURACION.caida;
    tl.fromTo(circulo, { scale: 0 }, { scale: chico, duration: DURACION.rebote, ease: "elastic.out(1.5, 0.45)" }, 0)
      .to(circulo, { scale: chico * FONDO.impulso, duration: DURACION.impulso }, T.tomaImpulso)
      .to(circulo, { scale: 1, duration: DURACION.crecer, ease: "power2.in" }, T.crecer)
      .to(circulo, { scale: FONDO.retroceso, duration: DURACION.retroceso, ease: "power2.out" }, T.retroceso)
      .to(circulo, { scale: 1, duration: DURACION.retroceso, ease: "power2.in" }, T.vuelta)
      .fromTo(marca, { opacity: 0 }, { opacity: 1, duration: DURACION.impulso, ease: "none" }, T.caida)
      // El choque sacude las hojas.
      .fromTo(
        marca.querySelectorAll(".logo__simbolo > :not(:last-child)"),
        { rotation: 0, svgOrigin: TALLO },
        { rotation: -SACUDIDA, duration: DURACION.impulso / 2 },
        choque,
      )
      .to(
        marca.querySelectorAll(".logo__simbolo > :not(:last-child)"),
        { rotation: 0, duration: DURACION.hojas, ease: "elastic.out(1, 0.3)" },
        choque + DURACION.impulso / 2,
      );

    const logo = { altura: ALTURAS[0] };
    const ver = () => gsap.set(marca, { scale: 1 / (1 - logo.altura) });
    ver();
    tl.to(logo, { altura: 0, duration: DURACION.caida, ease: "power2.in", onUpdate: ver }, T.caida);
    let en = choque;
    for (const altura of ALTURAS.slice(1)) {
      // La misma gravedad para todos: un rebote más bajo también es más corto.
      const duration = DURACION.caida * Math.sqrt(altura / ALTURAS[0]);
      tl.to(logo, { altura, duration, ease: "power2.out", onUpdate: ver }, en)
        .to(logo, { altura: 0, duration, ease: "power2.in", onUpdate: ver }, en + duration);
      en += 2 * duration;
    }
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
