export class FoneticaRespuesta {
  idRespuesta!: string;
  otroInformante!: boolean | null;
  pesoFonetica!: number | null;
  pesoInvestigador!: number | null;
  respuestaFonetica!: string | null;
  respuestaOriginal!: string | null;
  informante_idInformante!: string | null;
  pregunta_idPregunta!: string | null;
  entrada_idPregunta!: string | null;
  primerAlofono!: string | null;
  segundoAlofono!: string | null;
  primeraglosa!: string | null;
  segundaglosa!: string | null;
}

export class GramaticaRespuesta {
  idRespuesta!: string;
  otroInformante!: boolean | null;
  pesoGramatica!: number | null;
  pesoInvestigador!: number | null;
  respuestaGramatica!: string | null;
  respuestaOriginal!: string | null;
  informante_idInformante!: string | null;
  pregunta_idPregunta!: string | null;
  data!: string | null;
  respuestaPrincipal!: string | null;
  respuestaSecundaria!: string | null;
}

export class LexicoRespuesta {
  idRespuesta!: string;
  otroInformante!: boolean | null;
  pesoInvestigador!: number | null;
  pesoLexico!: number | null;
  respuestaLexico!: string | null;
  respuestaOriginal!: string | null;
  informante_idInformante!: string | null;
  pregunta_idPregunta!: string | null;
  primeraFonetica!: string | null;
  segundaFonetica!: string | null;
}
