// Videos de la variante MV (06-medios.md): cortos, en loop y sin sonido, como un gif pero mucho más
// livianos. Van sobre su primer cuadro. Solo corre el del capítulo en pantalla, ya descubierto.
// Con movimiento reducido, o si el teléfono no deja reproducir solo, queda el primer cuadro.
const reducido = window.matchMedia("(prefers-reduced-motion: reduce)");

export function crearVideo(src: string): HTMLVideoElement {
  const video = Object.assign(document.createElement("video"), {
    src,
    muted: true,
    loop: true,
    playsInline: true,
    preload: "none",
    disablePictureInPicture: true,
  });
  // iOS solo reproduce solo si el atributo está escrito.
  video.setAttribute("muted", "");
  // La descripción la da el alt del primer cuadro.
  video.setAttribute("aria-hidden", "true");
  video.tabIndex = -1;
  video.addEventListener("playing", () => video.toggleAttribute("data-corre", true));
  return video;
}

export function actualizarVideos(paneles: HTMLElement[], actual: number): void {
  paneles.forEach((panel, i) => {
    const corre = i === actual && panel.dataset.estado !== "velado" && !reducido.matches;
    for (const video of panel.querySelectorAll("video")) {
      // play() falla si el navegador bloquea el autoplay (ahorro de batería): queda el primer cuadro.
      if (corre) video.play().catch(() => undefined);
      else video.pause();
    }
  });
}
