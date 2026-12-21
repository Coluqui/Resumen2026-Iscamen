// Estados del capítulo: velado → descubierto → secuencia (etapas 1 y 4).
import type { Capitulo } from "./tipos";

export type EstadoCapitulo = "velado" | "descubierto" | "secuencia";

export function renderizarCapitulo(_capitulo: Capitulo): HTMLElement {
  throw new Error("capitulo.ts: pendiente de la etapa 1");
}
