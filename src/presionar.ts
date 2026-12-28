// Botones del cierre: al presionar se invierten los colores (especiales.css). Un toque corto dura menos
// que un parpadeo, y en iPhone :active no siempre aparece: se sostiene un mínimo.
const MINIMO_MS = 220;

export function iniciarPresionado(botones: Iterable<HTMLElement>): void {
  for (const boton of botones) {
    let desde = 0;
    let suelta = 0;
    const presionar = () => {
      window.clearTimeout(suelta);
      desde = performance.now();
      boton.toggleAttribute("data-presionado", true);
    };
    const soltar = () => {
      if (!boton.hasAttribute("data-presionado")) return;
      window.clearTimeout(suelta);
      suelta = window.setTimeout(() => boton.removeAttribute("data-presionado"), Math.max(0, MINIMO_MS - (performance.now() - desde)));
    };
    boton.addEventListener("pointerdown", presionar);
    boton.addEventListener("keydown", (evento) => (evento.key === "Enter" || evento.key === " ") && !evento.repeat && presionar());
    for (const tipo of ["pointerup", "pointercancel", "pointerleave", "keyup", "blur"]) boton.addEventListener(tipo, soltar);
  }
}
