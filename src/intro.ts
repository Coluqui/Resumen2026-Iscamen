// Intro (05-motion.md §10): la pantalla de carga. Un círculo verde aparece en el centro con un
// rebote, llena la pantalla y se revela el logo en blanco. Cuando la portada está lista, el verde
// se achica hasta quedar donde vive la mancha. Un toque o una tecla la adelantan.
import { gsap } from "gsap";

import logo from "./logos/iscamen-vertical.svg?raw";
import { leerDuracion } from "./tokens";

/** Guion, en segundos desde que arranca la página. */
const T = { crecer: 0.75, simbolo: 1.15, hojas: 1.25, nombre: 1.5, fin: 2.7 };
const DURACION = { rebote: 0.75, crecer: 0.65, hoja: 0.6 };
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
    const [anillo, hojas] = separarSimbolo(marca);
    const chico = (CIRCULO * Math.min(innerWidth, innerHeight)) / circulo.offsetWidth;
    tl.fromTo(circulo, { scale: 0 }, { scale: chico, duration: DURACION.rebote, ease: "elastic.out(1, 0.5)" }, 0)
      .to(circulo, { scale: 1, duration: DURACION.crecer, ease: "iscaInOut" }, T.crecer)
      .fromTo(
        anillo,
        { scale: 0.8, opacity: 0, transformOrigin: "50% 50%" },
        { scale: 1, opacity: 1, duration: DURACION.hoja },
        T.simbolo,
      )
      .fromTo(
        hojas,
        { scale: 0.6, opacity: 0, svgOrigin: TALLO },
        { scale: 1, opacity: 1, duration: DURACION.hoja, stagger: leerDuracion("--stagger") },
        T.hojas,
      )
      // Las letras suben desde el borde de abajo del logo, que las recorta.
      .fromTo(
        marca.querySelectorAll(".logo__nombre > *"),
        { yPercent: 110 },
        { yPercent: 0, duration: DURACION.hoja, stagger: leerDuracion("--stagger") / 2 },
        T.nombre,
      )
      .set({}, {}, T.fin);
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

/** El anillo es el último trazo del símbolo; los demás son las hojas. */
function separarSimbolo(marca: HTMLElement): [Element, Element[]] {
  const trazos = [...marca.querySelectorAll(".logo__simbolo > *")];
  return [trazos[trazos.length - 1], trazos.slice(0, -1)];
}
