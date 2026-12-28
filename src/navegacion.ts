// Navegación horizontal entre capítulos (05-motion.md §1, §4, §5, §8 y §9).
//
// Una timeline maestra, pausada, cuya posición ES el recorrido: el tiempo t equivale a
// estar en el capítulo t (con un margen de sobrerrecorrido a cada lado para la resistencia
// de los bordes). Todo lo que se mueve sale de ahí:
//   · el tap, en cualquier lugar de la pantalla, la anima hasta el capítulo siguiente;
//   · el swipe solo vuelve: la controla con Draggable sobre un proxy (1 px de dedo = 1 px de
//     panel) y, al soltar, Inertia completa con snap. Hacia adelante resiste y regresa;
//   · el teclado y el botón Atrás animan la misma timeline, y la rueda solo vuelve;
// así arrastrar y tocar producen exactamente el mismo movimiento.
//
// La timeline contiene la capa de la mancha (0,5×), el morph de su forma y su viaje de un
// ancla a otra. Los paneles montados y sus capas se ubican en su onUpdate (parallax.ts).
import { gsap } from "gsap";
import { Draggable } from "gsap/Draggable";
import { InertiaPlugin } from "gsap/InertiaPlugin";
import { Observer } from "gsap/Observer";

import type { AnclasCapitulo } from "./capitulo";
import type { Indicador } from "./indicador";
import { type AnclaMancha, FORMA_VELADA, type Mancha } from "./manchas";
import { aplicarParallax, type Factores, leerFactores } from "./parallax";
import { leerDuracion, leerToken } from "./tokens";

export interface OpcionesNavegacion {
  /** Recibe los gestos (trigger del Draggable). */
  pista: HTMLElement;
  paneles: HTMLElement[];
  mancha: Mancha;
  /** Dónde va la mancha de cada capítulo, en px relativos al panel. */
  anclas: AnclasCapitulo[];
  /** Ancho base del SVG de la mancha (las anclas se escalan contra esto). */
  anchoMancha: number;
  /** Forma de la mancha de cada capítulo descubierto. */
  trazados: string[];
  /** Mientras está velado, el capítulo muestra la mancha chica. */
  velado(indice: number): boolean;
  indicador: Indicador;
  /** Se llama cuando la navegación se decide por un capítulo nuevo. */
  alCambiar?: (indice: number) => void;
  /** Se llama cuando la transición termina en un capítulo nuevo. */
  alLlegar?: (indice: number) => void;
  /**
   * Se llama en cada tap (y con Enter o espacio, sin punto) antes de navegar. Si devuelve
   * true, el tap ya se usó para descubrir y no navega.
   */
  alTocar?: (indice: number, punto?: { x: number; y: number }) => boolean;
}

/** La portada "se asoma" al capítulo siguiente (07-onboarding.md). */
export interface Asomada {
  /** Cuánto avanza y cuánto se pasa al volver, en capítulos. */
  avance: number;
  sobrepaso: number;
  /** Duraciones en segundos: ida, vuelta hasta el sobrepaso y acomodo final. */
  ida: number;
  /** Cuánto se queda asomada antes de volver. */
  pausa: number;
  vuelta: number;
  acomodo: number;
}

export interface Navegacion {
  irA(indice: number, opciones?: { historial?: boolean; instantaneo?: boolean }): void;
  avanzar(): void;
  retroceder(): void;
  /** Mueve la timeline maestra sola y vuelve. Cualquier gesto la toma desde donde está. */
  asomar(asomada: Asomada): void;
  /** Lleva la mancha del capítulo de chica a su forma final (05-motion.md §3). */
  abrirMancha(indice: number): void;
  completarMancha(): void;
  /** Capítulo al que va (o en el que está) la navegación. */
  actual(): number;
  /** Rearma la timeline con medidas nuevas (resize, cambio de movimiento reducido). */
  reconstruir(opciones: Pick<OpcionesNavegacion, "anclas" | "anchoMancha">): void;
}

/** Cuánto se puede pasar el arrastre de los extremos, en capítulos. */
const SOBRERRECORRIDO = 0.5;
/** Resistencia del arrastre fuera de los extremos (0 = libre, 1 = no se mueve). */
const RESISTENCIA_BORDE = 0.75;
/** Cuánto se puede correr el dedo, en px, para que siga siendo un tap. */
const TOLERANCIA_TAP = 10;
/** Cuánto se asoma el rebote al tocar en un extremo, en capítulos. */
const REBOTE = 0.06;
/** Diferencia con el capítulo por debajo de la cual se considera quieto. */
const EN_REPOSO = 0.001;
/** Rueda o trackpad: delta mínimo para contar como gesto, y pausa que lo da por terminado. */
const RUEDA = { tolerancia: 10, fin: 0.2 };

/** Posición (en la capa) y forma de la mancha en un capítulo: los extremos de cada tramo. */
interface EstadoMancha {
  x: number;
  y: number;
  scale: number;
  d: string;
}

const reducido = window.matchMedia("(prefers-reduced-motion: reduce)");

export function indiceDesdeURL(total: number): number {
  const coincidencia = /^#capitulo-(\d+)$/.exec(location.hash);
  const indice = coincidencia ? Number(coincidencia[1]) : 0;
  return indice >= 0 && indice < total ? indice : 0;
}

/** La portada no lleva hash; el resto, #capitulo-n (n = índice en contenido.json). */
function urlDe(indice: number): string {
  return indice === 0 ? location.pathname + location.search : `#capitulo-${indice}`;
}

export function iniciarNavegacion(opciones: OpcionesNavegacion): Navegacion {
  const { pista, paneles, mancha, indicador, trazados, velado, alCambiar, alLlegar, alTocar } = opciones;
  const total = paneles.length;
  const ultimo = total - 1;

  let anclas = opciones.anclas;
  let anchoMancha = opciones.anchoMancha;
  let ancho = window.innerWidth;
  let factores: Factores = leerFactores();
  let sinMovimiento = reducido.matches;

  // Estado de la navegación.
  const driver = { pos: indiceDesdeURL(total) };
  let destino = Math.round(driver.pos);
  /** Último capítulo en el que terminó una transición. */
  let llegado = destino;
  let timeline: gsap.core.Timeline | null = null;
  let tweenNav: gsap.core.Animation | null = null;
  let montadoEn = -1;
  let manchaReducida = -1;

  // La mancha: su estado en cada capítulo y el tramo (posición y morph) entre cada par.
  let estados: EstadoMancha[] = [];
  let tramos: gsap.core.Tween[][] = [];
  let apertura: { indice: number; tl: gsap.core.Timeline } | null = null;
  /** Capítulos descubiertos cuya mancha todavía no terminó de crecer. */
  const porAbrir = new Set<number>();

  // Estado del gesto actual.
  let posInicio = 0;
  let arrastro = false;
  let inicio = { x: 0, y: 0, enControl: false };

  const proxy = document.createElement("div");
  let drag: Draggable | null = null;

  // ---------- Render ----------

  /** Monta solo el capítulo actual y sus dos vecinos (05-motion §9). */
  function montar(cerca: number): void {
    if (cerca === montadoEn) return;
    montadoEn = cerca;
    paneles.forEach((panel, i) => {
      const montado = Math.abs(i - cerca) <= 1;
      panel.toggleAttribute("data-montado", montado);
      // Solo el capítulo en pantalla recibe foco y lectura.
      panel.inert = i !== cerca;
      if (i === cerca) panel.removeAttribute("aria-hidden");
      else panel.setAttribute("aria-hidden", "true");
    });
  }

  function render(): void {
    const pos = driver.pos;
    const enRango = gsap.utils.clamp(0, ultimo, pos);
    const cerca = Math.round(enRango);
    montar(cerca);

    for (let i = Math.max(0, cerca - 1); i <= Math.min(ultimo, cerca + 1); i++) {
      const panel = paneles[i];
      if (sinMovimiento) {
        // Fundido: el que se va desaparece en la primera mitad y el que llega aparece en la segunda.
        aplicarParallax(panel, 0, factores);
        panel.style.opacity = String(gsap.utils.clamp(0, 1, 1 - 2 * Math.abs(i - pos)));
      } else {
        aplicarParallax(panel, (i - pos) * ancho, factores);
      }
    }

    if (sinMovimiento) {
      // Sin morph: la mancha se apaga, cambia de forma y de lugar, y vuelve.
      if (cerca !== manchaReducida) {
        manchaReducida = cerca;
        // Los juegos siguen velados: la mancha va debajo de las opciones hasta que se responde.
        const chica = velado(cerca);
        const ancla = chica ? anclas[cerca].velada : anclas[cerca].final;
        gsap.set(mancha.ancla, { x: ancla.x, y: ancla.y, scale: ancla.ancho / anchoMancha });
        mancha.forma.setAttribute("d", chica ? FORMA_VELADA : trazados[cerca]);
      }
      mancha.capa.style.opacity = String(1 - 2 * Math.abs(enRango - cerca));
      indicador.mover(cerca);
    } else {
      indicador.mover(enRango);
    }
  }

  // ---------- La mancha entre capítulos y al descubrir ----------

  /** La mancha se ubica en las coordenadas de su capa, que se corre a --px-mancha. */
  function estadoMancha(indice: number, chica: boolean): EstadoMancha {
    const ancla: AnclaMancha = chica ? anclas[indice].velada : anclas[indice].final;
    return {
      x: ancla.x + factores.mancha * indice * ancho,
      y: ancla.y,
      scale: ancla.ancho / anchoMancha,
      d: chica ? FORMA_VELADA : trazados[indice],
    };
  }

  /**
   * Entre capítulos, la mancha viaja de un ancla a la otra y se transforma, con la curva de
   * la mancha (iscaInOut): arranca y termina más lenta que el panel, y por eso "se queda
   * atrás" y conecta los capítulos.
   */
  function armarTramo(tl: gsap.core.Timeline, k: number): void {
    for (const tween of tramos[k] ?? []) tween.kill();
    const { d: desde, ...lugar } = estados[k];
    const { d: hasta, ...lugarSiguiente } = estados[k + 1];
    const comun = { duration: 1, ease: "iscaInOut", immediateRender: false };
    tramos[k] = [
      gsap.fromTo(mancha.ancla, lugar, { ...lugarSiguiente, ...comun }),
      gsap.fromTo(mancha.forma, { morphSVG: desde }, { morphSVG: hasta, ...comun }),
    ];
    for (const tween of tramos[k]) tl.add(tween, SOBRERRECORRIDO + k);
  }

  /** Cambia la mancha de un capítulo en la timeline: rearma solo los dos tramos que la tocan. */
  function fijarMancha(indice: number, estado: EstadoMancha): void {
    estados[indice] = estado;
    if (!timeline || sinMovimiento) return;
    for (const k of [indice - 1, indice]) if (k >= 0 && k < ultimo) armarTramo(timeline, k);
    // Los tramos nuevos no se dibujaron nunca: se vuelve a pasar por la posición actual.
    const t = timeline.time();
    timeline.time(0, true).time(t);
  }

  function crecerMancha(indice: number): void {
    const final = estadoMancha(indice, false);
    const { d, ...lugar } = final;
    const comun = { duration: leerDuracion("--d-transicion"), ease: "iscaInOut" };
    const tl = gsap.timeline({
      onComplete() {
        apertura = null;
        fijarMancha(indice, final);
      },
    });
    tl.to(mancha.ancla, { ...lugar, ...comun }, 0).to(mancha.forma, { morphSVG: d, ...comun }, 0);
    apertura = { indice, tl };
  }

  function abrirMancha(indice: number): void {
    if (sinMovimiento) {
      manchaReducida = -1;
      render();
      return;
    }
    // Si se tocó con la transición en curso, crece al llegar.
    if (Math.abs(driver.pos - indice) < EN_REPOSO) crecerMancha(indice);
    else porAbrir.add(indice);
  }

  const completarMancha = () => void apertura?.tl.progress(1);

  /**
   * La navegación arranca con la mancha a medio crecer: sale desde como está, sin saltos. Si
   * el gesto vuelve al mismo capítulo, termina de crecer al llegar.
   */
  function soltarMancha(): void {
    if (!apertura) return;
    const { indice, tl } = apertura;
    tl.kill();
    apertura = null;
    porAbrir.add(indice);
    const leer = (propiedad: string) => Number(gsap.getProperty(mancha.ancla, propiedad));
    fijarMancha(indice, { x: leer("x"), y: leer("y"), scale: leer("scaleX"), d: mancha.forma.getAttribute("d") ?? trazados[indice] });
  }

  function resolverManchas(): void {
    for (const indice of [...porAbrir]) {
      porAbrir.delete(indice);
      if (indice === destino) crecerMancha(indice);
      else fijarMancha(indice, estadoMancha(indice, false));
    }
  }

  // ---------- Timeline maestra ----------

  function construirTimeline(): void {
    const pos = driver.pos;
    apertura?.tl.kill();
    apertura = null;
    porAbrir.clear();
    timeline?.kill();
    tweenNav?.kill();
    tweenNav = null;

    const recorrido = ultimo + 2 * SOBRERRECORRIDO;
    const tl = gsap.timeline({ paused: true, onUpdate: render });
    tl.fromTo(driver, { pos: -SOBRERRECORRIDO }, { pos: ultimo + SOBRERRECORRIDO, duration: recorrido, ease: "none" }, 0);

    gsap.set(mancha.capa, { x: 0, opacity: 1 });
    for (const panel of paneles) panel.style.opacity = "";
    manchaReducida = -1;

    if (!sinMovimiento) {
      // Capa 0: la mancha va a --px-mancha del panel. Cada ancla se expresa en las
      // coordenadas de esa capa, así en reposo la mancha cae justo donde la pide su capítulo.
      const m = factores.mancha;
      tl.fromTo(
        mancha.capa,
        { x: SOBRERRECORRIDO * m * ancho },
        { x: -(ultimo + SOBRERRECORRIDO) * m * ancho, duration: recorrido, ease: "none" },
        0,
      );
      estados = paneles.map((_, k) => estadoMancha(k, velado(k)));
      const { d, ...lugar } = estados[0];
      gsap.set(mancha.ancla, lugar);
      mancha.forma.setAttribute("d", d);
      tramos = [];
      for (let k = 0; k < ultimo; k++) armarTramo(tl, k);
      // Precalcula todos los morph ahora, y no en el primer arrastre.
      tl.progress(1).progress(0);
    }

    timeline = tl;
    tl.time(pos + SOBRERRECORRIDO);
  }

  /** Lleva la timeline a una posición (en capítulos). */
  function seguir(pos: number): void {
    timeline?.time(gsap.utils.clamp(-SOBRERRECORRIDO, ultimo + SOBRERRECORRIDO, pos) + SOBRERRECORRIDO);
  }

  // will-change solo mientras hay movimiento (05-motion §4).
  function moviendo(activo: boolean): void {
    pista.toggleAttribute("data-moviendo", activo);
    mancha.capa.toggleAttribute("data-moviendo", activo);
  }

  function llegar(): void {
    moviendo(false);
    resolverManchas();
    if (destino === llegado) return;
    llegado = destino;
    alLlegar?.(destino);
  }

  // ---------- Destino, URL e historial ----------

  function comprometer(indice: number, historial: boolean): void {
    if (indice === destino) return;
    destino = indice;
    if (historial) history.pushState({ capitulo: indice }, "", urlDe(indice));
    alCambiar?.(indice);
  }

  function irA(indice: number, { historial = true, instantaneo = false } = {}): void {
    const objetivo = gsap.utils.clamp(0, ultimo, Math.round(indice));
    tweenNav?.kill();
    drag?.tween?.kill();
    soltarMancha();
    comprometer(objetivo, historial);

    if (instantaneo || !timeline) {
      seguir(objetivo);
      llegar();
      return;
    }
    moviendo(true);
    tweenNav = gsap.to(timeline, {
      time: objetivo + SOBRERRECORRIDO,
      duration: leerDuracion("--d-transicion"),
      ease: sinMovimiento ? "none" : "iscaInOut",
      onComplete: () => llegar(),
    });
  }

  /** Cuando el gesto no lleva a ningún lado, se asoma un poco y vuelve. */
  function rebotar(direccion: 1 | -1): void {
    const duracion = leerDuracion("--d-micro");
    if (!timeline || sinMovimiento || duracion === 0) return;
    tweenNav?.kill();
    soltarMancha();
    moviendo(true);
    // Sale desde donde esté (puede haber interrumpido otra transición) y termina en el destino.
    // La vuelta también desacelera: nada de ease-in en la interfaz.
    tweenNav = gsap
      .timeline({ defaults: { duration: duracion, ease: "iscaOut" }, onComplete: () => llegar() })
      .to(timeline, { time: destino + direccion * REBOTE + SOBRERRECORRIDO })
      .to(timeline, { time: destino + SOBRERRECORRIDO });
  }

  function asomar({ avance, sobrepaso, ida, pausa, vuelta, acomodo }: Asomada): void {
    if (!timeline || sinMovimiento || drag?.isPressed || tweenNav?.isActive()) return;
    moviendo(true);
    const reposo = destino + SOBRERRECORRIDO;
    tweenNav = gsap
      .timeline({ onComplete: () => moviendo(false) })
      .to(timeline, { time: reposo + avance, duration: ida, ease: "iscaInOut" })
      .to(timeline, { time: reposo - sobrepaso, duration: vuelta, ease: "iscaOut" }, `+=${pausa}`)
      .to(timeline, { time: reposo, duration: acomodo, ease: "iscaInOut" });
  }

  function paso(direccion: 1 | -1): void {
    const objetivo = destino + direccion;
    if (objetivo < 0 || objetivo > ultimo) rebotar(direccion);
    else irA(objetivo);
  }

  // ---------- Swipe ----------

  /**
   * A qué capítulo va el swipe al soltar: vuelve uno si pasó el umbral (20 % del ancho) o si
   * fue rápido (más de 500 px/s); si no, sigue hacia donde iba. Nunca avanza: eso es del tap.
   */
  function decidir(pos: number, velocidad: number): number {
    const delta = pos - posInicio;
    // Un gesto puede empezar fuera de rango (si corta el sobrepaso de la asomada).
    const enRango = gsap.utils.clamp(0, ultimo, pos);
    const rapido = Math.abs(velocidad) > leerToken("--swipe-velocidad");
    // Proxy hacia la derecha (x positivo) = volver.
    const vuelve = rapido ? velocidad > 0 && delta < 0 : -delta >= leerToken("--swipe-umbral");
    return vuelve ? Math.max(0, Math.ceil(enRango) - 1) : destino;
  }

  const xDe = (pos: number) => -pos * ancho;
  const posDe = (x: number) => -x / ancho;

  function crearDraggable(): void {
    drag?.kill();
    drag = Draggable.create(proxy, {
      type: "x",
      trigger: pista,
      inertia: !sinMovimiento,
      // Los botones y enlaces del cierre (y el slider del interactivo) no arrastran.
      dragClickables: false,
      minimumMovement: TOLERANCIA_TAP,
      bounds: { minX: xDe(destino), maxX: 0 },
      edgeResistance: RESISTENCIA_BORDE,
      overshootTolerance: 0,
      minDuration: leerDuracion("--d-inercia-min"),
      maxDuration: leerDuracion("--d-transicion"),
      snap: {
        x(this: Draggable) {
          const objetivo = decidir(posDe(this.x), InertiaPlugin.getVelocity(proxy, "x"));
          comprometer(objetivo, true);
          return xDe(objetivo);
        },
      },
      onPressInit(this: Draggable) {
        // Interrupción: un gesto durante una transición la toma desde donde está, sin saltos.
        tweenNav?.kill();
        tweenNav = null;
        arrastro = false;
        posInicio = driver.pos;
        const evento = this.pointerEvent as PointerEvent | TouchEvent;
        const { clientX: x, clientY: y } = "changedTouches" in evento ? evento.changedTouches[0] : evento;
        // El slider, Compartir y los enlaces hacen lo suyo: tocarlos no avanza.
        const control = evento.target instanceof Element && evento.target.closest("a, button, input");
        inicio = { x, y, enControl: !!control && !control.matches('[data-clickable="false"]') };
        gsap.set(proxy, { x: xDe(driver.pos) });
        // El límite es el capítulo actual: hacia adelante el arrastre resiste, como en los bordes.
        this.applyBounds({ minX: xDe(Math.max(destino, driver.pos)), maxX: 0 });
      },
      onDragStart() {
        arrastro = true;
        soltarMancha();
        moviendo(true);
      },
      onDrag(this: Draggable) {
        // Con movimiento reducido no hay seguimiento del dedo: se decide al soltar.
        if (!sinMovimiento) seguir(posDe(this.x));
      },
      onThrowUpdate(this: Draggable) {
        seguir(posDe(this.x));
      },
      onThrowComplete() {
        llegar();
      },
      onRelease(this: Draggable, evento: PointerEvent | TouchEvent) {
        if (inicio.enControl) {
          if (Math.abs(driver.pos - destino) >= EN_REPOSO) irA(destino, { historial: false });
        } else if (!arrastro) {
          const punto = "changedTouches" in evento ? evento.changedTouches[0] : evento;
          const corrido = Math.max(Math.abs(punto.clientX - inicio.x), Math.abs(punto.clientY - inicio.y));
          // El botón derecho y el dedo que se movió en vertical no son taps.
          if (("button" in evento && evento.button > 0) || corrido > TOLERANCIA_TAP) irA(destino, { historial: false });
          else tocar(punto.clientX, punto.clientY);
        } else if (sinMovimiento || !this.isThrowing) {
          // Sin inercia (movimiento reducido, o si Inertia no arrancó): se va al destino con la timeline.
          irA(decidir(posDe(this.x), InertiaPlugin.getVelocity(proxy, "x")));
        }
      },
    })[0];
    InertiaPlugin.track(proxy, "x");
  }

  /** El tap vale lo mismo en toda la pantalla: descubre el capítulo velado y, si no, avanza. */
  function tocar(x: number, y: number): void {
    if (!activar({ x, y })) paso(1);
  }

  /** Las flechas hacen lo mismo que el tap: sin esto pasaban de largo y las fotos no se veían nunca. */
  function adelante(): void {
    if (!activar()) paso(1);
  }

  function activar(punto?: { x: number; y: number }): boolean {
    if (!alTocar?.(destino, punto)) return false;
    // Si el toque frenó una transición, sigue hacia su destino mientras se descubre.
    if (Math.abs(driver.pos - destino) >= EN_REPOSO) irA(destino, { historial: false });
    return true;
  }

  // ---------- Bordes, teclado, rueda e historial ----------

  // Los arrastres que empiezan en los bordes son del sistema ("atrás"): esas franjas quedan
  // fuera de la pista, así el Draggable no los ve. Un tap ahí navega igual.
  for (const lado of ["izquierda", "derecha"] as const) {
    const franja = document.createElement("div");
    franja.className = `borde-gesto borde-gesto--${lado}`;
    franja.setAttribute("aria-hidden", "true");
    franja.addEventListener("click", (evento) => tocar(evento.clientX, evento.clientY));
    pista.after(franja);
  }

  document.addEventListener("keydown", (evento) => {
    if (evento.altKey || evento.ctrlKey || evento.metaKey || evento.isComposing) return;
    const objetivo = evento.target instanceof Element ? evento.target : null;
    if (objetivo?.closest("input, textarea, select, [contenteditable]")) return;
    const acciones: Record<string, () => void> = {
      ArrowRight: adelante,
      ArrowLeft: () => paso(-1),
      Home: () => irA(0),
      End: () => irA(ultimo),
      // En los botones, Enter y espacio ya hacen lo suyo.
      ...(objetivo?.closest("button, a") ? {} : { Enter: () => activar(), " ": () => activar() }),
    };
    const accion = acciones[evento.key];
    if (!accion) return;
    evento.preventDefault();
    // Con la tecla apretada, un solo paso: si no, saltea capítulos y llena el historial.
    if (evento.repeat) return;
    accion();
  });

  // Rueda o trackpad: solo vuelve, como el swipe, y un capítulo por gesto. Se bloquea hasta que la rueda se detiene,
  // así la inercia del trackpad no saltea capítulos.
  let ruedaBloqueada = false;
  Observer.create({
    target: window,
    type: "wheel",
    tolerance: RUEDA.tolerancia,
    preventDefault: true,
    // Ctrl + rueda (o pellizcar en el trackpad) es el zoom del navegador: no se toca.
    ignoreCheck: (evento) => (evento as WheelEvent).ctrlKey,
    onChange(self) {
      if (ruedaBloqueada) return;
      const delta = Math.abs(self.deltaX) > Math.abs(self.deltaY) ? self.deltaX : self.deltaY;
      if (Math.abs(delta) < RUEDA.tolerancia) return;
      ruedaBloqueada = true;
      if (delta < 0) paso(-1);
      else rebotar(1);
    },
    onStopDelay: RUEDA.fin,
    onStop() {
      ruedaBloqueada = false;
    },
  });

  window.addEventListener("popstate", () => irA(indiceDesdeURL(total), { historial: false }));

  // ---------- Arranque y reconstrucción ----------

  function reconstruir(nuevas: Pick<OpcionesNavegacion, "anclas" | "anchoMancha">): void {
    anclas = nuevas.anclas;
    anchoMancha = nuevas.anchoMancha;
    ancho = window.innerWidth;
    factores = leerFactores();
    sinMovimiento = reducido.matches;
    // Si estaba en movimiento, se reconstruye en el destino.
    driver.pos = destino;
    montadoEn = -1;
    moviendo(false);
    crearDraggable();
    construirTimeline();
    llegar();
  }

  reducido.addEventListener("change", () => reconstruir({ anclas, anchoMancha }));
  crearDraggable();
  construirTimeline();

  return {
    irA,
    avanzar: adelante,
    retroceder: () => paso(-1),
    asomar,
    abrirMancha,
    completarMancha,
    actual: () => destino,
    reconstruir,
  };
}
