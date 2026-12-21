// Validación mínima de contenido.json al arrancar. TypeScript no puede garantizar
// la forma del JSON si alguien lo edita a mano, así que se revisa acá.
// En desarrollo corta con un error claro; en producción solo lo informa en la consola.
import type { Columna, Contenido, Ratio, Variante } from "./tipos";

const COLUMNAS: readonly Columna[] = ["completa", "3-izquierda", "3-derecha"];
const VARIANTES: readonly Variante[] = ["M0", "M1", "M2", "M3", "M4", "MV"];
const RATIOS: readonly Ratio[] = ["4:5", "1:1", "3:4"];

const esTexto = (valor: unknown): valor is string => typeof valor === "string";

export function validarContenido(datos: unknown): Contenido {
  const errores: string[] = [];
  const contenido = datos as Contenido;

  if (!esTexto(contenido?.meta?.titulo) || !esTexto(contenido?.meta?.descripcion)) {
    errores.push("meta: faltan titulo o descripcion");
  }
  if (!contenido?.onboarding) errores.push("falta la clave onboarding");
  if (!Array.isArray(contenido?.capitulos) || contenido.capitulos.length === 0) {
    errores.push("capitulos: tiene que ser una lista con al menos un capítulo");
  }

  const ids = new Set<string>();
  (contenido?.capitulos ?? []).forEach((capitulo, i) => {
    const donde = `capitulos[${i}]${esTexto(capitulo?.id) ? ` (${capitulo.id})` : ""}`;

    if (!esTexto(capitulo?.id)) errores.push(`${donde}: falta id`);
    else if (ids.has(capitulo.id)) errores.push(`${donde}: el id está repetido`);
    else ids.add(capitulo.id);

    if (!esTexto(capitulo?.bajada)) errores.push(`${donde}: falta bajada`);
    if (!COLUMNAS.includes(capitulo?.columna)) {
      errores.push(`${donde}: columna "${capitulo?.columna}" no es una de ${COLUMNAS.join(", ")}`);
    }
    if (!VARIANTES.includes(capitulo?.variante)) {
      errores.push(`${donde}: variante "${capitulo?.variante}" no es una de ${VARIANTES.join(", ")}`);
    }

    if (capitulo?.titulo) {
      const { lineas, protagonista } = capitulo.titulo;
      if (!Array.isArray(lineas) || lineas.length === 0) errores.push(`${donde}: titulo.lineas está vacío`);
      else if (!Number.isInteger(protagonista) || protagonista < 0 || protagonista >= lineas.length) {
        errores.push(`${donde}: titulo.protagonista no apunta a ninguna línea`);
      }
    }

    if (!Array.isArray(capitulo?.medios)) {
      errores.push(`${donde}: medios tiene que ser una lista (puede estar vacía)`);
      return;
    }
    capitulo.medios.forEach((medio, j) => {
      if (!esTexto(medio?.archivo)) errores.push(`${donde}.medios[${j}]: falta archivo`);
      if (!esTexto(medio?.alt)) errores.push(`${donde}.medios[${j}]: falta alt`);
      if (!RATIOS.includes(medio?.ratio)) {
        errores.push(`${donde}.medios[${j}]: ratio "${medio?.ratio}" no es uno de ${RATIOS.join(", ")}`);
      }
    });
  });

  if (errores.length > 0) {
    const mensaje = `contenido.json tiene errores:\n- ${errores.join("\n- ")}`;
    if (import.meta.env.DEV) throw new Error(mensaje);
    console.error(mensaje);
  }

  return contenido;
}
