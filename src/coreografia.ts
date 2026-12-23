// Timeline de descubrimiento de un capítulo: los tiempos son los de 05-motion.md §3.
// La mancha crece aparte (navegacion.ts), porque es global y la comparte con la navegación.
import { gsap } from "gsap";
import { MorphSVGPlugin } from "gsap/MorphSVGPlugin";

import { animarDiferencia } from "./adivina";
import { corridosPorElVelo, sinPregunta } from "./capitulo";
import { animarCifra, partirCifra } from "./contador";
import type { Capitulo } from "./tipos";
import { leerDuracion, leerToken } from "./tokens";
import { opcionCorrecta } from "./trivia";

/** En segundos desde el tap. */
const T = {
  disparador: 0,
  protagonista: 0.15,
  lineas: 0.25,
  cifra: 0.45,
  bajada: 0.6,
  principal: 0.75,
  secundarias: 0.9,
  cierre: 1.1,
};
const DURACION = { cifra: 1.2, imagen: 0.6, contorno: 0.3, manchaIcono: 0.2 };
const STAGGER = { secundarias: 0.12, puntos: 0.06 };
/** La foto llega un poco más grande y se asienta. */
const ESCALA_FOTO = 1.08;

/** Tamaño inicial de la máscara respecto del marco: nada aparece desde cero. */
const MASCARA_INICIAL = 0.35;
/** La máscara termina un poco afuera del marco, así las esquinas quedan cubiertas. */
const MASCARA_FINAL = 1.12;
const PUNTOS_POR_CURVA = 8;


/** Puntos sobre el contorno de la mancha, centrados en 0 y con radio máximo 0,5. */
function contorno(trazado: string): [number, number][] {
  const [curva] = MorphSVGPlugin.stringToRawPath(trazado);
  const puntos: [number, number][] = [];
  for (let i = 0; i + 7 < curva.length; i += 6) {
    for (let j = 0; j < PUNTOS_POR_CURVA; j++) {
      const t = j / PUNTOS_POR_CURVA;
      const u = 1 - t;
      const eje = (k: number) =>
        u ** 3 * curva[i + k] + 3 * u * u * t * curva[i + 2 + k] + 3 * u * t * t * curva[i + 4 + k] + t ** 3 * curva[i + 6 + k];
      puntos.push([eje(0), eje(1)]);
    }
  }
  const xs = puntos.map(([x]) => x);
  const ys = puntos.map(([, y]) => y);
  const cx = (Math.min(...xs) + Math.max(...xs)) / 2;
  const cy = (Math.min(...ys) + Math.max(...ys)) / 2;
  const lado = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
  return puntos.map(([x, y]) => [(x - cx) / lado, (y - cy) / lado]);
}

// Sin ceros finales ("6%", no "6.00%"): GSAP separa el número de la unidad y con ceros la lee mal.
const porcentaje = (n: number) => `${Number((50 + n * 100).toFixed(2))}%`;
const aPoligono = (puntos: [number, number][]) => `polygon(${puntos.map(([x, y]) => `${porcentaje(x)} ${porcentaje(y)}`).join(", ")})`;

/** La máscara: de la forma de la mancha, chica, al rectángulo del marco. */
function mascara(trazado: string): { desde: string; hasta: string } {
  const puntos = contorno(trazado);
  return {
    desde: aPoligono(puntos.map(([x, y]) => [x * MASCARA_INICIAL, y * MASCARA_INICIAL])),
    // Cada punto se proyecta, en su misma dirección, sobre el borde del marco.
    hasta: aPoligono(
      puntos.map(([x, y]) => {
        const k = MASCARA_FINAL / 2 / Math.max(Math.abs(x), Math.abs(y), 0.001);
        return [x * k, y * k];
      }),
    ),
  };
}

export function crearCoreografia(panel: HTMLElement, capitulo: Capitulo, trazado: string): gsap.core.Timeline {
  const entrada = leerDuracion("--d-entrada");
  const micro = leerDuracion("--d-micro");
  const desdeDerecha = leerToken("--s-5");
  const buscar = <E extends Element = HTMLElement>(selector: string) => [...panel.querySelectorAll<E>(selector)];

  const tl = gsap.timeline({ defaults: { ease: "iscaOut", immediateRender: true } });
  const entrar = (objetivos: Element[], en: number, stagger = 0) => {
    if (objetivos.length === 0) return;
    tl.fromTo(
      objetivos,
      { x: desdeDerecha, opacity: 0 },
      { x: 0, opacity: 1, duration: entrada, stagger, clearProps: "transform,opacity" },
      en,
    );
  };

  // El disparador sube a su lugar de antetítulo desde donde lo dejó el velo (capitulo.ts), y
  // el rótulo le deja su lugar al ícono.
  // En pantallas bajas no sube: se funde donde está y deja el lugar.
  const seFunde = sinPregunta(panel) ? buscar(".disparador") : [];
  if (seFunde.length > 0) {
    tl.fromTo(
      seFunde,
      { opacity: 1, visibility: "visible" },
      { opacity: 0, duration: leerDuracion("--d-salida"), clearProps: "opacity,visibility,transform" },
      T.disparador,
    );
  }
  const suben = corridosPorElVelo(panel).filter((elemento) => !seFunde.includes(elemento));
  tl.to(suben, { x: 0, y: 0, scale: 1, duration: entrada, immediateRender: false, clearProps: "transform" }, T.disparador);

  // Título: la protagonista primero; después, el resto de a una.
  entrar(buscar(".titulo__linea--protagonista"), T.protagonista);
  entrar(buscar(".titulo__linea:not(.titulo__linea--protagonista)"), T.lineas, leerDuracion("--stagger"));

  const [cifra] = buscar(".cifra__valor");
  const elegida = opcionCorrecta(panel);
  if (cifra && elegida) {
    // El número que eligió la persona viaja hasta el lugar de la cifra: no hace falta contar.
    const numero = elegida.firstElementChild ?? elegida;
    const [salida, llegada] = [numero.getBoundingClientRect(), cifra.getBoundingClientRect()];
    tl.fromTo(elegida, { visibility: "visible", opacity: 1 }, { opacity: 0, duration: leerDuracion("--d-salida"), clearProps: "opacity,visibility" }, 0)
      .fromTo(cifra, { opacity: 0 }, { opacity: 1, duration: micro, clearProps: "opacity" }, 0)
      .fromTo(
        cifra,
        {
          x: salida.left + salida.width / 2 - (llegada.left + llegada.width / 2),
          y: salida.top + salida.height / 2 - (llegada.top + llegada.height / 2),
          scale: salida.width / llegada.width,
          transformOrigin: "50% 50%",
        },
        { x: 0, y: 0, scale: 1, duration: leerDuracion("--d-transicion"), ease: "iscaInOut", clearProps: "transform,transformOrigin" },
        0,
      );
    entrar(buscar(".cifra__conector"), T.cifra);
  } else if (cifra && capitulo.cifra) {
    entrar([...buscar(".cifra__conector"), cifra], T.cifra);
    tl.add(animarCifra(cifra, partirCifra(capitulo.cifra).cifra, DURACION.cifra), T.cifra);
  }

  if (capitulo.slider) tl.add(animarDiferencia(panel), T.cifra);

  tl.fromTo(
    buscar(".bajada"),
    { y: leerToken("--s-3"), opacity: 0 },
    { y: 0, opacity: 1, duration: entrada, clearProps: "transform,opacity" },
    T.bajada,
  );

  // Imágenes. El marco se corre con xPercent, porque la x de las secundarias es del parallax;
  // por eso tampoco se limpia el transform entero al terminar.
  const { desde, hasta } = mascara(trazado);
  const revelar = (marcos: HTMLElement[], en: number, stagger = 0) => {
    if (marcos.length === 0) return;
    const corrido = (_: number, marco: HTMLElement) => (desdeDerecha / marco.offsetWidth) * 100;
    const fotos = marcos.flatMap((marco) => [...marco.querySelectorAll(".medio__foto")]);
    tl.fromTo(marcos, { opacity: 0 }, { opacity: 1, duration: micro, stagger, clearProps: "opacity" }, en)
      .fromTo(marcos, { xPercent: corrido }, { xPercent: 0, duration: DURACION.imagen, stagger }, en)
      .fromTo(marcos, { clipPath: desde }, { clipPath: hasta, duration: DURACION.imagen, stagger, clearProps: "clipPath" }, en)
      .fromTo(fotos, { scale: ESCALA_FOTO }, { scale: 1, duration: DURACION.imagen, stagger }, en);
  };
  entrar(buscar(".datos__fila"), T.secundarias, leerDuracion("--stagger"));
  revelar(buscar(".medio--principal"), T.principal);
  revelar(buscar(".medio--secundaria"), T.secundarias, STAGGER.secundarias);

  // Nota e ícono (02-iconografia.md): la mancha del ícono, el contorno que se dibuja y los puntos.
  entrar(buscar(".nota, .secuencia"), T.cierre);
  const iconoMancha = buscar<SVGElement>(".rotulo__icono .ic-mancha");
  const iconoTrazos = buscar<SVGElement>(".rotulo__icono .ic-contorno *");
  const iconoPuntos = buscar<SVGElement>(".rotulo__icono .ic-puntos *");
  if (iconoTrazos.length > 0) {
    tl.fromTo(
      iconoMancha,
      { scale: 0.92, opacity: 0, transformOrigin: "50% 50%" },
      { scale: 1, opacity: 1, duration: DURACION.manchaIcono, clearProps: "transform,opacity" },
      T.cierre,
    )
      // Cada trazo tiene pathLength="1" (capitulo.ts). La opacidad tapa el punto que deja el extremo redondo.
      .fromTo(
        iconoTrazos,
        { strokeDasharray: 1, strokeDashoffset: 1 },
        { strokeDashoffset: 0, duration: DURACION.contorno, clearProps: "strokeDasharray,strokeDashoffset" },
        T.cierre,
      )
      .fromTo(iconoTrazos, { opacity: 0 }, { opacity: 1, duration: 0.01, clearProps: "opacity" }, T.cierre)
      .fromTo(
        iconoPuntos,
        { scale: 0.92, opacity: 0, transformOrigin: "50% 50%" },
        { scale: 1, opacity: 1, duration: micro, stagger: STAGGER.puntos, clearProps: "transform,opacity" },
        T.cierre + DURACION.contorno / 2,
      );
  }
  return tl;
}
