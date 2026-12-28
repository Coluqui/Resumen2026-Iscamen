#!/usr/bin/env node
// Optimiza los medios del Resumen ISCAMEN 2026.
// Lee los originales de RUTA_ORIGINALES (.env), SOLO LECTURA, y escribe en public/media/.
// También escribe contenido/medios.json, con las medidas y el placeholder de cada foto.
// Los originales conservan su nombre: el de salida se arma con el número, el id y el orden.
// Uso: node scripts/optimizar-medios.mjs            (procesa todo)
//      node scripts/optimizar-medios.mjs --forzar   (rehace todo: hace falta si cambió un foco o un ratio)
// Requiere: npm i -D sharp dotenv  ·  FFmpeg en el sistema (solo para videos)

import "dotenv/config";
import { readFile, writeFile, mkdir, access, readdir, rm } from "node:fs/promises";
import { join, parse } from "node:path";
import { spawnSync } from "node:child_process";
import sharp from "sharp";

const ORIGEN = process.env.RUTA_ORIGINALES;
const DESTINO = "public/media";
const MANIFEST = "contenido/medios.json";
const FORZAR = process.argv.includes("--forzar");
const ANCHOS = [480, 828, 1080];
/** El peso se controla en el ancho que baja la mayoría de los celulares (828 px, o apenas más si es el mayor). */
const ANCHO_CONTROL = 900;
const RATIOS = { "4:5": 4 / 5, "1:1": 1, "3:4": 3 / 4, "3:2": 3 / 2 };
/** El foco como punto [x, y] de la foto, de 0 a 1. */
const FOCO = { centro: [0.5, 0.5], arriba: [0.5, 0], abajo: [0.5, 1], izquierda: [0, 0.5], derecha: [1, 0.5] };
/** Calidad AVIF: la primera es la normal; las otras, solo si la foto se pasa de peso. */
const CALIDAD_AVIF = [55, 48, 42];
const LIMITE_KB = { "4:5": 150, "1:1": 80, "3:4": 80, "3:2": 100 };

if (!ORIGEN) {
  console.error("✖ Falta RUTA_ORIGINALES en el archivo .env (mirá .env.example).");
  process.exit(1);
}

const existe = async (p) => access(p).then(() => true, () => false);
await mkdir(DESTINO, { recursive: true });

const contenido = JSON.parse(await readFile("contenido/contenido.json", "utf8"));
const medios = contenido.capitulos.flatMap((c) =>
  // Un medio sin archivo es un lugar reservado: conserva su orden, pero no hay nada que optimizar.
  (c.medios ?? []).map((m, i) => ({
    ...m,
    salida: `${c.numero ?? "00"}-${c.id}-${String(i + 1).padStart(2, "0")}`,
    // La secundaria se mueve entera; las demás se desplazan adentro del marco y son más anchas.
    conRecorrido: i === 0 || c.variante === "M4",
  })),
).filter((m) => m.archivo);
const recorrido = parseFloat((await readFile("design-system/tokens.css", "utf8")).match(/--px-foto-recorrido:\s*([\d.]+)/)?.[1] ?? "0");

// public/media/ es solo salida de este script: con --forzar se vacía, así no quedan fotos viejas.
if (FORZAR) for (const archivo of await readdir(DESTINO)) if (archivo !== ".gitkeep") await rm(join(DESTINO, archivo));
const manifest = {};
const avisos = [];

for (const m of medios) {
  const ruta = join(ORIGEN, m.archivo);
  if (!(await existe(ruta))) { avisos.push(`No encontré ${m.archivo} en la carpeta de originales`); continue; }
  const { ext } = parse(m.archivo);
  const name = m.salida;

  // ---------- Video ----------
  if ([".mp4", ".mov", ".webm"].includes(ext.toLowerCase())) {
    const base = join(DESTINO, name);
    const vf = "scale=720:900:force_original_aspect_ratio=increase,crop=720:900,fps=30";
    const ff = (args) => spawnSync("ffmpeg", ["-y", "-loglevel", "error", ...args], { stdio: "inherit" });
    if (FORZAR || !(await existe(`${base}.mp4`))) {
      ff(["-i", ruta, "-t", "8", "-an", "-vf", vf, "-c:v", "libx264", "-preset", "veryfast", "-crf", "27", "-pix_fmt", "yuv420p", "-movflags", "+faststart", `${base}.mp4`]);
      ff(["-i", ruta, "-t", "8", "-an", "-vf", vf, "-c:v", "libvpx-vp9", "-crf", "36", "-b:v", "0", "-deadline", "good", "-cpu-used", "4", `${base}.webm`]);
      ff(["-ss", "0", "-i", ruta, "-frames:v", "1", "-vf", "scale=720:900:force_original_aspect_ratio=increase,crop=720:900", `${base}-poster.jpg`]);
      await sharp(`${base}-poster.jpg`).avif({ quality: 55 }).toFile(`${base}-poster.avif`);
    }
    manifest[m.archivo] = { tipo: "video", mp4: `/media/${name}.mp4`, webm: `/media/${name}.webm`, poster: `/media/${name}-poster`, ancho: 720, alto: 900 };
    console.log(`✔ video  ${m.archivo}`);
    continue;
  }

  // ---------- Imagen ----------
  const [focoX, focoY] = Array.isArray(m.foco) ? m.foco : FOCO[m.foco ?? "centro"];
  // Respeta la orientación EXIF y después la descarta.
  let { data, info } = await sharp(ruta).rotate().toBuffer({ resolveWithObject: true });
  // `recorte`: solo esa parte de la foto. `completa`: la foto entera, con su propia proporción.
  if (m.recorte) {
    const [left, top, width, height] = m.recorte.map((n, i) => Math.round(n * (i % 2 ? info.height : info.width)));
    ({ data, info } = await sharp(data).extract({ left, top, width, height }).toBuffer({ resolveWithObject: true }));
  }
  const ratio = m.completa ? info.width / info.height : (RATIOS[m.ratio] ?? RATIOS["4:5"]) * (m.conRecorrido ? 1 + 2 * recorrido : 1);
  const width = Math.round(Math.min(info.width, info.height * ratio));
  const height = Math.round(Math.min(info.height, info.width / ratio));
  const hasta = (centro, total, parte) => Math.round(Math.min(Math.max(centro * total - parte / 2, 0), total - parte));
  const recorte = { left: hasta(focoX, info.width, width), top: hasta(focoY, info.height, height), width, height };
  const entrada = sharp(await sharp(data).extract(recorte).png().toBuffer());

  // Nunca se agranda: si el recorte es más chico que un ancho, el mayor es el del recorte.
  // Un ancho casi igual al mayor no aporta nada.
  const mayor = Math.min(ANCHOS.at(-1), width);
  const anchos = [...ANCHOS.filter((a) => a < mayor * 0.9), mayor];
  const limite = LIMITE_KB[m.ratio] ?? 150;
  await Promise.all(anchos.map(async (ancho) => {
    const alto = Math.round(ancho / ratio);
    const base = join(DESTINO, `${name}-${ancho}`);
    if (!FORZAR && (await existe(`${base}.avif`))) return;
    const img = entrada.clone().resize(ancho, alto);
    let avif;
    for (const quality of CALIDAD_AVIF) {
      avif = await img.clone().avif({ quality, effort: 4 }).toBuffer();
      if (ancho > ANCHO_CONTROL || avif.length <= limite * 1024) break;
    }
    await writeFile(`${base}.avif`, avif);
    await img.clone().webp({ quality: 72 }).toFile(`${base}.webp`);
    await img.clone().jpeg({ quality: 78, progressive: true, mozjpeg: true }).toFile(`${base}.jpg`);
  }));

  // Control de peso (828 px o el mayor que haya, AVIF)
  const control = Math.max(...anchos.filter((a) => a <= ANCHO_CONTROL));
  const kb = Math.round((await readFile(join(DESTINO, `${name}-${control}.avif`))).length / 1024);
  if (kb > limite) avisos.push(`${m.archivo}: ${kb} KB en AVIF ${control} (máximo ${limite} KB). Probá con una foto con menos ruido o detalle.`);

  // Placeholder borroso para el blur-up
  const ph = await entrada.clone().resize(24, Math.round(24 / ratio)).blur(1).jpeg({ quality: 50 }).toBuffer();

  manifest[m.archivo] = {
    tipo: "imagen",
    base: `/media/${name}`,
    anchos,
    alto: Math.round(anchos.at(-1) / ratio),
    placeholder: `data:image/jpeg;base64,${ph.toString("base64")}`,
  };
  console.log(`✔ imagen ${m.archivo}  → ${name}  (${kb} KB AVIF ${control})`);
}

// Imagen para compartir (Open Graph), a partir de la foto de la portada.
const portada = contenido.capitulos.find((c) => c.tipo === "portada")?.medios?.[0];
if (portada && (await existe(join(ORIGEN, portada.archivo)))) {
  await sharp(join(ORIGEN, portada.archivo)).rotate().resize(1200, 630, { fit: "cover" }).jpeg({ quality: 78, progressive: true, mozjpeg: true }).toFile(join("public", contenido.meta.imagenCompartir));
}

await writeFile(MANIFEST, JSON.stringify(manifest, null, 2) + "\n");
console.log(`\nManifest: ${MANIFEST} (${Object.keys(manifest).length} medios)`);
if (avisos.length) { console.log("\n⚠ Avisos:"); avisos.forEach((a) => console.log("  - " + a)); }
