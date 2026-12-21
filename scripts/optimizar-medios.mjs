#!/usr/bin/env node
// Optimiza los medios del Resumen ISCAMEN 2026.
// Lee los originales de RUTA_ORIGINALES (.env), SOLO LECTURA, y escribe en public/media/.
// Uso: node scripts/optimizar-medios.mjs            (procesa todo)
//      node scripts/optimizar-medios.mjs --forzar   (rehace aunque ya exista)
// Requiere: npm i -D sharp dotenv  ·  FFmpeg en el sistema (solo para videos)

import "dotenv/config";
import { readFile, writeFile, mkdir, access } from "node:fs/promises";
import { join, parse } from "node:path";
import { spawnSync } from "node:child_process";
import sharp from "sharp";

const ORIGEN = process.env.RUTA_ORIGINALES;
const DESTINO = "public/media";
const FORZAR = process.argv.includes("--forzar");
const ANCHOS = [480, 828, 1080];
const RATIOS = { "4:5": 4 / 5, "1:1": 1, "3:4": 3 / 4 };
const FOCO = { centro: "centre", arriba: "north", abajo: "south", izquierda: "west", derecha: "east", auto: "attention" };
const LIMITE_KB = { "4:5": 150, "1:1": 80, "3:4": 80 };

if (!ORIGEN) {
  console.error("✖ Falta RUTA_ORIGINALES en el archivo .env (mirá .env.example).");
  process.exit(1);
}

const existe = async (p) => access(p).then(() => true, () => false);
await mkdir(DESTINO, { recursive: true });

const contenido = JSON.parse(await readFile("contenido/contenido.json", "utf8"));
const medios = contenido.capitulos.flatMap((c) => c.medios ?? []);
const manifest = {};
const avisos = [];

for (const m of medios) {
  const ruta = join(ORIGEN, m.archivo);
  if (!(await existe(ruta))) { avisos.push(`No encontré ${m.archivo} en la carpeta de originales`); continue; }
  const { name, ext } = parse(m.archivo);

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
  const ratio = RATIOS[m.ratio] ?? RATIOS["4:5"];
  const posicion = FOCO[m.foco ?? "centro"] ?? "centre";
  const entrada = sharp(ruta).rotate(); // respeta la orientación EXIF y después la descarta

  for (const ancho of ANCHOS) {
    const alto = Math.round(ancho / ratio);
    const base = join(DESTINO, `${name}-${ancho}`);
    if (!FORZAR && (await existe(`${base}.avif`))) continue;
    const img = entrada.clone().resize(ancho, alto, { fit: "cover", position: posicion });
    await img.clone().avif({ quality: 55, effort: 4 }).toFile(`${base}.avif`);
    await img.clone().webp({ quality: 72 }).toFile(`${base}.webp`);
    await img.clone().jpeg({ quality: 78, progressive: true, mozjpeg: true }).toFile(`${base}.jpg`);
  }

  // Control de peso (828 px, AVIF)
  const kb = Math.round((await readFile(join(DESTINO, `${name}-828.avif`))).length / 1024);
  const limite = LIMITE_KB[m.ratio] ?? 150;
  if (kb > limite) avisos.push(`${m.archivo}: ${kb} KB en AVIF 828 (máximo ${limite} KB). Probá con una foto con menos ruido o detalle.`);

  // Placeholder borroso para el blur-up
  const ph = await entrada.clone().resize(24, Math.round(24 / ratio), { fit: "cover", position: posicion }).blur(1).jpeg({ quality: 50 }).toBuffer();

  manifest[m.archivo] = {
    tipo: "imagen",
    base: `/media/${name}`,
    anchos: ANCHOS,
    ratio: m.ratio,
    placeholder: `data:image/jpeg;base64,${ph.toString("base64")}`,
  };
  console.log(`✔ imagen ${m.archivo}  (${kb} KB AVIF 828)`);
}

await writeFile(join(DESTINO, "manifest.json"), JSON.stringify(manifest, null, 2));
console.log(`\nManifest: ${DESTINO}/manifest.json (${Object.keys(manifest).length} medios)`);
if (avisos.length) { console.log("\n⚠ Avisos:"); avisos.forEach((a) => console.log("  - " + a)); }
