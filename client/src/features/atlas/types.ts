export interface Informante {
  idInformante: string;
  consideracionesLenguaPais: string | null;
  consideracionesLenguaPaises: string | null;
  escolaridad: string | null;
  fechaNacimiento: string | null;
  lenguaHabla: string | null;
  nombre: string | null;
  origenSocial: string | null;
  oriundezAbuela: string | null;
  oriundezAbuelo: string | null;
  oriundezMadre: string | null;
  oriundezPadre: string | null;
  profesion: string | null;
  sexo: string | null;
  localidad_idLocalidad: string | null;
  provincia_idProvincia: string | null;
  edad: string | null;
  grupoEtario: string | null;
  oriundez: string | null;
  oriundezAbuelaM: string | null;
  oriundezAbuelaP: string | null;
  oriundezAbueloM: string | null;
  oriundezAbueloP: string | null;
  oriundezConyuge: string | null;
  viajes: string | null;
  nivelEscolaridad: string | null;
  orden: number | null;
  colorPiel: string | null;
  entrevistador: string | null;
  extension: string | null;
  fecha: string | null;
  temasEntrevista: string | null;
  tiempoEntrevista: string | null;
  nombreLengua: string | null;
  paisHablaMejor: string | null;
  paisHablaPeor: string | null;
  regionHablaMejor: string | null;
  regionHablaPeor: string | null;
}

export interface Paginated<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}

export interface TemaRef {
  idTema: string;
  nombre: string | null;
  orden: number | null;
}

export interface TemasGrouped {
  fonetica?: TemaRef[];
  gramatica?: TemaRef[];
  lexica?: TemaRef[];
}

export interface InformanteFichaResponse {
  informante: Informante;
  counts: { fonetica: number; gramatica: number; lexico: number };
  temas: { fonetica: TemaRef[]; gramatica: TemaRef[]; lexica: TemaRef[] };
}

export interface FoneticaPregunta {
  idPregunta: string;
  pregunta: string | null;
  tema_idTema: string | null;
  cotejo: string | null;
  entrada: string | null;
  orden: number | null;
}

export interface GramaticaPregunta extends FoneticaPregunta {
  dataOpciones: string | null;
  dataPreguntas: string | null;
  tipo: string | null;
}

export interface FoneticaRespuesta {
  idRespuesta: string;
  otroInformante: boolean | null;
  pesoFonetica: number | null;
  pesoInvestigador: number | null;
  respuestaFonetica: string | null;
  respuestaOriginal: string | null;
  informante_idInformante: string | null;
  informante_nombre?: string | null;
  pregunta_idPregunta: string | null;
  entrada_idPregunta: string | null;
  primerAlofono: string | null;
  segundoAlofono: string | null;
  primeraglosa: string | null;
  segundaglosa: string | null;
}

export interface GramaticaRespuesta {
  idRespuesta: string;
  otroInformante: boolean | null;
  pesoGramatica: number | null;
  pesoInvestigador: number | null;
  respuestaGramatica: string | null;
  respuestaOriginal: string | null;
  informante_idInformante: string | null;
  informante_nombre?: string | null;
  pregunta_idPregunta: string | null;
  data: string | null;
  respuestaPrincipal: string | null;
  respuestaSecundaria: string | null;
}

export interface LexicoRespuesta {
  idRespuesta: string;
  otroInformante: boolean | null;
  pesoInvestigador: number | null;
  pesoLexico: number | null;
  respuestaLexico: string | null;
  respuestaOriginal: string | null;
  informante_idInformante: string | null;
  informante_nombre?: string | null;
  pregunta_idPregunta: string | null;
  primeraFonetica: string | null;
  segundaFonetica: string | null;
}

export interface PaginaHtml {
  codigo: string;
  contenido: string | null;
  titulo: string | null;
}

export interface VisibilityResponse {
  isPublic: boolean;
  updatedAt?: string;
}

export type TipoPregunta = 'fonetica' | 'gramatica';
export type TipoRespuesta = 'fonetica' | 'gramatica' | 'lexico';


export interface LocalidadMapaItem {
  idLocalidad: string;
  nombre: string | null;
  tipo: string | null;
  orden: number | null;
  informantes: number;
}

export interface MapaDinamicoLocalidad {
  localidadId: string;
  nombre: string | null;
  lon: number;
  lat: number;
  orden: number | null;
  count: number;
}

export interface MapaDinamicoVariante {
  label: string;
  color: string;
  total: number;
  localidades: MapaDinamicoLocalidad[];
}

export interface MapaDinamicoResponse {
  preguntaId: string;
  pregunta: string | null;
  total: number;
  variantes: MapaDinamicoVariante[];
  otras: MapaDinamicoVariante | null;
}
