// Intro (05-motion.md §10): la pantalla de carga. El verde se completa desde el centro hasta los
// bordes, y el logo cae desde quien mira hacia él, como un zoom muy alto, choca y rebota hasta
// quedar en su tamaño. Cuando la portada está lista, el verde se achica hasta donde vive la mancha.
// Un toque o una tecla la adelantan.
import { gsap } from "gsap";

import logo from "./logos/iscamen-vertical.svg?raw";
import { leerDuracion } from "./tokens";

/** Guion, en segundos desde que arranca la página. */
const T = { caida: 0.75, fin: 2.8 };
const DURACION = { crecer: 0.9, aparece: 0.14, caida: 0.48, sacudida: 0.07, hojas: 1.1 };
/**
 * El logo se dibuja al doble y se muestra a la mitad: así el navegador lo pinta una sola vez y
 * sigue nítido en los rebotes, en lugar de repintarlo en cada cuadro.
 */
const NITIDEZ = 2;
/** Con opacidad 0 no lo pintaría hasta la caída, cuando ya está gigante. */
const INVISIBLE = 0.002;
/**
 * La caída, mirada desde arriba. Las alturas van de 0 (el fondo) a 1 (el ojo de quien mira): la
 * primera es de donde cae y las demás, hasta dónde rebota. A la altura h, el logo se ve 1 / (1 - h)
 * veces su tamaño: 4 al empezar, y 1,4, 1,1 y 1,03 en los rebotes.
 */
const ALTURAS = [0.75, 0.3, 0.1, 0.03];
/** Lo que se inclinan las hojas con el primer choque, en grados. */
const SACUDIDA = 16;
/** Con movimiento reducido no hay círculo: el logo quieto, el tiempo justo para leerlo. */
const QUIETA = 1.2;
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
  const escalar = (escala: number) => gsap.set(marca, { scale: escala / NITIDEZ });
  escalar(1);

  const tl = gsap.timeline({ defaults: { ease: "iscaOut" } });
  const mostrada = new Promise<void>((listo) => tl.eventCallback("onComplete", () => listo()));

  if (reducido.matches) {
    tl.fromTo(marca, { opacity: 0 }, { opacity: 1, duration: leerDuracion("--d-entrada") }, 0).set({}, {}, QUIETA);
  } else {
    const choque = T.caida + DURACION.caida;
    tl.fromTo(circulo, { scale: 0 }, { scale: 1, duration: DURACION.crecer, ease: "iscaInOut" }, 0)
      .fromTo(marca, { opacity: INVISIBLE }, { opacity: 1, duration: DURACION.aparece, ease: "none" }, T.caida)
      // El choque sacude las hojas.
      .fromTo(
        marca.querySelectorAll(".logo__simbolo > :not(:last-child)"),
        { rotation: 0, svgOrigin: TALLO },
        { rotation: -SACUDIDA, duration: DURACION.sacudida },
        choque,
      )
      .to(
        marca.querySelectorAll(".logo__simbolo > :not(:last-child)"),
        { rotation: 0, duration: DURACION.hojas, ease: "elastic.out(1, 0.3)" },
        choque + DURACION.sacudida,
      );

    const logo = { altura: ALTURAS[0] };
    const ver = () => escalar(1 / (1 - logo.altura));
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
        .to(marca, { scale: 0.92 / NITIDEZ, opacity: 0, duration: salida, ease: "iscaOut" }, 0)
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
