// Lectura de los tokens numéricos de tokens.css.

export function leerToken(nombre: string): number {
  return parseFloat(getComputedStyle(document.documentElement).getPropertyValue(nombre));
}

/**
 * Una duración, en segundos, como las usa GSAP. Mira la unidad: el build acorta "700ms" a
 * ".7s", y leída como milisegundos dejaría la animación en cero.
 */
export function leerDuracion(nombre: string): number {
  const texto = getComputedStyle(document.documentElement).getPropertyValue(nombre).trim();
  const numero = parseFloat(texto);
  return texto.endsWith("ms") ? numero / 1000 : numero;
}
