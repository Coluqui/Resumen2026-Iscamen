// Contador animado de cifras (05-motion.md §3): de 0 al valor final, con punto de miles y
// siempre con los decimales de la cifra final, para que el largo no salte.
import { gsap } from "gsap";

import type { Cifra } from "./tipos";

const MAX_DECIMALES = 2;
const formatoFinal = new Intl.NumberFormat("es-AR", { maximumFractionDigits: MAX_DECIMALES });

/** La cifra tal como se publica: prefijo, valor con formato argentino y sufijo. */
export function formatearCifra({ valor, prefijo, sufijo }: Cifra): string {
  return `${prefijo}${formatoFinal.format(valor)}${sufijo}`;
}

/**
 * Un prefijo con palabras ("Más de") va en una línea chica arriba del número, para que el número
 * conserve su tamaño. Un signo ("+") queda pegado.
 */
export function partirCifra(cifra: Cifra): { conector: string; cifra: Cifra } {
  return /\p{L}/u.test(cifra.prefijo) ? { conector: cifra.prefijo.trim(), cifra: { ...cifra, prefijo: "" } } : { conector: "", cifra };
}

export function animarCifra(elemento: HTMLElement, cifra: Cifra, duracion: number): gsap.core.Tween {
  const decimales = formatoFinal.formatToParts(cifra.valor).find((parte) => parte.type === "fraction")?.value.length ?? 0;
  const formato = new Intl.NumberFormat("es-AR", { minimumFractionDigits: decimales, maximumFractionDigits: decimales });
  const contador = { valor: 0 };
  const escribir = (texto: string) => {
    if (elemento.textContent !== texto) elemento.textContent = texto;
  };
  escribir(`${cifra.prefijo}${formato.format(0)}${cifra.sufijo}`);
  return gsap.to(contador, {
    valor: cifra.valor,
    duration: duracion,
    ease: "iscaOut",
    onUpdate: () => escribir(`${cifra.prefijo}${formato.format(contador.valor)}${cifra.sufijo}`),
    // El valor final se escribe exacto, no el que resulte de interpolar.
    onComplete: () => escribir(formatearCifra(cifra)),
  });
}
