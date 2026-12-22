import { defineConfig } from "vite";
import contenido from "./contenido/contenido.json" with { type: "json" };

// Los metadatos del <head> salen de contenido.json: en index.html van como %META_*%.
const escapar = (texto: string) =>
  texto.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

export default defineConfig({
  plugins: [
    {
      name: "metadatos-desde-contenido",
      transformIndexHtml: (html) =>
        html
          .replaceAll("%META_TITULO%", escapar(contenido.meta.titulo))
          .replaceAll("%META_DESCRIPCION%", escapar(contenido.meta.descripcion))
          .replaceAll("%META_IMAGEN%", escapar((contenido.meta.sitio || "/") + contenido.meta.imagenCompartir))
          .replaceAll("%META_URL%", contenido.meta.sitio && `<meta property="og:url" content="${escapar(contenido.meta.sitio)}" />`),
    },
  ],
});
