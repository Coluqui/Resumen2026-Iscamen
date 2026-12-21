// Timeline maestra, Draggable, Inertia, Observer, tap y URL (etapa 2).

export interface Navegacion {
  irA(indice: number): void;
  actual(): number;
}

export function iniciarNavegacion(_raiz: HTMLElement, _total: number): Navegacion {
  throw new Error("navegacion.ts: pendiente de la etapa 2");
}
