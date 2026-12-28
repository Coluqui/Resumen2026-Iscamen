// Validación de contenido.json al arrancar. TypeScript no puede garantizar
// la forma del JSON si alguien lo edita a mano, así que se revisa acá, campo por campo.
// En desarrollo corta con un error claro; en producción solo lo informa en la consola.
import type { Columna, Contenido, Foco, Ratio, TipoCapitulo, Variante } from "./tipos";

const COLUMNAS: readonly Columna[] = ["completa", "3-izquierda", "3-derecha"];
const VARIANTES: readonly Variante[] = ["M0", "M1", "M2", "M3", "M4", "MV"];
const RATIOS: readonly Ratio[] = ["4:5", "1:1", "3:4", "3:2", "16:9"];
const FOCOS: readonly Extract<Foco, string>[] = ["centro", "arriba", "abajo", "izquierda", "derecha"];
const esPunto = (valor: unknown) =>
  Array.isArray(valor) && valor.length === 2 && valor.every((n) => typeof n === "number" && n >= 0 && n <= 1);
const TIPOS: readonly TipoCapitulo[] = ["portada", "interactivo", "cierre"];

/** Datos crudos del JSON: todavía no sabemos si cumplen los tipos. */
type Crudo = Record<string, unknown> | undefined;

const esTexto = (valor: unknown): valor is string => typeof valor === "string";
const esNumero = (valor: unknown): valor is number => typeof valor === "number" && Number.isFinite(valor);
const esBooleano = (valor: unknown): valor is boolean => typeof valor === "boolean";
const esObjeto = (valor: unknown): valor is Record<string, unknown> =>
  typeof valor === "object" && valor !== null && !Array.isArray(valor);
const esUnoDe = <T extends string>(lista: readonly T[], valor: unknown): valor is T =>
  esTexto(valor) && (lista as readonly string[]).includes(valor);

function validarTextoPorDispositivo(valor: unknown, donde: string, errores: string[]): void {
  if (!esObjeto(valor)) {
    errores.push(`${donde}: falta (tiene que tener mobile y escritorio)`);
    return;
  }
  if (!esTexto(valor.mobile)) errores.push(`${donde}.mobile: tiene que ser texto`);
  if (!esTexto(valor.escritorio)) errores.push(`${donde}.escritorio: tiene que ser texto (puede estar vacío)`);
}

function validarOnboarding(valor: unknown, errores: string[]): void {
  if (!esObjeto(valor)) {
    errores.push("falta la clave onboarding");
    return;
  }
  for (const clave of ["avanzar", "avanzarSub", "avanzarCorto", "volver"] as const) {
    validarTextoPorDispositivo(valor[clave], `onboarding.${clave}`, errores);
  }
  if (!esTexto(valor.lector)) errores.push("onboarding.lector: tiene que ser texto");
  else if (!valor.lector.includes("{n}")) {
    errores.push("onboarding.lector: tiene que incluir {n} (la cantidad de capítulos)");
  }
}

function validarNavegacion(valor: unknown, errores: string[]): void {
  if (!esObjeto(valor)) {
    errores.push("falta la clave navegacion");
    return;
  }
  for (const clave of ["anterior", "siguiente", "anuncio", "foto", "anuncioFoto"] as const) {
    if (!esTexto(valor[clave])) errores.push(`navegacion.${clave}: tiene que ser texto`);
  }
  if (esTexto(valor.anuncio)) {
    for (const marca of ["{n}", "{total}", "{nombre}"]) {
      if (!valor.anuncio.includes(marca)) errores.push(`navegacion.anuncio: tiene que incluir ${marca}`);
    }
  }
}

function validarCifra(cifra: unknown, donde: string, errores: string[]): void {
  if (!esObjeto(cifra)) {
    errores.push(`${donde}.cifra: tiene que ser un objeto`);
    return;
  }
  if (!esNumero(cifra.valor)) errores.push(`${donde}.cifra.valor: tiene que ser un número (sin comillas)`);
  if (!esTexto(cifra.prefijo)) errores.push(`${donde}.cifra.prefijo: tiene que ser texto (puede estar vacío)`);
  if (!esTexto(cifra.sufijo)) errores.push(`${donde}.cifra.sufijo: tiene que ser texto (puede estar vacío)`);
  if (!esBooleano(cifra.aConfirmar)) errores.push(`${donde}.cifra.aConfirmar: tiene que ser true o false`);
}

function validarSlider(slider: unknown, donde: string, errores: string[]): void {
  if (!esObjeto(slider)) {
    errores.push(`${donde}.slider: tiene que ser un objeto`);
    return;
  }
  const { min, max, paso, respuesta, aConfirmar, divisor, textos } = slider;
  if (!esNumero(divisor) || divisor <= 0) errores.push(`${donde}.slider.divisor: tiene que ser un número mayor que 0`);
  for (const clave of ["valor", "instruccion", "ver", "dijiste"] as const) {
    if (!esObjeto(textos) || !esTexto(textos[clave])) errores.push(`${donde}.slider.textos.${clave}: tiene que ser texto`);
  }
  for (const [clave, valor] of Object.entries({ min, max, paso, respuesta })) {
    if (!esNumero(valor)) errores.push(`${donde}.slider.${clave}: tiene que ser un número (sin comillas)`);
  }
  if (!esBooleano(aConfirmar)) errores.push(`${donde}.slider.aConfirmar: tiene que ser true o false`);
  if (!esNumero(min) || !esNumero(max) || !esNumero(paso) || !esNumero(respuesta)) return;

  if (paso <= 0) errores.push(`${donde}.slider.paso: tiene que ser mayor que 0`);
  if (min > max) errores.push(`${donde}.slider: min es mayor que max`);
  if (respuesta < min || respuesta > max) errores.push(`${donde}.slider.respuesta: queda fuera de min y max`);
  // Mientras el dato esté a confirmar se acepta el rango vacío (min = max) del borrador.
  if (aConfirmar === false && min === max) errores.push(`${donde}.slider: min y max son iguales`);
}

function validarTrivia(trivia: unknown, cifra: unknown, donde: string, errores: string[]): void {
  if (!esObjeto(trivia)) {
    errores.push(`${donde}.trivia: tiene que ser un objeto`);
    return;
  }
  const { opciones, textos } = trivia;
  if (!Array.isArray(opciones) || opciones.length < 3 || opciones.length > 4 || !opciones.every(esNumero)) {
    errores.push(`${donde}.trivia.opciones: tiene que ser una lista de 3 o 4 números`);
  } else if (opciones.filter((opcion) => esObjeto(cifra) && opcion === cifra.valor).length !== 1) {
    errores.push(`${donde}.trivia.opciones: tiene que incluir una sola vez el valor de cifra, que es la respuesta`);
  }
  for (const clave of ["instruccion", "error"] as const) {
    if (!esObjeto(textos) || !esTexto(textos[clave])) errores.push(`${donde}.trivia.textos.${clave}: tiene que ser texto`);
  }
}

function validarCapitulo(capitulo: Crudo, i: number, ids: Set<string>, errores: string[]): void {
  const donde = `capitulos[${i}]${esTexto(capitulo?.id) ? ` (${capitulo.id})` : ""}`;
  if (!esObjeto(capitulo)) {
    errores.push(`${donde}: tiene que ser un objeto`);
    return;
  }

  if (!esTexto(capitulo.id)) errores.push(`${donde}: falta id`);
  else if (ids.has(capitulo.id)) errores.push(`${donde}: el id está repetido`);
  else ids.add(capitulo.id);

  if (capitulo.tipo !== undefined && !esUnoDe(TIPOS, capitulo.tipo)) {
    errores.push(`${donde}: tipo "${String(capitulo.tipo)}" no es uno de ${TIPOS.join(", ")} (o se omite)`);
  }
  for (const clave of ["numero", "rotulo", "icono", "disparador", "nota", "apoyo", "antetitulo"] as const) {
    if (capitulo[clave] !== undefined && !esTexto(capitulo[clave])) {
      errores.push(`${donde}.${clave}: tiene que ser texto`);
    }
  }
  if (esTexto(capitulo.icono) && !capitulo.icono.startsWith("ic-")) {
    errores.push(`${donde}.icono: "${capitulo.icono}" tiene que empezar con "ic-" (id del sprite)`);
  }

  if (!esTexto(capitulo.bajada)) errores.push(`${donde}: falta bajada`);
  if (!esUnoDe(COLUMNAS, capitulo.columna)) {
    errores.push(`${donde}: columna "${String(capitulo.columna)}" no es una de ${COLUMNAS.join(", ")}`);
  }
  if (!esUnoDe(VARIANTES, capitulo.variante)) {
    errores.push(`${donde}: variante "${String(capitulo.variante)}" no es una de ${VARIANTES.join(", ")}`);
  }

  if (capitulo.titulo !== undefined) {
    const titulo = capitulo.titulo as Crudo;
    const lineas = titulo?.lineas;
    const protagonista = titulo?.protagonista;
    if (!Array.isArray(lineas) || lineas.length === 0 || !lineas.every(esTexto)) {
      errores.push(`${donde}: titulo.lineas tiene que ser una lista de textos, no vacía`);
    } else if (!Number.isInteger(protagonista) || (protagonista as number) < 0 || (protagonista as number) >= lineas.length) {
      errores.push(`${donde}: titulo.protagonista no apunta a ninguna línea`);
    } else if (titulo?.destacada !== undefined && !(Number(titulo.destacada) in lineas)) {
      errores.push(`${donde}: titulo.destacada no apunta a ninguna línea`);
    } else if (titulo?.cifraEn !== undefined) {
      const lugar = titulo.cifraEn;
      if (!Number.isInteger(lugar) || (lugar as number) < 0 || (lugar as number) > lineas.length) errores.push(`${donde}: titulo.cifraEn tiene que ser un lugar entre las líneas`);
      if (capitulo.cifra === undefined) errores.push(`${donde}: titulo.cifraEn necesita una cifra`);
    }
  }

  if (capitulo.cifra !== undefined) validarCifra(capitulo.cifra, donde, errores);
  if (capitulo.datos !== undefined) {
    if (!Array.isArray(capitulo.datos) || capitulo.datos.length === 0) errores.push(`${donde}.datos: tiene que ser una lista, no vacía`);
    else {
      capitulo.datos.forEach((dato: Crudo, j) => {
        validarCifra(dato, `${donde}.datos[${j}]`, errores);
        if (!esTexto(dato?.etiqueta)) errores.push(`${donde}.datos[${j}].etiqueta: tiene que ser texto`);
      });
    }
  }
  if (capitulo.trivia !== undefined) validarTrivia(capitulo.trivia, capitulo.cifra, donde, errores);
  if (capitulo.slider !== undefined) validarSlider(capitulo.slider, donde, errores);
  if (capitulo.tipo === "interactivo" && capitulo.slider === undefined) {
    errores.push(`${donde}: un capítulo interactivo necesita slider`);
  }

  if (capitulo.logos !== undefined) {
    if (!Array.isArray(capitulo.logos) || capitulo.logos.length === 0 || !capitulo.logos.every(esTexto)) {
      errores.push(`${donde}.logos: tiene que ser una lista de textos, no vacía`);
    } else if (capitulo.tipo !== "cierre") {
      errores.push(`${donde}.logos: el logo va solo en el cierre (y en la intro)`);
    }
  }

  if (capitulo.enlace !== undefined) {
    const enlace = capitulo.enlace as Crudo;
    if (!esTexto(enlace?.texto)) errores.push(`${donde}.enlace.texto: tiene que ser texto`);
    if (!esTexto(enlace?.url) || !enlace.url.startsWith("https://")) {
      errores.push(`${donde}.enlace.url: tiene que ser una dirección que empiece con https://`);
    }
  }
  if (capitulo.volver !== undefined && !esTexto(capitulo.volver)) errores.push(`${donde}.volver: tiene que ser texto`);
  if (capitulo.compartir !== undefined) {
    for (const clave of ["texto", "boton", "compartido", "copiado", "error"] as const) {
      if (!esTexto((capitulo.compartir as Crudo)?.[clave])) errores.push(`${donde}.compartir.${clave}: tiene que ser texto`);
    }
  }

  if (!Array.isArray(capitulo.medios)) {
    errores.push(`${donde}: medios tiene que ser una lista (puede estar vacía)`);
    return;
  }
  // Las tarjetas apiladas comparten marco: con proporciones distintas, una más alta taparía la nota.
  if (capitulo.variante === "M4" && new Set(capitulo.medios.map((medio: Crudo) => medio?.ratio)).size > 1) {
    errores.push(`${donde}: en M4 todas las fotos llevan el mismo ratio`);
  }
  capitulo.medios.forEach((medio: Crudo, j) => {
    const dondeMedio = `${donde}.medios[${j}]`;
    if (!esTexto(medio?.archivo)) errores.push(`${dondeMedio}: falta archivo (vacío, "", reserva el lugar)`);
    else if (medio.archivo !== "" && medio.alt === "") errores.push(`${dondeMedio}: falta describir la foto en alt`);
    if (!esTexto(medio?.alt)) errores.push(`${dondeMedio}: falta alt`);
    if (!esUnoDe(RATIOS, medio?.ratio)) {
      errores.push(`${dondeMedio}: ratio "${String(medio?.ratio)}" no es uno de ${RATIOS.join(", ")}`);
    }
    if (medio?.foco !== undefined && !esPunto(medio.foco) && !esUnoDe(FOCOS, medio.foco)) {
      errores.push(`${dondeMedio}: foco "${String(medio.foco)}" no es uno de ${FOCOS.join(", ")} ni un punto [x, y] de 0 a 1 (o se omite)`);
    }
    if (medio?.completa !== undefined && !esBooleano(medio.completa)) errores.push(`${dondeMedio}.completa: tiene que ser true o false`);
    const tramo = medio?.tramo;
    if (tramo !== undefined && !(Array.isArray(tramo) && tramo.length === 2 && tramo.every(esNumero) && tramo[0] >= 0 && tramo[1] > tramo[0])) {
      errores.push(`${dondeMedio}.tramo: tiene que ser [desde, hasta], en segundos`);
    }
    const recorte = medio?.recorte;
    if (recorte !== undefined && !(Array.isArray(recorte) && recorte.length === 4 && recorte.every((n) => esNumero(n) && n >= 0 && n <= 1))) {
      errores.push(`${dondeMedio}.recorte: tiene que ser [x, y, ancho, alto], de 0 a 1`);
    }
  });
}

/** Ids de los capítulos con alguna cifra o slider marcados con aConfirmar: true. */
function idsAConfirmar(capitulos: readonly Crudo[]): string[] {
  return capitulos
    .filter((capitulo) => {
      const cifra = capitulo?.cifra as Crudo;
      const slider = capitulo?.slider as Crudo;
      const datos = (Array.isArray(capitulo?.datos) ? capitulo.datos : []) as Crudo[];
      if (datos.some((dato) => dato?.aConfirmar === true)) return true;
      return cifra?.aConfirmar === true || slider?.aConfirmar === true;
    })
    .map((capitulo) => String(capitulo?.id));
}

export function validarContenido(datos: unknown): Contenido {
  const errores: string[] = [];
  const raiz = datos as Crudo;
  const meta = raiz?.meta as Crudo;

  const sitio = meta?.sitio;
  if (typeof sitio !== "string" || (sitio !== "" && !/^https:\/\/.+\/$/.test(sitio))) {
    errores.push("meta.sitio: tiene que quedar vacío o ser una dirección con https:// y barra final");
  }
  for (const clave of ["titulo", "descripcion", "imagenCompartir", "hashtag"] as const) {
    if (!esTexto(meta?.[clave])) errores.push(`meta.${clave}: tiene que ser texto`);
  }
  validarOnboarding(raiz?.onboarding, errores);
  validarNavegacion(raiz?.navegacion, errores);

  const capitulos = raiz?.capitulos;
  if (!Array.isArray(capitulos) || capitulos.length === 0) {
    errores.push("capitulos: tiene que ser una lista con al menos un capítulo");
  } else {
    const ids = new Set<string>();
    capitulos.forEach((capitulo: Crudo, i) => validarCapitulo(capitulo, i, ids, errores));

    if (import.meta.env.DEV) {
      const pendientes = idsAConfirmar(capitulos);
      if (pendientes.length > 0) {
        console.warn(`contenido.json: cifras a confirmar en ${pendientes.join(", ")}`);
      }
    }
  }

  if (errores.length > 0) {
    const mensaje = `contenido.json tiene errores:\n- ${errores.join("\n- ")}`;
    if (import.meta.env.DEV) throw new Error(mensaje);
    console.error(mensaje);
  }

  return datos as Contenido;
}
