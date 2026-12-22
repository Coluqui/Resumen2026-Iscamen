// Modo debug (?debug=1): dibuja la grilla de 4 columnas, las zonas reservadas y el contorno
// de la columna maestra, muestra qué reglas de ajuste se aplicaron y cuenta los FPS.
// Solo herramienta.
import "./estilos/debug.css";

/** Cada cuánto se actualiza el contador de FPS, en ms. */
const INTERVALO_FPS = 500;

/**
 * Contador de FPS en pantalla: cuadros reales por segundo (requestAnimationFrame) y el peor
 * cuadro del intervalo, que es lo que se siente como tirón.
 */
export function iniciarFps(contenedor: HTMLElement): void {
  const etiqueta = document.createElement("div");
  etiqueta.className = "debug-fps";
  etiqueta.setAttribute("aria-hidden", "true");
  contenedor.append(etiqueta);

  let cuadros = 0;
  let desde = performance.now();
  let anterior = desde;
  let peor = 0;
  const contar = (ahora: number) => {
    cuadros++;
    peor = Math.max(peor, ahora - anterior);
    anterior = ahora;
    if (ahora - desde >= INTERVALO_FPS) {
      const fps = Math.round((cuadros * 1000) / (ahora - desde));
      etiqueta.textContent = `${fps} fps · peor ${peor.toFixed(0)} ms`;
      etiqueta.dataset.bajo = String(fps < 55);
      cuadros = 0;
      peor = 0;
      desde = ahora;
    }
    requestAnimationFrame(contar);
  };
  requestAnimationFrame(contar);
}

export function dibujarDebug(panel: HTMLElement): void {
  const capa = document.createElement("div");
  capa.className = "debug";
  capa.setAttribute("aria-hidden", "true");

  const grilla = document.createElement("div");
  grilla.className = "debug__grilla";
  const columnas = parseInt(getComputedStyle(panel).getPropertyValue("--grilla-columnas"), 10);
  for (let i = 1; i <= columnas; i++) {
    const columna = Object.assign(document.createElement("div"), { className: "debug__columna" });
    columna.style.gridColumn = String(i);
    grilla.append(columna);
  }
  grilla.append(Object.assign(document.createElement("div"), { className: "debug__maestra" }));

  const ajustes = document.createElement("div");
  ajustes.className = "debug__ajustes";

  capa.append(
    Object.assign(document.createElement("div"), { className: "debug__zona debug__zona--arriba" }),
    Object.assign(document.createElement("div"), { className: "debug__zona debug__zona--abajo" }),
    grilla,
    ajustes,
  );
  panel.append(capa);
}

/** Actualiza la etiqueta de ajustes y las medidas (se llama después de cada ajuste). */
export function actualizarDebug(panel: HTMLElement): void {
  const etiqueta = panel.querySelector<HTMLElement>(".debug__ajustes");
  if (!etiqueta) return;
  const maestra = panel.querySelector<HTMLElement>(".titulo")?.getBoundingClientRect().width ?? 0;
  const ajustes = panel.dataset.ajuste || "ninguno";
  etiqueta.textContent = `${innerWidth}×${innerHeight} · maestra ${maestra.toFixed(1)} px · ajustes: ${ajustes}`;

  // Verificación del ancho compartido: los bloques de la columna maestra tienen que medir lo mismo.
  const medidas = [".titulo", ".bajada", ".medio--principal"].map((selector) => {
    const caja = panel.querySelector(selector)?.getBoundingClientRect();
    return { selector, izquierda: caja?.left.toFixed(1), ancho: caja?.width.toFixed(1) };
  });
  console.table(medidas);
}
