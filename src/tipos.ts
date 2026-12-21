// Tipos de contenido/contenido.json. Si agregás un campo al JSON, sumalo acá.

/** Texto con versión para celular y para escritorio. */
export interface TextoPorDispositivo {
  mobile: string;
  escritorio: string;
}

export interface Meta {
  titulo: string;
  descripcion: string;
  imagenCompartir: string;
  hashtag: string;
}

export interface Onboarding {
  deslizar: TextoPorDispositivo;
  deslizarSub: TextoPorDispositivo;
  descubrir: TextoPorDispositivo;
  /** Texto para lectores de pantalla. {n} se reemplaza por la cantidad de capítulos. */
  lector: string;
}

export interface Titulo {
  lineas: string[];
  /** Índice de la línea protagonista dentro de `lineas` (define el cuadro invisible). */
  protagonista: number;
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
}

export type Ratio = "4:5" | "1:1" | "3:4";
export type Foco = "centro" | "arriba" | "abajo" | "izquierda" | "derecha" | "auto";

export interface Medio {
  /** Nombre exacto del archivo en RUTA_ORIGINALES (.jpg o .mp4). */
  archivo: string;
  ratio: Ratio;
  foco?: Foco;
  alt: string;
}

export interface Enlace {
  texto: string;
  url: string;
}

export interface Compartir {
  texto: string;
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
  titulo?: Titulo;
  cifra?: Cifra;
  slider?: Slider;
  bajada: string;
  nota?: string;
  logos?: string[];
  enlace?: Enlace;
  compartir?: Compartir;
  columna: Columna;
  variante: Variante;
  medios: Medio[];
}

export interface Contenido {
  _nota?: string;
  meta: Meta;
  onboarding: Onboarding;
  capitulos: Capitulo[];
}
