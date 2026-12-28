// Tipos de contenido/contenido.json. Si agregás un campo al JSON, sumalo acá.

/** Texto con versión para celular y para escritorio. */
export interface TextoPorDispositivo {
  mobile: string;
  escritorio: string;
}

export interface Meta {
  titulo: string;
  descripcion: string;
  /** Dirección pública, con https:// y barra final. Vacía hasta tener el dominio. */
  sitio: string;
  imagenCompartir: string;
  hashtag: string;
}

export interface Onboarding {
  avanzar: TextoPorDispositivo;
  avanzarSub: TextoPorDispositivo;
  /** El gesto de tocar, y la versión corta para quienes ya vinieron. */
  avanzarCorto: TextoPorDispositivo;
  /** El segundo gesto: deslizar a la derecha vuelve. */
  volver: TextoPorDispositivo;
  /** Texto para lectores de pantalla. {n} se reemplaza por la cantidad de capítulos. */
  lector: string;
}

/** Textos de la navegación para lectores de pantalla y teclado. */
export interface TextosNavegacion {
  anterior: string;
  siguiente: string;
  /** Se anuncia al cambiar de capítulo. {n}, {total} y {nombre} se reemplazan. */
  anuncio: string;
  /** Botón que suma la foto siguiente en una secuencia (M4). */
  foto: string;
  /** Se anuncia al sumar una foto. {n}, {total} y {alt} se reemplazan. */
  anuncioFoto: string;
}

export interface Titulo {
  lineas: string[];
  /** Índice de la línea protagonista dentro de `lineas` (define el cuadro invisible). */
  protagonista: number;
  /** Índice de la línea que va en verde claro. Solo en la portada y el cierre. */
  destacada?: number;
  /** Si la cifra del capítulo es un renglón más del título, en qué lugar va (0 = primero). */
  cifraEn?: number;
}

export interface Cifra {
  valor: number;
  prefijo: string;
  sufijo: string;
  aConfirmar: boolean;
}

export interface Slider {
  min: number;
  max: number;
  paso: number;
  respuesta: number;
  aConfirmar: boolean;
  /** El valor del slider se muestra dividido por esto (1.000.000 = en millones). */
  divisor: number;
  /** En `valor` y `dijiste`, {n} se reemplaza por el número elegido. */
  textos: { valor: string; instruccion: string; ver: string; dijiste: string };
}

/** Juego de opciones: la correcta es el valor de `cifra`; las demás son solo parte del juego. */
export interface Trivia {
  opciones: number[];
  textos: { instruccion: string; error: string };
}

/** Una fila de la lista de datos: la cifra y qué es. */
export interface DatoLista extends Cifra {
  etiqueta: string;
}

export type Ratio = "4:5" | "1:1" | "3:4" | "3:2" | "16:9";
/** Una palabra, o el punto [x, y] de la foto que tiene que quedar en el centro, de 0 a 1. */
export type Foco = "centro" | "arriba" | "abajo" | "izquierda" | "derecha" | [number, number];

export interface Medio {
  /** Nombre exacto del archivo en RUTA_ORIGINALES (.jpg o .mp4). Vacío: reserva el lugar de una foto que todavía no está. */
  archivo: string;
  ratio: Ratio;
  foco?: Foco;
  /** Se ve entera, sin recortar: el marco se adapta a la proporción de la foto. */
  completa?: boolean;
  /** Usa solo esta parte de la foto: [x, y, ancho, alto], de 0 a 1. */
  recorte?: [number, number, number, number];
  /** Solo en videos: la parte que se muestra, [desde, hasta] en segundos. Va de ida y vuelta, sin corte. */
  tramo?: [number, number];
  alt: string;
}

export interface Enlace {
  texto: string;
  url: string;
}

export interface Compartir {
  /** Lo que se comparte. */
  texto: string;
  boton: string;
  /** Confirmaciones según cómo terminó. */
  compartido: string;
  copiado: string;
  error: string;
}

export type TipoCapitulo = "portada" | "interactivo" | "cierre";
export type Columna = "completa" | "3-izquierda" | "3-derecha";
export type Variante = "M0" | "M1" | "M2" | "M3" | "M4" | "MV";

export interface Capitulo {
  id: string;
  /** Sin `tipo`, es un capítulo de dato común. */
  tipo?: TipoCapitulo;
  numero?: string;
  rotulo?: string;
  /** Id del ícono dentro de src/iconos/sprite.svg. */
  icono?: string;
  disparador?: string;
  /** Portada: el texto chico arriba del título. */
  antetitulo?: string;
  titulo?: Titulo;
  cifra?: Cifra;
  slider?: Slider;
  trivia?: Trivia;
  bajada: string;
  /** Segundo párrafo, debajo de la bajada, en los capítulos sin fotos (M0). Lo que va entre ** se destaca. */
  apoyo?: string;
  /** Lista de datos de apoyo: en el lugar de las fotos o, si hay fotos, arriba de ellas. */
  datos?: DatoLista[];
  nota?: string;
  logos?: string[];
  enlace?: Enlace;
  compartir?: Compartir;
  /** Cierre: texto del botón que reinicia toda la experiencia. */
  volver?: string;
  columna: Columna;
  variante: Variante;
  medios: Medio[];
}

export interface Contenido {
  _nota?: string;
  meta: Meta;
  onboarding: Onboarding;
  navegacion: TextosNavegacion;
  capitulos: Capitulo[];
}
