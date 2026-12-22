import { defineConfig } from "vite";
import contenido from "./contenido/contenido.json" with { type: "json" };

// Los metadatos del <head> salen de contenido.json: en index.html van como %META_*%.
const escapar = (texto: string) =>
  texto.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

// Mal escrita, la imagen para compartir saldría rota sin que nadie lo note: mejor frenar acá.
const { sitio } = contenido.meta;
if (sitio !== "" && !/^https:\/\/.+\/$/.test(sitio)) {
  throw new Error(`contenido.json, meta.sitio: "${sitio}" tiene que empezar con https:// y terminar con una barra`);
}

export default defineConfig({
  // Rutas relativas: el sitio funciona en la raíz de un dominio o dentro de una carpeta.
  base: "./",
  plugins: [
    {
      name: "metadatos-desde-contenido",
      transformIndexHtml: (html) =>
        html
          .replaceAll("%META_TITULO%", escapar(contenido.meta.titulo))
          .replaceAll("%META_DESCRIPCION%", escapar(contenido.meta.descripcion))
          .replaceAll("%META_IMAGEN%", escapar((sitio || "/") + contenido.meta.imagenCompartir))
          .replaceAll("%META_URL%", sitio && `<meta property="og:url" content="${escapar(sitio)}" />`),
    },
  ],
});
