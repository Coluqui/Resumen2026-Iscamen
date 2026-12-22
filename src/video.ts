// Videos de la variante MV (06-medios.md): en loop, sin sonido y con poster. Solo corre el del
// capítulo en pantalla, ya descubierto. Con movimiento reducido queda el poster.
const reducido = window.matchMedia("(prefers-reduced-motion: reduce)");

export const esVideo = (archivo: string) => /\.(mp4|mov|webm)$/i.test(archivo);

/** Rutas que genera scripts/optimizar-medios.mjs. */
export function crearVideo(archivo: string): HTMLVideoElement {
  const base = `${import.meta.env.BASE_URL}media/${archivo.replace(/\.[^.]+$/, "")}`;
  const video = Object.assign(document.createElement("video"), {
    muted: true,
    loop: true,
    playsInline: true,
    preload: "none",
    poster: `${base}-poster.jpg`,
    disablePictureInPicture: true,
  });
  for (const [extension, tipo] of [["webm", "video/webm"], ["mp4", "video/mp4"]]) {
    video.append(Object.assign(document.createElement("source"), { src: `${base}.${extension}`, type: tipo }));
  }
  return video;
}

export function actualizarVideos(paneles: HTMLElement[], actual: number): void {
  paneles.forEach((panel, i) => {
    const corre = i === actual && panel.dataset.estado !== "velado" && !reducido.matches;
    for (const video of panel.querySelectorAll("video")) {
      // play() falla si el navegador bloquea el autoplay (ahorro de batería): queda el poster.
      if (corre) video.play().catch(() => undefined);
      else video.pause();
    }
  });
}
