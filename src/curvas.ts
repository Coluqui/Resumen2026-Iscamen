// Curvas narrativas de 05-motion.md como CustomEase de GSAP.
// Se leen del texto de tokens.css, que Vite incluye en el build (?raw), así la única
// fuente de los valores sigue siendo el archivo de tokens y el arranque no depende
// de que la hoja de estilos ya esté aplicada.
import { CustomEase } from "gsap/CustomEase";
import tokens from "../design-system/tokens.css?raw";

const CURVAS = { iscaOut: "--ease-out", iscaIn: "--ease-in", iscaInOut: "--ease-in-out" } as const;

export type NombreCurva = keyof typeof CURVAS;

/** Busca `--token: cubic-bezier(x1, y1, x2, y2)` en tokens.css y devuelve los 4 puntos. */
function leerCurva(token: string): [number, number, number, number] | null {
  const patron = new RegExp(`${token}\\s*:\\s*cubic-bezier\\(([^)]+)\\)`);
  const puntos = tokens.match(patron)?.[1].split(",").map(Number);
  if (puntos?.length !== 4 || puntos.some(Number.isNaN)) return null;
  return [puntos[0], puntos[1], puntos[2], puntos[3]];
}

/** Registra iscaOut, iscaIn e iscaInOut. Requiere CustomEase ya registrado en GSAP. */
export function registrarCurvas(): void {
  for (const [nombre, token] of Object.entries(CURVAS)) {
    const puntos = leerCurva(token);
    if (!puntos) {
      const mensaje = `No pude leer la curva ${token} de tokens.css`;
      // En desarrollo corta; en producción GSAP usa su curva por defecto y la app sigue andando.
      if (import.meta.env.DEV) throw new Error(mensaje);
      console.error(mensaje);
      continue;
    }
    const [x1, y1, x2, y2] = puntos;
    CustomEase.create(nombre, `M0,0 C${x1},${y1} ${x2},${y2} 1,1`);
  }
}
